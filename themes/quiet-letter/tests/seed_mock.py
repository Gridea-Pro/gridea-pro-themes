from mcp_local import MCP,ROOT
from pathlib import Path
import json,struct,zlib,math,shutil

def read(r):
 return json.loads(r['content'][0]['text'])
def png(path,w=720,h=400):
 # Original synthetic drawing: gentle paper with layered geometric shapes.
 raw=bytearray()
 for y in range(h):
  raw.append(0)
  for x in range(w):
   b=(244,239,230)
   if 130<x<600 and 85<y<326:b=(229,216,201)
   if (x-490)**2+(y-142)**2<62**2:b=(182,155,125)
   if y>305-0.27*x and y<385 and x>80 and x<650:b=(146,121,102)
   raw.extend(b)
 def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
 path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw),9))+chunk(b'IEND',b''))
def config(m,language='zh-CN',empty=False,alt=False):
 m.call('update_theme_config',{'confirm':True,'themeName':'quiet-letter','siteName':'静笺 · Quiet Letter' if language=='zh-CN' else 'Quiet Letter Notebook','siteDescription':'日常、思绪与文字之间，一点安静的回音。' if language=='zh-CN' else 'Letters, reading, and small observations.','siteAuthor':'Fixture Author','footerInfo':'','configJson':json.dumps({'language':language,'postPageSize':5,'archivesPageSize':5,'showFeatureImage':True,'dateFormat':'YYYY-MM-DD','feedEnabled':not empty,**({'postPath':'essays','tagPath':'topic','tagsPath':'topics','categoryPath':'shelf','categoriesPath':'shelves','linkPath':'friends','memosPath':'notes'} if alt else {})})})
 m.call('update_site_settings',{'domain':'http://127.0.0.1:8912'})
 m.call('update_theme_custom_config',{'configJson':json.dumps({'letterEyebrow':'A QUIET LETTER','letterSubtitle':'在文字间，安静地停留。' if language=='zh-CN' else 'A small pause between words.','letterAbout':'这是用于测试主题的虚构博客。\n所有文章、内容及身份仅为模拟，不是真实站点。' if language=='zh-CN' else 'A synthetic test notebook. All content and identities are fictional.','letterFooterNote':'纸面有余地，文字有回音。','letterShowToc':True,'letterShowSummary':True,'letterRelated':True,'letterWalineRequireContact':True,'letterLinkComments':True,'letterReadingList':[{'title':'晨间小记','url':'/post/morning-notes/','note':'一段简单的阅读引子。'},{'title':'测试外部网址','url':'https://example.org/reading','note':'外部链接'}] if not empty else []},ensure_ascii=False)})
 m.call('update_settings_section',{'section':'seo','configJson':json.dumps({'enableCanonicalURL':True,'enableJsonLD':True,'enableOpenGraph':True,'sitemapEnabled':True,'robotsEnabled':True,'llmsTxtEnabled':True})})

