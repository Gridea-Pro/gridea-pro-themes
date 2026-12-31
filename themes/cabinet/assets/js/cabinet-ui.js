/* ==========================================================================
   Cabinet (《珍奇柜》) — Global UI, Blueprint Overlay, Search & Theme Sync
   Author: 陈知予 (Chloe) · Zero External CDN
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var STORAGE_KEY = 'cabinet-theme';

  /* ------------------------------------------------------------------------
     1. Light / Dark Study Mode Toggle (Persists & Syncs Comments)
     ------------------------------------------------------------------------ */
  function applyTheme(mode) {
    var m = mode === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', m);
    try {
      localStorage.setItem(STORAGE_KEY, m);
    } catch (e) {}
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (b) {
      b.setAttribute('aria-pressed', m === 'dark' ? 'true' : 'false');
      b.setAttribute('title', m === 'dark' ? '切换为昼光羊皮纸模式' : '切换为夜灯暗胡桃模式');
    });
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    var defaultMode = root.getAttribute('data-default-theme') || 'light';
    applyTheme(saved || defaultMode);

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Cabinet Blueprint Inventory Overlay (Corner Brass Tag / M / Space)
     ------------------------------------------------------------------------ */
  var blueprintEl = document.getElementById('cabinet-blueprint');
  function toggleBlueprint(force) {
    if (!blueprintEl) return;
    var isOpen = blueprintEl.classList.contains('is-open');
    var next = typeof force === 'boolean' ? force : !isOpen;
    blueprintEl.classList.toggle('is-open', next);
    blueprintEl.setAttribute('aria-hidden', next ? 'false' : 'true');
  }

  /* ------------------------------------------------------------------------
     3. Search Drawer Overlay (Inline Icon + Cmd/Ctrl+K Listener, No Badge)
     ------------------------------------------------------------------------ */
  var searchEl = document.getElementById('cabinet-search');
  var searchInput = document.getElementById('cabinet-search-input');
  var searchResults = document.getElementById('cabinet-search-results');

  function getSearchIndex() {
    var el = document.getElementById('cabinet-search-data');
    if (!el) return [];
    try {
      return JSON.parse(el.textContent || '[]');
    } catch (e) {
      return [];
    }
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    var items = getSearchIndex();
    var q = (query || '').trim().toLowerCase();
    var matches = q
      ? items.filter(function (it) {
          return (
            (it.title && it.title.toLowerCase().indexOf(q) !== -1) ||
            (it.summary && it.summary.toLowerCase().indexOf(q) !== -1) ||
            (it.tags && it.tags.toLowerCase().indexOf(q) !== -1)
          );
        })
      : items.slice(0, 8);

    searchResults.innerHTML = '';
    if (matches.length === 0) {
      var empty = document.createElement('li');
      empty.className = 'search-empty';
      empty.textContent = '抽屉中未查得与 “' + query + '” 匹配的标本。';
      searchResults.appendChild(empty);
      return;
    }

    matches.forEach(function (m, idx) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = m.href || (window.CABINET_BLOG_URL || '/post/');
      a.className = 'search-item';

      var code = document.createElement('span');
      code.className = 'search-item-code';
      code.textContent = 'NO.' + String(idx + 1).padStart(2, '0');

      var title = document.createElement('span');
      title.className = 'search-item-title';
      title.textContent = m.title || '未命名标本';

      var date = document.createElement('span');
      date.className = 'search-item-date';
      date.textContent = m.date || '';

      a.appendChild(code);
      a.appendChild(title);
      a.appendChild(date);
      li.appendChild(a);
      searchResults.appendChild(li);
    });
  }

  function toggleSearch(force) {
    if (!searchEl) return;
    var isOpen = searchEl.classList.contains('is-open');
    var next = typeof force === 'boolean' ? force : !isOpen;
    searchEl.classList.toggle('is-open', next);
    searchEl.setAttribute('aria-hidden', next ? 'false' : 'true');
    if (next) {
      renderSearchResults(searchInput ? searchInput.value : '');
      setTimeout(function () {
        if (searchInput) searchInput.focus();
      }, 40);
    }
  }

  function initOverlays() {
    document.querySelectorAll('[data-blueprint-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleBlueprint();
      });
    });
    document.querySelectorAll('[data-blueprint-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleBlueprint(false);
      });
    });

    document.querySelectorAll('[data-search-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleSearch(true);
      });
    });
    document.querySelectorAll('[data-search-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleSearch(false);
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderSearchResults(searchInput.value);
      });
    }

    if (blueprintEl) {
      blueprintEl.addEventListener('click', function (e) {
        if (e.target === blueprintEl) toggleBlueprint(false);
      });
    }
    if (searchEl) {
      searchEl.addEventListener('click', function (e) {
        if (e.target === searchEl) toggleSearch(false);
      });
    }

    // Keyboard shortcuts: Cmd/Ctrl+K (search), M / Space (blueprint), Escape (close)
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      var isTyping = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleBlueprint(false);
        toggleSearch();
        return;
      }
      if (e.key === 'Escape') {
        toggleBlueprint(false);
        toggleSearch(false);
        return;
      }
      if (!isTyping && (e.key.toLowerCase() === 'm' || e.code === 'Space')) {
        if (e.code === 'Space' && e.target && (tag === 'a' || tag === 'button')) return;
        e.preventDefault();
        toggleSearch(false);
        toggleBlueprint();
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Slim Brass Ruler Scroll Progress Gauge (post.html)
     ------------------------------------------------------------------------ */
  function initBrassRuler() {
    var fill = document.getElementById('brass-ruler-fill');
    if (!fill) return;
    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      fill.style.width = pct.toFixed(2) + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  initTheme();
  initOverlays();
  initBrassRuler();
})();
