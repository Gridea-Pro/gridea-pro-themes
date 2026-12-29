// Leon Photo for Gridea Pro — scheme / search / toc / pagination / heatmap. Ported by Loria.
(function () {
  'use strict';
  var root = document.documentElement;

  /* 深浅模式：auto / light / dark 三态循环，跟随系统 + 手动 + 记忆 */
  var meta = document.querySelector('meta[name="color-scheme"]');
  function applyScheme(mode, save) {
    if (mode !== 'light' && mode !== 'dark') mode = 'auto';
    root.dataset.themeMode = mode;
    var dark = mode === 'dark' ||
      (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.scheme = dark ? 'dark' : 'light';
    if (meta) meta.content = mode === 'auto' ? 'light dark' : mode;
    var toggle = document.getElementById('theme-toggle-button');
    if (toggle) {
      var label = mode === 'dark' ? '深色' : mode === 'light' ? '浅色' : '跟随系统';
      toggle.title = '深浅模式：' + label + '（点击切换）';
      toggle.setAttribute('aria-label', '深浅模式：' + label + '，点击切换');
    }
    if (save) { try { localStorage.setItem('leon-photo-color-scheme', mode); } catch (e) {} }
  }
  applyScheme(root.dataset.themeMode || 'auto', false);
  var schemeToggle = document.getElementById('theme-toggle-button');
  if (schemeToggle) {
    schemeToggle.addEventListener('click', function () {
      var order = ['auto', 'light', 'dark'];
      var next = order[(order.indexOf(root.dataset.themeMode || 'auto') + 1) % order.length];
      applyScheme(next, true);
    });
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if ((root.dataset.themeMode || 'auto') === 'auto') applyScheme('auto', false);
  });
  window.addEventListener('storage', function (e) {
    if (e.key === 'leon-photo-color-scheme') applyScheme(e.newValue || 'auto', false);
  });

  /* 菜单当前项荧光笔高亮：精确匹配优先，其次最长路径前缀 */
  (function () {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    var best = null, bestLen = -1;
    document.querySelectorAll('#menu-top a').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) !== '/') return;
      var norm = href.endsWith('/') ? href : href + '/';
      var cur = path.endsWith('/') ? path : path + '/';
      if (norm === cur) { best = a; bestLen = 1e9; }
      else if (norm !== '/' && cur.indexOf(norm) === 0 && norm.length > bestLen) { best = a; bestLen = norm.length; }
    });
    if (best) {
      best.classList.add('is-current');
      best.setAttribute('aria-current', 'page');
    }
  })();

  /* 回到顶部（右栏图标行，滚动后出现） */
  var backTop = document.getElementById('scroll-top-button');
  if (backTop) {
    var onScroll = function () { backTop.classList.toggle('visible', window.scrollY > 400); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backTop.addEventListener('click', function () {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* 文章页返回箭头 */
  var backBtn = document.getElementById('back-button');
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      if (history.length > 1) history.back();
      else location.href = '/';
    });
  }

  /* 数字分页：由 prev/next URL 推导各页链接（Gridea pagination 只给前后页） */
  document.querySelectorAll('.pagination[data-total]').forEach(function (nav) {
    var current = parseInt(nav.dataset.current, 10);
    var total = parseInt(nav.dataset.total, 10);
    if (!current || !total || total < 2) return;
    var sample = nav.dataset.next || nav.dataset.prev || '';
    var match = sample.match(/^(.*\/)page\/(\d+)\/?$/);
    if (!match) return;
    var base = match[1];
    var urlFor = function (n) { return n === 1 ? base : base + 'page/' + n + '/'; };
    var pages = [];
    var push = function (n) { if (pages.indexOf(n) < 0) pages.push(n); };
    push(1);
    for (var n = current - 2; n <= current + 2; n++) {
      if (n >= 1 && n <= total) push(n);
    }
    push(total);
    pages.sort(function (a, b) { return a - b; });
    var html = '';
    var prevN = 0;
    pages.forEach(function (n) {
      if (prevN && n - prevN > 1) html += '<span class="page-sep" aria-hidden="true">…</span>';
      if (n === current) {
        html += '<span class="page-num is-current" aria-current="page">' + n + '</span>';
      } else {
        html += '<a class="page-num" href="' + urlFor(n) + '" aria-label="第 ' + n + ' 页">' + n + '</a>';
      }
      prevN = n;
    });
    var holder = nav.querySelector('.page-numbers');
    if (holder) holder.innerHTML = html;
  });

  /* 目录 scrollspy：IntersectionObserver 高亮当前章节（CSS :target-current 为渐进增强） */
  (function () {
    var navs = document.querySelectorAll('[data-toc]');
    if (!navs.length || !('IntersectionObserver' in window)) return;
    var linksById = {};
    navs.forEach(function (nav) {
      nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
        var id = decodeURIComponent(a.getAttribute('href').slice(1));
        (linksById[id] = linksById[id] || []).push(a);
      });
    });
    var headings = Object.keys(linksById)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    if (!headings.length) return;
    var setActive = function (id) {
      Object.keys(linksById).forEach(function (key) {
        linksById[key].forEach(function (a) {
          var on = key === id;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    };
    var visible = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });
      var first = headings.find(function (h) { return visible.has(h.id); });
      if (first) setActive(first.id);
    }, { rootMargin: '-80px 0px -65% 0px', threshold: 0 });
    headings.forEach(function (h) { observer.observe(h); });
  })();

  /* 代码行号（纯文本代码块）+ 复制按钮 */
  document.querySelectorAll('.heti pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    if (code && !code.querySelector('*')) {
      var lines = code.textContent.replace(/\n$/, '').split('\n');
      if (lines.length > 1) {
        code.textContent = '';
        lines.forEach(function (line, idx) {
          var span = document.createElement('span');
          span.className = 'code-line';
          span.dataset.line = String(idx + 1);
          span.textContent = line || ' ';
          code.appendChild(span);
        });
      }
    }
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = '复制';
    btn.addEventListener('click', function () {
      var text = code ? code.innerText : pre.innerText;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
          btn.textContent = '已复制';
          setTimeout(function () { btn.textContent = '复制'; }, 1500);
        });
      }
    });
    pre.appendChild(btn);
  });

  /* 图片点击放大 */
  document.querySelectorAll('.heti img, .memo-content img').forEach(function (img) {
    img.addEventListener('click', function () {
      var overlay = document.createElement('div');
      overlay.className = 'zoom-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-label', '图片预览，点击关闭');
      var big = document.createElement('img');
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || '';
      overlay.appendChild(big);
      document.body.appendChild(overlay);
      var close = function () {
        overlay.remove();
        document.removeEventListener('keydown', onKey);
      };
      var onKey = function (e) { if (e.key === 'Escape') close(); };
      overlay.addEventListener('click', close);
      document.addEventListener('keydown', onKey);
    });
  });

  /* 闪念热力图：PC 53 周格子，移动端月度条形 */
  var grid = document.getElementById('heatmap-grid');
  var bars = document.getElementById('heatmap-bars');
  if (grid || bars) {
    var counts = {};
    document.querySelectorAll('.memo-item[data-date]').forEach(function (el) {
      var d = (el.getAttribute('data-date') || '').slice(0, 10);
      if (d) counts[d] = (counts[d] || 0) + 1;
    });
    var fmt = function (date) {
      var p = function (n) { return String(n).padStart(2, '0'); };
      return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate());
    };
    if (grid) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var start = new Date(today);
      start.setDate(start.getDate() - start.getDay() - 52 * 7);
      for (var i = 0; i < 53 * 7; i++) {
        var day = new Date(start); day.setDate(start.getDate() + i);
        var cell = document.createElement('span');
        cell.className = 'heatmap-cell';
        var key = fmt(day);
        var n = day > today ? 0 : (counts[key] || 0);
        if (n > 0) cell.dataset.level = String(Math.min(4, n));
        cell.title = key + ' · ' + n + ' 条';
        if (day > today) cell.style.visibility = 'hidden';
        grid.appendChild(cell);
      }
      grid.scrollLeft = grid.scrollWidth;
    }
    if (bars) {
      var year = new Date().getFullYear();
      var monthly = new Array(12).fill(0);
      Object.keys(counts).forEach(function (key) {
        if (key.slice(0, 4) === String(year)) monthly[parseInt(key.slice(5, 7), 10) - 1] += counts[key];
      });
      var max = Math.max.apply(null, monthly.concat([1]));
      monthly.forEach(function (n, idx) {
        var wrap = document.createElement('div');
        wrap.className = 'heatmap-bar-wrap';
        wrap.innerHTML = '<span class="heatmap-bar-count">' + (n || '') + '</span>' +
          '<div class="heatmap-bar' + (n ? '' : ' is-zero') + '" style="height:' + Math.max(4, n / max * 100) + '%"></div>' +
          '<span class="heatmap-bar-month">' + (idx + 1) + '月</span>';
        bars.appendChild(wrap);
      });
    }
  }

  /* 全局搜索：/api/search.json + 原生 dialog（Esc / 焦点由浏览器托管） */
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  if (modal && input && results && typeof modal.showModal === 'function') {
    var index = null, loading = null;
    var escapeHtml = function (s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    var loadIndex = function () {
      if (index) return Promise.resolve(index);
      if (!loading) {
        loading = fetch('/api/search.json')
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (data) { index = Array.isArray(data) ? data : []; return index; })
          .catch(function () { index = []; return index; });
      }
      return loading;
    };
    var highlight = function (text, q) {
      var safe = escapeHtml(text);
      if (!q) return safe;
      var idx = safe.toLowerCase().indexOf(escapeHtml(q).toLowerCase());
      if (idx < 0) return safe;
      return safe.slice(0, idx) + '<mark>' + safe.slice(idx, idx + q.length) + '</mark>' + safe.slice(idx + q.length);
    };
    var render = function (q) {
      q = q.trim();
      if (!q) { results.innerHTML = '<div class="search-empty">输入关键词搜索文章</div>'; return; }
      loadIndex().then(function (entries) {
        var lower = q.toLowerCase();
        var hits = entries.filter(function (e) {
          return (e.title || '').toLowerCase().includes(lower) ||
            (e.content || '').toLowerCase().includes(lower) ||
            (e.tags || []).join(' ').toLowerCase().includes(lower);
        }).slice(0, 20);
        if (!hits.length) { results.innerHTML = '<div class="search-empty">没有找到「' + escapeHtml(q) + '」</div>'; return; }
        results.innerHTML = hits.map(function (e) {
          var content = e.content || '';
          var pos = content.toLowerCase().indexOf(lower);
          var excerpt = pos >= 0 ? content.slice(Math.max(0, pos - 40), pos + 80) : content.slice(0, 100);
          return '<a class="search-result-item" href="' + escapeHtml(e.link) + '">' +
            '<div class="search-result-title">' + highlight(e.title, q) + '</div>' +
            '<div class="search-result-meta">' + escapeHtml(e.date || '') +
            ((e.tags && e.tags.length) ? ' · ' + escapeHtml(e.tags.join(' / ')) : '') + '</div>' +
            '<div class="search-result-excerpt">' + highlight(excerpt, q) + '</div></a>';
        }).join('');
      });
    };
    var openSearch = function () {
      if (!modal.open) modal.showModal();
      loadIndex();
      render(input.value);
      input.focus();
      input.select();
    };
    var closeSearch = function () { if (modal.open) modal.close(); };
    var searchBtn = document.getElementById('search-button');
    if (searchBtn) searchBtn.addEventListener('click', openSearch);
    modal.querySelectorAll('[data-search-close]').forEach(function (el) {
      el.addEventListener('click', closeSearch);
    });
    /* 点击弹窗外关闭（坐标判断，兼容无 closedby 的浏览器） */
    modal.addEventListener('click', function (e) {
      var r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeSearch();
    });
    var debounce;
    input.addEventListener('input', function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () { render(input.value); }, 120);
    });
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName || '');
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        if (modal.open) closeSearch(); else openSearch();
      }
    });
  }
})();

