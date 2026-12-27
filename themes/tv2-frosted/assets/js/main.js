(function () {
  var root = document.documentElement;
  var STORAGE_KEY = 'tv2-theme-mode';

  function applyTheme(mode) {
    if (mode === 'auto') {
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', mode === 'dark' ? 'dark' : 'light');
    }
  }

  var toggleBtn = document.querySelector('[data-theme-toggle]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    });
  }

  var menuBtn = document.querySelector('[data-menu-toggle]');
  var drawer = document.querySelector('[data-mobile-drawer]');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = !drawer.hasAttribute('hidden');
      if (open) {
        drawer.setAttribute('hidden', '');
        menuBtn.setAttribute('aria-expanded', 'false');
      } else {
        drawer.removeAttribute('hidden');
        menuBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  var bar = document.querySelector('.reading-progress');
  if (bar) {
    window.addEventListener('scroll', function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = pct.toFixed(1) + '%';
    }, { passive: true });
  }

  var tocTarget = document.querySelector('[data-toc-list]');
  var articleBody = document.querySelector('.prose');
  if (tocTarget && articleBody) {
    var headings = articleBody.querySelectorAll('h2, h3');
    if (headings.length >= 2) {
      headings.forEach(function (hd, i) {
        if (!hd.id) hd.id = 'sec-' + (i + 1);
        var li = document.createElement('li');
        if (hd.tagName === 'H3') li.className = 'toc-h3';
        var a = document.createElement('a');
        a.href = '#' + hd.id;
        a.textContent = hd.textContent.trim();
        li.appendChild(a);
        tocTarget.appendChild(li);
      });
    } else {
      var tocBox = tocTarget.closest('.toc-box');
      if (tocBox) tocBox.style.display = 'none';
      var wrap = document.querySelector('.article-wrap.has-toc');
      if (wrap) wrap.classList.remove('has-toc');
    }
  }

  // Search modal (silent Cmd/Ctrl+K and / shortcut listener; zero visible hotkey badge)
  var modal = document.querySelector('[data-search-modal]');
  var input = document.querySelector('[data-search-input]');
  var resultsEl = document.querySelector('[data-search-results]');
  var searchIndex = null;

  function openSearch() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    if (input) { input.focus(); input.select(); }
    if (!searchIndex) {
      fetch('/api/search.json')
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (d) { searchIndex = Array.isArray(d) ? d : (d.posts || []); })
        .catch(function () { searchIndex = []; });
    }
  }
  function closeSearch() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
  }
  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', openSearch);
  });
  document.querySelectorAll('[data-search-close]').forEach(function (btn) {
    btn.addEventListener('click', closeSearch);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal && modal.hasAttribute('hidden')) openSearch(); else closeSearch();
    } else if (e.key === 'Escape' && modal && !modal.hasAttribute('hidden')) {
      closeSearch();
    } else if (e.key === '/' && document.activeElement && !/input|textarea/i.test(document.activeElement.tagName)) {
      if (modal && modal.hasAttribute('hidden')) { e.preventDefault(); openSearch(); }
    }
  });
  if (input && resultsEl) {
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      if (!q) {
        resultsEl.innerHTML = '<p class="search-hint">输入关键词搜索文章标题、标签或正文内容。</p>';
        return;
      }
      var list = (searchIndex || []).filter(function (item) {
        var hay = ((item.title || '') + ' ' + (item.content || '') + ' ' + (item.tags || '')).toLowerCase();
        return hay.indexOf(q) !== -1;
      }).slice(0, 12);
      if (!list.length) {
        resultsEl.innerHTML = '<p class="search-hint">未找到与 "' + q.replace(/</g, '&lt;') + '" 相关的文章。</p>';
        return;
      }
      resultsEl.innerHTML = list.map(function (item) {
        var title = String(item.title || '').replace(/</g, '&lt;');
        var url = String(item.link || item.url || '#');
        var date = String(item.date || item.dateFormat || '').replace(/</g, '&lt;');
        return '<a class="search-result-item" href="' + url + '">' +
          '<div class="search-result-title">' + title + '</div>' +
          (date ? '<div class="search-result-meta">' + date + '</div>' : '') +
          '</a>';
      }).join('');
    });
  }
})();
