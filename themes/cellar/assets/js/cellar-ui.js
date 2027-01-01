/*!
 * Cellar UI — Blueprint Overlay, Search, Light/Dark & Aging Ruler
 * Author: 陈知予 (Chloe)
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var STORAGE_KEY = 'cellar_scheme';

  function applyScheme(scheme) {
    if (scheme !== 'light' && scheme !== 'dark') return;
    root.setAttribute('data-theme', scheme);
    try { localStorage.setItem(STORAGE_KEY, scheme); } catch (e) {}
    var toggles = document.querySelectorAll('[data-theme-toggle]');
    toggles.forEach(function (btn) {
      btn.setAttribute('aria-label', scheme === 'dark' ? '切换为亮色品鉴室' : '切换为暗色酒窖');
    });
  }

  // Initialize theme
  var saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
  if (saved) applyScheme(saved);

  document.addEventListener('click', function (e) {
    var themeBtn = e.target.closest('[data-theme-toggle]');
    if (themeBtn) {
      var cur = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      applyScheme(cur === 'dark' ? 'light' : 'dark');
      return;
    }

    var bpOpen = e.target.closest('[data-blueprint-open]');
    if (bpOpen) {
      toggleBlueprint(true);
      return;
    }

    var bpClose = e.target.closest('[data-blueprint-close]');
    if (bpClose) {
      toggleBlueprint(false);
      return;
    }

    var sOpen = e.target.closest('[data-search-open]');
    if (sOpen) {
      toggleSearch(true);
      return;
    }

    var sClose = e.target.closest('[data-search-close]');
    if (sClose) {
      toggleSearch(false);
      return;
    }
  });

  function toggleBlueprint(force) {
    var el = document.getElementById('cellar-blueprint');
    if (!el) return;
    var open = typeof force === 'boolean' ? force : !el.classList.contains('is-open');
    el.classList.toggle('is-open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  function toggleSearch(force) {
    var el = document.getElementById('cellar-search');
    if (!el) return;
    var open = typeof force === 'boolean' ? force : !el.classList.contains('is-open');
    el.classList.toggle('is-open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      var inp = el.querySelector('input');
      if (inp) setTimeout(function () { inp.focus(); }, 60);
    }
  }

  function isEditable(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleSearch();
      return;
    }
    if (e.key === 'Escape') {
      toggleBlueprint(false);
      toggleSearch(false);
      return;
    }
    if (isEditable(document.activeElement)) return;
    if (e.key === 'm' || e.key === 'M' || (e.code === 'Space' && document.body.classList.contains('is-vault-home'))) {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // Live filter for blog search input
  var searchInput = document.getElementById('cellar-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      var items = document.querySelectorAll('#cellar-search-results .search-item');
      items.forEach(function (item) {
        var txt = (item.getAttribute('data-search') || item.textContent || '').toLowerCase();
        item.style.display = !q || txt.indexOf(q) !== -1 ? '' : 'none';
      });
    });
  }

  // Vertical aging-time / vintage scroll ruler on post.html
  var rulerFill = document.getElementById('aging-ruler-fill');
  var rulerYear = document.getElementById('aging-ruler-readout');
  if (rulerFill) {
    var updateRuler = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 1;
      rulerFill.style.height = (pct * 100).toFixed(1) + '%';
      if (rulerYear) {
        var months = Math.round(pct * 24);
        rulerYear.textContent = String(months).padStart(2, '0') + 'M';
      }
    };
    window.addEventListener('scroll', updateRuler, { passive: true });
    updateRuler();
  }
})();
