(function () {
  'use strict';

  const STORAGE_KEY = 'typewriter_color_scheme';

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
  }

  // Apply immediately
  applyTheme(getInitialTheme());

  // Theme toggle buttons
  function bindThemeToggles() {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    });
  }

  // Newsroom blueprint overlay (index dot + inner drawer)
  function initBlueprint() {
    const bp = document.getElementById('newsroom-blueprint');
    if (!bp) return;

    function openBp() {
      bp.hidden = false;
      document.body.classList.add('bp-open');
    }

    function closeBp() {
      bp.hidden = true;
      document.body.classList.remove('bp-open');
    }

    function toggleBp() {
      if (bp.hidden) openBp();
      else closeBp();
    }

    document.querySelectorAll('[data-blueprint-toggle]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleBp();
      });
    });

    document.querySelectorAll('[data-blueprint-close]').forEach((el) => {
      el.addEventListener('click', closeBp);
    });

    bp.addEventListener('click', (e) => {
      if (e.target === bp) closeBp();
    });

    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
      if (e.key === 'Escape' && !bp.hidden) {
        closeBp();
        return;
      }
      if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === 'm' || e.key === 'M' || (e.code === 'Space' && document.body.classList.contains('is-desk-index'))) {
          e.preventDefault();
          toggleBp();
        }
      }
    });
  }

  // Quick search dialog (keyboard shortcut + inline SVG trigger)
  function initSearch() {
    const dlg = document.getElementById('newsroom-search');
    if (!dlg) return;
    const input = dlg.querySelector('input[type="search"]');
    const resultsEl = dlg.querySelector('[data-search-results]');
    const indexData = Array.isArray(window.__NEWSROOM_SEARCH__) ? window.__NEWSROOM_SEARCH__ : [];

    function renderResults(q) {
      if (!resultsEl) return;
      const query = (q || '').trim().toLowerCase();
      const matches = query
        ? indexData.filter((item) =>
            (item.title || '').toLowerCase().includes(query) ||
            (item.category || '').toLowerCase().includes(query) ||
            (item.date || '').toLowerCase().includes(query)
          )
        : indexData.slice(0, 8);

      if (!matches.length) {
        resultsEl.innerHTML = '<p class="search-empty">未检出相符稿件。</p>';
        return;
      }

      resultsEl.innerHTML = matches
        .slice(0, 12)
        .map(
          (m) =>
            `<a class="search-item" href="${m.url}">
              <span class="search-date">${m.date || ''}</span>
              <span class="search-title">${m.title || ''}</span>
              ${m.category ? `<span class="search-cat">${m.category}</span>` : ''}
            </a>`
        )
        .join('');
    }

    function openSearch() {
      dlg.hidden = false;
      renderResults(input ? input.value : '');
      if (input) {
        setTimeout(() => input.focus(), 20);
      }
    }

    function closeSearch() {
      dlg.hidden = true;
    }

    document.querySelectorAll('[data-search-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openSearch();
      });
    });

    document.querySelectorAll('[data-search-close]').forEach((btn) => {
      btn.addEventListener('click', closeSearch);
    });

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) closeSearch();
    });

    if (input) {
      input.addEventListener('input', () => renderResults(input.value));
    }

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dlg.hidden) openSearch();
        else closeSearch();
      } else if (e.key === 'Escape' && !dlg.hidden) {
        closeSearch();
      }
    });
  }

  // Vertical column-line / word-count scroll ruler on post.html
  function initScrollRuler() {
    const ruler = document.getElementById('ms-ruler');
    const article = document.getElementById('ms-article');
    if (!ruler || !article) return;

    const fill = ruler.querySelector('.ms-ruler-fill');
    const readout = ruler.querySelector('.ms-ruler-readout');
    const totalWords = parseInt(article.getAttribute('data-word-count') || '0', 10) || 0;

    function update() {
      const rect = article.getBoundingClientRect();
      const viewH = window.innerHeight || 800;
      const totalScrollable = Math.max(1, article.offsetHeight - viewH * 0.55);
      const passed = Math.max(0, Math.min(totalScrollable, -rect.top + viewH * 0.25));
      const pct = Math.max(0, Math.min(1, passed / totalScrollable));
      if (fill) fill.style.height = (pct * 100).toFixed(1) + '%';
      if (readout) {
        const curWords = Math.round(totalWords * pct);
        readout.textContent = totalWords > 0
          ? `${curWords}/${totalWords}`
          : `${Math.round(pct * 100)}%`;
      }
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindThemeToggles();
    initBlueprint();
    initSearch();
    initScrollRuler();
  });
})();