def populate():
 p=ROOT/'fixture-image.png';png(p)
 m=MCP()
 try:
  config(m)
  img=m.call('upload_image',{'path':str(p)})['content'][0]['text'];print('mock image',img)
  if not isinstance(img,str):raise ValueError(img)
  for name,slug in [('读书笔记','reading'),('日常观察','life'),('设计与技术','design')]:
   m.call('create_category',{'name':name,'slug':slug,'description':f'{name}的模拟分类',**({'cover':img} if slug=='reading' else {})})
  for name,slug in [('阅读','reading'),('文字','words'),('设计','design'),('日常','daily')]:m.call('create_tag',{'name':name,'slug':slug})
  titles=[
  ('morning-notes','晨间小记：慢一点读，认真回音','日常观察','日常,文字','2026-12-20 09:00:00'),
  ('margin-notes','在书页的边缘写几行字','读书笔记','阅读,文字','2026-11-07 09:00:00'),
  ('quiet-tools','什么样的工具能让人安心工作？','设计与技术','设计','2026-10-01 09:00:00'),
  ('the-window','窗前一点光','日常观察','日常','2026-09-07 09:00:00'),
  ('paper-and-ink','纸与墨，关于留白的长文','设计与技术','设计,文字','2026-07-14 09:00:00'),
  ('autumn-reading','读书，和一次缓慢的对话','读书笔记','阅读','2025-12-01 09:00:00'),
  ('old-letters','旧信与新页','读书笔记','文字','2025-11-08 09:00:00'),
  ('long-title','这是一篇含特殊字符 < & > 和非常长的标题 ' + '安静地读一会儿'*12,'设计与技术','设计','2025-08-18 09:00:00'),
  ('fresh-page','没有摘要、标签和封面的一篇文章','','','2025-05-01 09:00:00'),
  ('rain-notes','雨落下来之前','日常观察','日常','2025-04-03 09:00:00'),
  ('long-reading','长文压力测试：不同文字、表格和代码','读书笔记','阅读,设计','2024-12-22 09:00:00'),
  ('one-last-note','最后一则笔记','日常观察','文字','2024-10-01 09:00:00')]
  rich='''开头是一段虚构的阅读记录。文字不必急着说完，让每一次停顿有它的位置。

<!-- more -->

## 阅读的停顿

第一段正文有 **加粗**、*斜体*、`inline code` 和 [示例外链](https://example.org/)。

> 好的回音来自先听清，而非急着回答。

### 一段很长的代码

```javascript
const longLine = "abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuvwxyz0123456789";
console.log(longLine);
```

### 列表与表格

- 第一项
- 第二项

1. 先观察
2. 再判断

| 主题 | 示例 |
| --- | --- |
| 纸面 | text-with-a-very-long-word-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ |
| 阅读 | 这是一个足够长的文字示例 |

![测试纸面插图]('''+img+''')

---

脚注[^1]。行内公式 $E = mc^2$。

[^1]: 这是一段模拟脚注。

## 收束

静静留下一句话，把空间还给下一次阅读。
'''
  for i,(slug,title,cat,tags,date) in enumerate(titles):
   kw={'title':title,'filename':slug,'content':(rich+('\n\n'+('这是一段长正文压力测试。'*1000)) if slug=='long-reading' else rich if i in (0,4,7) else '这是一则虚构日常札记。\n\n## 小节\n\n慢一点读，认真记下来。'),'published':True,'date':date,'isTop':i==0}
   if cat:kw['category']=cat
   if tags:kw['tags']=tags
   if i!=8:kw['description']='这是一篇仅用于主题验证的模拟文章摘要。包含中文阅读与日常记录。'
   if i in(0,4):kw['featureImage']=img
   m.call('create_post',kw)
  m.call('create_post',{'title':'隐藏文章 MOCK HIDDEN SENTINEL','filename':'hidden-sentinel','content':'此文章仍可直接访问，但不能出现在列表或搜索。','published':True,'hideInList':True,'date':'2026-12-12 09:00:00'})
  m.call('create_post',{'title':'草稿 MOCK DRAFT SENTINEL','filename':'draft-sentinel','content':'不可发布这段草稿。','published':False,'date':'2026-12-11 09:00:00'})
  m.call('create_link',{'name':'虚构友站 · 青页','url':'https://example.org/reading/','description':'一间虚构的阅读角落。','avatar':img})
  m.call('create_link',{'name':'无头像的友站','url':'https://example.com/','description':'不提供头像也正常。'})
  for val in ['今天读完一本书，记下最后一页。 #阅读','慢慢整理书桌。\n\n> 留下一盏灯。 #日常','用一段 **Markdown** 写下想法。 #设计']:
   m.call('create_memo',{'content':val})
  # system menus need not know about current page; explicit custom path tested separately.
  for title,url,target in [('首页','/','_self'),('文章','/post/','_self'),('归档','/archives/','_self'),('阅读室','/reading-room/','_self'),('关于','/about/','_self'),('示例链接','https://example.org/','_blank')]:
   m.call('create_menu',{'name':title,'url':url,'target':target})
  print('render',m.call('render_site'))
 finally:m.close()
if __name__=='__main__':
 if (ROOT/'mock-site').exists():raise SystemExit("Use a new isolated fixture directory")
 target=ROOT/'mock-site'/'themes'/'quiet-letter'
 shutil.copytree(Path(__file__).resolve().parent.parent,target,ignore=shutil.ignore_patterns('tests'))
 populate()
