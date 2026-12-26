(function () {
  // Theme toggle
  function setTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    if (mode === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    try { localStorage.setItem('theme-mode', mode); } catch (e) {}
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      setTheme(cur === 'dark' ? 'light' : 'dark');
    });
  });

  // Mobile menu
  var drawer = document.getElementById('mobile-drawer');
  document.querySelectorAll('[data-menu-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (drawer) drawer.classList.toggle('open');
    });
  });

  // Search modal
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  var indexData = [];
  try {
    document.querySelectorAll('[data-search-item]').forEach(function (el) {
      indexData.push({
        title: el.getAttribute('data-title') || '',
        url: el.getAttribute('data-url') || '#',
        date: el.getAttribute('data-date') || ''
      });
    });
  } catch (e) {}

  function renderResults(q) {
    if (!results) return;
    var query = (q || '').trim().toLowerCase();
    if (!query) {
      results.innerHTML = '<div class="search-empty">Type to search posts…</div>';
      return;
    }
    var matches = indexData.filter(function (item) {
      return (item.title || '').toLowerCase().indexOf(query) !== -1;
    });
    if (!matches.length) {
      results.innerHTML = '<div class="search-empty">No matching posts found.</div>';
      return;
    }
    results.innerHTML = matches.map(function (m) {
      return '<a class="search-item" href="' + m.url + '">' +
        '<div class="search-item-title">' + (m.title || '') + '</div>' +
        '<div class="search-item-meta">' + (m.date || '') + '</div></a>';
    }).join('');
  }

  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!modal) return;
      modal.classList.add('open');
      if (input) { input.focus(); renderResults(input.value); }
    });
  });
  document.querySelectorAll('[data-search-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (modal) modal.classList.remove('open');
    });
  });
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.remove('open');
    });
  }
  if (input) {
    input.addEventListener('input', function () { renderResults(input.value); });
  }
})();