/* 摄影 / 专题特殊页：外部 JSON 数据源 + 示例数据 + 优雅空状态（字段见 README） */
(function () {
  'use strict';
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var samplePhotos = [
    { title: '示例 · 清晨的街道', location: '示例地点', date: '2026.01.01', image: '', description: '示例照片，配置数据源后替换。' },
    { title: '示例 · 海边的光', location: '示例地点', date: '2026.02.01', image: '', description: '示例照片，配置数据源后替换。' },
    { title: '示例 · 山间小路', location: '示例地点', date: '2026.03.01', image: '', description: '示例照片，配置数据源后替换。' }
  ];
  var sampleSeries = [
    { title: '示例专题 · 城市漫步', category: '街头', location: '示例城市', date: '2026.01.01', count: 12, cover: '', description: '示例专题，配置数据源后替换。', url: '/photos/' },
    { title: '示例专题 · 海岛之旅', category: '风光', location: '示例海岛', date: '2026.02.01', count: 9, cover: '', description: '示例专题，配置数据源后替换。', url: '/photos/' },
    { title: '示例专题 · 山野徒步', category: '风光', location: '示例山区', date: '2026.03.01', count: 6, cover: '', description: '示例专题，配置数据源后替换。', url: '/photos/' }
  ];
  function load(grid, sample, render, emptyEl) {
    if (!grid) return;
    var source = grid.dataset.source || '';
    var showSample = grid.dataset.sample === '1';
    var note = document.querySelector('[data-sample-note]');
    var done = function (items, isSample) {
      if (!items || !items.length) { if (emptyEl) emptyEl.hidden = false; return; }
      if (isSample && note) note.hidden = false;
      grid.innerHTML = items.map(render).join('');
    };
    if (source) {
      fetch(source).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); })
        .then(function (data) { done(Array.isArray(data) ? data : (data.items || data.photos || data.series || []), false); })
        .catch(function () { if (showSample) done(sample, true); else if (emptyEl) emptyEl.hidden = false; });
    } else if (showSample) done(sample, true);
    else if (emptyEl) emptyEl.hidden = false;
  }
  load(document.querySelector('[data-photo-grid]'), samplePhotos, function (p) {
    var img = p.image || p.cover || p.url || '';
    return '<figure class="photo-card">' +
      (img ? '<img src="' + esc(img) + '" alt="' + esc(p.title) + '" loading="lazy">' : '<span class="cover-placeholder" style="aspect-ratio:4/3;border-radius:14px"></span>') +
      '<figcaption><strong>' + esc(p.title || '未命名') + '</strong>' +
      ((p.location || p.date) ? '<br>' + esc([p.location, p.date].filter(Boolean).join(' · ')) : '') +
      (p.description ? '<br>' + esc(p.description) : '') + '</figcaption></figure>';
  }, document.querySelector('[data-photo-empty]'));
  load(document.querySelector('[data-series-grid]'), sampleSeries, function (s, i) {
    var num = String(i + 1).padStart(3, '0');
    var cover = s.cover || s.image || '';
    var meta = [s.location, s.date, s.count ? s.count + ' 张照片' : ''].filter(Boolean).join(' · ');
    return '<article class="series-card">' +
      '<a class="series-cover" href="' + esc(s.url || '/photos/') + '">' +
      (cover ? '<img src="' + esc(cover) + '" alt="' + esc(s.title) + '" loading="lazy">' : '<span class="cover-placeholder"></span>') + '</a>' +
      '<p class="series-kicker">摄影专题 / ' + num + (s.category ? ' · ' + esc(s.category) : '') + '</p>' +
      '<h3><a href="' + esc(s.url || '/photos/') + '">' + esc(s.title || '未命名专题') + '</a></h3>' +
      (meta ? '<p class="meta-line">' + esc(meta) + '</p>' : '') +
      (s.description ? '<p class="series-desc">' + esc(s.description) + '</p>' : '') +
      '<a class="read-more" href="' + esc(s.url || '/photos/') + '">查看专题 ↗</a></article>';
  }, document.querySelector('[data-series-empty]'));
})();
