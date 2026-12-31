/**
 * tidepool-app.js
 * Discreet global interactions:
 * - Day / Night coastal light toggle (persisted to localStorage)
 * - Tide-chart Blueprint overlay (click bottom pebble OR press & hold Space on index)
 * - Instant local search overlay (icon click or Cmd/Ctrl+K)
 * - Vertical tide-gauge scroll caliper on post.html
 * - Mobile menu & Escape dismissal
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'tidepool-theme';

  function applyTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {}
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
      btn.setAttribute('title', mode === 'dark' ? '切换为日光浅滩' : '切换为月色夜潮');
    });
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    var def = document.documentElement.getAttribute('data-default-theme') || 'light';
    var active = saved || def;
    applyTheme(active);

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-theme-toggle]');
      if (!btn) return;
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(cur);
    });
  }

  function initBlueprint() {
    var overlay = document.getElementById('tide-blueprint');
    if (!overlay) return;

    var toggles = document.querySelectorAll('[data-blueprint-toggle]');
    var closes = overlay.querySelectorAll('[data-blueprint-close]');
    var spaceHeld = false;
    var spaceTimer = null;

    function openBlueprint() {
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('blueprint-open');
      toggles.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    }

    function closeBlueprint() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('blueprint-open');
      toggles.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    }

    toggles.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (overlay.classList.contains('is-open')) {
          closeBlueprint();
        } else {
          openBlueprint();
        }
      });
    });

    closes.forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeBlueprint();
      });
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeBlueprint();
    });

    // Press & hold Space to reveal tide-chart blueprint (when not typing in an input)
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);

      if (e.key === 'Escape') {
        closeBlueprint();
        closeSearch();
        return;
      }

      if (e.code === 'Space' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!spaceHeld) {
          spaceHeld = true;
          spaceTimer = setTimeout(function () {
            openBlueprint();
          }, 180);
          // Only prevent page scroll on index pool world
          if (document.body.classList.contains('page-pool')) {
            e.preventDefault();
          }
        }
      }
    });

    document.addEventListener('keyup', function (e) {
      if (e.code === 'Space' && spaceHeld) {
        spaceHeld = false;
        if (spaceTimer) {
          clearTimeout(spaceTimer);
          spaceTimer = null;
        }
        // Only auto-dismiss on keyup if user held it inside the index pool world
        if (document.body.classList.contains('page-pool')) {
          closeBlueprint();
        }
      }
    });
  }

  function closeSearch() {
    var modal = document.getElementById('tide-search-modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function initSearch() {
    var modal = document.getElementById('tide-search-modal');
    if (!modal) return;
    var input = modal.querySelector('#tide-search-input');
    var results = modal.querySelector('#tide-search-results');
    var triggers = document.querySelectorAll('[data-search-toggle]');
    var closers = modal.querySelectorAll('[data-search-close]');

    function openSearch() {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      if (input) {
        input.value = '';
        renderSearch('');
        setTimeout(function () { input.focus(); }, 40);
      }
    }

    function getIndex() {
      var el = document.getElementById('tide-search-data');
      if (!el) return [];
      try { return JSON.parse(el.textContent || '[]'); } catch (e) { return []; }
    }

    function renderSearch(q) {
      if (!results) return;
      var items = getIndex();
      var kw = (q || '').trim().toLowerCase();
      var matched = kw
        ? items.filter(function (it) {
            return (it.title || '').toLowerCase().indexOf(kw) !== -1 ||
              (it.tags || '').toLowerCase().indexOf(kw) !== -1 ||
              (it.abstract || '').toLowerCase().indexOf(kw) !== -1;
          })
        : items.slice(0, 6);

      if (!matched.length) {
        results.innerHTML = '<div class="tide-search-empty">浅滩里没有找到相符的札记。</div>';
        return;
      }

      results.innerHTML = matched.map(function (it) {
        var safeTitle = escapeHtml(it.title || '');
        var safeDate = escapeHtml(it.date || '');
        var safeUrl = escapeHtml(it.link || '#');
        var safeAbs = escapeHtml((it.abstract || '').slice(0, 68));
        return (
          '<a class="tide-search-item" href="' + safeUrl + '">' +
            '<span class="tide-search-item-title">' + safeTitle + '</span>' +
            '<span class="tide-search-item-meta">' + safeDate + '</span>' +
            (safeAbs ? '<span class="tide-search-item-desc">' + safeAbs + '</span>' : '') +
          '</a>'
        );
      }).join('');
    }

    function escapeHtml(s) {
      return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    triggers.forEach(function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault();
        openSearch();
      });
    });
    closers.forEach(function (c) {
      c.addEventListener('click', closeSearch);
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeSearch();
    });
    if (input) {
      input.addEventListener('input', function () {
        renderSearch(input.value);
      });
    }

    // Active Cmd/Ctrl+K shortcut without visible keyboard badge in header
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (modal.classList.contains('is-open')) {
          closeSearch();
        } else {
          openSearch();
        }
      }
    });
  }

  function initTideGauge() {
    var gauge = document.getElementById('tide-gauge');
    if (!gauge) return;
    var fill = gauge.querySelector('.tide-gauge-fill');
    var label = gauge.querySelector('.tide-gauge-depth');
    var marker = gauge.querySelector('.tide-gauge-marker');

    function update() {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.min(1, Math.max(0, window.scrollY / max));
      if (fill) fill.style.height = (pct * 100).toFixed(1) + '%';
      if (marker) marker.style.top = (pct * 100).toFixed(1) + '%';
      if (label) label.textContent = (pct * 3.6).toFixed(1) + 'm';
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initBlueprint();
    initSearch();
    initTideGauge();
  });
})();
