(function () {
  var root = document.documentElement;
  var THEME_KEY = 'gridea-theme-mode';

  function applyTheme(mode) {
    if (mode === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.setAttribute('data-theme', 'light');
    }
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
      btn.setAttribute('title', mode === 'dark' ? '切换到浅色模式' : '切换到深色模式');
      btn.setAttribute('aria-label', mode === 'dark' ? '切换到浅色模式' : '切换到深色模式');
    });
  }

  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));

  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  });

  // Mobile menu drawer
  var drawer = document.getElementById('mobile-drawer');
  function openDrawer() {
    if (!drawer) return;
    drawer.hidden = false;
    document.body.classList.add('no-scroll');
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.hidden = true;
    document.body.classList.remove('no-scroll');
  }
  document.querySelectorAll('[data-menu-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (drawer && drawer.hidden) openDrawer(); else closeDrawer();
    });
  });
  document.querySelectorAll('[data-menu-close]').forEach(function (el) {
    el.addEventListener('click', closeDrawer);
  });

  // Search modal (keyboard shortcut active, no visible keycap badge)
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  var indexData = [];
  var rawIdx = document.getElementById('site-search-index');
  if (rawIdx) {
    try { indexData = JSON.parse(rawIdx.textContent || '[]'); } catch (e) { indexData = []; }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderResults(q) {
    if (!results) return;
    var query = (q || '').trim().toLowerCase();
    if (!query) {
      results.innerHTML = '<li class="search-empty">输入关键词以检索已发布文章</li>';
      return;
    }
    var hits = indexData.filter(function (item) {
      return (item.title || '').toLowerCase().indexOf(query) !== -1 ||
             (item.desc || '').toLowerCase().indexOf(query) !== -1;
    }).slice(0, 12);
    if (!hits.length) {
      results.innerHTML = '<li class="search-empty">未找到匹配「' + escapeHtml(q) + '」的文章</li>';
      return;
    }
    results.innerHTML = hits.map(function (item) {
      return '<li><a class="search-hit" href="' + escapeHtml(item.link) + '">' +
        '<span class="hit-title">' + escapeHtml(item.title) + '</span>' +
        '<span class="hit-meta">' + escapeHtml(item.date || '') + '</span>' +
        (item.desc ? '<span class="hit-desc">' + escapeHtml(item.desc) + '</span>' : '') +
        '</a></li>';
    }).join('');
  }

  function openSearch(prefill) {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    if (input) {
      if (typeof prefill === 'string') input.value = prefill;
      setTimeout(function () { input.focus(); }, 20);
      renderResults(input.value);
    }
  }
  function closeSearch() {
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', function () { openSearch(); });
  });
  document.querySelectorAll('[data-search-close]').forEach(function (el) {
    el.addEventListener('click', closeSearch);
  });
  document.querySelectorAll('[data-search-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var field = form.querySelector('input');
      openSearch(field ? field.value : '');
    });
  });
  if (input) {
    input.addEventListener('input', function () { renderResults(input.value); });
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal && modal.hidden) openSearch(); else closeSearch();
    } else if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
      closeDrawer();
    }
  });

  // Reading progress bar
  var bar = document.getElementById('reading-progress');
  if (bar) {
    window.addEventListener('scroll', function () {
      var doc = document.documentElement;
      var total = doc.scrollHeight - doc.clientHeight;
      var pct = total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0;
      bar.style.width = pct.toFixed(1) + '%';
    }, { passive: true });
  }

  // Back to top
  var topBtn = document.getElementById('back-to-top');
  if (topBtn) {
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
