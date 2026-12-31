(function () {
  const KEY = 'higan-theme';
  const toggleBtn = document.querySelector('[data-action="theme-toggle"]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      const cur = document.documentElement.getAttribute('data-color-scheme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-color-scheme', cur);
        localStorage.setItem(KEY, cur);
    });
  }

  const menuBtn = document.querySelector('[data-action="menu-toggle"]');
  const navDrawer = document.querySelector('[data-role="mobile-nav"]');
  if (menuBtn && navDrawer) {
    menuBtn.addEventListener('click', function () {
      const open = navDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  const searchDialog = document.querySelector('[data-role="search-dialog"]');
  const searchOpen = document.querySelector('[data-action="search-open"]');
  const searchInput = document.querySelector('[data-role="search-input"]');
  function openSearch() {
    if (!searchDialog) return;
    if (typeof searchDialog.showModal === 'function') searchDialog.showModal();
    else searchDialog.setAttribute('open', '');
    if (searchInput) setTimeout(() => searchInput.focus(), 40);
  }
  function closeSearch() {
    if (!searchDialog) return;
    if (typeof searchDialog.close === 'function') searchDialog.close();
    else searchDialog.removeAttribute('open');
  }
  if (searchOpen) searchOpen.addEventListener('click', openSearch);
  if (searchDialog) {
    searchDialog.addEventListener('click', function (e) {
      if (e.target === searchDialog) closeSearch();
    });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
    }
  });
})();
