(function() {
  // 1. Light / Dark theme toggle
  var toggleBtn = document.querySelector('[data-theme-toggle]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function() {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', cur);
      try { localStorage.setItem('gp-theme', cur); } catch (e) {}
    });
  }

  // 2. Mobile drawer toggle
  var menuBtn = document.querySelector('[data-menu-toggle]');
  var drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function() {
      var isHidden = drawer.hasAttribute('hidden');
      if (isHidden) {
        drawer.removeAttribute('hidden');
        menuBtn.setAttribute('aria-expanded', 'true');
      } else {
        drawer.setAttribute('hidden', '');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 3. Search modal + keyboard shortcut listener (Cmd/Ctrl+K or '/', NO visible badge)
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var resultsEl = document.getElementById('search-results');
  var indexData = [];
  var rawIdx = document.getElementById('gp-search-index');
  if (rawIdx) {
    try { indexData = JSON.parse(rawIdx.textContent || '[]'); } catch (e) { indexData = []; }
  }

  function openSearch() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    if (input) {
      input.value = '';
      renderResults('');
      setTimeout(function() { input.focus(); }, 30);
    }
  }
  function closeSearch() {
    if (modal) modal.setAttribute('hidden', '');
  }
  function renderResults(q) {
    if (!resultsEl) return;
    var query = (q || '').trim().toLowerCase();
    if (!query) {
      resultsEl.innerHTML = '<p class="search-hint">输入标题或关键词开始检索</p>';
      return;
    }
    var hits = indexData.filter(function(item) {
      return (item.title || '').toLowerCase().indexOf(query) !== -1;
    });
    if (!hits.length) {
      resultsEl.innerHTML = '<p class="search-hint">没有找到相关文章</p>';
      return;
    }
    resultsEl.innerHTML = hits.slice(0, 12).map(function(item) {
      return '<a class="search-result-item" href="' + item.link + '"><span>' + item.title + '</span><time>' + (item.date || '') + '</time></a>';
    }).join('');
  }

  document.querySelectorAll('[data-search-open]').forEach(function(btn) {
    btn.addEventListener('click', openSearch);
  });
  document.querySelectorAll('[data-search-close]').forEach(function(el) {
    el.addEventListener('click', closeSearch);
  });
  if (input) {
    input.addEventListener('input', function(e) { renderResults(e.target.value); });
  }
  document.addEventListener('keydown', function(e) {
    var tag = (e.target && e.target.tagName) || '';
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal && modal.hasAttribute('hidden')) openSearch(); else closeSearch();
    } else if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && modal && modal.hasAttribute('hidden')) {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape' && modal && !modal.hasAttribute('hidden')) {
      closeSearch();
    }
  });

  // 4. Reading progress & Back to top
  var progressEl = document.getElementById('reading-progress');
  var topBtn = document.getElementById('back-to-top');
  function onScroll() {
    var st = window.scrollY || document.documentElement.scrollTop;
    var sh = document.documentElement.scrollHeight - window.innerHeight;
    if (progressEl && sh > 0) {
      progressEl.style.width = Math.min(100, Math.max(0, (st / sh) * 100)).toFixed(1) + '%';
    }
    if (topBtn) {
      if (st > 320) topBtn.removeAttribute('hidden'); else topBtn.setAttribute('hidden', '');
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (topBtn) {
    topBtn.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
