(() => {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');
  if (button) {
    const update = () => {
      const dark = root.dataset.theme === 'dark';
      const label = dark ? '切换浅色模式' : '切换深色模式';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', label);
      button.title = label;
    };
    button.hidden = false;
    update();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('fogpaper.theme', root.dataset.theme); } catch (_) {}
      update();
    });
  }
  document.querySelectorAll('.nav-more').forEach(menu => {
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary')?.focus();
      }
    });
    menu.addEventListener('toggle', () => {
      if (menu.open) document.querySelectorAll('.nav-more[open]').forEach(other => {
        if (other !== menu) other.open = false;
      });
    });
  });
  const toc = document.querySelector('[data-responsive-toc]');
  if (toc) {
    const wide = matchMedia('(min-width: 80rem)');
    const syncToc = () => { toc.open = wide.matches; };
    syncToc();
    wide.addEventListener('change', syncToc);
  }
  const makeScrollable = () => {
    document.querySelectorAll('.prose table, .prose pre, .prose .katex-display').forEach(element => {
      const overflowing = element.scrollWidth > element.clientWidth + 1;
      if (overflowing && !element.hasAttribute('tabindex')) {
        element.tabIndex = 0;
        element.dataset.fogpaperFocusable = '1';
        if (element.tagName !== 'TABLE') {
          element.setAttribute('role', 'region');
          element.setAttribute('aria-label', element.tagName === 'PRE' ? '可横向滚动的代码' : '可横向滚动的公式');
        }
      } else if (!overflowing && element.dataset.fogpaperFocusable) {
        element.removeAttribute('tabindex');
        delete element.dataset.fogpaperFocusable;
      }
    });
  };
  makeScrollable();
  addEventListener('resize', makeScrollable, {passive: true});
  document.querySelectorAll('.site-nav a').forEach(a => {
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname) a.setAttribute('aria-current', 'page');
  });
})();
