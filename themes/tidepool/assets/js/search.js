/**
 * search.js — Externalized cairn links loader (progressive enhancement)
 * Loads assets/data/links.json when the links page has a [data-links-json] container.
 */
(function () {
  'use strict';

  function loadCairnLinks() {
    var grid = document.querySelector('[data-links-json]');
    if (!grid) return;
    var url = grid.getAttribute('data-links-json');
    if (!url || grid.children.length > 0) return;

    fetch(url)
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (items) {
        if (!Array.isArray(items) || !items.length) return;
        grid.innerHTML = items.map(function (it, idx) {
          var tone = it.tone || 'slate';
          var name = String(it.name || '').replace(/[<>&"]/g, '');
          var desc = String(it.desc || '').replace(/[<>&"]/g, '');
          var zone = String(it.zone || '中潮带').replace(/[<>&"]/g, '');
          var href = String(it.url || '#').replace(/"/g, '&quot;');
          return (
            '<a class="cairn-stone stone-' + tone + '" href="' + href + '" target="_blank" rel="noopener noreferrer" style="--stone-i:' + idx + '">' +
              '<span class="cairn-zone">' + zone + '</span>' +
              '<span class="cairn-name">' + name + '</span>' +
              '<span class="cairn-desc">' + desc + '</span>' +
            '</a>'
          );
        }).join('');
      })
      .catch(function () {});
  }

  document.addEventListener('DOMContentLoaded', loadCairnLinks);
})();
