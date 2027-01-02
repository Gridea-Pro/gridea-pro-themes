(function () {
  var root = document.documentElement;
  var THEME_KEY = 'hn-theme';

  // 1. Light / Dark theme toggle
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  }

  var themeBtn = document.getElementById('hn-theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  // 2. Mobile drawer toggle
  var menuBtn = document.getElementById('hn-menu-toggle');
  var mobileNav = document.getElementById('hn-mobile-nav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // 3. Static Search Dialog (Cmd/Ctrl+K shortcut stays accessible; zero visible badge)
  var searchDialog = document.getElementById('hn-search-dialog');
  var searchBtn = document.getElementById('hn-search-toggle');
  var searchClose = document.getElementById('hn-search-close');
  var searchInput = document.getElementById('hn-search-input');
  var searchResults = document.getElementById('hn-search-results');
  var searchIndex = null;

  function openSearch() {
    if (!searchDialog || typeof searchDialog.showModal !== 'function') return;
    if (!searchDialog.open) searchDialog.showModal();
    if (searchInput) searchInput.focus();
    if (!searchIndex) {
      fetch('/search-index.json')
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (data) {
          searchIndex = Array.isArray(data) ? data : (data.posts || []);
          renderSearch(searchInput ? searchInput.value : '');
        })
        .catch(function () {
          searchIndex = [];
          if (searchResults) searchResults.textContent = '未检测到静态索引文件 /search-index.json。';
        });
    }
  }

  function renderSearch(query) {
    if (!searchResults || !searchIndex) return;
    var q = (query || '').trim().toLowerCase();
    if (!q) {
      searchResults.textContent = '输入关键词搜索标题、分类、标签或摘要。';
      return;
    }
    var hits = searchIndex.filter(function (item) {
      var hay = ((item.title || '') + ' ' + (item.category || '') + ' ' + (item.excerpt || '') + ' ' + ((item.tags || []).join(' '))).toLowerCase();
      return hay.indexOf(q) !== -1;
    }).slice(0, 12);

    if (!hits.length) {
      searchResults.textContent = '没有找到与「' + query + '」相关的文章。';
      return;
    }
    searchResults.innerHTML = '';
    hits.forEach(function (item) {
      var a = document.createElement('a');
      a.className = 'hn-search-item';
      a.href = item.url || item.link || '#';
      var title = document.createElement('strong');
      title.textContent = item.title || '';
      var meta = document.createElement('span');
      meta.textContent = (item.date || '') + (item.category ? ' · ' + item.category : '');
      a.appendChild(title);
      a.appendChild(meta);
      searchResults.appendChild(a);
    });
  }

  if (searchBtn) searchBtn.addEventListener('click', openSearch);
  if (searchClose && searchDialog) searchClose.addEventListener('click', function () { searchDialog.close(); });
  if (searchDialog) {
    searchDialog.addEventListener('click', function (e) {
      if (e.target === searchDialog) searchDialog.close();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', function () { renderSearch(searchInput.value); });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  // 4. Static TOC Builder for Long Articles & Series
  var prose = document.getElementById('hn-prose');
  var tocDesktop = document.getElementById('hn-toc-desktop-list');
  var tocMobile = document.getElementById('hn-toc-mobile-list');
  if (prose && (tocDesktop || tocMobile)) {
    var headings = prose.querySelectorAll('h2, h3');
    if (headings.length >= 2) {
      headings.forEach(function (h, i) {
        if (!h.id) h.id = 'sec-' + (i + 1);
        var cls = h.tagName === 'H3' ? 'is-sub' : '';
        [tocDesktop, tocMobile].forEach(function (list) {
          if (!list) return;
          var li = document.createElement('li');
          if (cls) li.className = cls;
          var a = document.createElement('a');
          a.href = '#' + h.id;
          a.textContent = h.textContent.trim();
          li.appendChild(a);
          list.appendChild(li);
        });
      });
    } else {
      var wrapD = document.getElementById('hn-toc-desktop');
      var wrapM = document.getElementById('hn-toc-mobile');
      if (wrapD) wrapD.style.display = 'none';
      if (wrapM) wrapM.style.display = 'none';
    }
  }

  // 5. Auto rel="noopener noreferrer" for external links
  var host = window.location.host;
  document.querySelectorAll('a[href^="http"]').forEach(function (a) {
    try {
      var u = new URL(a.href);
      if (u.host && u.host !== host && !a.getAttribute('rel')) {
        a.setAttribute('rel', 'noopener noreferrer');
      }
    } catch (e) {}
  });
})();
