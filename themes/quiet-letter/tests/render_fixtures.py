from mcp_local import MCP,ROOT
from pathlib import Path
import shutil,json
THEME=Path(__file__).resolve().parent.parent
def refresh(site):
 p=ROOT/site/'themes'/'quiet-letter'
 if p.exists():shutil.rmtree(p)
 p.parent.mkdir(parents=True,exist_ok=True);shutil.copytree(THEME,p,ignore=shutil.ignore_patterns("tests"))
def settings(site,lang,alt=False,empty=False):
 refresh(site)
 m=MCP(site)
 try:
  options={'language':lang,'domain':'http://127.0.0.1:8912','postPageSize':5,'archivesPageSize':5,'showFeatureImage':True,'feedEnabled':not empty,'katexEnabled':True}
  if alt:options.update(postPath='essays',tagPath='topic',tagsPath='topics',categoryPath='shelf',categoriesPath='shelves',linkPath='friends',memosPath='notes')
  m.call('update_theme_config',{'themeName':'quiet-letter','siteName':'Quiet Letter Notebook' if lang.startswith('en') else '静笺 · Quiet Letter','siteDescription':'A little room for reading and reflection.' if lang.startswith('en') else '日常、思绪与文字之间，一点安静的回音。','siteAuthor':'Fixture Author','confirm':True,'configJson':json.dumps(options)})
  if alt:
   data=json.loads(m.call('list_menus')['content'][0]['text']);print('menus schema',type(data).__name__)
   # Preserve user configuration in real use; this is a fresh cloned synthetic fixture.
   p=ROOT/site/'config/menus.json'
   raw=json.loads(p.read_text());raw['menus']=[] if 'menus' in raw else raw.get('menus',[])
   print('fixture menu keys',list(raw))
   original=json.loads(p.read_text());key=next(k for k,v in original.items() if isinstance(v,list));original[key]=[];p.write_text(json.dumps(original,ensure_ascii=False))
   m.close();m=MCP(site)
   title='First letter'
   m.call('update_theme_custom_config',{'configJson':json.dumps({'letterAbout':'An entirely fictional blog. All examples are synthetic.','letterReadingList':[{'title':'A real fixture route','url':'/essays/morning-notes/','note':'Custom post path'},{'title':'Invalid link','url':'javascript:alert(1)','note':'must not render'}],'letterFooterNote':'Quiet Letter, a test notebook','letterSubtitle':'Read quietly.','letterMode':'light','letterLinkComments':True})})
   m.call('update_settings_section',{'section':'comment','configJson':json.dumps({'enable':True,'platform':'Giscus','platformConfigs':{'Giscus':{'repo':'example/example','repoId':'mock-repo','category':'mock-category','categoryId':'mock-category-id'}}})})
  elif empty:
   m.call('update_theme_custom_config',{'configJson':json.dumps({'letterAbout':'','letterReadingList':[],'letterShowToc':False,'letterShowSummary':False,'letterRelated':False,'letterLinkComments':False})})
  else:
   m.call('update_settings_section',{'section':'comment','configJson':json.dumps({'enable':True,'platform':'Waline','platformConfigs':{'Waline':{'serverURLs':'https://comments.example.invalid'}}})})
  from PIL import Image
  Image.open(ROOT/'fixture-image.png').resize((32,32)).save(ROOT/site/'favicon.ico',format='ICO')
  print(site,m.call('render_site'))
 finally:m.close()
if __name__=='__main__':
 if not (ROOT/'mock-alt').exists():
  shutil.copytree(ROOT/'mock-site',ROOT/'mock-alt',ignore=shutil.ignore_patterns('output'))
 (ROOT/'mock-empty').mkdir(exist_ok=True)
 settings('mock-site','zh-CN')
 settings('mock-empty','zh-CN',empty=True)
 settings('mock-alt','en-US',alt=True)
