(function(){
  const root = document.documentElement;
  const saved = localStorage.getItem('theme-mode');
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    root.setAttribute('data-theme', 'dark');
  }
  function toggleTheme(){
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('theme-mode', next);
  }
  document.addEventListener('click', function(e){
    if (e.target.closest('[data-action="toggle-theme"]')) toggleTheme();
    if (e.target.closest('[data-action="open-search"]')) {
      const ov = document.getElementById('site-search-modal');
      if (ov) { ov.classList.add('is-open'); const inp = ov.querySelector('input'); if (inp) setTimeout(()=>inp.focus(), 40); }
    }
    if (e.target.closest('[data-action="close-search"]') || (e.target.id === 'site-search-modal')) {
      const ov = document.getElementById('site-search-modal');
      if (ov) ov.classList.remove('is-open');
    }
    if (e.target.closest('[data-action="toggle-menu"]')) {
      const nav = document.querySelector('[data-mobile-nav]');
      if (nav) nav.classList.toggle('is-open');
    }
  });
  document.addEventListener('keydown', function(e){
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const ov = document.getElementById('site-search-modal');
      if (ov) { ov.classList.add('is-open'); const inp = ov.querySelector('input'); if (inp) setTimeout(()=>inp.focus(), 40); }
    }
    if (e.key === 'Escape') {
      const ov = document.getElementById('site-search-modal');
      if (ov) ov.classList.remove('is-open');
    }
  });
  const searchInp = document.getElementById('site-search-input');
  if (searchInp) {
    searchInp.addEventListener('input', function(){
      const q = this.value.trim().toLowerCase();
      document.querySelectorAll('[data-search-item]').forEach(el => {
        const txt = (el.getAttribute('data-search-text') || el.textContent || '').toLowerCase();
        el.style.display = (!q || txt.includes(q)) ? '' : 'none';
      });
    });
  }
})();
