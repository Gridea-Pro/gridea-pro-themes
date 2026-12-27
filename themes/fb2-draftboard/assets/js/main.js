/* Draftboard (fb2-draftboard) — Client interactions */
(function () {
  const root = document.documentElement;
  const THEME_KEY = 'fb2-draftboard-theme';

  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  const themeToggle = document.querySelector('[data-theme-toggle]');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  // Mobile drawer
  const drawer = document.querySelector('[data-mobile-drawer]');
  const menuOpen = document.querySelector('[data-menu-open]');
  const menuCloseEls = document.querySelectorAll('[data-menu-close]');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  if (menuOpen) menuOpen.addEventListener('click', () => setDrawer(true));
  menuCloseEls.forEach(el => el.addEventListener('click', () => setDrawer(false)));

  // Client-side search modal
  const searchModal = document.querySelector('[data-search-modal]');
  const searchOpen = document.querySelector('[data-search-open]');
  const searchCloseEls = document.querySelectorAll('[data-search-close]');
  const searchInput = document.querySelector('[data-search-input]');
  const searchResults = document.querySelector('[data-search-results]');
  let indexData = [];
  const dataEl = document.getElementById('search-index-data');
  if (dataEl) {
    try { indexData = JSON.parse(dataEl.textContent || '[]'); } catch (_) { indexData = []; }
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function renderResults(query) {
    if (!searchResults) return;
    const q = (query || '').trim().toLowerCase();
    const list = q
      ? indexData.filter(item =>
          (item.title || '').toLowerCase().includes(q) ||
          (item.excerpt || '').toLowerCase().includes(q) ||
          (item.tags || '').toLowerCase().includes(q))
      : indexData.slice(0, 8);
    if (!list.length) {
      searchResults.innerHTML = '<div class="search-empty">No matching posts found.</div>';
      return;
    }
    searchResults.innerHTML = list.map(item => (
      '<a class="search-item" href="' + escapeHtml(item.link) + '">' +
        '<div class="search-item-title">' + escapeHtml(item.title) + '</div>' +
        '<div class="search-item-meta">' + escapeHtml(item.date) + (item.tags ? ' · ' + escapeHtml(item.tags) : '') + '</div>' +
      '</a>'
    )).join('');
  }

  function setSearch(open) {
    if (!searchModal) return;
    searchModal.classList.toggle('is-open', open);
    searchModal.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      renderResults(searchInput ? searchInput.value : '');
      setTimeout(() => { if (searchInput) searchInput.focus(); }, 40);
    }
  }

  if (searchOpen) searchOpen.addEventListener('click', () => setSearch(true));
  searchCloseEls.forEach(el => el.addEventListener('click', () => setSearch(false)));
  if (searchInput) searchInput.addEventListener('input', e => renderResults(e.target.value));

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setSearch(true);
    } else if (e.key === 'Escape') {
      setSearch(false);
      setDrawer(false);
    }
  });

  // Reading progress bar
  const bar = document.querySelector('[data-progress-bar]');
  if (bar) {
    window.addEventListener('scroll', function () {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
      bar.style.width = pct.toFixed(1) + '%';
    }, { passive: true });
  }

  // Build simple TOC from article headings
  const tocEl = document.querySelector('[data-article-toc]');
  const prose = document.querySelector('.prose');
  if (tocEl && prose) {
    const headings = prose.querySelectorAll('h2, h3');
    if (headings.length) {
      headings.forEach(function (h, i) {
        if (!h.id) h.id = 'section-' + (i + 1);
        const li = document.createElement('li');
        if (h.tagName === 'H3') li.className = 'toc-h3';
        const a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent;
        li.appendChild(a);
        tocEl.appendChild(li);
      });
    } else {
      const card = tocEl.closest('.widget-card');
      if (card) card.style.display = 'none';
    }
  }
})();
