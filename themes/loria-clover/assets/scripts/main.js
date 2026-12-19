/* =====================================================================
 * Writecho — 听见笔尖回声
 * Theme JS: dark mode / search / progress / back-to-top / TOC / heatmap / code-copy
 * ===================================================================== */
(function () {
  'use strict';

  /* ---------- 0. 读取主题配置（base.html 注入到 data 属性） ---------- */
  var rootEl = document.documentElement;
  var dataEl = document.getElementById('loria-clover-config');
  var cfg = {
    themeMode: 'auto',
    showReadingProgress: true,
    showBackToTop: true,
    showCodeCopy: true,
    showToc: true,
    showSearch: true,
    memosShowHeatmap: true
  };
  if (dataEl) {
    try {
      Object.assign(cfg, JSON.parse(dataEl.textContent || '{}'));
    } catch (e) { /* keep defaults */ }
  }

  /* ---------- 1. 主题模式：auto / light / dark / user ---------- */
  var STORAGE_KEY = 'loria-clover-theme';
  function getStoredTheme() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function setStoredTheme(v) {
    try { localStorage.setItem(STORAGE_KEY, v); } catch (e) { /* ignore */ }
  }
  function systemPrefersDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function applyTheme(mode) {
    if (mode === 'dark') {
      rootEl.setAttribute('data-theme', 'dark');
    } else {
      rootEl.removeAttribute('data-theme');
    }
  }
  function resolveAndApply() {
    var stored = getStoredTheme();
    var defaultMode = cfg.themeMode || 'auto';
    var mode;
    if (stored === 'dark' || stored === 'light') {
      mode = stored;
    } else if (defaultMode === 'dark') {
      mode = 'dark';
    } else if (defaultMode === 'light') {
      mode = 'light';
    } else {
      // auto / user
      mode = systemPrefersDark() ? 'dark' : 'light';
    }
    applyTheme(mode);
    return mode;
  }
  resolveAndApply();
  // 跟随系统切换（仅当用户没主动选过时生效）
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var handler = function () {
      if (!getStoredTheme()) resolveAndApply();
    };
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else if (mq.addListener) mq.addListener(handler);
  }
  // 顶栏按钮
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action="toggle-theme"]');
    if (!btn) return;
    e.preventDefault();
    var current = rootEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setStoredTheme(next);
  });

  /* ---------- 2. 阅读进度条（仅文章页 + ≥1.5 屏才显示） ---------- */
  function initReadingProgress() {
    if (!cfg.showReadingProgress) return;
    var bar = document.getElementById('reading-progress');
    if (!bar) return;
    var article = document.querySelector('.post-content');
    if (!article) return;
    function update() {
      var rect = article.getBoundingClientRect();
      var total = article.offsetHeight - window.innerHeight;
      if (total <= 0) { bar.style.width = '0'; return; }
      var scrolled = -rect.top;
      var percent = Math.max(0, Math.min(100, (scrolled / total) * 100));
      bar.style.width = percent + '%';
    }
    if (article.offsetHeight < window.innerHeight * 1.5) return;
    bar.style.display = 'block';
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  /* ---------- 3. 回顶按钮 ---------- */
  function initBackToTop() {
    if (!cfg.showBackToTop) return;
    var btn = document.getElementById('back-to-top');
    if (!btn) return;
    function check() {
      if (window.pageYOffset > 300) btn.classList.add('is-visible');
      else btn.classList.remove('is-visible');
    }
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  /* ---------- 4. 代码复制 ---------- */
  function initCodeCopy() {
    if (!cfg.showCodeCopy) return;
    var pres = document.querySelectorAll('.post-content pre');
    pres.forEach(function (pre) {
      if (pre.querySelector('.code-copy')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy';
      btn.textContent = '复制';
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code') || pre;
        var text = code.innerText || code.textContent || '';
        var done = function () {
          btn.classList.add('is-copied');
          btn.textContent = '已复制';
          setTimeout(function () {
            btn.classList.remove('is-copied');
            btn.textContent = '复制';
          }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {
            // 降级
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed'; ta.style.left = '-9999px';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); done(); } catch (e) {}
            document.body.removeChild(ta);
          });
        } else {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed'; ta.style.left = '-9999px';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
      pre.appendChild(btn);
    });
  }

  /* ---------- 5. TOC 折叠 + 滚动激活（桌面侧栏 + 手机 details 两份目录同步高亮） ---------- */
  function initToc() {
    if (!cfg.showToc) return;
    var tocs = document.querySelectorAll('.post-toc, .post-toc-mobile');
    if (!tocs.length) return;
    // 桌面侧栏标题点击折叠（手机端是原生 <details>，不需要 JS）
    var aside = document.querySelector('.post-toc');
    if (aside) {
      var titleEl = aside.querySelector('.post-toc-title');
      if (titleEl) {
        titleEl.addEventListener('click', function () {
          aside.classList.toggle('is-collapsed');
        });
      }
    }
    // active 高亮：两份目录的链接指向同一批锚点，一起标
    var article = document.querySelector('.post-content');
    var links = document.querySelectorAll('.post-toc a[href^="#"], .post-toc-mobile a[href^="#"]');
    if (!article || !links.length) return;
    var seen = {};
    var headings = [];
    links.forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      if (!id || seen[id]) return;
      var h = document.getElementById(id);
      if (!h) return;
      seen[id] = true;
      headings.push({ id: id, h: h });
    });
    if (!headings.length) return;
    function onScroll() {
      var pos = window.scrollY + 120;
      var activeId = null;
      for (var i = 0; i < headings.length; i++) {
        var top = headings[i].h.getBoundingClientRect().top + window.scrollY;
        if (top <= pos) activeId = headings[i].id;
        else break;
      }
      links.forEach(function (a) {
        var id = decodeURIComponent(a.getAttribute('href').slice(1));
        a.classList.toggle('is-active', id === activeId);
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 5b. 手机汉堡菜单（≤820px 下拉面板） ---------- */
  function initMobileMenu() {
    var header = document.getElementById('site-header');
    var toggle = document.querySelector('[data-action="toggle-menu"]');
    var panel = document.getElementById('nav-panel');
    if (!header || !toggle || !panel) return;
    function isOpen() { return header.classList.contains('menu-open'); }
    function setOpen(open) {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    }
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!isOpen());
    });
    // 点导航链接后收起
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    // 点面板外关闭
    document.addEventListener('click', function (e) {
      if (isOpen() && !header.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });
    // 拉宽到桌面时复位，避免残留展开状态
    if (window.matchMedia) {
      var mq = window.matchMedia('(min-width: 821px)');
      var onChange = function () { if (mq.matches) setOpen(false); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------- 6. Memos 闪念热力图 ---------- */
  function initHeatmap() {
    if (!cfg.memosShowHeatmap) return;
    var grid = document.getElementById('heatmap-grid');
    if (!grid) return;
    var memos = document.querySelectorAll('.memo[data-date]');
    var counts = {};
    memos.forEach(function (m) {
      var d = m.getAttribute('data-date');
      if (!d) return;
      counts[d] = (counts[d] || 0) + 1;
    });
    // 53 周 × 7 天，从今天往前推
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    // grid-auto-flow: column；逐列填，每列 7 天（周日→周六），从最早一周开始
    var totalDays = 53 * 7;
    // 找到 (今天 - 53 周) 那个周日
    var endSunday = new Date(today);
    endSunday.setDate(today.getDate() - today.getDay() + 6); // 本周六
    var startSunday = new Date(endSunday);
    startSunday.setDate(endSunday.getDate() - totalDays + 1);
    var fragments = document.createDocumentFragment();
    var cur = new Date(startSunday);
    for (var i = 0; i < totalDays; i++) {
      var iso = cur.getFullYear() + '-' + String(cur.getMonth()+1).padStart(2,'0') + '-' + String(cur.getDate()).padStart(2,'0');
      var n = counts[iso] || 0;
      var level = n === 0 ? 0 : (n === 1 ? 1 : (n === 2 ? 2 : (n <= 4 ? 3 : 4)));
      var cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      if (level > 0) cell.setAttribute('data-level', String(level));
      if (cur > today) cell.style.visibility = 'hidden';
      cell.title = iso + (n > 0 ? ' · ' + n + ' 条' : '');
      fragments.appendChild(cell);
      cur.setDate(cur.getDate() + 1);
    }
    grid.innerHTML = '';
    grid.appendChild(fragments);
    // 手机端柱状图（）：今年 1–12 月聚合，每根柱子一个月，
    // 四叶草绿柱（主题色）、零值灰短横、柱顶数字、月标签，无轴无图例。PC 端仍是上方热力图。
    var bars = document.getElementById('heatmap-bars');
    if (bars) {
      var year = today.getFullYear();
      var months = [0,0,0,0,0,0,0,0,0,0,0,0], max = 1;
      Object.keys(counts).forEach(function (key) {
        var parts = key.split('-');
        if (parseInt(parts[0], 10) !== year) return;
        var m = parseInt(parts[1], 10) - 1;
        if (m < 0 || m > 11) return;
        months[m] += counts[key];
        if (months[m] > max) max = months[m];
      });
      bars.innerHTML = months.map(function (c, i) {
        var h = c === 0 ? 3 : Math.max(8, Math.round(c / max * 72));
        return '<div class="heatmap-bar-col' + (c === 0 ? ' is-zero' : '') + '" title="' + year + ' 年 ' + (i + 1) + ' 月 · ' + c + ' 条">'
          + '<span class="heatmap-bar-num">' + (c ? c : '') + '</span>'
          + '<span class="heatmap-bar" style="height:' + h + 'px"></span>'
          + '<span class="heatmap-bar-label">' + (i + 1) + '月</span></div>';
      }).join('');
    }
  }

  /* ---------- 7. 全屏搜索 ---------- */
  function initSearch() {
    if (!cfg.showSearch) return;
    var modal = document.getElementById('search-modal');
    if (!modal) return;
    var input = modal.querySelector('.search-modal-input');
    var resultsEl = modal.querySelector('.search-modal-results');
    var emptyEl = modal.querySelector('.search-modal-empty');
    var index = null;
    var loading = false;
    var activeIndex = -1;

    function open() {
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      setTimeout(function () { input && input.focus(); }, 30);
      ensureIndex();
    }
    function close() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      input.value = '';
      activeIndex = -1;
      render([]);
    }

    function ensureIndex() {
      if (index || loading) return;
      loading = true;
      fetch('/api/search.json', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (data) {
          index = Array.isArray(data) ? data : [];
          loading = false;
          if (input.value) doSearch(input.value);
        })
        .catch(function () { index = []; loading = false; });
    }

    function escape(html) {
      return String(html || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function highlight(text, q) {
      if (!q) return escape(text);
      var safe = escape(text);
      var safeQ = escape(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try {
        return safe.replace(new RegExp(safeQ, 'gi'), '<mark>$&</mark>');
      } catch (e) { return safe; }
    }
    function snippet(content, q) {
      var c = String(content || '').replace(/\s+/g, ' ').trim();
      if (!c) return '';
      var i = q ? c.toLowerCase().indexOf(q.toLowerCase()) : -1;
      if (i < 0) return c.slice(0, 120);
      var start = Math.max(0, i - 40);
      var end = Math.min(c.length, i + q.length + 80);
      return (start > 0 ? '…' : '') + c.slice(start, end) + (end < c.length ? '…' : '');
    }
    function score(entry, q) {
      var ql = q.toLowerCase();
      var s = 0;
      if (entry.title && entry.title.toLowerCase().indexOf(ql) >= 0) s += 5;
      if (entry.tags && entry.tags.some(function (t) { return String(t).toLowerCase().indexOf(ql) >= 0; })) s += 3;
      if (entry.content && entry.content.toLowerCase().indexOf(ql) >= 0) s += 1;
      return s;
    }
    function doSearch(q) {
      activeIndex = -1;
      if (!q || !q.trim()) return render([]);
      if (!index) return render([], '索引加载中…');
      var ql = q.trim();
      var hits = index.map(function (e) { return { entry: e, s: score(e, ql) }; })
        .filter(function (x) { return x.s > 0; })
        .sort(function (a, b) { return b.s - a.s; })
        .slice(0, 30)
        .map(function (x) { return x.entry; });
      render(hits, hits.length ? '' : '没有找到「' + escape(ql) + '」相关内容', ql);
    }
    function render(hits, emptyMsg, q) {
      resultsEl.innerHTML = '';
      if (!hits.length) {
        emptyEl.textContent = emptyMsg || '';
        emptyEl.style.display = emptyMsg ? 'block' : 'none';
        return;
      }
      emptyEl.style.display = 'none';
      hits.forEach(function (h, i) {
        var a = document.createElement('a');
        a.className = 'search-result';
        a.href = h.link || '#';
        a.setAttribute('data-index', String(i));
        a.innerHTML =
          '<h3 class="search-result-title">' + highlight(h.title || '(无标题)', q) + '</h3>' +
          '<p class="search-result-snippet">' + highlight(snippet(h.content, q), q) + '</p>';
        resultsEl.appendChild(a);
      });
    }
    function moveActive(delta) {
      var items = resultsEl.querySelectorAll('.search-result');
      if (!items.length) return;
      activeIndex = (activeIndex + delta + items.length) % items.length;
      items.forEach(function (el, i) {
        if (i === activeIndex) {
          el.classList.add('is-active');
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('is-active');
        }
      });
    }

    if (input) {
      var t;
      input.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { doSearch(input.value); }, 80);
      });
    }

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-action="open-search"]');
      if (trigger) { e.preventDefault(); open(); return; }
      if (e.target === modal) { close(); return; }
      var dismiss = e.target.closest('[data-action="close-search"]');
      if (dismiss) { e.preventDefault(); close(); return; }
    });
    document.addEventListener('keydown', function (e) {
      if (modal.classList.contains('is-open')) {
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); return; }
        if (e.key === 'Enter') {
          var items = resultsEl.querySelectorAll('.search-result');
          if (activeIndex >= 0 && items[activeIndex]) {
            window.location.href = items[activeIndex].href;
            e.preventDefault();
          }
          return;
        }
        return;
      }
      // 全局快捷键：/ 或 Cmd/Ctrl+K
      var tag = (e.target && e.target.tagName) || '';
      var inForm = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);
      if (!inForm && (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey)) {
        e.preventDefault(); open();
      } else if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault(); open();
      }
    });
  }

  /* ---------- 8. 当前菜单高亮 ---------- */
  function initActiveNav() {
    var path = window.location.pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '/');
    document.querySelectorAll('.site-nav a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || href === '#') return;
      var hp;
      try { hp = new URL(href, window.location.origin).pathname; } catch (e) { return; }
      hp = hp.replace(/\/index\.html$/, '/').replace(/\/+$/, '/');
      if ((hp === '/' && path === '/') || (hp !== '/' && path.indexOf(hp) === 0)) {
        a.classList.add('is-active');
      }
    });
    /* 二级菜单命中时，一级菜单（如「期刊」）也高亮 */
    document.querySelectorAll('.nav-sub a.is-active').forEach(function (a) {
      var wrap = a.closest('.nav-has-sub');
      var top = wrap && wrap.querySelector(':scope > a');
      if (top) top.classList.add('is-active');
    });
  }

  /* ---------- 9. 站外链接新标签页打开 ---------- */
  // 文章正文、闪念、友链、页脚、关于页，以及评论区（Waline 动态渲染）里的
  // http/https 外链统一 target=_blank；站内链接、锚点、mailto/tel 不动。
  var INTERNAL_HOSTS = {}; INTERNAL_HOSTS[window.location.hostname] = true;
  function markExternalLink(a) {
    if (!a || !a.getAttribute) return;
    var href = a.getAttribute('href');
    if (!href) return;
    var url;
    try { url = new URL(href, window.location.href); } catch (e) { return; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (url.hostname === window.location.hostname) return;
    if (INTERNAL_HOSTS[url.hostname]) return;
    a.setAttribute('target', '_blank');
    var rel = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
    ['noopener', 'noreferrer'].forEach(function (token) {
      if (rel.indexOf(token) < 0) rel.push(token);
    });
    a.setAttribute('rel', rel.join(' '));
  }
  function markExternalLinks(root) {
    var scope = root && root.querySelectorAll ? root : document;
    if (scope.tagName === 'A') markExternalLink(scope);
    scope.querySelectorAll('a[href]').forEach(markExternalLink);
  }
  function initExternalLinks() {
    markExternalLinks(document);
    // 评论区等动态内容：Waline 异步渲染/翻页后新出现的链接也要处理
    if (window.MutationObserver && document.body) {
      var observer = new MutationObserver(function (mutations) {
        mutations.forEach(function (m) {
          m.addedNodes.forEach(function (node) {
            if (node.nodeType === 1) markExternalLinks(node);
          });
          if (m.type === 'attributes' && m.target.tagName === 'A') {
            markExternalLink(m.target);
          }
        });
      });
      observer.observe(document.body, {
        childList: true, subtree: true,
        attributes: true, attributeFilter: ['href']
      });
    }
    // 兜底：点击瞬间再确认一次（覆盖任何漏网的动态链接）
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (a) markExternalLink(a);
    }, true);
  }

  /* ---------- 启动 ---------- */
  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else { fn(); }
  }
  ready(function () {
    initReadingProgress();
    initBackToTop();
    initCodeCopy();
    initToc();
    initMobileMenu();
    initHeatmap();
    initSearch();
    initActiveNav();
    initExternalLinks();
  });
})();

