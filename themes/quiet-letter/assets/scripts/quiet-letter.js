(() => {
  'use strict';
  const root = document.documentElement;
  const en = root.lang.toLowerCase().startsWith('en');
  const t = (zh, english) => en ? english : zh;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const modes = ['auto', 'light', 'dark'];
  const toggle = document.querySelector('[data-theme-toggle]');
  const preference = 'quiet-letter-colour-v1';
  let defaultMode = modes.includes(root.dataset.theme) ? root.dataset.theme : 'auto';
  let mode = defaultMode;
  try {
    const saved = localStorage.getItem(preference);
    if (modes.includes(saved)) mode = saved;
  } catch (_) { /* Storage may be blocked; theme still works. */ }
  const syncTheme = () => {
    root.dataset.theme = mode;
    root.dataset.resolvedTheme = mode === 'auto' ? (system.matches ? 'dark' : 'light') : mode;
    if (toggle) {
      const label = { auto:t('随系统','System'),light:t('浅色','Light'),dark:t('深色','Dark') }[mode];
      toggle.dataset.mode = mode;
      toggle.title = t('色彩模式：','Colour mode: ') + label;
      toggle.setAttribute('aria-label', t('色彩模式：','Colour mode: ') + label + t('，点击切换','; cycle mode'));
    }
  };
  syncTheme();
  system.addEventListener?.('change', syncTheme);
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      mode = modes[(modes.indexOf(mode)+1)%modes.length];
      try {localStorage.setItem(preference,mode);} catch (_) {}
      syncTheme();
    });
  }

  // An accessible current-location hint and month grouping enhance, not hide, the static links.
  const normalPath = path => path.replace(/\/+$/, '') || '/';
  for (const link of document.querySelectorAll('.site-nav a')) {
    try { const url=new URL(link.href,location.href); if(url.origin===location.origin&&normalPath(url.pathname)===normalPath(location.pathname))link.setAttribute('aria-current','page'); } catch (_) {}
  }
  for (const list of document.querySelectorAll('.archive-list')) {
    let month='';
    for (const row of [...list.querySelectorAll('.archive-entry')]) {
      const current=row.dataset.month;
      if(!/^(0[1-9]|1[0-2])$/.test(current)||current===month)continue;
      month=current;
      const title=document.createElement('li');
      title.className='archive-month';
      title.textContent=en?new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2020,Number(month)-1,1))):Number(month)+' 月';
      list.insertBefore(title,row);
    }
  }

  const dialog = document.getElementById('search-dialog');
  let trigger;
  if (dialog && typeof dialog.showModal === 'function') {
    for (const a of document.querySelectorAll('[data-search-open]')) {
      a.setAttribute('aria-haspopup','dialog');
      a.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        trigger = a;
        if (!dialog.open) dialog.showModal();
        dialog.querySelector('input')?.focus();
      });
    }
    dialog.querySelector('[data-search-close]')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => trigger?.focus());
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.isComposing) {event.preventDefault();dialog.close();}
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  }
  let indexRequest;
  const getIndex = () => {
    if (!indexRequest) {
      indexRequest = fetch('/api/search.json', {credentials:'same-origin'})
        .then(response => {
          if (!response.ok) throw Error('Search index unavailable');
          return response.json();
        })
        .then(value => {
          if (value === null) return []; // Gridea Pro v1.4.0 empty index.
          if (!Array.isArray(value)) throw Error('Invalid search index');
          return value;
        })
        .catch(error => {indexRequest=undefined;throw error;});
    }
    return indexRequest;
  };
  const safeLink = value => {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, location.origin);
      if (!['http:','https:'].includes(url.protocol) || url.origin !== location.origin || url.username || url.password) return null;
      return url.href;
    } catch (_) { return null; }
  };
  const fold = x => String(x??'').normalize('NFKC').toLocaleLowerCase();
  const termsFor = value => fold(value).trim().split(/\s+/u).filter(Boolean);
  for (const element of document.querySelectorAll('[data-search-root]')) {
    const input = element.querySelector('input');
    const status = element.querySelector('[data-search-status]');
    const results = element.querySelector('[data-search-results]');
    const form = element.querySelector('form');
    let generation=0, timer;
    const inDialog=!!element.closest('dialog');
    if (!input || !status || !results || !form) continue;
    async function search() {
      const id=++generation;
      const terms=termsFor(input.value);
      results.replaceChildren();
      if (!terms.length) {status.textContent=t('输入关键词，查找本站文章。','Enter words to find articles on this site.');return;}
      status.textContent=t('正在搜索……','Searching…');
      try {
        const rows=await getIndex();
        if (id!==generation) return;
        const matches=[];
        for(const item of rows) {
          if (!item || typeof item !== 'object') continue;
          const url=safeLink(item.link);
          if (!url) continue;
          const body=String(item.content??'').replace(/\s+/g,' ').trim();
          const haystack=fold([item.title,body,...(Array.isArray(item.tags)?item.tags:[])].join(' '));
          if (terms.every(term=>haystack.includes(term))) matches.push({item,url,body});
        }
        for (const {item,url,body} of matches.slice(0,100)) {
          const li=document.createElement('li');
          const a=document.createElement('a');
          a.className='search-result-title';a.href=url;a.textContent=String(item.title||t('未命名','Untitled'));
          const p=document.createElement('p');
          const found=fold(body).indexOf(terms[0]);
          const start=Math.max(0,found-40), end=start+160;
          p.textContent=(start?'…':'')+body.slice(start,end)+(body.length>end?'…':'');
          li.append(a,p);results.append(li);
        }
        status.textContent=matches.length
          ? (t('找到 ','Found ')+matches.length+t(' 篇文章',' posts')+(matches.length>100?t('（显示前 100 篇）',' (first 100 shown)'):''))
          : t('没有找到匹配文章。','No matching posts.');
      } catch (_) { if(id===generation) status.textContent=t('搜索索引暂不可用。请再试一次，或查阅归档。','Search is unavailable. Retry or browse the archive.'); }
    }
    const run=()=> {clearTimeout(timer);search();};
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!inDialog){
        try{const url=new URL(location.href); if(input.value.trim())url.searchParams.set('q',input.value);else url.searchParams.delete('q'); history.replaceState(null,'',url);}catch(_){}
      }
      run();
    });
    input.addEventListener('input',event=>{
      ++generation;clearTimeout(timer);
      if(!event.isComposing)timer=setTimeout(search,160);
    });
    input.addEventListener('compositionend',run);
    if(!inDialog){input.value=new URLSearchParams(location.search).get('q')?.slice(0,160)||'';if(input.value)search();}
  }
})();
