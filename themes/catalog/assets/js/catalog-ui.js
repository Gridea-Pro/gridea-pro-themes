(function () {
  'use strict';

  var STORAGE_KEY = 'catalog-theme-mode';

  function applyTheme(mode) {
    var m = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', m);
    try {
      localStorage.setItem(STORAGE_KEY, m);
    } catch (e) {}
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', m === 'dark' ? 'true' : 'false');
    });
  }

  function initTheme() {
    var saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    var initial = saved || document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(initial);

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-theme-toggle]');
      if (!btn) return;
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });
  }

  function initBlueprint() {
    var overlay = document.getElementById('catalog-blueprint');
    var toggles = document.querySelectorAll('[data-blueprint-toggle]');
    if (!overlay) return;

    function open() {
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('blueprint-open');
    }
    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('blueprint-open');
    }
    function toggle() {
      if (overlay.classList.contains('is-open')) close();
      else open();
    }

    toggles.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        toggle();
      });
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });

    var closeBtns = overlay.querySelectorAll('[data-blueprint-close]');
    closeBtns.forEach(function (b) {
      b.addEventListener('click', close);
    });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      var inField = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
        var s = overlay.querySelector('.blueprint-search-input');
        if (s) setTimeout(function () { s.focus(); }, 60);
        return;
      }
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
        close();
        return;
      }
      if (!inField && (e.key === 'm' || e.key === 'M' || (e.code === 'Space' && document.body.classList.contains('catalog-desk-page')))) {
        e.preventDefault();
        toggle();
      }
    });

    // Live filter inside blueprint overlay
    var searchInput = overlay.querySelector('.blueprint-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        var q = searchInput.value.trim().toLowerCase();
        var items = overlay.querySelectorAll('[data-filter-item]');
        items.forEach(function (el) {
          var hay = (el.textContent || '').toLowerCase();
          el.style.display = (!q || hay.indexOf(q) !== -1) ? '' : 'none';
        });
      });
    }
  }

  function initFolioRuler() {
    var ruler = document.getElementById('folio-ruler');
    var bar = document.getElementById('folio-ruler-fill');
    var pct = document.getElementById('folio-ruler-pct');
    if (!ruler || !bar) return;

    function update() {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var p = docH > 0 ? Math.max(0, Math.min(1, window.scrollY / docH)) : 1;
      bar.style.height = (p * 100).toFixed(1) + '%';
      if (pct) pct.textContent = Math.round(p * 100) + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initTheme();
      initBlueprint();
      initFolioRuler();
    });
  } else {
    initTheme();
    initBlueprint();
    initFolioRuler();
  }
})();