/* loria-clover: 导航当前页高亮 */
(function(){try{var path=location.pathname;document.querySelectorAll('.site-nav a').forEach(function(a){var href=a.getAttribute('href');if(!href)return;var norm=href.endsWith('/')?href:href+'/';if(path===href||path===norm||(href!=='/'&&path.indexOf(norm)===0))a.classList.add('is-active');});}catch(e){}})();

/* 住客·萤火虫（2026-12-19 v6）：全页住客，不只页脚。
   absolute + 页面坐标住在页面上：滑动时随页面一起走，趴着的横线
   滑到哪它滑到哪，落脚点不飘；滚动停稳后若已滑出视口，就从滑走
   的方向飞回视口、落到当前屏幕里真实存在的横线（分隔线/卡片边/
   标题下沿/页脚线等）上，随机选线+随机横向位置，不压字；找不到
   线时落屏幕边缘。pointer-events:none，不挡点击、不挡阅读。
   飞行路线每次现编：3–5 个随机途经点、随机抬升/横摆/倾斜/时长，
   偶尔大 S 弯、悬停。没人点也自己飞，但克制：每 35–60 秒才
   随机起飞一次（首次 14–22 秒），不连跳；夜里每 4–9 秒随机
   双闪/三闪，光晕放大。
   鼠标靠近/手机点附近会躲。切后台停；prefers-reduced-motion 不飞
   （滑出视口后停稳时直接换到视口内的落点，不做动画）。 */
