(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('tvs-theme'); } catch (e) {}
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  }

  var toggleBtn = document.getElementById('themeToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('tvs-theme', next); } catch (e) {}
    });
  }

  var mobileBtn = document.getElementById('mobileMenuBtn');
  var drawer = document.getElementById('mobileDrawer');
  if (mobileBtn && drawer) {
    mobileBtn.addEventListener('click', function () {
      drawer.classList.toggle('is-open');
    });
  }

  var searchBtn = document.getElementById('searchToggle');
  var searchOverlay = document.getElementById('searchOverlay');
  var searchClose = document.getElementById('searchClose');
  var searchInput = document.getElementById('searchInput');
  var searchResults = document.getElementById('searchResults');
  var searchIndex = null;

  function openSearch() {
    if (!searchOverlay) return;
    searchOverlay.classList.add('is-open');
    if (searchInput) searchInput.focus();
    if (!searchIndex && window.fetch) {
      fetch('/search.json').then(function (r) { return r.json(); }).then(function (data) {
        searchIndex = Array.isArray(data) ? data : (data.posts || []);
        renderSearch('');
      }).catch(function () { searchIndex = []; });
    }
  }
  function closeSearch() {
    if (searchOverlay) searchOverlay.classList.remove('is-open');
  }
  function renderSearch(q) {
    if (!searchResults) return;
    var term = (q || '').trim().toLowerCase();
    var list = (searchIndex || []).filter(function (item) {
      if (!term) return true;
      var hay = ((item.title || '') + ' ' + (item.abstract || item.excerpt || '') + ' ' + (item.tags || '')).toLowerCase();
      return hay.indexOf(term) !== -1;
    }).slice(0, 12);
    if (!list.length) {
      searchResults.innerHTML = '<div class="empty-state">No matching posts found.</div>';
      return;
    }
    searchResults.innerHTML = list.map(function (item) {
      var title = (item.title || 'Untitled').replace(/[<>]/g, '');
      var url = item.link || item.url || '#';
      var desc = (item.abstract || item.excerpt || '').replace(/[<>]/g, '').slice(0, 110);
      return '<a class="search-item" href="' + url + '"><strong>' + title + '</strong><small>' + desc + '</small></a>';
    }).join('');
  }

  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  if (searchOverlay) {
    searchOverlay.addEventListener('click', function (e) {
      if (e.target === searchOverlay) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      renderSearch(searchInput.value);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSearch();
  });
})();
