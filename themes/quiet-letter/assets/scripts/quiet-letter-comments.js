(() => {
  'use strict';
  const section = document.getElementById('quiet-letter-comments');
  if (!section) return;
  const button = section.querySelector('[data-comment-load]');
  const status = section.querySelector('[data-comment-status]');
  const mount = section.querySelector('.comment-mount');
  if (!button || !status || !mount) return;
  const root=document.documentElement;
  const en = root.lang.toLowerCase().startsWith('en');
  const t = (zh,english) => en ? english : zh;
  const currentTheme=()=>root.dataset.resolvedTheme==='dark'?'dark':'light';
  let busy=false,loaded=false;
  const inserted=[];
  function fail() {
    busy=false;button.disabled=false;button.hidden=false;
    status.textContent=t('暂时无法加载评论，请稍后重试。','Comments could not be loaded. Please retry.');
    mount.replaceChildren();
    inserted.splice(0).forEach(node=>node.remove());
  }
  const loadNode=(node,parent)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('load timeout')),15000);
    node.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});
    node.addEventListener('error',()=>{clearTimeout(timer);reject(Error('load failed'));},{once:true});
    inserted.push(node);parent.append(node);
  });
  const stylesheet=name=>{
    const node=document.createElement('link');node.rel='stylesheet';node.href='/media/quiet-letter-waline/'+name;
    return loadNode(node,document.head);
  };
  const validHttps=value=>{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.username||u.password)throw Error('HTTPS required');
    return u.href;
  };
  new MutationObserver(()=>{
    if(section.dataset.platform==='giscus'){
      mount.querySelector('iframe.giscus-frame')?.contentWindow?.postMessage({giscus:{setConfig:{theme:currentTheme()}}},'https://giscus.app');
    }
  }).observe(root,{attributes:true,attributeFilter:['data-resolved-theme']});
  button.hidden=false;
  button.addEventListener('click',async()=>{
    if(busy||loaded)return;
    busy=true;button.disabled=true;status.textContent=t('加载中……','Loading…');
    try{
      if(section.dataset.platform==='waline'){
        const server=validHttps(section.dataset.server);
        await Promise.all([stylesheet('waline.css'),stylesheet('quiet-letter-waline.css')]);
        if (!window.Waline || typeof window.Waline.init!=='function'){
          const script=document.createElement('script');script.src='/media/quiet-letter-waline/waline.umd.js';script.async=true;await loadNode(script,mount);
        }
        if(!window.Waline||typeof window.Waline.init!=='function')throw Error('Waline unavailable');
        window.Waline.init({el:mount,serverURL:server,path:location.pathname,dark:'html[data-resolved-theme="dark"]',lang:en?'en-US':'zh-CN',meta:['nick','mail','link'],requiredMeta:section.dataset.requireContact==='true'?['nick','mail','link']:['nick'],emoji:false,search:false,imageUploader:false,texRenderer:false,highlighter:false});
      } else if(section.dataset.platform==='giscus') {
        if(!section.dataset.repo||!section.dataset.repoId||!section.dataset.category||!section.dataset.categoryId)throw Error('Incomplete settings');
        const script=document.createElement('script');
        script.src='https://giscus.app/client.js';script.async=true;script.crossOrigin='anonymous';
        const params={repo:section.dataset.repo,'repo-id':section.dataset.repoId,category:section.dataset.category,'category-id':section.dataset.categoryId,mapping:'pathname',theme:currentTheme(),lang:en?'en':'zh-CN','reactions-enabled':'1','emit-metadata':'0','input-position':'top'};
        for(const [key,value] of Object.entries(params))script.setAttribute('data-'+key,value);
        await loadNode(script,mount);
      } else throw Error('Unsupported comments');
      loaded=true;busy=false;button.hidden=true;status.textContent='';
    } catch (_) { fail(); }
  });
})();
