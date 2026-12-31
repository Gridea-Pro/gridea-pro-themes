(() => {
  const root = document.documentElement;
  const saved = localStorage.getItem('chloe-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const defaultTheme = root.dataset.defaultTheme || (prefersDark ? 'dark' : 'light');
  const applyTheme = (mode) => {
    root.setAttribute('data-theme', mode);
    root.setAttribute('data-color-scheme', mode);
    if (mode === 'dark') root.classList.add('dark'); else root.classList.remove('dark');
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.setAttribute('aria-label', mode === 'dark' ? '切换为浅色模式' : '切换为深色模式');
      btn.setAttribute('title', mode === 'dark' ? '切换为浅色模式' : '切换为深色模式');
    });
  };
  applyTheme(saved || defaultTheme);

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (toggle) {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem('chloe-theme', next);
      applyTheme(next);
      return;
    }
    const menuBtn = e.target.closest('[data-menu-toggle]');
    if (menuBtn) {
      const nav = document.querySelector('[data-mobile-nav]');
      if (nav) {
        const open = nav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      return;
    }
    const searchBtn = e.target.closest('[data-search-open]');
    if (searchBtn) {
      const dlg = document.getElementById('search-modal');
      if (dlg) {
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
        const inp = dlg.querySelector('input[type="search"]');
        if (inp) inp.focus();
      }
      return;
    }
    const closeBtn = e.target.closest('[data-search-close]');
    if (closeBtn) {
      const dlg = document.getElementById('search-modal');
      if (dlg) {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.removeAttribute('open');
      }
      return;
    }
    const toTop = e.target.closest('[data-to-top]');
    if (toTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const dlg = document.getElementById('search-modal');
      if (dlg) {
        if (typeof dlg.showModal === 'function') {
          if (dlg.open) dlg.close(); else dlg.showModal();
        } else {
          dlg.toggleAttribute('open');
        }
        const inp = dlg.querySelector('input[type="search"]');
        if (inp) inp.focus();
      }
    }
  });

  const dlg = document.getElementById('search-modal');
  if (dlg) {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.removeAttribute('open');
      }
    });
    const inp = dlg.querySelector('input[type="search"]');
    const out = dlg.querySelector('[data-search-results]');
    if (inp && out) {
      inp.addEventListener('input', () => {
        const q = inp.value.trim().toLowerCase();
        const items = out.querySelectorAll('[data-search-item]');
        items.forEach(el => {
          const text = (el.textContent || '').toLowerCase();
          el.style.display = (!q || text.includes(q)) ? '' : 'none';
        });
      });
    }
  }
})();
