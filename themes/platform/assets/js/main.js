(function () {
  'use strict';

  // --- Theme (Day: warm newsprint transit edition / Night: deep tunnel slate) ---
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('platform-theme'); } catch (e) {}
  if (saved === 'light' || saved === 'dark') {
    root.setAttribute('data-theme', saved);
  } else if (!root.hasAttribute('data-theme')) {
    root.setAttribute('data-theme', root.classList.contains('is-home') ? 'dark' : 'light');
  }

  function toggleTheme() {
    var cur = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('platform-theme', next); } catch (e) {}
  }

  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', toggleTheme);
  });

  // --- Station Map Overlay (M / Space / corner signal dot) ---
  var mapOverlay = document.getElementById('station-map-overlay');
  function setMapOpen(open) {
    if (!mapOverlay) return;
    if (open) {
      mapOverlay.hidden = false;
      requestAnimationFrame(function () { mapOverlay.classList.add('is-open'); });
      document.body.classList.add('has-overlay');
    } else {
      mapOverlay.classList.remove('is-open');
      document.body.classList.remove('has-overlay');
      setTimeout(function () {
        if (!mapOverlay.classList.contains('is-open')) mapOverlay.hidden = true;
      }, 220);
    }
  }

  document.querySelectorAll('[data-map-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var isOpen = mapOverlay && mapOverlay.classList.contains('is-open');
      setMapOpen(!isOpen);
    });
  });

  if (mapOverlay) {
    mapOverlay.addEventListener('click', function (e) {
      if (e.target === mapOverlay || e.target.closest('[data-map-close]')) {
        setMapOpen(false);
      }
    });
  }

  // --- Search Overlay (icon button or Cmd/Ctrl+K; zero visible kbd badges) ---
  var searchOverlay = document.getElementById('station-search-overlay');
  var searchInput = document.getElementById('station-search-input');
  var searchResults = document.getElementById('station-search-results');

  function setSearchOpen(open) {
    if (!searchOverlay) return;
    if (open) {
      setMapOpen(false);
      searchOverlay.hidden = false;
      requestAnimationFrame(function () {
        searchOverlay.classList.add('is-open');
        if (searchInput) searchInput.focus();
      });
      document.body.classList.add('has-overlay');
    } else {
      searchOverlay.classList.remove('is-open');
      document.body.classList.remove('has-overlay');
      setTimeout(function () {
        if (!searchOverlay.classList.contains('is-open')) searchOverlay.hidden = true;
      }, 180);
    }
  }

  document.querySelectorAll('[data-search-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () { setSearchOpen(true); });
  });

  if (searchOverlay) {
    searchOverlay.addEventListener('click', function (e) {
      if (e.target === searchOverlay || e.target.closest('[data-search-close]')) {
        setSearchOpen(false);
      }
    });
  }

  function renderSearchResults(query) {
    if (!searchResults) return;
    var index = window.__SEARCH_INDEX__ || [];
    var q = (query || '').trim().toLowerCase();
    var hits = q ? index.filter(function (item) {
      return (item.title || '').toLowerCase().indexOf(q) !== -1 ||
             (item.summary || '').toLowerCase().indexOf(q) !== -1 ||
             (item.category || '').toLowerCase().indexOf(q) !== -1;
    }) : index.slice(0, 6);

    if (!hits.length) {
      searchResults.innerHTML = '<li class="search-empty">未检出匹配班次</li>';
      return;
    }

    searchResults.innerHTML = hits.slice(0, 10).map(function (item, idx) {
      var code = 'L1-' + String(idx + 1).padStart(2, '0');
      var title = String(item.title || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      var date = String(item.date || '');
      var url = String(item.url || '#');
      return '<li><a href="' + url + '" class="search-hit">' +
        '<span class="flap-code">' + code + '</span>' +
        '<span class="hit-title">' + title + '</span>' +
        '<span class="hit-date">' + date + '</span>' +
        '</a></li>';
    }).join('');
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () { renderSearchResults(searchInput.value); });
    renderSearchResults('');
  }

  // --- Global Keyboard Shortcuts ---
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (searchOverlay) {
        e.preventDefault();
        setSearchOpen(!searchOverlay.classList.contains('is-open'));
      }
      return;
    }
    if (e.key === 'Escape') {
      setMapOpen(false);
      setSearchOpen(false);
      return;
    }
    if (!typing && mapOverlay) {
      if (e.key.toLowerCase() === 'm' || e.code === 'Space') {
        e.preventDefault();
        setMapOpen(!mapOverlay.classList.contains('is-open'));
      }
    }
  });

  // --- Slim Track-Distance Reading Progress Bar (post.html) ---
  var progressBar = document.getElementById('track-progress-bar');
  var progressText = document.getElementById('track-progress-km');
  if (progressBar) {
    var updateProgress = function () {
      var doc = document.documentElement;
      var scrollTop = window.scrollY || doc.scrollTop || 0;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.max(0, Math.min(1, scrollTop / max));
      progressBar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      if (progressText) {
        progressText.textContent = (pct * 100).toFixed(0) + '%';
      }
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }
})();
