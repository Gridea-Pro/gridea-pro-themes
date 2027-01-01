(function () {
  'use strict';

  var docEl = document.documentElement;
  var bp = document.getElementById('crBlueprint');
  var search = document.getElementById('crSearch');
  var searchInput = document.getElementById('crSearchInput');

  function toggleTheme() {
    var next = docEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    docEl.setAttribute('data-theme', next);
    try {
      localStorage.setItem('cutroom-theme', next);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('cutroom:theme-change', { detail: { theme: next } }));
  }

  function openBlueprint() {
    if (!bp) return;
    closeSearch();
    bp.classList.add('is-open');
    bp.setAttribute('aria-hidden', 'false');
  }

  function closeBlueprint() {
    if (!bp) return;
    bp.classList.remove('is-open');
    bp.setAttribute('aria-hidden', 'true');
  }

  function toggleBlueprint() {
    if (!bp) return;
    if (bp.classList.contains('is-open')) closeBlueprint();
    else openBlueprint();
  }

  function openSearch() {
    if (!search) return;
    closeBlueprint();
    search.classList.add('is-open');
    search.setAttribute('aria-hidden', 'false');
    setTimeout(function () {
      if (searchInput) searchInput.focus();
    }, 40);
  }

  function closeSearch() {
    if (!search) return;
    search.classList.remove('is-open');
    search.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('[data-cr-toggle-theme], #crBlueprintThemeBtn').forEach(function (btn) {
    btn.addEventListener('click', toggleTheme);
  });

  document.querySelectorAll('[data-cr-open-blueprint]').forEach(function (btn) {
    btn.addEventListener('click', toggleBlueprint);
  });

  var bpClose = document.getElementById('crBlueprintClose');
  if (bpClose) bpClose.addEventListener('click', closeBlueprint);
  if (bp) {
    bp.addEventListener('click', function (e) {
      if (e.target === bp) closeBlueprint();
    });
  }

  document.querySelectorAll('[data-cr-open-search], #crBlueprintSearchBtn').forEach(function (btn) {
    btn.addEventListener('click', openSearch);
  });

  var searchClose = document.getElementById('crSearchClose');
  if (searchClose) searchClose.addEventListener('click', closeSearch);
  if (search) {
    search.addEventListener('click', function (e) {
      if (e.target === search) closeSearch();
    });
  }

  if (searchInput) {
    var items = document.querySelectorAll('#crSearchResults .cr-search-item');
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      items.forEach(function (li) {
        var text = (li.getAttribute('data-search-text') || '').toLowerCase();
        li.style.display = (!q || text.indexOf(q) !== -1) ? '' : 'none';
      });
    });
  }

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
      return;
    }

    if (e.key === 'Escape') {
      closeBlueprint();
      closeSearch();
      return;
    }

    if (!typing && (e.key.toLowerCase() === 'm' || e.code === 'Space')) {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // Vertical Timecode 00:00:00:00 scroll progress ruler on post.html
  var tcVal = document.getElementById('crTimecodeValue');
  var tcFill = document.getElementById('crTimecodeFill');
  var tcHead = document.getElementById('crTimecodeHead');
  if (tcVal && tcFill && tcHead) {
    function pad2(n) {
      return n < 10 ? '0' + n : '' + n;
    }
    function updateTimecode() {
      var scrollTop = window.scrollY || docEl.scrollTop || 0;
      var maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      var ratio = Math.max(0, Math.min(1, scrollTop / maxScroll));
      var totalFrames = Math.round(ratio * (6 * 60 * 24)); // 6-minute reel @ 24fps
      var ff = totalFrames % 24;
      var ss = Math.floor(totalFrames / 24) % 60;
      var mm = Math.floor(totalFrames / (24 * 60)) % 60;
      var hh = Math.floor(totalFrames / (24 * 3600));
      tcVal.textContent = pad2(hh) + ':' + pad2(mm) + ':' + pad2(ss) + ':' + pad2(ff);
      var pct = (ratio * 100).toFixed(2) + '%';
      tcFill.style.height = pct;
      tcHead.style.top = pct;
      tcFill.parentElement.style.setProperty('--cr-tc-pct', pct);
    }
    window.addEventListener('scroll', updateTimecode, { passive: true });
    window.addEventListener('resize', updateTimecode);
    updateTimecode();
  }

  // Deterministic warm film-grade fallback tints for contact sheet gates
  var palettes = [
    'linear-gradient(135deg, #2d231a 0%, #966432 58%, #e2b470 100%)',
    'linear-gradient(145deg, #16222c 0%, #3d637d 60%, #a8c0c8 100%)',
    'linear-gradient(135deg, #2b1d1c 0%, #8e3b2e 58%, #dda276 100%)',
    'linear-gradient(140deg, #1d261f 0%, #486350 62%, #c9bd96 100%)',
    'linear-gradient(130deg, #231e2b 0%, #5b4a69 58%, #d49f7d 100%)'
  ];
  document.querySelectorAll('.cr-strip-gate:not(.has-feature)').forEach(function (gate) {
    var seed = parseInt(gate.getAttribute('data-frame-seed') || '0', 10) || 0;
    gate.style.background = palettes[seed % palettes.length];
  });
})();
