(function() {
  const DEFAULT_MODE = 'light';
  const root = document.documentElement;
  function getSaved() {
    try { return localStorage.getItem('theme-mode'); } catch (e) { return null; }
  }
  function applyMode(mode) {
    root.setAttribute('data-theme', mode);
    try { localStorage.setItem('theme-mode', mode); } catch (e) {}
  }
  const saved = getSaved();
  const initial = (saved === 'light' || saved === 'dark') ? saved : (root.getAttribute('data-theme') || DEFAULT_MODE);
  applyMode(initial);

  document.addEventListener('DOMContentLoaded', function() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function() {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyMode(next);
      });
    }

    const menuBtn = document.getElementById('mobile-menu-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', function() {
        mobileNav.classList.toggle('open');
      });
    }

    const searchBtn = document.getElementById('search-toggle');
    const overlay = document.getElementById('search-overlay');
    const input = document.getElementById('search-input');
    const results = document.getElementById('search-results');
    let indexCache = null;

    function openSearch() {
      if (!overlay) return;
      overlay.classList.add('open');
      if (input) { input.value = ''; input.focus(); }
      if (!indexCache) {
        fetch('/api-content.json').then(r => r.ok ? r.json() : {posts: []}).then(d => {
          indexCache = d.posts || [];
          renderResults('');
        }).catch(() => { indexCache = []; renderResults(''); });
      } else {
        renderResults('');
      }
    }
    function closeSearch() { if (overlay) overlay.classList.remove('open'); }
    function renderResults(q) {
      if (!results) return;
      const term = q.trim().toLowerCase();
      const list = (indexCache || []).filter(p => !term || (p.title || '').toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term)).slice(0, 12);
      if (!list.length) {
        results.innerHTML = '<div class="search-item"><div class="search-item-meta">No matching posts</div></div>';
        return;
      }
      results.innerHTML = list.map(p => '<a class="search-item" href="' + (p.link || '#') + '"><div class="search-item-title">' + (p.title || '') + '</div><div class="search-item-meta">' + (p.dateFormat || '') + '</div></a>').join('');
    }
    if (searchBtn) searchBtn.addEventListener('click', openSearch);
    if (overlay) overlay.addEventListener('click', function(e) { if (e.target === overlay) closeSearch(); });
    if (input) input.addEventListener('input', function() { renderResults(input.value); });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeSearch(); });
  });
})();
