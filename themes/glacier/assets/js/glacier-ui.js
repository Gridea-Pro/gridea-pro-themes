(function () {
  'use strict';

  var STORAGE_KEY = 'glacier-scheme';
  var shaderCtrl = null;

  function isDarkTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function applyTheme(scheme) {
    var dark = scheme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light'); } catch (e) {}
    if (shaderCtrl && shaderCtrl.setDark) {
      shaderCtrl.setDark(dark);
    }
    var btns = document.querySelectorAll('[data-glacier-theme-toggle]');
    btns.forEach(function (btn) {
      btn.setAttribute('aria-label', dark ? '切换极昼亮色' : '切换极夜暗色');
      btn.setAttribute('title', dark ? '切换极昼亮色' : '切换极夜暗色');
    });
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    var def = document.documentElement.getAttribute('data-default-scheme') || 'light';
    applyTheme(saved || def);

    document.querySelectorAll('[data-glacier-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(isDarkTheme() ? 'light' : 'dark');
      });
    });
  }

  function initShader() {
    var canvas = document.getElementById('glacier-canvas');
    if (!canvas || !window.GlacierShader) return;
    var isHome = document.body.classList.contains('glacier-home');
    var motionAttr = document.documentElement.getAttribute('data-shader-motion');
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    shaderCtrl = window.GlacierShader.init(canvas, {
      subtle: !isHome,
      motion: motionAttr !== 'false' && !prefersReduced
    });
  }

  function toggleOverlay(id, force) {
    var el = document.getElementById(id);
    if (!el) return;
    var open = typeof force === 'boolean' ? force : !el.classList.contains('is-open');
    el.classList.toggle('is-open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('glacier-modal-open', open);
    if (open && id === 'glacier-search') {
      var input = el.querySelector('.gl-search-input');
      if (input) setTimeout(function () { input.focus(); }, 60);
    }
  }

  function initBlueprint() {
    document.querySelectorAll('[data-glacier-blueprint]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        toggleOverlay('glacier-blueprint');
      });
    });
    document.querySelectorAll('[data-glacier-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-glacier-close');
        if (target) toggleOverlay(target, false);
      });
    });
    document.querySelectorAll('.gl-overlay').forEach(function (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) toggleOverlay(ov.id, false);
      });
    });
  }

  function renderSearchResults(items, q, box) {
    if (!box) return;
    var query = (q || '').trim().toLowerCase();
    var matched = items.filter(function (item) {
      if (!query) return true;
      var hay = ((item.title || '') + ' ' + (item.excerpt || '') + ' ' + (item.tags || '')).toLowerCase();
      return hay.indexOf(query) !== -1;
    }).slice(0, 14);

    if (!matched.length) {
      box.innerHTML = '<div class="gl-search-empty">未在此冰层深度检出匹配记录。</div>';
      return;
    }

    box.innerHTML = matched.map(function (it) {
      var depth = it.depth ? '<span class="gl-search-depth">' + escapeHtml(it.depth) + '</span>' : '';
      var title = escapeHtml(it.title || '无题记录');
      var link = escapeHtml(it.link || '/');
      var date = escapeHtml(it.date || '');
      return '<a class="gl-search-item" href="' + link + '">' +
        '<span class="gl-search-dot"></span>' +
        '<span class="gl-search-title">' + title + '</span>' +
        depth +
        '<span class="gl-search-date">' + date + '</span>' +
        '</a>';
    }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function initSearch() {
    var btns = document.querySelectorAll('[data-glacier-search]');
    var overlay = document.getElementById('glacier-search');
    if (!overlay) return;
    var input = overlay.querySelector('.gl-search-input');
    var results = overlay.querySelector('.gl-search-results');
    var cache = null;

    function loadIndex(cb) {
      if (cache) return cb(cache);
      if (Array.isArray(window.__GLACIER_SEARCH_INDEX__) && window.__GLACIER_SEARCH_INDEX__.length) {
        cache = window.__GLACIER_SEARCH_INDEX__;
        return cb(cache);
      }
      fetch('/api/search.json')
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (data) {
          var arr = Array.isArray(data) ? data : (data.posts || []);
          cache = arr.map(function (p) {
            return {
              title: p.title || '',
              link: p.link || p.url || '/',
              date: p.dateFormat || p.date || '',
              excerpt: p.abstract || p.description || '',
              tags: Array.isArray(p.tags) ? p.tags.map(function (t) { return t.name || t; }).join(' ') : ''
            };
          });
          cb(cache);
        })
        .catch(function () {
          cache = [];
          cb(cache);
        });
    }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        toggleOverlay('glacier-blueprint', false);
        toggleOverlay('glacier-search', true);
        loadIndex(function (items) {
          renderSearchResults(items, input ? input.value : '', results);
        });
      });
    });

    if (input) {
      input.addEventListener('input', function () {
        loadIndex(function (items) {
          renderSearchResults(items, input.value, results);
        });
      });
    }
  }

  function initShortcuts() {
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleOverlay('glacier-blueprint', false);
        toggleOverlay('glacier-search');
        return;
      }
      if (e.key === 'Escape') {
        toggleOverlay('glacier-blueprint', false);
        toggleOverlay('glacier-search', false);
        return;
      }
      if (!typing && (e.key === 'm' || e.key === 'M' || e.code === 'Space')) {
        var bp = document.getElementById('glacier-blueprint');
        if (bp && !document.getElementById('glacier-search').classList.contains('is-open')) {
          e.preventDefault();
          toggleOverlay('glacier-blueprint');
        }
      }
    });
  }

  function initBubbleNodes() {
    var nodes = document.querySelectorAll('.gl-bubble-node');
    if (!nodes.length) return;
    nodes.forEach(function (node) {
      var yNorm = parseFloat(node.getAttribute('data-depth-norm') || '0.4');
      node.addEventListener('pointerenter', function () {
        if (shaderCtrl && shaderCtrl.setActiveLayer) {
          shaderCtrl.setActiveLayer(yNorm, true);
        }
      });
      node.addEventListener('pointerleave', function () {
        if (shaderCtrl && shaderCtrl.setActiveLayer) {
          shaderCtrl.setActiveLayer(yNorm, false);
        }
      });
    });
  }

  function initDepthRuler() {
    var ruler = document.querySelector('.gl-depth-ruler');
    var article = document.querySelector('.gl-post-article');
    if (!ruler || !article) return;

    var maxDepth = parseFloat(ruler.getAttribute('data-max-depth') || '420') || 420;
    var pointer = ruler.querySelector('.gl-depth-pointer');
    var readout = ruler.querySelector('.gl-depth-readout');

    function update() {
      var rect = article.getBoundingClientRect();
      var total = Math.max(rect.height - window.innerHeight * 0.65, 1);
      var scrolled = Math.min(Math.max(-rect.top + window.innerHeight * 0.25, 0), total);
      var pct = scrolled / total;
      var meters = (pct * maxDepth).toFixed(1);
      if (pointer) pointer.style.top = (pct * 100).toFixed(2) + '%';
      if (readout) readout.textContent = '-' + meters + ' m';
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function init() {
    initShader();
    initTheme();
    try {
      var themeObs = new MutationObserver(function () {
        if (shaderCtrl && shaderCtrl.setDark) {
          shaderCtrl.setDark(isDarkTheme());
        }
      });
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) {}
    initBlueprint();
    initSearch();
    initShortcuts();
    initBubbleNodes();
    initDepthRuler();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
