/* Run on isolated synthetic render output. No provider network or real comments. */
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const fixtureRoot = path.resolve(process.argv[2] || '.');
const preview = process.argv[3];
const mime={'.html':'text/html; charset=UTF-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png','.ico':'image/x-icon','.xml':'application/xml'};
let root, browser, count=0;
const server=http.createServer((req,res)=>{
  try {
    const p=new URL(req.url,'http://localhost').pathname;
    let f=path.resolve(root,'.'+decodeURIComponent(p));
    if(!f.startsWith(root+path.sep)&&f!==root) throw Error('invalid path');
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    if(!fs.existsSync(f)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
  } catch {res.writeHead(400);res.end();}
});
const url='http://127.0.0.1:8912';
(async()=>{
 await new Promise(resolve=>server.listen(8912,'127.0.0.1',resolve));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const sets=[
 ['mock-site', ['/','/post/','/post/morning-notes/','/archives/','/tags/','/tag/reading/','/categories/','/category/design/','/links/','/memos/','/404.html','/about/','/reading-room/','/search/','/subscribe/','/post/long-reading/','/post/long-title/','/post/fresh-page/','/post/page/2/']],
 ['mock-empty',['/','/post/','/archives/','/tags/','/links/','/memos/','/about/','/reading-room/','/search/','/subscribe/','/404.html']],
 ['mock-alt',['/','/essays/','/essays/morning-notes/','/archives/','/topics/','/topic/reading/','/shelves/','/shelf/design/','/friends/','/notes/','/about/','/reading-room/','/search/','/subscribe/','/404.html']]
 ];
 for(const [site,routes] of sets){
  root=path.join(fixtureRoot,site,'output');
  for(const width of [320,390,768,1120,1440]){
   for(const colorScheme of ['light','dark']){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme});
    await context.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
    const page=await context.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    for(const route of routes){
     const response=await page.goto(url+route,{waitUntil:'load'});
     assert.equal(response.status(),200,site+route);
     const actual=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,h1:document.querySelectorAll('h1').length,theme:document.documentElement.dataset.resolvedTheme,sheet:document.querySelector('.sheet').getBoundingClientRect().width,rail:!!document.querySelector('.reading .toc-rail'),inside:(()=>{const r=document.querySelector('.toc-rail'),s=document.querySelector('.sheet');if(!r)return true;return r.getBoundingClientRect().right<=s.getBoundingClientRect().right+1;})()}));
     assert(actual.width<=width+1,JSON.stringify({site,route,width,actual}));assert.equal(actual.h1,1,site+route);
     assert.equal(actual.theme,site==='mock-alt'?'light':colorScheme);assert(actual.sheet<=(width>=1120&&actual.rail?862.5:640.5));assert(actual.inside,site+route+" TOC outside sheet");
     count++;
    }
    assert.deepEqual(errors,[]);await context.close();
   }
  }
 }
 root=path.join(fixtureRoot,'mock-site','output');
 console.log('Responsive page states passed:',count);
 const ctx=await browser.newContext({viewport:{width:1200,height:800},colorScheme:'light'});
 let external=[];let failSearch=true;
 await ctx.route('**/*',async r=>{
  const u=r.request().url();
  if(!u.startsWith(url+'/')){external.push(u);return r.abort();}
  if(u===url+'/api/search.json'&&failSearch){failSearch=false;return r.fulfill({status:503,body:'unavailable'});}
  if(u.endsWith('/waline.umd.js'))return r.fulfill({contentType:'application/javascript',body:'window.Waline={init:o=>{window.__commentOptions={...o,el:undefined};o.el.textContent="Synthetic Waline mount";}}'});
  return r.continue();
 });
 const p=await ctx.newPage(); await p.goto(url+'/');
 if(preview)await p.screenshot({path:preview});
 const trigger=p.locator('[data-search-open]');assert(await trigger.locator('svg').isVisible());assert(await p.locator('[data-theme-toggle] svg:visible').count()===1);await trigger.click();
 const dialog=p.locator('#search-dialog'); assert(await dialog.isVisible());
 const input=dialog.locator('input');await input.fill('晨间');
 await dialog.locator('[data-search-status]').filter({hasText:'暂不可用'}).waitFor();
 await input.press('Enter');await dialog.locator('.search-result-title').first().waitFor();
 assert((await dialog.locator('.search-result-title').first().getAttribute('href')).startsWith(url+'/'));
 await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>document.activeElement===e));
 const toggle=p.locator('[data-theme-toggle]');await toggle.click();await toggle.click();assert.equal(await p.locator('html').getAttribute('data-resolved-theme'),'dark');assert(await toggle.locator('[data-mode-icon=dark]').isVisible());await p.reload();assert.equal(await p.locator('html').getAttribute('data-resolved-theme'),'dark');
 await p.goto(url+'/post/morning-notes/');assert.equal(external.filter(x=>x.includes('comments.example.invalid')).length,0);
 await p.locator('[data-comment-load]').click();await p.getByText('Synthetic Waline mount').waitFor();
 const opts=await p.evaluate(()=>window.__commentOptions);assert.equal(opts.serverURL,'https://comments.example.invalid/');assert.deepEqual(opts.requiredMeta,['nick','mail','link']);
 await ctx.close();
 root=path.join(fixtureRoot,'mock-empty','output');const e=await browser.newPage();await e.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());await e.goto(url+'/search/?q=none');await e.locator('[data-search-status]').filter({hasText:'没有找到'}).waitFor();await e.close();
 root=path.join(fixtureRoot,'mock-alt','output');const g=await browser.newPage();let giscusRequests=0;await g.route('**/*',r=>{if(r.request().url()==='https://giscus.app/client.js'){giscusRequests++;return r.fulfill({contentType:'application/javascript',body:'window.__giscusLoaded=true'});}return r.request().url().startsWith(url+'/')?r.continue():r.abort();});
 await g.goto(url+'/essays/morning-notes/');assert.equal(giscusRequests,0);await g.locator('[data-comment-load]').click();await g.waitForFunction(()=>window.__giscusLoaded);assert.equal(giscusRequests,1);await g.close();
 console.log(JSON.stringify({pageStates:count,searchRetry:true,escapeFocus:true,themePersistence:true,walineMock:true,giscusMock:true,emptySearch:true,externalNetwork:'blocked or mocked'}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server.close();});
