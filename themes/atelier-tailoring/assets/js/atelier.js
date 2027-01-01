(function () {
  'use strict';

  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('atelier-theme'); } catch (e) {}
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('atelier-theme', next); } catch (e) {}
  }

  function getBlueprint() { return document.getElementById('atelier-blueprint'); }
  function getSearch() { return document.getElementById('atelier-search'); }

  function toggleBlueprint(force) {
    var bp = getBlueprint();
    if (!bp) return;
    var open = typeof force === 'boolean' ? force : !bp.classList.contains('is-open');
    bp.classList.toggle('is-open', open);
    bp.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  function toggleSearch(force) {
    var sm = getSearch();
    if (!sm) return;
    var open = typeof force === 'boolean' ? force : !sm.classList.contains('is-open');
    sm.classList.toggle('is-open', open);
    sm.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      var input = sm.querySelector('input[type="search"]');
      if (input) setTimeout(function () { input.focus(); }, 60);
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-atelier-theme]')) {
      toggleTheme();
    } else if (t.closest('[data-atelier-blueprint]')) {
      toggleBlueprint();
    } else if (t.closest('[data-atelier-blueprint-close]')) {
      toggleBlueprint(false);
    } else if (t.closest('[data-atelier-search]')) {
      toggleSearch(true);
    } else if (t.closest('[data-atelier-search-close]')) {
      toggleSearch(false);
    } else {
      var bp = getBlueprint();
      if (bp && t === bp) toggleBlueprint(false);
      var sm = getSearch();
      if (sm && t === sm) toggleSearch(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleSearch(true);
      return;
    }
    if (e.key === 'Escape') {
      toggleBlueprint(false);
      toggleSearch(false);
      return;
    }
    if (typing) return;
    if (e.key.toLowerCase() === 'm' || e.key === ' ') {
      if (getBlueprint()) {
        e.preventDefault();
        toggleBlueprint();
      }
    }
  });

  // Live client-side search filter inside search drawer
  var searchInput = document.getElementById('atelier-search-input');
  var searchList = document.getElementById('atelier-search-results');
  if (searchInput && searchList) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      var rows = searchList.querySelectorAll('.search-row');
      rows.forEach(function (row) {
        var text = (row.getAttribute('data-search') || '').toLowerCase();
        row.style.display = (!q || text.indexOf(q) !== -1) ? '' : 'none';
      });
    });
  }

  // Vertical seam / cm measuring tape scroll ruler on post.html
  var tapeMarker = document.getElementById('atelier-tape-marker');
  var tapeValue = document.getElementById('atelier-tape-cm');
  if (tapeMarker) {
    function updateTape() {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var pct = Math.min(1, Math.max(0, window.scrollY / max));
      tapeMarker.style.top = (pct * 100).toFixed(2) + '%';
      if (tapeValue) {
        tapeValue.textContent = Math.round(pct * 150) + ' cm';
      }
    }
    window.addEventListener('scroll', updateTape, { passive: true });
    window.addEventListener('resize', updateTape);
    updateTape();
  }
})();
