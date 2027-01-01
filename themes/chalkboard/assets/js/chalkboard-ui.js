/**
 * chalkboard-ui.js
 * Tactile UI controller for 《黑板》 (chalkboard) theme:
 * - Light/dark classroom lighting toggle
 * - Syllabus-index blueprint drawer (dot trigger, M / Space / Escape)
 * - Client-side lecture search overlay (Cmd/Ctrl+K accessible shortcut)
 * - Vertical proof-line reading ruler on post.html
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var savedTheme = null;
  try {
    savedTheme = localStorage.getItem('chalkboard-theme');
  } catch (e) {}

  if (savedTheme === 'dark' || savedTheme === 'light') {
    root.setAttribute('data-theme', savedTheme);
  } else if (root.getAttribute('data-theme') !== 'dark' && root.getAttribute('data-theme') !== 'light') {
    root.setAttribute('data-theme', 'light');
  }

  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('chalkboard-theme', next);
    } catch (e) {}
    updateThemeLabels();
  }

  function updateThemeLabels() {
    var dark = root.getAttribute('data-theme') === 'dark';
    var btns = document.querySelectorAll('[data-action="toggle-theme"]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-label', dark ? '切换到午后教室光照' : '切换到夜晚讲台灯');
      btns[i].setAttribute('title', dark ? '午后教室光照' : '夜晚讲台灯');
    }
    var txt = document.querySelector('[data-role="theme-status"]');
    if (txt) {
      txt.textContent = dark ? '夜晚讲台灯' : '午后窗光';
    }
  }

  var blueprint = document.getElementById('cb-blueprint');
  var searchModal = document.getElementById('cb-search');
  var searchInput = document.getElementById('cb-search-input');
  var searchResults = document.getElementById('cb-search-results');

  function openBlueprint() {
    if (!blueprint) return;
    closeSearch();
    blueprint.classList.add('is-open');
    blueprint.setAttribute('aria-hidden', 'false');
    var first = blueprint.querySelector('a, button');
    if (first) first.focus();
  }

  function closeBlueprint() {
    if (!blueprint) return;
    blueprint.classList.remove('is-open');
    blueprint.setAttribute('aria-hidden', 'true');
  }

  function toggleBlueprint() {
    if (!blueprint) return;
    if (blueprint.classList.contains('is-open')) closeBlueprint();
    else openBlueprint();
  }

  function openSearch() {
    if (!searchModal) return;
    closeBlueprint();
    searchModal.classList.add('is-open');
    searchModal.setAttribute('aria-hidden', 'false');
    if (searchInput) {
      searchInput.focus();
      renderSearch(searchInput.value);
    }
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove('is-open');
    searchModal.setAttribute('aria-hidden', 'true');
  }

  function getSearchIndex() {
    var el = document.getElementById('cb-search-data');
    if (!el) return [];
    try {
      return JSON.parse(el.textContent || '[]');
    } catch (e) {
      return [];
    }
  }

  function renderSearch(query) {
    if (!searchResults) return;
    var items = getSearchIndex();
    var q = (query || '').trim().toLowerCase();
    var matches = items.filter(function (it) {
      if (!q) return true;
      return (it.title || '').toLowerCase().indexOf(q) !== -1 ||
             (it.tag || '').toLowerCase().indexOf(q) !== -1 ||
             (it.date || '').toLowerCase().indexOf(q) !== -1;
    }).slice(0, 12);

    searchResults.innerHTML = '';
    if (matches.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'cb-search-empty';
      empty.textContent = '黑板上暂未找到匹配讲义';
      searchResults.appendChild(empty);
      return;
    }

    matches.forEach(function (it) {
      var a = document.createElement('a');
      a.href = it.url || '/';
      a.className = 'cb-search-item';
      var t = document.createElement('span');
      t.className = 'cb-search-item-title';
      t.textContent = it.title || '未命名讲义';
      var m = document.createElement('span');
      m.className = 'cb-search-item-meta';
      m.textContent = it.date || it.tag || '';
      a.appendChild(t);
      a.appendChild(m);
      searchResults.appendChild(a);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      renderSearch(searchInput.value);
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t) {
      if (blueprint && e.target === blueprint) closeBlueprint();
      if (searchModal && e.target === searchModal) closeSearch();
      return;
    }
    var action = t.getAttribute('data-action');
    if (action === 'toggle-theme') {
      e.preventDefault();
      toggleTheme();
    } else if (action === 'open-blueprint') {
      e.preventDefault();
      openBlueprint();
    } else if (action === 'close-blueprint') {
      e.preventDefault();
      closeBlueprint();
    } else if (action === 'toggle-blueprint') {
      e.preventDefault();
      toggleBlueprint();
    } else if (action === 'open-search') {
      e.preventDefault();
      openSearch();
    } else if (action === 'close-search') {
      e.preventDefault();
      closeSearch();
    }
  });

  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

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

    if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleBlueprint();
    } else if (e.key === ' ' && document.body.classList.contains('cb-home')) {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // Vertical proof-line scroll ruler on post.html
  var rulerFill = document.getElementById('cb-proof-fill');
  var rulerStep = document.getElementById('cb-proof-step');
  var article = document.querySelector('.cb-article-body');
  if (rulerFill && article) {
    var updateRuler = function () {
      var rect = article.getBoundingClientRect();
      var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.55);
      var scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.25));
      var pct = Math.round((scrolled / total) * 100);
      rulerFill.style.height = pct + '%';
      if (rulerStep) {
        var line = Math.max(1, Math.round((pct / 100) * 42));
        rulerStep.textContent = (line < 10 ? '0' : '') + line;
      }
    };
    window.addEventListener('scroll', updateRuler, { passive: true });
    window.addEventListener('resize', updateRuler);
    updateRuler();
  }

  updateThemeLabels();
})();
