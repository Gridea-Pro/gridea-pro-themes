(function() {
  var key = 'fbs-astropaper-theme';
  var defaultMode = 'light';
  var root = document.documentElement;
  function getMode() {
    try { return localStorage.getItem(key) || root.getAttribute('data-theme') || defaultMode; }
    catch (e) { return root.getAttribute('data-theme') || defaultMode; }
  }
  function setMode(m) {
    root.setAttribute('data-theme', m);
    try { localStorage.setItem(key, m); } catch (e) {}
  }
  setMode(getMode());

  document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        setMode(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      });
    });

    var menuBtn = document.querySelector('[data-menu-toggle]');
    var drawer = document.querySelector('[data-mobile-drawer]');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', function() {
        drawer.classList.toggle('open');
      });
    }

    var overlay = document.querySelector('[data-search-overlay]');
    var input = document.querySelector('[data-search-input]');
    var results = document.querySelector('[data-search-results]');
    function openSearch() {
      if (!overlay) return;
      overlay.classList.add('open');
      if (input) setTimeout(function() { input.focus(); }, 40);
    }
    function closeSearch() {
      if (overlay) overlay.classList.remove('open');
    }
    document.querySelectorAll('[data-search-open]').forEach(function(btn) {
      btn.addEventListener('click', openSearch);
    });
    if (overlay) {
      overlay.addEventListener('click', function(e) {
        if (e.target === overlay) closeSearch();
      });
    }
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') closeSearch();
    });
    if (input && results) {
      input.addEventListener('input', function() {
        var q = input.value.trim().toLowerCase();
        var items = Array.prototype.slice.call(document.querySelectorAll('article[data-search-title], .archive-row[data-search-title]'));
        results.innerHTML = '';
        if (!q) return;
        items.filter(function(el) {
          return (el.getAttribute('data-search-title') || '').toLowerCase().indexOf(q) !== -1;
        }).slice(0, 12).forEach(function(el) {
          var a = document.createElement('a');
          a.className = 'search-result-item';
          a.href = el.getAttribute('data-search-url') || '#';
          a.textContent = el.getAttribute('data-search-title') || '';
          results.appendChild(a);
        });
        if (!results.children.length) {
          results.innerHTML = '<div style="padding:1rem;color:var(--muted);font-size:0.9rem;">No matching posts on this page.</div>';
        }
      });
    }
  });
})();
