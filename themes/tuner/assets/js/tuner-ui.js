(function () {
  'use strict';

  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('tuner-theme'); } catch (e) {}
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('tuner-theme', next); } catch (e) {}
  }

  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', toggleTheme);
  });

  // Blueprint patch-bay overlay (pilot lamp / M / Space)
  var blueprint = document.getElementById('tuner-blueprint');
  var lampBtn = document.getElementById('tuner-pilot-lamp');

  function toggleBlueprint(force) {
    if (!blueprint) return;
    var open = typeof force === 'boolean' ? force : !blueprint.classList.contains('is-open');
    blueprint.classList.toggle('is-open', open);
    blueprint.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (lampBtn) lampBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (lampBtn) {
    lampBtn.addEventListener('click', function () { toggleBlueprint(); });
  }
  document.querySelectorAll('[data-blueprint-open]').forEach(function (btn) {
    btn.addEventListener('click', function () { toggleBlueprint(true); });
  });
  document.querySelectorAll('[data-blueprint-close]').forEach(function (btn) {
    btn.addEventListener('click', function () { toggleBlueprint(false); });
  });
  if (blueprint) {
    blueprint.addEventListener('click', function (e) {
      if (e.target === blueprint) toggleBlueprint(false);
    });
  }

  // Search overlay (Cmd/Ctrl+K silent listener, NO visible badge)
  var searchOverlay = document.getElementById('tuner-search');
  var searchInput = document.getElementById('tuner-search-input');
  var searchResults = document.getElementById('tuner-search-results');

  function toggleSearch(force) {
    if (!searchOverlay) return;
    var open = typeof force === 'boolean' ? force : !searchOverlay.classList.contains('is-open');
    searchOverlay.classList.toggle('is-open', open);
    searchOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open && searchInput) {
      setTimeout(function () { searchInput.focus(); }, 40);
    }
  }

  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', function () { toggleSearch(true); });
  });
  document.querySelectorAll('[data-search-close]').forEach(function (btn) {
    btn.addEventListener('click', function () { toggleSearch(false); });
  });
  if (searchOverlay) {
    searchOverlay.addEventListener('click', function (e) {
      if (e.target === searchOverlay) toggleSearch(false);
    });
  }

  // Client-side instant filter over blog cue-sheet items or embedded search index
  if (searchInput && searchResults) {
    var indexItems = [];
    try {
      var idxNode = document.getElementById('tuner-search-data');
      if (idxNode && idxNode.textContent) {
        indexItems = JSON.parse(idxNode.textContent) || [];
      }
    } catch (e) {}

    function renderSearch(q) {
      var kw = (q || '').trim().toLowerCase();
      var hits = indexItems.filter(function (it) {
        if (!kw) return true;
        return (it.title || '').toLowerCase().indexOf(kw) !== -1 ||
               (it.summary || '').toLowerCase().indexOf(kw) !== -1;
      }).slice(0, 10);
      if (!hits.length) {
        searchResults.innerHTML = '<li class="search-empty">未检索到匹配的频点节目</li>';
        return;
      }
      searchResults.innerHTML = hits.map(function (it) {
        var t = String(it.title || '').replace(/</g, '&lt;');
        var d = String(it.date || '').replace(/</g, '&lt;');
        return '<li><a href="' + it.link + '"><span class="sr-date">' + d + '</span><span class="sr-title">' + t + '</span></a></li>';
      }).join('');
    }
    searchInput.addEventListener('input', function () { renderSearch(searchInput.value); });
    renderSearch('');
  }

  // Post vertical dB / timecode scroll ruler
  var rulerIndicator = document.getElementById('db-ruler-cursor');
  var rulerTimecode = document.getElementById('db-ruler-tc');
  var articleBody = document.getElementById('post-article');
  if (rulerIndicator && articleBody) {
    function updateRuler() {
      var rect = articleBody.getBoundingClientRect();
      var scrollable = Math.max(1, articleBody.offsetHeight - window.innerHeight * 0.65);
      var scrolled = Math.max(0, Math.min(scrollable, -rect.top + window.innerHeight * 0.25));
      var pct = scrolled / scrollable;
      rulerIndicator.style.top = (pct * 100).toFixed(2) + '%';
      if (rulerTimecode) {
        var totalSec = Math.round(pct * 240);
        var mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
        var ss = String(totalSec % 60).padStart(2, '0');
        var db = (-20 + pct * 20).toFixed(0);
        rulerTimecode.textContent = mm + ':' + ss + ' · ' + (db > 0 ? '+' : '') + db + 'dB';
      }
    }
    window.addEventListener('scroll', updateRuler, { passive: true });
    updateRuler();
  }

  // Global keyboard shortcuts (silent, no visible <kbd> badges in chrome)
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    var inInput = tag === 'input' || tag === 'textarea' || tag === 'select';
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
    if (inInput) return;
    if (blueprint && (e.key === 'm' || e.key === 'M' || e.key === ' ')) {
      if (e.key === ' ') e.preventDefault();
      toggleBlueprint();
    }
  });
})();
