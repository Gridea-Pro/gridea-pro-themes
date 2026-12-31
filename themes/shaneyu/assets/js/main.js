(function () {
  const KEY = 'shaneyu-theme';
  const toggleBtn = document.querySelector('[data-action="theme-toggle"]');
  if (toggleBtn) toggleBtn.addEventListener('click', function () { const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', cur);
        localStorage.setItem(KEY, cur); });
  const menuBtn = document.querySelector('[data-action="menu-toggle"]');
  const navDrawer = document.querySelector('[data-role="mobile-nav"]');
  if (menuBtn && navDrawer) menuBtn.addEventListener('click', function () {
    const open = navDrawer.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  const dlg = document.querySelector('[data-role="search-dialog"]');
  const openBtn = document.querySelector('[data-action="search-open"]');
  const inp = document.querySelector('[data-role="search-input"]');
  function openS() { if (!dlg) return; dlg.showModal ? dlg.showModal() : dlg.setAttribute('open',''); if (inp) setTimeout(()=>inp.focus(),40); }
  function closeS() { if (!dlg) return; dlg.close ? dlg.close() : dlg.removeAttribute('open'); }
  if (openBtn) openBtn.addEventListener('click', openS);
  if (dlg) dlg.addEventListener('click', e => { if (e.target === dlg) closeS(); });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openS(); }
    else if (e.key === 'Escape') closeS();
  });
})();
