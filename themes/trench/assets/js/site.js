/*
 * site.js — Blueprint drawer, theme toggle, depth ruler & silent Cmd/Ctrl+K search
 * Theme: 探方 · Trench (Gridea Pro)
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const STORAGE_KEY = 'trench-color-scheme';

  // Apply saved theme immediately (fallback to default set on <html>)
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      root.setAttribute('data-theme', saved);
    }
  } catch (e) {}

  function setTheme(next) {
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('trench:themechange', { detail: { theme: next } }));
  }

  function toggleTheme() {
    const cur = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    setTheme(cur === 'dark' ? 'light' : 'dark');
  }

  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', toggleTheme);
  });

  // Blueprint site-plan overlay (triggered by survey-stake dot, M, or Space)
  const blueprint = document.getElementById('blueprint-overlay');
  const openBtns = document.querySelectorAll('[data-blueprint-open]');
  const closeBtns = document.querySelectorAll('[data-blueprint-close]');

  function openBlueprint() {
    if (!blueprint) return;
    blueprint.classList.add('is-open');
    blueprint.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-modal-open');
  }

  function closeBlueprint() {
    if (!blueprint) return;
    blueprint.classList.remove('is-open');
    blueprint.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-modal-open');
  }

  function toggleBlueprint() {
    if (!blueprint) return;
    if (blueprint.classList.contains('is-open')) closeBlueprint();
    else openBlueprint();
  }

  openBtns.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleBlueprint();
    });
  });

  closeBtns.forEach(function (btn) {
    btn.addEventListener('click', closeBlueprint);
  });

  if (blueprint) {
    blueprint.addEventListener('click', function (e) {
      if (e.target === blueprint) closeBlueprint();
    });
  }

  // Discreet search modal (accessible via magnifying-glass icon or silent Cmd/Ctrl+K)
  const searchModal = document.getElementById('trench-search-modal');
  const searchInput = document.getElementById('trench-search-input');
  const searchResults = document.getElementById('trench-search-results');
  const searchIndexEl = document.getElementById('trench-search-index');
  let searchItems = [];

  if (searchIndexEl) {
    try {
      searchItems = JSON.parse(searchIndexEl.textContent || '[]');
    } catch (e) {
      searchItems = [];
    }
  }

  function renderSearch(q) {
    if (!searchResults) return;
    const kw = (q || '').trim().toLowerCase();
    const list = kw
      ? searchItems.filter(function (it) {
          return (
            (it.title || '').toLowerCase().indexOf(kw) !== -1 ||
            (it.desc || '').toLowerCase().indexOf(kw) !== -1 ||
            (it.tags || '').toLowerCase().indexOf(kw) !== -1
          );
        })
      : searchItems.slice(0, 8);

    if (!list.length) {
      searchResults.innerHTML = '<p class="search-empty">当前探方层位未检出匹配记录。</p>';
      return;
    }

    searchResults.innerHTML = list
      .slice(0, 12)
      .map(function (it, i) {
        const code = 'T104③:' + String(i + 1).padStart(2, '0');
        const date = it.date ? '<span class="sr-date">' + escapeHtml(it.date) + '</span>' : '';
        return (
          '<a class="search-row" href="' +
          escapeHtml(it.url || '#') +
          '">' +
          '<span class="sr-code">' +
          code +
          '</span>' +
          '<span class="sr-title">' +
          escapeHtml(it.title || '未命名') +
          '</span>' +
          date +
          '</a>'
        );
      })
      .join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function openSearch() {
    if (!searchModal) return;
    closeBlueprint();
    searchModal.classList.add('is-open');
    searchModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-modal-open');
    renderSearch('');
    if (searchInput) {
      setTimeout(function () {
        searchInput.focus();
      }, 40);
    }
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove('is-open');
    searchModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-modal-open');
  }

  document.querySelectorAll('[data-search-open]').forEach(function (btn) {
    btn.addEventListener('click', openSearch);
  });
  document.querySelectorAll('[data-search-close]').forEach(function (btn) {
    btn.addEventListener('click', closeSearch);
  });
  if (searchModal) {
    searchModal.addEventListener('click', function (e) {
      if (e.target === searchModal) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      renderSearch(searchInput.value);
    });
  }

  // Global keyboard shortcuts (silent: zero visible kbd badges in UI)
  document.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal && searchModal.classList.contains('is-open')) closeSearch();
      else openSearch();
      return;
    }

    if (e.key === 'Escape') {
      closeBlueprint();
      closeSearch();
      return;
    }

    if (typing) return;

    if (e.key.toLowerCase() === 'm' || (e.code === 'Space' && document.body.classList.contains('is-trench-index'))) {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // Vertical excavation depth (cm) scroll ruler on post.html
  const depthRuler = document.getElementById('depth-ruler');
  if (depthRuler) {
    const depthFill = depthRuler.querySelector('.depth-fill');
    const depthMarker = depthRuler.querySelector('.depth-marker');
    const depthValue = depthRuler.querySelector('.depth-value');
    const depthLayer = depthRuler.querySelector('.depth-layer');
    const article = document.getElementById('post-article');
    const maxDepthCm = 180;

    function layerForDepth(cm) {
      if (cm < 30) return '① 耕土';
      if (cm < 70) return '② 扰土';
      if (cm < 140) return '③ 文化';
      return '④ 生土';
    }

    function updateDepth() {
      let progress = 0;
      if (article) {
        const rect = article.getBoundingClientRect();
        const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.55);
        progress = Math.min(1, Math.max(0, -rect.top / total));
      } else {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      }
      const cm = Math.round(progress * maxDepthCm);
      if (depthFill) depthFill.style.height = (progress * 100).toFixed(1) + '%';
      if (depthMarker) depthMarker.style.top = (progress * 100).toFixed(1) + '%';
      if (depthValue) depthValue.textContent = cm + ' cm';
      if (depthLayer) depthLayer.textContent = layerForDepth(cm);
    }

    window.addEventListener('scroll', updateDepth, { passive: true });
    window.addEventListener('resize', updateDepth, { passive: true });
    updateDepth();
  }

  // Copy link button on post.html
  document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          const prev = btn.getAttribute('data-label') || '复制引文链接';
          btn.textContent = '已复制';
          setTimeout(function () { btn.textContent = prev; }, 1600);
        });
      }
    });
  });
})();
