(() => {
  const form = document.getElementById('site-search');
  const input = document.getElementById('search-query');
  const status = document.getElementById('search-status');
  const list = document.getElementById('search-results');
  if (!form || !input || !status || !list) return;
  let pending, requestId = 0;
  const fetchIndex = () => {
    if (!pending) pending = fetch('/api/search.json').then(res => {
      if (!res.ok) throw new Error('search index');
      return res.json();
    }).then(index => {
      if (!Array.isArray(index)) throw new Error('invalid index');
      return index;
    }).catch(error => { pending = undefined; throw error; });
    return pending;
  };
  async function search() {
    const id = ++requestId;
    const query = input.value.trim().toLowerCase();
    list.replaceChildren();
    if (!query) { status.textContent = '输入关键词开始搜索。'; return; }
    status.textContent = '正在搜索……';
    try {
      const items = await fetchIndex();
      if (id !== requestId) return;
      const terms = query.split(/\s+/);
      const hits = items.filter(item => {
        const text = [item.title, item.content, ...(Array.isArray(item.tags) ? item.tags : [])].join(' ').toLowerCase();
        return terms.every(term => text.includes(term));
      });
      hits.forEach(item => {
        const url = new URL(item.link, location.origin);
        if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
        const li = document.createElement('li');
        const a = document.createElement('a'); a.className='search-result-title';
        const p = document.createElement('p');
        a.href = url.href;
        a.textContent = item.title || '未命名';
        const body=String(item.content||'').replace(/\s+/g,' ').trim();
        const match=body.toLowerCase().indexOf(terms[0]);
        const start=Math.max(0, match-40);
        p.textContent=(start?'…':'')+body.slice(start,start+160)+(body.length>start+160?'…':'');
        li.append(a, p);
        list.append(li);
      });
      status.textContent = list.children.length ? `找到 ${list.children.length} 篇文章` : '没有找到匹配的文章。';
    } catch (_) { if (id === requestId) status.textContent = '暂时无法载入搜索索引，请稍后重试。'; }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(location.href);
    url.searchParams.set('q', input.value);
    history.replaceState(null, '', url);
    search();
  });
  input.value = new URLSearchParams(location.search).get('q') || '';
  search();
})();
