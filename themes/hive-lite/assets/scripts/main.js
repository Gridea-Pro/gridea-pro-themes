(function(){
  var root = document.documentElement;
  var saved = localStorage.getItem('chloe-theme');
  if (saved) root.setAttribute('data-theme', saved);
  document.addEventListener('click', function(e){
    var tbtn = e.target.closest('[data-theme-toggle]');
    if (tbtn) {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('chloe-theme', next);
    }
    var mbtn = e.target.closest('[data-menu-toggle]');
    if (mbtn) {
      var dr = document.querySelector('[data-drawer]');
      if (dr) dr.hidden = !dr.hidden;
    }
    var sbtn = e.target.closest('[data-search-open]');
    if (sbtn) {
      var dlg = document.getElementById('site-search-dialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    }
  });
  document.addEventListener('keydown', function(e){
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      var dlg = document.getElementById('site-search-dialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    }
  });
})();
