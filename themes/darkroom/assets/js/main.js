/**
 * Darkroom (《暗房》) — Interaction Controller
 * Handles light/dark theme toggle, Space/pilot-lamp blueprint overlay,
 * Cmd/Ctrl+K search dialog, exposure scroll rail, and wet-print shimmer.
 * Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
 */
(function () {
  'use strict';

  // 1. Light / Dark theme toggle
  var THEME_KEY = 'darkroom-theme';
  var root = document.documentElement;

  function applyTheme(theme) {
    if (theme === 'light' || theme === 'dark') {
      root.setAttribute('data-theme', theme);
    }
  }

  document.addEventListener('click', function (e) {
    var toggleBtn = e.target.closest('[data-theme-toggle]');
    if (!toggleBtn) return;
    var current = root.getAttribute('data-theme') || 'dark';
    var next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (err) {}
    toggleBtn.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
  });

  // 2. Darkroom Floorplan / Manual Overlay (Pilot lamp click OR press & hold Space)
  var blueprint = document.getElementById('darkroom-blueprint');
  var spaceHeld = false;

  function setBlueprintOpen(open) {
    if (!blueprint) return;
    if (open) {
      if (typeof blueprint.showModal === 'function' && !blueprint.open) {
        blueprint.showModal();
      } else {
        blueprint.setAttribute('open', '');
      }
      document.body.classList.add('blueprint-open');
    } else {
      if (typeof blueprint.close === 'function' && blueprint.open) {
        blueprint.close();
      } else {
        blueprint.removeAttribute('open');
      }
      document.body.classList.remove('blueprint-open');
    }
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-blueprint-toggle]')) {
      e.preventDefault();
      setBlueprintOpen(!(blueprint && blueprint.open));
    } else if (e.target.closest('[data-blueprint-close]')) {
      setBlueprintOpen(false);
    }
  });

  if (blueprint) {
    blueprint.addEventListener('click', function (e) {
      if (e.target === blueprint) setBlueprintOpen(false);
    });
    blueprint.addEventListener('close', function () {
      document.body.classList.remove('blueprint-open');
    });
  }

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' && document.body.classList.contains('is-darkroom-home') && !isTypingTarget(e.target)) {
      var searchDlg = document.getElementById('darkroom-search');
      if (searchDlg && searchDlg.open) return;
      e.preventDefault();
      if (!spaceHeld) {
        spaceHeld = true;
        setBlueprintOpen(true);
      }
    }

    // Cmd/Ctrl+K search shortcut (active silently — zero visible shortcut badges)
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }

    if (e.key === 'Escape') {
      setBlueprintOpen(false);
    }
  });

  document.addEventListener('keyup', function (e) {
    if (e.code === 'Space' && spaceHeld) {
      spaceHeld = false;
      setBlueprintOpen(false);
    }
  });

  // 3. Accessible Search Dialog
  var searchDialog = document.getElementById('darkroom-search');
  var searchInput = document.getElementById('darkroom-search-input');
  var searchResults = document.getElementById('darkroom-search-results');

  function openSearch() {
    if (!searchDialog) return;
    if (typeof searchDialog.showModal === 'function' && !searchDialog.open) {
      searchDialog.showModal();
    } else {
      searchDialog.setAttribute('open', '');
    }
    if (searchInput) {
      setTimeout(function () { searchInput.focus(); }, 30);
    }
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-search-open]')) {
      e.preventDefault();
      openSearch();
    } else if (e.target.closest('[data-search-close]')) {
      if (searchDialog && typeof searchDialog.close === 'function') searchDialog.close();
    }
  });

  if (searchDialog) {
    searchDialog.addEventListener('click', function (e) {
      if (e.target === searchDialog && typeof searchDialog.close === 'function') {
        searchDialog.close();
      }
    });
  }

  if (searchInput && searchResults) {
    var items = Array.prototype.slice.call(searchResults.querySelectorAll('.search-item'));
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      var visible = 0;
      items.forEach(function (item) {
        var text = (item.textContent || '').toLowerCase();
        var match = !q || text.indexOf(q) !== -1;
        item.hidden = !match;
        if (match) visible++;
      });
      var empty = searchResults.querySelector('.search-empty');
      if (empty) empty.hidden = visible > 0;
    });
  }

  // 4. Enlarger exposure-timer scroll rail (post.html)
  var railBar = document.querySelector('[data-exposure-bar]');
  var railLabel = document.querySelector('[data-exposure-label]');
  if (railBar) {
    var updateRail = function () {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      railBar.style.height = pct.toFixed(1) + '%';
      if (railLabel) {
        var secs = Math.round(pct * 0.6);
        railLabel.textContent = 'f/5.6 · ' + (secs < 10 ? '0' : '') + secs + 's';
      }
    };
    window.addEventListener('scroll', updateRail, { passive: true });
    updateRail();
  }

  // 5. Analog darkroom timer live second tick (index.html)
  var timerHand = document.querySelector('[data-timer-hand]');
  var timerReadout = document.querySelector('[data-timer-readout]');
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (timerHand && !prefersReduced) {
    var tick = function () {
      var now = new Date();
      var sec = now.getSeconds();
      var deg = (sec / 60) * 360;
      timerHand.style.transform = 'rotate(' + deg + 'deg)';
      if (timerReadout) {
        var mm = String(now.getMinutes()).padStart(2, '0');
        var ss = String(sec).padStart(2, '0');
        timerReadout.textContent = mm + ':' + ss;
      }
    };
    tick();
    setInterval(tick, 1000);
  }
})();
