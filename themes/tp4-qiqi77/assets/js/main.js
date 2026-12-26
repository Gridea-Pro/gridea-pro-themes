(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem('tp4-theme');
  if (saved === 'dark' || (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.setAttribute('data-theme', 'light');
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Theme toggle
    const themeBtn = document.querySelector('[data-theme-toggle]');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        localStorage.setItem('tp4-theme', next);
      });
    }

    // Mobile drawer
    const drawer = document.querySelector('[data-mobile-drawer]');
    const openMenuBtn = document.querySelector('[data-menu-open]');
    const closeMenuEls = document.querySelectorAll('[data-menu-close]');
    if (drawer && openMenuBtn) {
      openMenuBtn.addEventListener('click', function () { drawer.classList.add('open'); });
      closeMenuEls.forEach(function (el) {
        el.addEventListener('click', function () { drawer.classList.remove('open'); });
      });
    }

    // Search modal (keyboard shortcut listener kept; zero visible shortcut badge)
    const modal = document.querySelector('[data-search-modal]');
    const input = document.querySelector('[data-search-input]');
    const resultsEl = document.querySelector('[data-search-results]');
    const openSearchBtns = document.querySelectorAll('[data-search-open]');
    let indexCache = null;

    function openSearch() {
      if (!modal) return;
      modal.classList.add('open');
      setTimeout(function () { if (input) input.focus(); }, 40);
      if (!indexCache) {
        indexCache = Array.from(document.querySelectorAll('[data-searchable-post]')).map(function (el) {
          return {
            title: el.getAttribute('data-title') || el.textContent.trim(),
            url: el.getAttribute('data-url') || el.getAttribute('href') || '#',
            date: el.getAttribute('data-date') || ''
          };
        });
        fetch('/api/search.json').then(function (r) {
          if (r.ok) return r.json();
          return null;
        }).then(function (data) {
          if (Array.isArray(data) && data.length) {
            indexCache = data.map(function (item) {
              return { title: item.title || '', url: item.link || item.url || '#', date: item.dateFormat || item.date || '' };
            });
          }
        }).catch(function () {});
      }
    }

    function closeSearch() {
      if (modal) modal.classList.remove('open');
    }

    function renderSearch(q) {
      if (!resultsEl) return;
      const term = (q || '').trim().toLowerCase();
      if (!term) {
        resultsEl.innerHTML = '<div class="search-empty">输入关键词搜索文章</div>';
        return;
      }
      const list = (indexCache || []).filter(function (item) {
        return item.title.toLowerCase().includes(term);
      }).slice(0, 12);
      if (!list.length) {
        resultsEl.innerHTML = '<div class="search-empty">未找到相关文章</div>';
        return;
      }
      resultsEl.innerHTML = list.map(function (item) {
        const safeTitle = item.title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return '<a class="search-result-item" href="' + item.url + '"><div>' + safeTitle + '</div><div class="search-result-meta">' + item.date + '</div></a>';
      }).join('');
    }

    openSearchBtns.forEach(function (btn) { btn.addEventListener('click', openSearch); });
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeSearch();
      });
    }
    if (input) {
      input.addEventListener('input', function () { renderSearch(input.value); });
    }

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape') {
        closeSearch();
        if (drawer) drawer.classList.remove('open');
      }
    });
  });
})();
