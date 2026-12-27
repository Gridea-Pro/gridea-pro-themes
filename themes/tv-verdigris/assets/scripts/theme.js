(function () {
  var STORAGE_KEY = 'tv-verdigris-color-mode';
  var root = document.documentElement;

  function applyTheme(mode) {
    root.setAttribute('data-theme', mode === 'dark' ? 'dark' : 'light');
  }

  var toggleBtn = document.getElementById('themeToggleBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    });
  }

  var menuBtn = document.getElementById('mobileMenuBtn');
  var drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var searchBtn = document.getElementById('searchOpenBtn');
  var backdrop = document.getElementById('searchModal');
  var input = document.getElementById('searchInput');
  var results = document.getElementById('searchResults');
  var indexData = null;

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    var raw = document.getElementById('searchDataScript');
    if (raw) {
      try {
        indexData = JSON.parse(raw.textContent || '[]');
        return Promise.resolve(indexData);
      } catch (e) {}
    }
    return Promise.resolve([]);
  }

  function renderResults(q) {
    if (!results) return;
    loadIndex().then(function (items) {
      var term = (q || '').trim().toLowerCase();
      var filtered = !term ? items.slice(0, 8) : items.filter(function (item) {
        return (item.title || '').toLowerCase().indexOf(term) !== -1 ||
               (item.excerpt || '').toLowerCase().indexOf(term) !== -1;
      }).slice(0, 12);
      if (!filtered.length) {
        results.innerHTML = '<div class="search-empty">未找到匹配内容</div>';
        return;
      }
      results.innerHTML = filtered.map(function (item) {
        var t = (item.title || '').replace(/</g, '&lt;');
        var d = (item.date || '').replace(/</g, '&lt;');
        var u = (item.link || '#').replace(/"/g, '&quot;');
        return '<a class="search-result-item" href="' + u + '">' +
          '<div class="search-result-title">' + t + '</div>' +
          '<div class="search-result-meta">' + d + '</div></a>';
      }).join('');
    });
  }

  function openSearch() {
    if (!backdrop) return;
    backdrop.classList.add('is-open');
    renderResults(input ? input.value : '');
    if (input) setTimeout(function () { input.focus(); }, 30);
  }

  function closeSearch() {
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
  }

  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  if (backdrop) {
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeSearch();
    });
  }
  if (input) {
    input.addEventListener('input', function () { renderResults(input.value); });
  }

  // Silent keyboard shortcuts (no visible keycap badges in UI)
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop && backdrop.classList.contains('is-open')) closeSearch();
      else openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
    } else if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((document.activeElement || {}).tagName)) {
      e.preventDefault();
      openSearch();
    }
  });

  // Memos activity heatmap
  var hm = document.getElementById('heatmapRoot');
  if (hm) {
    var counts = {};
    document.querySelectorAll('.memo-card[data-created]').forEach(function (el) {
      var d = (el.getAttribute('data-created') || '').slice(0, 10);
      if (d) counts[d] = (counts[d] || 0) + 1;
    });
    var today = new Date();
    var cells = [];
    for (var i = 181; i >= 0; i--) {
      var dt = new Date(today.getTime() - i * 86400000);
      var key = dt.toISOString().slice(0, 10);
      var c = counts[key] || 0;
      var lv = c === 0 ? 0 : (c === 1 ? 1 : (c === 2 ? 2 : (c <= 4 ? 3 : 4)));
      cells.push('<span class="heatmap-cell" data-level="' + lv + '" title="' + key + ': ' + c + '"></span>');
    }
    hm.innerHTML = '<div class="heatmap-grid">' + cells.join('') + '</div>';
  }

  // Fallback init if head script did not run
  if (!root.getAttribute('data-theme')) {
    applyTheme('light');
  }
})();
