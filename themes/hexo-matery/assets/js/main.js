(function() {
  var root = document.documentElement;
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function() {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  var menuBtn = document.getElementById('menu-toggle');
  var drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function() {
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

  var overlay = document.getElementById('search-overlay');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  var closeBtn = document.getElementById('search-close');
  var dataEl = document.getElementById('search-index-data');
  var index = [];
  if (dataEl) {
    try { index = JSON.parse(dataEl.textContent || '[]'); } catch (e) { index = []; }
  }

  function openSearch() {
    if (!overlay) return;
    overlay.removeAttribute('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    if (input) { input.focus(); renderSearch(input.value); }
  }
  function closeSearch() {
    if (!overlay) return;
    overlay.setAttribute('hidden', '');
    overlay.setAttribute('aria-hidden', 'true');
  }
  function renderSearch(q) {
    if (!results) return;
    var term = (q || '').trim().toLowerCase();
    if (!term) {
      results.innerHTML = '<p class="search-empty">输入关键词以检索当前站点内容。</p>';
      return;
    }
    var hits = index.filter(function(item) {
      return (item.title || '').toLowerCase().indexOf(term) !== -1 ||
             (item.excerpt || '').toLowerCase().indexOf(term) !== -1;
    }).slice(0, 12);
    if (!hits.length) {
      results.innerHTML = '<p class="search-empty">未找到匹配内容。</p>';
      return;
    }
    results.innerHTML = hits.map(function(item) {
      return '<a class="search-item" href="' + item.link + '"><strong>' +
        item.title + '</strong><span>' + (item.date || '') + '</span></a>';
    }).join('');
  }

  document.querySelectorAll('[data-open-search]').forEach(function(btn) {
    btn.addEventListener('click', openSearch);
  });
  if (closeBtn) closeBtn.addEventListener('click', closeSearch);
  if (overlay) {
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeSearch();
    });
  }
  if (input) {
    input.addEventListener('input', function() { renderSearch(input.value); });
  }
  document.addEventListener('keydown', function(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape' && overlay && !overlay.hasAttribute('hidden')) {
      closeSearch();
    }
  });

  var backTop = document.getElementById('back-top');
  if (backTop) {
    backTop.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  var progress = document.getElementById('read-progress');
  if (progress) {
    window.addEventListener('scroll', function() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      progress.style.width = pct.toFixed(1) + '%';
    }, { passive: true });
  }
})();
