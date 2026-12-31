/* 浑天仪 · Orrery — Shared UI Controller (Theme, Manual Overlay, Search, Meridian Gauge) */
(function () {
  'use strict';

  var STORAGE_KEY = 'orrery-color-mode';
  var root = document.documentElement;
  var body = document.body;

  function applyTheme(mode) {
    if (mode === 'dark' || mode === 'light') {
      root.setAttribute('data-theme', mode);
    }
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    var def = body.getAttribute('data-default-mode') || 'light';
    if (!body.classList.contains('orrery-stage-body')) {
      applyTheme(saved || def);
    }
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
      });
    });
  }

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  function initManualOverlay() {
    var overlay = document.getElementById('manual-overlay');
    if (!overlay) return;

    function openManual() {
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
    }
    function closeManual() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
    }
    function toggleManual() {
      if (overlay.classList.contains('is-open')) closeManual();
      else openManual();
    }

    document.querySelectorAll('[data-manual-toggle]').forEach(function (btn) {
      btn.addEventListener('click', toggleManual);
    });
    document.querySelectorAll('[data-manual-close]').forEach(function (btn) {
      btn.addEventListener('click', closeManual);
    });
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) closeManual();
    });

    document.addEventListener('keydown', function (ev) {
      if (isTypingTarget(ev.target)) return;
      if (ev.key === 'Escape') {
        closeManual();
        closeSearch();
        return;
      }
      if (ev.key === 'm' || ev.key === 'M') {
        ev.preventDefault();
        toggleManual();
      } else if (ev.code === 'Space' && body.classList.contains('orrery-stage-body')) {
        ev.preventDefault();
        toggleManual();
      }
    });
  }

  var searchOverlay = null;
  function closeSearch() {
    if (!searchOverlay) return;
    searchOverlay.classList.remove('is-open');
    searchOverlay.setAttribute('aria-hidden', 'true');
  }

  function initSearch() {
    searchOverlay = document.getElementById('search-overlay');
    if (!searchOverlay) return;
    var input = document.getElementById('search-input');
    var results = document.getElementById('search-results');
    var data = (window.ORRERY_SEARCH_INDEX && Array.isArray(window.ORRERY_SEARCH_INDEX))
      ? window.ORRERY_SEARCH_INDEX : [];

    function renderResults(q) {
      if (!results) return;
      var term = (q || '').trim().toLowerCase();
      var matches = term
        ? data.filter(function (p) {
            return (p.title || '').toLowerCase().indexOf(term) !== -1 ||
              (p.excerpt || '').toLowerCase().indexOf(term) !== -1 ||
              (p.category || '').toLowerCase().indexOf(term) !== -1;
          })
        : data.slice(0, 8);
      if (!matches.length) {
        results.innerHTML = '<div class="search-empty">星历中未检索到相关条目。</div>';
        return;
      }
      results.innerHTML = matches.slice(0, 12).map(function (p) {
        return '<a class="search-item" href="' + encodeURI(p.url || '#') + '">' +
          '<span class="search-item-title">' + escapeHtml(p.title || '') + '</span>' +
          '<span class="search-item-date">' + escapeHtml(p.date || '') + '</span>' +
          '</a>';
      }).join('');
    }

    function openSearch() {
      searchOverlay.classList.add('is-open');
      searchOverlay.setAttribute('aria-hidden', 'false');
      renderResults(input ? input.value : '');
      if (input) setTimeout(function () { input.focus(); }, 30);
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    document.querySelectorAll('[data-search-toggle]').forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    searchOverlay.addEventListener('click', function (ev) {
      if (ev.target === searchOverlay) closeSearch();
    });
    if (input) {
      input.addEventListener('input', function () {
        renderResults(input.value);
      });
    }

    document.addEventListener('keydown', function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && (ev.key === 'k' || ev.key === 'K')) {
        ev.preventDefault();
        if (searchOverlay.classList.contains('is-open')) closeSearch();
        else openSearch();
      }
    });
  }

  function initMeridianGauge() {
    var fill = document.getElementById('meridian-gauge-fill');
    var needle = document.getElementById('meridian-gauge-needle');
    var degLabel = document.getElementById('meridian-gauge-deg');
    if (!fill || !needle) return;

    function update() {
      var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var pct = Math.max(0, Math.min(1, window.scrollY / docH));
      var deg = Math.round(pct * 180);
      fill.style.height = (pct * 100).toFixed(1) + '%';
      needle.style.top = (pct * 100).toFixed(1) + '%';
      if (degLabel) degLabel.textContent = deg + '°';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initManualOverlay();
    initSearch();
    initMeridianGauge();
  });
})();
