/* 雪笺 Snowkeep — Client Interactions (Author: 程念 / Vivian) */
(function () {
  var root = document.documentElement;

  /* 1. Light / Dark Theme Toggle */
  function getEffectiveTheme() {
    var saved = root.getAttribute('data-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('snowkeep-theme', next);
      } catch (e) {}
    });
  });

  /* 2. Mobile Navigation Drawer */
  var drawer = document.querySelector('[data-drawer]');
  var backdrop = document.querySelector('[data-drawer-backdrop]');
  var menuBtns = document.querySelectorAll('[data-menu-open]');
  var closeBtns = document.querySelectorAll('[data-drawer-close]');

  function setDrawerOpen(open) {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuBtns.forEach(function (b) {
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  menuBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      setDrawerOpen(true);
    });
  });
  closeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      setDrawerOpen(false);
    });
  });
  if (backdrop) {
    backdrop.addEventListener('click', function () {
      setDrawerOpen(false);
    });
  }

  /* 3. Search Dialog (Native <dialog>, Cmd/Ctrl+K shortcut, no visible kbd badge) */
  var dialog = document.querySelector('[data-search-dialog]');
  var input = document.querySelector('[data-search-input]');
  var resultsEl = document.querySelector('[data-search-results]');
  var searchData = [];

  function loadSearchData() {
    var dataNode = document.getElementById('snowkeep-search-data');
    if (dataNode) {
      try {
        searchData = JSON.parse(dataNode.textContent || '[]') || [];
      } catch (e) {
        searchData = [];
      }
    }
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSearch(q) {
    if (!resultsEl) return;
    var query = (q || '').trim().toLowerCase();
    var matches = !query
      ? searchData.slice(0, 8)
      : searchData.filter(function (item) {
          return (
            String(item.title || '').toLowerCase().indexOf(query) !== -1 ||
            String(item.summary || '').toLowerCase().indexOf(query) !== -1 ||
            String(item.tags || '').toLowerCase().indexOf(query) !== -1
          );
        });

    if (!matches.length) {
      resultsEl.innerHTML = '<p class="search-empty">没有找到与“' + escapeHtml(q) + '”相关的内容。</p>';
      return;
    }

    resultsEl.innerHTML =
      '<ul class="search-list">' +
      matches
        .slice(0, 16)
        .map(function (item) {
          return (
            '<li class="search-item"><a href="' +
            escapeHtml(item.link) +
            '"><div class="search-item-title">' +
            escapeHtml(item.title) +
            '</div><div class="search-item-meta">' +
            escapeHtml(item.date || '') +
            (item.tags ? ' · ' + escapeHtml(item.tags) : '') +
            '</div></a></li>'
          );
        })
        .join('') +
      '</ul>';
  }

  function openSearch() {
    if (!dialog) return;
    if (!searchData.length) loadSearchData();
    setDrawerOpen(false);
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', 'open');
    }
    if (input) {
      input.value = '';
      renderSearch('');
      setTimeout(function () {
        input.focus();
      }, 20);
    }
  }

  function closeSearch() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', openSearch);
  });
  document.querySelectorAll('[data-search-close]').forEach(function (btn) {
    btn.addEventListener('click', closeSearch);
  });
  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeSearch();
    });
  }
  if (input) {
    input.addEventListener('input', function () {
      renderSearch(input.value);
    });
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog && dialog.open) closeSearch();
      else openSearch();
    } else if (e.key === 'Escape') {
      setDrawerOpen(false);
    }
  });

  /* 4. Copy Friend Link Button */
  document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target || !navigator.clipboard) return;
      navigator.clipboard.writeText(target.textContent || '').then(function () {
        var old = btn.textContent;
        btn.textContent = '已复制';
        setTimeout(function () {
          btn.textContent = old;
        }, 1800);
      });
    });
  });

  /* 5. Dynamic Table of Contents on Post Detail */
  var prose = document.querySelector('[data-post-prose]');
  var tocLists = document.querySelectorAll('[data-toc-list]');
  if (prose && tocLists.length) {
    var headings = Array.prototype.slice.call(prose.querySelectorAll('h2, h3'));
    if (headings.length) {
      headings.forEach(function (h, i) {
        if (!h.id) h.id = 'sec-' + (i + 1);
      });
      var tocHtml = headings
        .map(function (h) {
          var cls = h.tagName.toLowerCase() === 'h3' ? 'toc-d3' : 'toc-d2';
          return '<li class="' + cls + '"><a href="#' + escapeHtml(h.id) + '">' + escapeHtml(h.textContent) + '</a></li>';
        })
        .join('');
      tocLists.forEach(function (ul) {
        ul.innerHTML = tocHtml;
      });
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (!entry.isIntersecting) return;
              var id = entry.target.id;
              document.querySelectorAll('.toc-list a').forEach(function (a) {
                a.setAttribute('aria-current', a.getAttribute('href') === '#' + id ? 'true' : 'false');
              });
            });
          },
          { rootMargin: '-10% 0px -75% 0px' }
        );
        headings.forEach(function (h) {
          io.observe(h);
        });
      }
    }
  }

  /* 6. Back to Top */
  document.querySelectorAll('[data-back-top]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
})();
