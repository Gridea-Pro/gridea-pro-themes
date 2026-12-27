/* FB Monolith — Interactive script (zero-dependency) */
(function () {
  var html = document.documentElement;
  var storageKey = 'fb-theme-fb-monolith';

  function setTheme(next) {
    html.setAttribute('data-theme', next);
    try { localStorage.setItem(storageKey, next); } catch (e) {}
  }

  var toggleBtn = document.querySelector('[data-theme-toggle]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var cur = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      setTheme(cur === 'dark' ? 'light' : 'dark');
    });
  }

  var menuBtn = document.querySelector('[data-menu-toggle]');
  var drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.hasAttribute('hidden');
      if (open) {
        drawer.removeAttribute('hidden');
        menuBtn.setAttribute('aria-expanded', 'true');
      } else {
        drawer.setAttribute('hidden', '');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var progress = document.getElementById('reading-progress');
  if (progress) {
    window.addEventListener('scroll', function () {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      progress.style.width = pct + '%';
    }, { passive: true });
  }

  // Search modal with silent Cmd/Ctrl+K keyboard shortcut (no visible badge)
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var resultsEl = document.getElementById('search-results');
  var openers = document.querySelectorAll('[data-search-open]');
  var closers = document.querySelectorAll('[data-search-close]');
  var searchIndex = null;

  function openSearch() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    if (input) {
      input.value = '';
      setTimeout(function () { input.focus(); }, 20);
    }
    loadIndex();
  }

  function closeSearch() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
  }

  function loadIndex() {
    if (searchIndex !== null) return;
    var el = document.getElementById('gp-search-data');
    if (el) {
      try { searchIndex = JSON.parse(el.textContent || '[]'); renderResults(''); return; } catch (e) {}
    }
    fetch('/search.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (data) { searchIndex = Array.isArray(data) ? data : []; renderResults(input ? input.value : ''); })
      .catch(function () { searchIndex = []; });
  }

  function renderResults(q) {
    if (!resultsEl) return;
    var term = (q || '').trim().toLowerCase();
    var list = (searchIndex || []).filter(function (item) {
      if (!term) return true;
      return ((item.title || '') + ' ' + (item.abstract || '') + ' ' + (item.tags || '')).toLowerCase().indexOf(term) !== -1;
    }).slice(0, 12);
    if (!list.length) {
      resultsEl.innerHTML = '<p style="padding:18px;text-align:center;color:var(--muted);margin:0;">未找到匹配的文章</p>';
      return;
    }
    resultsEl.innerHTML = list.map(function (item) {
      var title = String(item.title || '').replace(/</g, '&lt;');
      var date = String(item.date || '').replace(/</g, '&lt;');
      var link = String(item.link || '#');
      return '<a class="search-result-item" href="' + link + '">' +
        '<div class="search-result-title">' + title + '</div>' +
        (date ? '<div class="search-result-meta">' + date + '</div>' : '') +
        '</a>';
    }).join('');
  }

  openers.forEach(function (btn) { btn.addEventListener('click', openSearch); });
  closers.forEach(function (btn) { btn.addEventListener('click', closeSearch); });
  if (modal) {
    modal.addEventListener('click', function (e) { if (e.target === modal) closeSearch(); });
  }
  if (input) {
    input.addEventListener('input', function () { renderResults(input.value); });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal && modal.hasAttribute('hidden')) openSearch(); else closeSearch();
    } else if (e.key === 'Escape' && modal && !modal.hasAttribute('hidden')) {
      closeSearch();
    }
  });
})();
