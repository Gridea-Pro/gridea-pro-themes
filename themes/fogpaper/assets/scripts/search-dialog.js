(() => {
  const dialog = document.getElementById('search-dialog');
  let opener = null, pending;
  const fetchIndex = () => {
    if (!pending) pending = fetch('/api/search.json').then(res => {
      if (!res.ok) throw new Error('search index');
      return res.json();
    }).then(index => {
      if(!Array.isArray(index)) throw new Error('invalid index');
      return index;
    }).catch(error => { pending = undefined; throw error; });
    return pending;
  };
  const engines = new Map();
  function resultLink(link) {
    try {
      const url = new URL(link, location.origin);
      return url.origin === location.origin && /^https?:$/.test(url.protocol) ? url.href : null;
    } catch (_) { return null; }
  }
  function markText(node,text,term) {
    const pos = text.toLowerCase().indexOf(term);
    if(pos<0||!term){node.textContent=text;return;}
    const mark=document.createElement('mark');mark.textContent=text.slice(pos,pos+term.length);
    node.append(document.createTextNode(text.slice(0,pos)),mark,document.createTextNode(text.slice(pos+term.length)));
  }
  document.querySelectorAll('[data-search-form]').forEach(form => {
    const isModal = Boolean(dialog?.contains(form));
    const area = isModal ? dialog : form.parentElement;
    const input = form.querySelector('[data-search-query]'), status = area.querySelector('[data-search-status]'), list=area.querySelector('[data-search-results]');
    if(!input||!status||!list)return;
    let timer, requestId=0, composing=false;
    function schedule(immediate=false){
      clearTimeout(timer);
      const id=++requestId, query=input.value.trim().toLowerCase();
      list.replaceChildren();
      if(!query){status.textContent='输入关键词开始搜索。';return;}
      status.textContent='正在搜索……';
      const run=async()=>{
        try {
          const items=await fetchIndex();
          if(id!==requestId)return;
          const terms=query.split(/\s+/);
          const hits=items.filter(item=>{
            const text=[item.title,item.content,...(Array.isArray(item.tags)?item.tags:[])].join(' ').toLowerCase();
            return terms.every(term=>text.includes(term)) && resultLink(item.link);
          });
          for(const item of hits){
            const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('p');
            a.href=resultLink(item.link);a.className='search-result-title';
            markText(a,String(item.title||'未命名'),terms[0]);
            const body=String(item.content||'').replace(/\s+/g,' ').trim();
            const match=body.toLowerCase().indexOf(terms[0]), start=Math.max(0,match-32);
            markText(p,(start?'…':'')+body.slice(start,start+142)+(body.length>start+142?'…':''),terms[0]);
            a.append(p);li.append(a);list.append(li);
          }
          status.textContent=hits.length?`找到 ${hits.length} 篇文章`:'没有找到匹配的文章。换一个关键词试试。';
        } catch(_) {
          if(id===requestId)status.textContent='暂时无法载入搜索索引；请重新输入或稍后再试。';
        }
      };
      if(immediate)run();else timer=setTimeout(run,160);
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!isModal){const url=new URL(location.href);input.value.trim()?url.searchParams.set('q',input.value):url.searchParams.delete('q');history.replaceState(null,'',url);}
      schedule(true);
    });
    input.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer);++requestId;});
    input.addEventListener('compositionend',()=>{composing=false;schedule();});
    input.addEventListener('input',()=>{if(!composing)schedule();});
    if(!isModal){
      input.value=new URLSearchParams(location.search).get('q')||'';schedule(true);
    }
    engines.set(form,{input,schedule});
  });
  if(!dialog||typeof dialog.showModal!=='function')return;
  const modalForm=dialog.querySelector('[data-search-form]'), engine=engines.get(modalForm);
  if(!engine)return;
  function openModal(from){
    if(dialog.open)return;
    opener=from || document.activeElement;
    dialog.showModal();
    document.documentElement.classList.add('search-dialog-open');
    engine.input.focus({preventScroll:true});
    if(engine.input.value)engine.input.select();
  }
  document.querySelectorAll('[data-search-open]').forEach(trigger=>trigger.addEventListener('click',event=>{
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();openModal(trigger);
  }));
  dialog.querySelector('[data-search-close]')?.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close();}});
  let backdropDown=false;
  dialog.addEventListener('pointerdown',event=>{backdropDown=event.target===dialog;});
  dialog.addEventListener('click',event=>{if(backdropDown&&event.target===dialog)dialog.close();backdropDown=false;});
  dialog.addEventListener('close',()=>{
    document.documentElement.classList.remove('search-dialog-open');
    if(opener instanceof HTMLElement)opener.focus({preventScroll:true});
    opener=null;
  });
  document.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k'){
      e.preventDefault();openModal();
    }
  });
})();
