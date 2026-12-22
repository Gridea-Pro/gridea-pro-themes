// Inkstone for Gridea Pro — ported by Loria from BerBai/inkstone (MIT).
// Theme toggle / search (search.json) / TOC scrollspy / immersive /
// lightbox / code copy+collapse / heatmap / shortcode enhancements.
(function () {
  'use strict';
  var root = document.documentElement;
  var cfg = window.__inkstoneConfig || {};
  var CDN = (cfg.cdnMirror || 'https://cdn.jsdelivr.net').replace(/\/$/, '');
  var EN = cfg.language === 'en';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function loadCss(href) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }

  /* ---- theme toggle: data-theme + localStorage["theme"] + themechange ---- */
  function currentTheme() { return window.getTheme ? window.getTheme() : (root.dataset.theme === 'dark' ? 'dark' : 'light'); }
  var toggle = document.getElementById('theme-toggle');
  if (toggle) toggle.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (_) {}
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
  });
  window.addEventListener('storage', function (e) {
    if (e.key === 'theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
      root.dataset.theme = e.newValue;
      document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: e.newValue } }));
    }
  });

  /* home/archive dates to MM-DD like upstream */
  document.querySelectorAll('.posts-item time[datetime]').forEach(function (t) {
    var m = (t.getAttribute('datetime') || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) t.textContent = m[2] + '-' + m[3];
  });

  /* ---- menu current highlight ---- */
  (function () {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    var best = null, bestLen = -1;
    document.querySelectorAll('.sidebar-nav > a').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) !== '/') return;
      var norm = href.endsWith('/') ? href : href + '/';
      var cur = path.endsWith('/') ? path : path + '/';
      if (norm === cur) { best = a; bestLen = 1e9; }
      else if (norm !== '/' && cur.indexOf(norm) === 0 && norm.length > bestLen) { best = a; bestLen = norm.length; }
    });
    if (best) { best.classList.add('active'); best.setAttribute('aria-current', 'page'); }
  })();

  /* ---- immersive reading ---- */
  (function () {
    var btn = document.getElementById('reading-mode-toggle');
    var exit = document.getElementById('reader-exit');
    function set(on) {
      document.body.classList.toggle('immersive-page', on);
      if (exit) { exit.setAttribute('aria-hidden', on ? 'false' : 'true'); exit.tabIndex = on ? 0 : -1; }
    }
    if (btn) btn.addEventListener('click', function () { set(!document.body.classList.contains('immersive-page')); });
    if (exit) exit.addEventListener('click', function () { set(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('immersive-page') && !document.querySelector('.lightbox-overlay.is-open')) set(false);
    });
  })();

  /* ---- TOC: build right-edge tick nav from engine toc, scrollspy ---- */
  (function () {
    var nav = document.getElementById('inkstone-toc');
    var src = document.getElementById('toc-source');
    if (!nav || !src) return;
    var links = Array.prototype.slice.call(src.querySelectorAll('a[href^="#"]'));
    if (links.length < 2) { nav.remove(); src.remove(); document.body.classList.remove('has-toc'); return; }
    links.forEach(function (a) {
      var level = 2, el = a.parentElement;
      while (el && el !== src) { if (el.tagName === 'UL' || el.tagName === 'OL') level++; el = el.parentElement; }
      level = Math.min(4, Math.max(2, level - 1));
      var link = document.createElement('a');
      link.className = 'toc-link'; link.href = a.getAttribute('href'); link.dataset.depth = String(level);
      link.innerHTML = '<span class="toc-bar" aria-hidden="true"></span><span class="toc-label"></span>';
      link.querySelector('.toc-label').textContent = a.textContent.trim();
      nav.appendChild(link);
    });
    nav.hidden = false; src.remove();
    var tocLinks = Array.prototype.slice.call(nav.querySelectorAll('.toc-link'));
    var byId = {};
    tocLinks.forEach(function (l) { byId[decodeURIComponent(l.getAttribute('href').slice(1))] = l; });
    var heads = links.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); }).filter(Boolean);
    var active = null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          if (active) active.classList.remove('is-active');
          active = byId[en.target.id]; active.classList.add('is-active');
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    heads.forEach(function (h) { io.observe(h); });
  })();

  /* ---- search modal over /api/search.json, recent 5, keyboard ---- */
  (function () {
    var modal = document.getElementById('search-modal');
    if (!modal) return;
    var input = modal.querySelector('.search-input');
    var results = modal.querySelector('.search-results');
    var closeBtn = modal.querySelector('.search-close');
    var index = null, loading = null, items = [], selected = -1, lastFocus = null, timer = null;
    var RECENT_KEY = 'inkstone:search:recent';
    function recent() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (_) { return []; } }
    function saveRecent(q) {
      if (!q) return;
      var list = [q].concat(recent().filter(function (x) { return x !== q; })).slice(0, 5);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (_) {}
    }
    function ensureIndex() {
      if (index) return Promise.resolve(index);
      if (!loading) loading = fetch('/api/search.json').then(function (r) { return r.ok ? r.json() : []; }).then(function (d) { index = Array.isArray(d) ? d : (d.posts || []); return index; }).catch(function () { index = []; return index; });
      return loading;
    }
    function highlight(text, q) {
      var i = text.toLowerCase().indexOf(q.toLowerCase());
      if (i < 0) return esc(text);
      return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
    }
    function renderRecent() {
      items = []; selected = -1;
      var list = recent();
      var html = '<div class="search-recent-head"><span>' + esc(modal.dataset.i18nRecentTitle) + '</span>' +
        (list.length ? '<button type="button" class="search-recent-clear">' + esc(modal.dataset.i18nRecentClear) + '</button>' : '') + '</div>';
      if (!list.length) html += '<p class="search-empty">' + esc(modal.dataset.i18nRecentEmpty) + '</p>';
      else html += list.map(function (q) { return '<button type="button" class="search-recent-item" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('');
      results.innerHTML = html;
      var clear = results.querySelector('.search-recent-clear');
      if (clear) clear.addEventListener('click', function () { try { localStorage.removeItem(RECENT_KEY); } catch (_) {} renderRecent(); });
      results.querySelectorAll('.search-recent-item').forEach(function (b) { b.addEventListener('click', function () { input.value = b.dataset.q; run(); }); });
    }
    function run() {
      var q = input.value.trim();
      if (!q) { renderRecent(); return; }
      ensureIndex().then(function (data) {
        var ql = q.toLowerCase();
        items = data.filter(function (p) {
          return ((p.title || '') + ' ' + (p.content || '') + ' ' + ((p.tags || []).join(' '))).toLowerCase().indexOf(ql) >= 0;
        }).slice(0, 10);
        selected = items.length ? 0 : -1;
        if (!items.length) {
          results.innerHTML = '<p class="search-empty"><strong>' + esc(modal.dataset.i18nNoResultsTitle) + '</strong><br>' + esc(modal.dataset.i18nNoResultsHint) + '</p>';
          return;
        }
        results.innerHTML = items.map(function (p, i) {
          var text = (p.content || '').replace(/<[^>]+>/g, ' ');
          var at = text.toLowerCase().indexOf(ql);
          var excerpt = at >= 0 ? text.slice(Math.max(0, at - 40), at + 80) : text.slice(0, 120);
          return '<a class="search-result' + (i === selected ? ' is-selected' : '') + '" role="option" href="' + esc(p.link || p.url || '#') + '"><span class="search-result__title">' + highlight(p.title || '', q) + '</span><span class="search-result__excerpt">' + highlight(excerpt, q) + '</span></a>';
        }).join('');
        results.querySelectorAll('.search-result').forEach(function (a) { a.addEventListener('click', function () { saveRecent(q); }); });
      });
    }
    function select(i) {
      var nodes = results.querySelectorAll('.search-result');
      if (!nodes.length) return;
      selected = (i + nodes.length) % nodes.length;
      nodes.forEach(function (n, j) { n.classList.toggle('is-active', j === selected); });
      nodes[selected].scrollIntoView({ block: 'nearest' });
    }
    function open() {
      lastFocus = document.activeElement;
      modal.hidden = false; document.body.style.overflow = 'hidden';
      input.value = ''; renderRecent(); ensureIndex();
      setTimeout(function () { input.focus(); }, 0);
    }
    function close() {
      modal.hidden = true; document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.querySelectorAll('[data-action="search"]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); open(); });
    });
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 150); });
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); modal.hidden ? open() : close(); return; }
      if (modal.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowDown') { e.preventDefault(); select(selected + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); select(selected - 1); }
      else if (e.key === 'Enter' && selected >= 0 && items[selected]) { saveRecent(input.value.trim()); location.href = items[selected].link || items[selected].url; }
      else if (e.key === 'Tab') {
        var focusables = modal.querySelectorAll('input,button,a[href]');
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  })();

  /* ---- lightbox for prose images ---- */
  (function () {
    var imgs = Array.prototype.slice.call(document.querySelectorAll('.prose img'));
    if (!imgs.length) return;
    var box = document.createElement('div');
    box.className = 'lightbox-overlay'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<button type="button" class="lightbox-close" aria-label="' + (EN ? 'Close' : '关闭') + '">×</button>' +
      '<button type="button" class="lightbox-prev" aria-label="' + (EN ? 'Previous image' : '上一张') + '">‹</button>' +
      '<img alt=""><button type="button" class="lightbox-next" aria-label="' + (EN ? 'Next image' : '下一张') + '">›</button>';
    document.body.appendChild(box);
    var view = box.querySelector('img'), idx = 0;
    function show(i) { idx = (i + imgs.length) % imgs.length; view.src = imgs[idx].currentSrc || imgs[idx].src; view.alt = imgs[idx].alt || ''; }
    function open(i) { show(i); box.classList.add('is-open'); document.body.style.overflow = 'hidden'; box.querySelector('.lightbox-close').focus(); }
    function close() { box.classList.remove('is-open'); document.body.style.overflow = ''; }
    imgs.forEach(function (img, i) { img.style.cursor = 'zoom-in'; img.addEventListener('click', function () { open(i); }); });
    box.querySelector('.lightbox-close').addEventListener('click', close);
    box.querySelector('.lightbox-prev').addEventListener('click', function () { show(idx - 1); });
    box.querySelector('.lightbox-next').addEventListener('click', function () { show(idx + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  })();

  /* ---- code copy + >400px collapse ---- */
  document.querySelectorAll('.prose pre').forEach(function (pre) {
    if (pre.querySelector('code.language-mermaid,code.language-markmap')) return;
    var wrap = document.createElement('div'); wrap.className = 'code-block';
    pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'code-copy'; btn.textContent = EN ? 'Copy' : '复制代码';
    btn.addEventListener('click', function () {
      var text = pre.innerText;
      var done = function () { btn.textContent = EN ? 'Copied' : '已复制'; setTimeout(function () { btn.textContent = EN ? 'Copy' : '复制代码'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(function () {});
    });
    wrap.appendChild(btn);
    requestAnimationFrame(function () {
      if (pre.scrollHeight > 400) {
        wrap.classList.add('is-collapsed');
        var expand = document.createElement('button');
        expand.type = 'button'; expand.className = 'code-expand-btn';
        expand.textContent = (window.__inkstoneI18n || {}).codeExpand || '展开';
        expand.addEventListener('click', function () {
          var collapsed = wrap.classList.toggle('is-collapsed');
          expand.textContent = collapsed ? ((window.__inkstoneI18n || {}).codeExpand || '展开') : ((window.__inkstoneI18n || {}).codeCollapse || '收起');
        });
        wrap.appendChild(expand);
      }
    });
  });

  /* ---- external link mark ---- */
  document.querySelectorAll('.prose a[href^="http"]').forEach(function (a) {
    if (a.hostname && a.hostname !== location.hostname) { a.target = '_blank'; a.rel = 'noopener noreferrer'; a.classList.add('external-link'); }
  });

  /* ---- memos heatmap + tag filter ---- */
  (function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.moment-card'));
    var grid = document.getElementById('heatmap-grid');
    if (grid && cards.length) {
      var counts = {};
      cards.forEach(function (c) { var d = (c.dataset.date || '').slice(0, 10); if (d) counts[d] = (counts[d] || 0) + 1; });
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var start = new Date(today); start.setDate(start.getDate() - start.getDay() - 52 * 7);
      var frag = document.createDocumentFragment();
      for (var i = 0; i < 53 * 7; i++) {
        var d = new Date(start); d.setDate(start.getDate() + i);
        var key = d.toISOString().slice(0, 10);
        var cell = document.createElement('span');
        cell.className = 'heatmap-cell';
        var n = counts[key] || 0;
        if (n) cell.dataset.level = String(Math.min(4, n));
        if (d > today) cell.style.visibility = 'hidden';
        cell.title = key + ' · ' + n + (EN ? ' memos' : ' 条');
        frag.appendChild(cell);
      }
      grid.appendChild(frag); grid.scrollLeft = grid.scrollWidth;
      var bars = document.getElementById('heatmap-bars');
      if (bars) {
        var months = new Array(12).fill(0), year = today.getFullYear();
        Object.keys(counts).forEach(function (k) { if (+k.slice(0, 4) === year) months[+k.slice(5, 7) - 1] += counts[k]; });
        var max = Math.max.apply(null, months.concat([1]));
        months.forEach(function (n, m) {
          var bar = document.createElement('div'); bar.className = 'heatmap-bar';
          bar.style.height = Math.max(4, n / max * 100) + '%';
          bar.title = (m + 1) + (EN ? '' : '月') + ' · ' + n;
          bars.appendChild(bar);
        });
      }
    }
    var filter = document.getElementById('moments-filter');
    if (filter && cards.length) {
      var tagCounts = {};
      cards.forEach(function (c) { (c.dataset.tags || '').split(',').filter(Boolean).forEach(function (t) { tagCounts[t] = (tagCounts[t] || 0) + 1; }); });
      var tags = Object.keys(tagCounts);
      if (tags.length) {
        filter.hidden = false;
        var all = document.createElement('button'); all.type = 'button'; all.textContent = EN ? 'All' : '全部'; all.className = 'is-active'; all.dataset.tag = '';
        filter.appendChild(all);
        tags.forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.textContent = '#' + t + ' ' + tagCounts[t]; b.dataset.tag = t; filter.appendChild(b); });
        filter.addEventListener('click', function (e) {
          var btn = e.target.closest('button'); if (!btn) return;
          filter.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
          var visible = 0;
          cards.forEach(function (c) {
            var show = !btn.dataset.tag || (c.dataset.tags || '').split(',').indexOf(btn.dataset.tag) >= 0;
            c.hidden = !show; if (show) visible++;
          });
          var empty = document.getElementById('moments-filter-empty');
          if (empty) empty.hidden = visible > 0;
        });
      }
    }
  })();

  /* ---- shortcode enhancements (data-* equivalents) ---- */
  // copy buttons
  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var old = btn.textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(btn.dataset.copyText).then(function () {
        btn.textContent = EN ? 'Copied' : '复制成功';
        setTimeout(function () { btn.textContent = old; }, 1600);
      }).catch(function () { btn.textContent = EN ? 'Copy failed' : '复制失败'; });
    });
  });
  // tabs (radio structure): sync panels
  document.querySelectorAll('[data-tabs]').forEach(function (tabs) {
    function sync() {
      tabs.querySelectorAll('input[type="radio"]').forEach(function (radio) {
        var panel = tabs.querySelector('[data-tab-panel="' + radio.id + '"]');
        if (panel) panel.hidden = !radio.checked;
      });
    }
    tabs.addEventListener('change', sync); sync();
  });
  // image compare slider (self-written, keeps labels/vertical via data attrs)
  document.querySelectorAll('[data-compare]').forEach(function (box) {
    var before = box.querySelector('[data-compare-before]'), after = box.querySelector('[data-compare-after]');
    if (!before || !after) return;
    box.classList.add('shortcode-image-compare');
    after.style.clipPath = 'inset(0 0 0 50%)';
    var range = document.createElement('input');
    range.type = 'range'; range.min = '0'; range.max = '100'; range.value = box.dataset.startingPoint || '50';
    range.setAttribute('aria-label', EN ? 'Compare position' : '对比位置');
    range.addEventListener('input', function () { after.style.clipPath = 'inset(0 0 0 ' + range.value + '%)'; });
    box.appendChild(range);
  });
  // rating from data-value
  document.querySelectorAll('[data-rating]').forEach(function (el) {
    var value = Math.max(0, Math.min(5, Math.round(parseFloat(el.dataset.rating || '0') * 2) / 2));
    el.classList.add('shortcode-rating');
    el.style.setProperty('--rating-pct', (value / 5 * 100) + '%');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', EN ? value + ' out of 5' : value + ' 分(满分 5)');
  });
  // iframe theme bridge (whitelist hosts)
  (function () {
    var HOSTS = [{ match: 'codepen.io', param: 'theme-id' }, { match: 'codesandbox.io', param: 'theme' }, { match: 'stackblitz.com', param: 'theme' }, { match: 'replit.com', param: 'theme' }];
    document.addEventListener('themechange', function (e) {
      var theme = e.detail && e.detail.theme === 'dark' ? 'dark' : 'light';
      document.querySelectorAll('iframe[data-theme-bridge]').forEach(function (el) {
        try {
          var u = new URL(el.src);
          var host = HOSTS.find(function (h) { return u.hostname.indexOf(h.match) !== -1; });
          if (!host || u.searchParams.get(host.param) === theme) return;
          u.searchParams.set(host.param, theme); el.src = u.toString();
        } catch (_) {}
      });
    });
  })();
  // mermaid / markmap / math / pseudocode: load on demand only
  (function () {
    var mermaidBlocks = document.querySelectorAll('code.language-mermaid');
    if (mermaidBlocks.length) {
      mermaidBlocks.forEach(function (code) {
        var div = document.createElement('div'); div.className = 'mermaid'; div.textContent = code.textContent;
        code.closest('pre').replaceWith(div);
      });
      import(CDN + '/npm/mermaid@11.14.0/dist/mermaid.esm.min.mjs').then(function (mod) {
        var mermaid = mod.default;
        function render() {
          document.querySelectorAll('.mermaid').forEach(function (el) {
            if (el.dataset.text) { el.innerHTML = el.dataset.text; el.removeAttribute('data-processed'); }
            else el.dataset.text = el.innerHTML;
          });
          mermaid.initialize({ startOnLoad: false, theme: currentTheme() === 'dark' ? 'dark' : 'neutral' });
          mermaid.run({ querySelector: '.mermaid' }).catch(function () {});
        }
        render();
        document.addEventListener('themechange', render);
      }).catch(function () {});
    }
    if (document.querySelector('code.language-markmap')) {
      window.markmap = { autoLoader: { provider: function (path) { return CDN + '/npm/' + path; } } };
      loadScript(CDN + '/npm/markmap-autoloader@0.18.12').catch(function () {});
    }
    var prose = document.querySelector('.prose');
    if (prose && /(\$\$|\\\(|\$[^$\n]+\$)/.test(prose.textContent || '')) {
      window.MathJax = { tex: { inlineMath: [['$', '$'], ['\\(', '\\)']], displayMath: [['$$', '$$'], ['\\[', '\\]']], tags: 'all' } };
      loadScript(CDN + '/npm/mathjax@4/tex-mml-chtml.js').catch(function () {});
    }
    var pseudo = document.querySelectorAll('[data-pseudocode],code.language-pseudocode');
    if (pseudo.length) {
      loadCss(CDN + '/npm/pseudocode@2.4.1/build/pseudocode.min.css');
      loadScript(CDN + '/npm/pseudocode@2.4.1/build/pseudocode.min.js').then(function () {
        pseudo.forEach(function (el) {
          var pre = document.createElement('pre'); pre.className = 'pseudocode'; pre.textContent = el.textContent;
          (el.closest('pre') || el).replaceWith(pre);
        });
        if (window.pseudocode) window.pseudocode.renderClass('pseudocode', { lineNumber: true });
      }).catch(function () {});
    }
    // song (APlayer+MetingJS) / swiper via data attrs
    document.querySelectorAll('[data-song]').forEach(function (el) {
      loadCss(CDN + '/npm/aplayer@1.10.1/dist/APlayer.min.css');
      loadScript(CDN + '/npm/aplayer@1.10.1/dist/APlayer.min.js')
        .then(function () { return loadScript(CDN + '/npm/meting@2.0.2/dist/Meting.min.js'); })
        .then(function () {
          var m = document.createElement('meting-js');
          m.setAttribute('server', el.dataset.server || 'netease');
          m.setAttribute('type', el.dataset.type || 'song');
          m.setAttribute('id', el.dataset.song);
          if (el.dataset.api) m.setAttribute('api', el.dataset.api);
          el.replaceWith(m);
        }).catch(function () { el.textContent = EN ? 'Player failed to load.' : '播放器加载失败。'; });
    });
  })();

  /* ---- special data pages (gallery/swiper JSON, sample + empty) ---- */
  document.querySelectorAll('[data-special]').forEach(function (rootEl) {
    var kind = rootEl.dataset.special, source = rootEl.dataset.source, sample = rootEl.dataset.sample === '1';
    var samples = {
      gallery: [{ src: 'https://picsum.photos/seed/ink1/800/600', alt: '示例一' }, { src: 'https://picsum.photos/seed/ink2/800/600', alt: '示例二' }, { src: 'https://picsum.photos/seed/ink3/800/600', alt: '示例三' }]
    };
    function render(items, isSample) {
      if (!items || !items.length) { rootEl.innerHTML = '<p class="empty-state">' + (EN ? 'Nothing here yet.' : '这里还没有内容。') + '</p>'; return; }
      rootEl.innerHTML = (isSample ? '<p><span class="sample-badge">' + (EN ? 'Sample' : '示例') + '</span></p>' : '') +
        '<div class="links-grid">' + items.map(function (it) {
          return '<figure><img src="' + esc(it.src || it.cover || '') + '" alt="' + esc(it.alt || it.title || '') + '" loading="lazy" style="width:100%;border-radius:8px"><figcaption>' + esc(it.alt || it.title || '') + '</figcaption></figure>';
        }).join('') + '</div>';
    }
    if (source) fetch(source).then(function (r) { return r.json(); }).then(function (d) { render(Array.isArray(d) ? d : d.items, false); })
      .catch(function () { rootEl.innerHTML = '<p class="empty-state">' + (EN ? 'Failed to load data.' : '数据源加载失败。') + '</p>'; });
    else if (sample && samples[kind]) render(samples[kind], true);
    else render([], false);
  });

  /* ---- little-guy demo controls + sidebar toggle ---- */
  (function () {
    var status = document.getElementById('guy-status');
    function guy() { return window.inkstoneLittleGuy; }
    document.querySelectorAll('[data-guy-skin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var g = guy(); if (!g) return;
        g.enable(); g.set({ skin: btn.dataset.guySkin });
        if (status) status.textContent = (EN ? 'Current skin: ' : '当前皮肤：') + btn.textContent.trim();
      });
    });
    document.querySelectorAll('[data-guy-action]').forEach(function (btn) {
      btn.addEventListener('click', function () { var g = guy(); if (g) { g.enable(); g.action(btn.dataset.guyAction); } });
    });
    var size = document.getElementById('guy-size');
    if (size) size.addEventListener('change', function () { var g = guy(); if (g) g.set({ size: parseFloat(size.value) }); });
    var toggleBtn = document.getElementById('little-guy-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', function () {
      var g = guy(); if (!g) return;
      g.toggle();
      var on = toggleBtn.getAttribute('aria-pressed') !== 'true';
      toggleBtn.setAttribute('aria-pressed', String(on));
    });
  })();
})();
