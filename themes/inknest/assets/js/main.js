(() => {
  const root = document.documentElement;
  const storageKey = 'in-theme';
  const defaultTheme = root.dataset.defaultTheme || 'light';

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    root.setAttribute('data-color-scheme', t);
    const btn = document.querySelector('[data-theme-toggle]');
    if (btn) btn.setAttribute('aria-pressed', String(t === 'dark'));
  }

  const saved = (() => { try { return localStorage.getItem(storageKey); } catch (e) { return null; } })();
  const initial = saved || defaultTheme;
  applyTheme(initial);

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (toggle) {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(storageKey, next); } catch (_) {}
      return;
    }
    const menuBtn = e.target.closest('[data-menu-toggle]');
    if (menuBtn) {
      const nav = document.querySelector('[data-mobile-nav]');
      if (nav) {
        const open = nav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', String(open));
      }
      return;
    }
    const searchBtn = e.target.closest('[data-search-open]');
    if (searchBtn) {
      openSearch();
    }
  });

  const dlg = document.getElementById('inSearchDialog');
  const inp = document.getElementById('inSearchInput');
  const res = document.getElementById('inSearchResults');

  function openSearch() {
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    if (inp) {
      inp.focus();
      renderResults(inp.value);
    }
  }

  function renderResults(q) {
    if (!res) return;
    const kw = (q || '').trim().toLowerCase();
    const items = window.__POST_INDEX__ || [];
    const matched = kw
      ? items.filter((p) => (p.title + ' ' + (p.abstract || '') + ' ' + (p.category || '')).toLowerCase().includes(kw))
      : items.slice(0, 6);
    if (!matched.length) {
      res.innerHTML = '<li class="in-search-empty">未找到匹配的文章。</li>';
      return;
    }
    res.innerHTML = matched.slice(0, 8).map((p) =>
      '<li><a href="' + p.link + '"><strong>' + p.title + '</strong><span>' + (p.date || '') + '</span></a></li>'
    ).join('');
  }

  if (inp) inp.addEventListener('input', () => renderResults(inp.value));
  if (dlg) {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  
  const hdr = document.querySelector('.in-header');
  if (hdr) {
    const onScroll = () => hdr.classList.toggle('is-scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

})();
