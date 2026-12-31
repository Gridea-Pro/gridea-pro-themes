(function () {
  const root = document.documentElement;
  const defaultTheme = root.dataset.defaultTheme || 'light';
  const stored = localStorage.getItem('gridea-theme-mode');
  const applyMode = (mode) => {
    root.dataset.theme = mode;
    root.dataset.colorScheme = mode;
    root.classList.toggle('dark', mode === 'dark');
    localStorage.setItem('gridea-theme-mode', mode);
  };
  applyMode(stored || defaultTheme);

  window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyMode(root.dataset.theme === 'dark' ? 'light' : 'dark');
      });
    });

    document.querySelectorAll('[data-style-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = btn.dataset.styleChoice;
        root.dataset.style = s;
        localStorage.setItem('margin-paper-style', s);
      });
    });
    const savedStyle = localStorage.getItem('margin-paper-style');
    if (savedStyle) root.dataset.style = savedStyle;

    const menuBtn = document.querySelector('[data-menu-toggle]');
    const drawer = document.querySelector('[data-mobile-nav]');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', () => {
        const open = drawer.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
    }

    const searchDialog = document.querySelector('[data-search-dialog]');
    const searchInput = document.querySelector('[data-search-input]');
    const openSearch = () => {
      if (!searchDialog) return;
      if (typeof searchDialog.showModal === 'function') {
        if (!searchDialog.open) searchDialog.showModal();
      } else {
        searchDialog.setAttribute('open', '');
      }
      if (searchInput) searchInput.focus();
    };
    const closeSearch = () => {
      if (!searchDialog) return;
      if (typeof searchDialog.close === 'function' && searchDialog.open) searchDialog.close();
      else searchDialog.removeAttribute('open');
    };
    document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
    document.querySelectorAll('[data-search-close]').forEach((b) => b.addEventListener('click', closeSearch));
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape') {
        closeSearch();
      }
    });
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        document.querySelectorAll('[data-search-item]').forEach((item) => {
          const txt = item.textContent.toLowerCase();
          item.style.display = !q || txt.includes(q) ? '' : 'none';
        });
      });
    }
  });
})();
