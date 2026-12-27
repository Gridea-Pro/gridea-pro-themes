(function () {
  var root = document.documentElement;
  var storageKey = 'gridea-theme-mode';

  function getPreferred() {
    try {
      var saved = localStorage.getItem(storageKey);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    var def = root.getAttribute('data-default-theme');
    if (def === 'dark' || def === 'light') return def;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(mode) {
    root.setAttribute('data-theme', mode);
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
      btns[i].setAttribute('title', mode === 'dark' ? '切换为浅色模式' : '切换为深色模式');
      var label = btns[i].querySelector('[data-theme-label]');
      if (label) label.textContent = mode === 'dark' ? '浅色' : '深色';
    }
  }

  applyTheme(getPreferred());

  document.addEventListener('click', function (e) {
    var toggle = e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
    if (toggle) {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(storageKey, next); } catch (err) {}
      return;
    }

    var menuBtn = e.target.closest ? e.target.closest('[data-menu-toggle]') : null;
    if (menuBtn) {
      var nav = document.querySelector('[data-mobile-nav]');
      if (nav) {
        var open = nav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      return;
    }

    var searchOpen = e.target.closest ? e.target.closest('[data-search-open]') : null;
    if (searchOpen) {
      e.preventDefault();
      openSearch();
      return;
    }

    var searchClose = e.target.closest ? e.target.closest('[data-search-close]') : null;
    if (searchClose) {
      closeSearch();
      return;
    }

    var topBtn = e.target.closest ? e.target.closest('[data-back-to-top]') : null;
    if (topBtn) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // Reading progress bar
  var progressBar = document.querySelector('[data-reading-progress]');
  var article = document.querySelector('[data-article-body]');
  if (progressBar && article) {
    function updateProgress() {
      var rect = article.getBoundingClientRect();
      var total = rect.height - window.innerHeight * 0.6;
      if (total <= 0) {
        progressBar.style.width = '100%';
        return;
      }
      var passed = -rect.top + window.innerHeight * 0.2;
      var pct = Math.max(0, Math.min(100, (passed / total) * 100));
      progressBar.style.width = pct.toFixed(1) + '%';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  // Client-side search modal using /api/search.json
  var searchModal = document.querySelector('[data-search-modal]');
  var searchInput = document.querySelector('[data-search-input]');
  var searchResults = document.querySelector('[data-search-results]');
  var searchIndex = null;
  var searchLoading = false;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderResults(query) {
    if (!searchResults) return;
    var q = (query || '').trim().toLowerCase();
    if (!q) {
      searchResults.innerHTML = '<p class="search-hint">输入关键词搜索文章标题、标签或正文内容。</p>';
      return;
    }
    if (!searchIndex) {
      searchResults.innerHTML = '<p class="search-hint">正在载入索引…</p>';
      return;
    }
    var matches = searchIndex.filter(function (item) {
      var title = (item.title || '').toLowerCase();
      var content = (item.content || '').toLowerCase();
      var tags = (item.tags || []).join(' ').toLowerCase();
      return title.indexOf(q) !== -1 || content.indexOf(q) !== -1 || tags.indexOf(q) !== -1;
    }).slice(0, 12);

    if (matches.length === 0) {
      searchResults.innerHTML = '<p class="search-hint">没有找到与「' + escapeHtml(query) + '」相关的文章。</p>';
      return;
    }
    var html = matches.map(function (item) {
      var excerpt = (item.content || '').replace(/\s+/g, ' ').trim();
      var idx = excerpt.toLowerCase().indexOf(q);
      if (idx > 36) excerpt = '…' + excerpt.slice(idx - 28, idx + 84) + '…';
      else excerpt = excerpt.slice(0, 108) + (excerpt.length > 108 ? '…' : '');
      return '<a class="search-result-item" href="' + escapeHtml(item.link) + '">' +
        '<div class="search-result-title">' + escapeHtml(item.title) + '</div>' +
        '<div class="search-result-meta">' + escapeHtml(item.date || '') + '</div>' +
        '<div class="search-result-excerpt">' + escapeHtml(excerpt) + '</div>' +
        '</a>';
    }).join('');
    searchResults.innerHTML = html;
  }

  function loadIndex() {
    if (searchIndex || searchLoading) return;
    searchLoading = true;
    fetch('/api/search.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (data) {
        searchIndex = Array.isArray(data) ? data : [];
        searchLoading = false;
        if (searchInput) renderResults(searchInput.value);
      })
      .catch(function () {
        searchIndex = [];
        searchLoading = false;
        if (searchResults) searchResults.innerHTML = '<p class="search-hint">搜索索引暂不可用。</p>';
      });
  }

  function openSearch() {
    if (!searchModal) return;
    searchModal.hidden = false;
    searchModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    loadIndex();
    setTimeout(function () { if (searchInput) searchInput.focus(); }, 30);
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove('is-open');
    searchModal.hidden = true;
    document.body.style.overflow = '';
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      renderResults(searchInput.value);
    });
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (searchModal) {
        e.preventDefault();
        if (searchModal.hidden) openSearch();
        else closeSearch();
      }
    } else if (e.key === 'Escape' && searchModal && !searchModal.hidden) {
      closeSearch();
    }
  });
})();
