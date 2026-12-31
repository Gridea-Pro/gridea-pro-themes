/* ============================================================
   kiln-app.js — Discreet Global Chrome & Interactions
   Author: 陈知予 (Chloe)
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'kiln_theme_mode';
  const html = document.documentElement;

  function applyMode(mode) {
    const m = mode === 'light' ? 'light' : 'dark';
    html.setAttribute('data-theme', m);
    try { localStorage.setItem(STORAGE_KEY, m); } catch (_) {}
  }

  // Respect saved preference, else fall back to template default
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      html.setAttribute('data-theme', saved);
    }
  } catch (_) {}

  document.addEventListener('DOMContentLoaded', function () {
    // Theme toggle
    document.querySelectorAll('[data-kiln-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyMode(next);
      });
    });

    // Blueprint overlay toggle
    const blueprint = document.getElementById('kiln-blueprint');
    function setBlueprint(open) {
      if (!blueprint) return;
      blueprint.classList.toggle('is-open', open);
      blueprint.setAttribute('aria-hidden', open ? 'false' : 'true');
    }

    document.querySelectorAll('[data-kiln-blueprint-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        setBlueprint(!blueprint.classList.contains('is-open'));
      });
    });

    if (blueprint) {
      blueprint.addEventListener('click', function (e) {
        if (e.target === blueprint || e.target.closest('[data-kiln-blueprint-close]')) {
          setBlueprint(false);
        }
      });
    }

    // Search overlay
    const searchOverlay = document.getElementById('kiln-search-overlay');
    const searchInput = document.getElementById('kiln-search-input');
    const searchResults = document.getElementById('kiln-search-results');

    function setSearch(open) {
      if (!searchOverlay) return;
      searchOverlay.classList.toggle('is-open', open);
      searchOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open && searchInput) {
        setTimeout(function () { searchInput.focus(); }, 60);
        renderSearch('');
      }
    }

    function renderSearch(q) {
      if (!searchResults) return;
      const index = Array.isArray(window.__KILN_SEARCH_INDEX__) ? window.__KILN_SEARCH_INDEX__ : [];
      const kw = (q || '').trim().toLowerCase();
      const hits = kw
        ? index.filter(function (it) {
            return (it.title || '').toLowerCase().includes(kw) ||
              (it.excerpt || '').toLowerCase().includes(kw) ||
              (it.tags || '').toLowerCase().includes(kw);
          })
        : index.slice(0, 8);

      if (!hits.length) {
        searchResults.innerHTML = '<div style="padding:14px 8px;color:var(--ink-muted);font-size:13.5px;">未寻得相应釉片。</div>';
        return;
      }

      searchResults.innerHTML = hits.map(function (it) {
        const title = String(it.title || '').replace(/[<>&"]/g, function (c) {
          return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
        });
        const date = String(it.date || '');
        const url = String(it.url || '#');
        return '<a class="kiln-search-item" href="' + url + '"><span>' + title + '</span><span class="kiln-search-item-meta">' + date + '</span></a>';
      }).join('');
    }

    document.querySelectorAll('[data-kiln-search-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () { setSearch(true); });
    });

    if (searchOverlay) {
      searchOverlay.addEventListener('click', function (e) {
        if (e.target === searchOverlay || e.target.closest('[data-kiln-search-close]')) {
          setSearch(false);
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () { renderSearch(searchInput.value); });
    }

    // Keyboard shortcuts: Cmd/Ctrl+K (search, zero visible badge), M / Space (blueprint), Escape (close)
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (searchOverlay) {
          e.preventDefault();
          setSearch(!searchOverlay.classList.contains('is-open'));
        }
        return;
      }

      if (e.key === 'Escape') {
        if (searchOverlay && searchOverlay.classList.contains('is-open')) setSearch(false);
        if (blueprint && blueprint.classList.contains('is-open')) setBlueprint(false);
        return;
      }

      if (!typing && blueprint && (e.key.toLowerCase() === 'm' || e.key === ' ')) {
        e.preventDefault();
        setBlueprint(!blueprint.classList.contains('is-open'));
      }
    });

    // Kintsugi golden hairline scroll progress bar (post.html)
    const bar = document.getElementById('kiln-kintsugi-progress');
    if (bar) {
      function updateBar() {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
        bar.style.width = pct.toFixed(2) + '%';
      }
      window.addEventListener('scroll', updateBar, { passive: true });
      updateBar();
    }
  });
})();