(function () {
  'use strict';
  var fly = document.getElementById('loria-firefly');
  if (!fly) return;
  /* 挪到 body 下：absolute 坐标才以整个页面为原点（页脚有 position:relative，
     留在页脚里坐标会以页脚为原点） */
  if (document.body && fly.parentNode !== document.body) document.body.appendChild(fly);
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  var glow = fly.querySelector('.ff-glow');
  var svg = fly.querySelector('svg');
  var flying = false, armed = true, cooldownUntil = 0, clickCooldownUntil = 0;
  var scrolling = false, returnPending = false;
  /* 当前落点（页面坐标，萤火虫中心）：滑动时不改它，它就钉在原地随页走 */
  var current = { x: window.scrollX + window.innerWidth * 0.82, y: window.scrollY + window.innerHeight * 0.86 };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function toPage(vp) { return { x: vp.x + window.scrollX, y: vp.y + window.scrollY }; }
  function toViewport(page) { return { x: page.x - window.scrollX, y: page.y - window.scrollY }; }
  function inSafeZone(vp) {
    return vp.x >= 14 && vp.x <= window.innerWidth - 14 &&
      vp.y >= 36 && vp.y <= window.innerHeight - 30;
  }

  /* 收集当前屏幕里的横线：元素的上/下边沿，宽度够、位置在安全区内 */
  var LINE_SEL = 'hr,.site-header,.hero,.post-card,.memo-card,.link-card,.category-card,' +
    '.article-body h2,.article-body blockquote,.site-footer,.footer-nav,.footer-bottom,' +
    '.section-head,.archive-year,.tag-cloud,.toc,.post-nav,.comment-section';
  function visibleLines() {
    var lines = [], vh = window.innerHeight, vw = window.innerWidth;
    document.querySelectorAll(LINE_SEL).forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width < 120 || r.bottom < 30 || r.top > vh - 30) return;
      [r.top, r.bottom].forEach(function (y) {
        if (y > 36 && y < vh - 36) {
          lines.push({ y: y, x0: clamp(r.left + 14, 18, vw - 18), x1: clamp(r.right - 14, 18, vw - 18) });
        }
      });
    });
    return lines;
  }
  /* 随机落点（视口坐标）：优先当前屏幕里的横线，其次屏幕边缘 */
  function randomPerch() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var cur = toViewport(current);
    for (var tries = 0; tries < 14; tries++) {
      var pt;
      var lines = visibleLines();
      if (lines.length && Math.random() < 0.85) {
        var ln = pick(lines);
        pt = { x: rnd(ln.x0, Math.max(ln.x0 + 1, ln.x1)), y: ln.y };
      } else {
        /* 边缘落点：左右贴边或上下贴边，不压正文中间 */
        var side = pick(['l', 'r', 't', 'b']);
        if (side === 'l') pt = { x: rnd(16, 34), y: rnd(60, vh - 60) };
        else if (side === 'r') pt = { x: vw - rnd(16, 34), y: rnd(60, vh - 60) };
        else if (side === 't') pt = { x: rnd(40, vw - 40), y: rnd(44, 66) };
        else pt = { x: rnd(40, vw - 40), y: vh - rnd(28, 52) };
      }
      if (Math.hypot(pt.x - cur.x, pt.y - cur.y) > 150) return pt;
    }
    return { x: clamp(vw - cur.x, 24, vw - 24), y: clamp(vh - cur.y, 50, vh - 50) };
  }
  function place(pt) {
    fly.style.left = (pt.x - 11) + 'px';
    fly.style.top = (pt.y - 14) + 'px';
  }
  function center() {
    var r = fly.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function updateLit() {
    var h = new Date().getHours();
    var night = h >= 19 || h < 6;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    fly.classList.toggle('is-lit', night || dark);
  }
  updateLit();
  place(current);
  new MutationObserver(updateLit).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (flying) return;
      current.x = clamp(current.x, window.scrollX + 18, window.scrollX + window.innerWidth - 18);
      place(current);
      if (!inSafeZone(toViewport(current))) maybeReturn();
    }, 150);
  });

  /* 真萤火虫式闪光：随机双闪/三闪，光晕同步放大（远低于光敏上限） */
  function blink() {
    if (reduceMotion || !glow || !glow.animate) return;
    var lit = fly.classList.contains('is-lit');
    var base = lit ? 0.55 : 0.05, peak = lit ? 1 : 0.55;
    var flashes = pick([2, 2, 3]), frames = [{ opacity: base, transform: 'scale(1)' }];
    var t = 0, marks = [];
    for (var i = 0; i < flashes; i++) {
      var up = rnd(90, 150), down = rnd(130, 220), gap = rnd(120, 260);
      marks.push([t + up, peak, rnd(1.7, 2.3)]);
      marks.push([t + up + down, 0.04, 0.8]);
      t += up + down + gap;
    }
    var total = t + 160;
    marks.forEach(function (m) {
      frames.push({ opacity: m[1], transform: 'scale(' + m[2].toFixed(2) + ')', offset: m[0] / total });
    });
    frames.push({ opacity: base, transform: 'scale(1)', offset: 1 });
    glow.animate(frames, { duration: total, easing: 'ease-in-out' });
  }

  function flee() {
    if (flying || document.hidden) return;
    /* 滑动中不起飞：先钉在页面原地随页走，停稳后再飞（maybeReturn） */
    if (scrolling) { returnPending = true; return; }
    var vw = window.innerWidth, vh = window.innerHeight;
    var start = toViewport(current);
    /* 已滑出视口很远：先把起点收到视口外沿（它在屏幕外，用户看不见），
       再从滑走的方向飞进来，而不是隔着几千像素硬飞 */
    if (start.x < -24 || start.x > vw + 24 || start.y < -24 || start.y > vh + 24) {
      start = { x: clamp(start.x, -16, vw + 16), y: clamp(start.y, -16, vh + 16) };
      current = toPage(start);
      place(current);
    }
    var nextVp = randomPerch();
    var next = toPage(nextVp);
    var dx = nextVp.x - start.x, dy = nextVp.y - start.y;
    var dist = Math.hypot(dx, dy);
    flying = true; armed = false;
    cooldownUntil = Date.now() + 18000;
    if (svg) svg.style.transform = dx < 0 ? 'scaleX(-1)' : '';
    fly.classList.add('is-flying');
    blink();
    var hops = 3 + Math.floor(Math.random() * 3);
    var bigS = Math.random() < 0.22;
    var hoverAt = Math.random() < 0.25 ? 1 + Math.floor(Math.random() * (hops - 1)) : -1;
    var frames = [{ transform: 'translate(0,0) rotate(0deg)', offset: 0 }];
    var weights = [], wsum = 0, i, j;
    for (i = 1; i <= hops; i++) { var w = rnd(0.6, 1.5); weights.push(w); wsum += w; }
    var acc = 0;
    for (j = 1; j < hops; j++) {
      acc += weights[j - 1] / wsum;
      var t = j / hops;
      var lift = Math.sin(t * Math.PI) * rnd(24, 90) + rnd(-10, 26);
      var sway = bigS ? Math.sin(t * Math.PI * 2) * rnd(30, 60) : rnd(-38, 38);
      var x = clamp(start.x + dx * t + sway, 14, vw - 14) - start.x;
      var y = clamp(start.y + dy * t - lift + rnd(-12, 14), 30, vh - 24) - start.y;
      var rot = (dx < 0 ? 1 : -1) * rnd(2, 16) * (Math.random() < 0.3 ? -1 : 1);
      frames.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)', offset: Math.min(0.96, acc) });
      if (j === hoverAt) {
        frames.push({ transform: 'translate(' + (x + rnd(-7, 7)).toFixed(1) + 'px,' + (y + rnd(-8, -2)).toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)', offset: Math.min(0.97, acc + rnd(0.08, 0.16)) });
      }
    }
    frames.push({ transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(0deg)', offset: 1 });
    frames.sort(function (a, b) { return a.offset - b.offset; });
    var duration = Math.round(Math.min(3200, Math.max(1400, dist * rnd(3.6, 5.6) + rnd(0, 600))));
    var anim = fly.animate(frames, { duration: duration, easing: pick(['cubic-bezier(.45,.05,.35,1)', 'ease-in-out', 'cubic-bezier(.3,.7,.4,1)']) });
    anim.onfinish = function () {
      current = next;
      place(current);
      fly.classList.remove('is-flying');
      flying = false;
      /* 落稳后安静待着：鼠标躲避冷却 18 秒、点击躲避冷却 4 秒，不连跳 */
      cooldownUntil = Date.now() + 18000;
      clickCooldownUntil = Date.now() + 4000;
      blink();
      /* 飞的途中用户滑走了：落稳后立刻再判断要不要飞回视口 */
      if (returnPending && !scrolling) { returnPending = false; maybeReturn(); }
    };
  }

  /* 滚动停稳后：已滑出视口（或贴边）就飞回视口内的落点；
     还在视口里就继续趴原来的线（落脚点没丢），不乱飞 */
  function maybeReturn() {
    if (document.hidden || scrolling) return;
    if (flying) { returnPending = true; return; }
    if (!inSafeZone(toViewport(current))) {
      if (reduceMotion) { current = toPage(randomPerch()); place(current); }
      else flee();
    }
  }

  if (!reduceMotion && finePointer) {
    var ticking = false, lastX = 0, lastY = 0;
    document.addEventListener('pointermove', function (e) {
      lastX = e.clientX; lastY = e.clientY;
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var c = center();
        var d = Math.hypot(lastX - c.x, lastY - c.y);
        if (d > 180) armed = true;
        if (armed && !flying && d < 85 && Date.now() > cooldownUntil) flee();
      });
    }, { passive: true });
  }
  if (!reduceMotion) {
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a,button,summary,input,textarea,select,label')) return;
      var c = center();
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) < 90 && !flying && Date.now() > clickCooldownUntil) flee();
    });
  }
  /* 滑动中：萤火虫钉在页面原地随页走（absolute 页面坐标，什么都不用做），
     只标记状态、暂停起飞；停稳（scrollend 或 450ms 无滚动事件，含惯性
     滑动结束）后再判断：滑出视口就飞回视口内的落点 */
  var scrollTimer = null;
  function onScrollSettled() {
    clearTimeout(scrollTimer);
    scrolling = false;
    returnPending = false;
    maybeReturn();
  }
  window.addEventListener('scroll', function () {
    scrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(onScrollSettled, 450);
  }, { passive: true });
  /* scrollend 也等一小段安静期：连续点滑/滚轮一格格滚时，
     两次滑动之间不算停稳，不急着起飞 */
  window.addEventListener('scrollend', function () {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(onScrollSettled, 280);
  }, { passive: true });

  /* 自己逛 + 自己闪：全页活动，没人点也飞；切后台停 */
  if (!reduceMotion) {
    var wanderTimer = null, flashTimer = null;
    function scheduleWander(first) {
      clearTimeout(wanderTimer);
      if (document.hidden) return;
      wanderTimer = setTimeout(function () {
        /* 滑动中、或已滑出视口等停稳飞回时，不另起飞 */
        if (!document.hidden && !flying && !scrolling && inSafeZone(toViewport(current))) flee();
        scheduleWander(false);
      }, first ? rnd(14000, 22000) : rnd(35000, 60000));
    }
    function scheduleFlash() {
      clearTimeout(flashTimer);
      if (document.hidden) return;
      flashTimer = setTimeout(function () {
        if (!document.hidden && fly.classList.contains('is-lit')) blink();
        scheduleFlash();
      }, rnd(4000, 9000));
    }
    scheduleWander(true);
    scheduleFlash();
    document.addEventListener('visibilitychange', function () { scheduleWander(true); scheduleFlash(); });
  }
})();
