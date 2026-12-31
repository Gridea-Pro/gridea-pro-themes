(function(){
  var root = document.documentElement;
  var saved = localStorage.getItem('chloe-theme');
  if (saved) root.setAttribute('data-theme', saved);
  document.querySelectorAll('[data-theme-toggle]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('chloe-theme', next);
    });
  });
  var drawer = document.querySelector('[data-drawer]');
  document.querySelectorAll('[data-menu-toggle]').forEach(function(btn){
    btn.addEventListener('click', function(){ if (drawer) drawer.hidden = !drawer.hidden; });
  });
  var dlg = document.querySelector('[data-search-dialog]');
  document.querySelectorAll('[data-search-open]').forEach(function(btn){
    btn.addEventListener('click', function(){ if (dlg && dlg.showModal) dlg.showModal(); });
  });
  document.querySelectorAll('[data-search-close]').forEach(function(btn){
    btn.addEventListener('click', function(){ if (dlg && dlg.close) dlg.close(); });
  });
  document.addEventListener('keydown', function(e){
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dlg && dlg.showModal) dlg.showModal();
    }
  });
})();
