(function () {
  var root = document.documentElement;

  function toggleDark() {
    var isDark = root.classList.toggle('dark');
    try { localStorage.setItem('theme-mode', isDark ? 'dark' : 'light'); } catch (e) {}
  }
  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    btn.addEventListener('click', toggleDark);
  });

  var menuBtn = document.getElementById('menu-toggle');
  var drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var expanded = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!expanded));
      drawer.hidden = expanded;
    });
  }

  var backTop = document.getElementById('back-top');
  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Client-side search modal (fetches Gridea Pro /api/search.json)
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  var indexCache = null;

  function openSearch() {
    if (!modal) return;
    modal.hidden = false;
    if (input) { input.focus(); input.select(); }
    if (!indexCache) {
      fetch('/api/search.json')
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (data) { indexCache = Array.isArray(data) ? data : []; if (input && input.value.trim()) render(input.value); })
        .catch(function () { indexCache = []; });
    }
  }
  function closeSearch() {
    if (modal) modal.hidden = true;
  }
  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function render(q) {
    if (!results) return;
    var query = (q || '').trim().toLowerCase();
    if (!query) {
      results.innerHTML = '<p class="search-empty">输入关键词开始检索全站文章</p>';
      return;
    }
    var list = indexCache || [];
    var hits = list.filter(function (item) {
      var hay = ((item.title || '') + ' ' + (item.tags || []).join(' ') + ' ' + (item.content || '')).toLowerCase();
      return hay.indexOf(query) !== -1;
    }).slice(0, 12);
    if (!hits.length) {
      results.innerHTML = '<p class="search-empty">未找到与 "' + escapeHtml(q) + '" 相关的文章</p>';
      return;
    }
    results.innerHTML = hits.map(function (item) {
      return '<a class="search-hit" href="' + escapeHtml(item.link) + '">' +
        '<div class="search-hit-title">' + escapeHtml(item.title) + '</div>' +
        '<div class="search-hit-meta">' + escapeHtml(item.date || '') + '</div>' +
        '</a>';
    }).join('');
  }

  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', openSearch);
  });
  document.querySelectorAll('[data-search-close]').forEach(function (el) {
    el.addEventListener('click', closeSearch);
  });
  if (input) {
    input.addEventListener('input', function () { render(input.value); });
  }
  document.addEventListener('keydown', function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      if (modal && modal.hidden) openSearch(); else closeSearch();
    } else if (ev.key === 'Escape' && modal && !modal.hidden) {
      closeSearch();
    }
  });
})();
