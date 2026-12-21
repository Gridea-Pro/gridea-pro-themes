// Clarity for Gridea Pro — scheme / search / heatmap / progress / zoom. Ported by Loria.
(function () {
  'use strict';
  var root = document.documentElement;

  /* 深浅模式：auto / light / dark 三态循环 */
  var meta = document.querySelector('meta[name="color-scheme"]');
  function applyScheme(mode, save) {
    if (mode !== 'light' && mode !== 'dark') mode = 'auto';
    root.dataset.themeMode = mode;
    var dark = mode === 'dark' ||
      (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.scheme = dark ? 'dark' : 'light';
    if (meta) meta.content = mode === 'auto' ? 'light dark' : mode;
    document.querySelectorAll('[data-scheme-mode]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.schemeMode === mode ? 'true' : 'false');
    });
    if (save) { try { localStorage.setItem('clarity-color-scheme', mode); } catch (e) {} }
  }
  applyScheme(root.dataset.themeMode || 'auto', false);
  document.querySelectorAll('[data-scheme-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () { applyScheme(btn.dataset.schemeMode, true); });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if ((root.dataset.themeMode || 'auto') === 'auto') applyScheme('auto', false);
  });
  window.addEventListener('storage', function (e) {
    if (e.key === 'clarity-color-scheme') applyScheme(e.newValue || 'auto', false);
  });

  /* 菜单当前项高亮（前缀匹配，修复原主题子路径不激活）：精确匹配优先，其次最长路径前缀 */
  (function () {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    var best = null, bestLen = -1;
    document.querySelectorAll('#menu-main a').forEach(function (a) {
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

  /* 回到顶部（桌面右栏按钮，滚动后展开） */
  var backTop = document.getElementById('back-to-top');
  if (backTop) {
    var onScroll = function () { backTop.hidden = window.scrollY <= 400; };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backTop.addEventListener('click', function () {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }


  /* 代码复制 */
  document.querySelectorAll('.article-content pre').forEach(function (pre) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = '复制';
    btn.addEventListener('click', function () {
      var code = pre.querySelector('code');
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
  document.querySelectorAll('.article-content img, .moment-content img').forEach(function (img) {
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

  /* 阅读进度 + 目录宽屏展开/高亮 */
  var progressBar = document.getElementById('reading-progress-bar');
  if (progressBar) {
    var onProgress = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
    };
    window.addEventListener('scroll', onProgress, { passive: true });
    onProgress();
  }

  /* 闪念热力图：PC 53 周格子，移动端月度条形 */
  var grid = document.getElementById('heatmap-grid');
  var bars = document.getElementById('heatmap-bars');
  if (grid || bars) {
    var counts = {};
    document.querySelectorAll('.moment-card[data-date]').forEach(function (el) {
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


  /* 瞬间标签筛选（原主题服务端筛选的前端等价实现） */
  (function () {
    var bar = document.getElementById('moments-filter');
    var items = Array.prototype.slice.call(document.querySelectorAll('.moment-card'));
    if (!bar || !items.length) return;
    var counts = {};
    items.forEach(function (item) {
      (item.getAttribute('data-tags') || '').split(',').forEach(function (tag) {
        tag = tag.trim();
        if (tag) counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    var tags = Object.keys(counts);
    if (!tags.length) return;
    var empty = document.getElementById('moments-filter-empty');
    var makeChip = function (label, value) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = label;
      btn.setAttribute('aria-pressed', value === '' ? 'true' : 'false');
      if (value === '') btn.classList.add('chip--active');
      btn.addEventListener('click', function () {
        bar.querySelectorAll('.chip').forEach(function (c) {
          c.classList.remove('chip--active');
          c.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('chip--active');
        btn.setAttribute('aria-pressed', 'true');
        var shown = 0;
        items.forEach(function (item) {
          var list = (item.getAttribute('data-tags') || '').split(',').map(function (t) { return t.trim(); });
          var show = value === '' || list.indexOf(value) >= 0;
          item.style.display = show ? '' : 'none';
          if (show) shown++;
        });
        if (empty) empty.hidden = shown > 0;
      });
      return btn;
    };
    bar.appendChild(makeChip('全部', ''));
    tags.forEach(function (tag) { bar.appendChild(makeChip(tag + ' ' + counts[tag], tag)); });
    bar.hidden = false;
  })();

  /* 全局搜索：/api/search.json + 原生 dialog */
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
    document.querySelectorAll('[data-search-open]').forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    modal.querySelectorAll('[data-search-close]').forEach(function (el) {
      el.addEventListener('click', closeSearch);
    });
    var pressedOutside = false;
    modal.addEventListener('pointerdown', function (e) {
      var r = modal.getBoundingClientRect();
      pressedOutside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    });
    modal.addEventListener('pointerup', function (e) {
      var r = modal.getBoundingClientRect();
      var outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (pressedOutside && outside) closeSearch();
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

  /* 移动端左侧栏抽屉 */
  var sidebarToggle = document.getElementById('sidebar-toggle');
  var sidebarMask = document.getElementById('sidebar-mask');
  if (sidebarToggle && sidebarMask) {
    var setSidebar = function (open) {
      document.body.classList.toggle('sidebar-open', open);
      sidebarMask.hidden = !open;
      sidebarToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    sidebarToggle.addEventListener('click', function () {
      setSidebar(!document.body.classList.contains('sidebar-open'));
    });
    sidebarMask.addEventListener('click', function () { setSidebar(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setSidebar(false);
    });
  }

  /* 文章目录滚动高亮 */
  var tocLinks = document.querySelectorAll('.toc-card a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[decodeURIComponent(a.getAttribute('href').slice(1))] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && byId[entry.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove('is-active'); });
          byId[entry.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    document.querySelectorAll('.article-content h2[id], .article-content h3[id]').forEach(function (h) { spy.observe(h); });
  }

  /* 特殊页：外部 JSON 数据源 + 示例数据 + 空状态（结构见 README） */
  var specialSamples = {
    'photos': [
      { title: '阳台的清晨', meta: '示例相册', desc: '配置 photosDataUrl 后这里会换成你的照片。' },
      { title: '旧书店一角', meta: '示例相册', desc: '每条数据可用 cover 字段给封面图。' },
      { title: '骑车去买花', meta: '示例相册', desc: '可用 link 字段跳到原图或相册页。' }
    ],
    'bangumis': [
      { title: '示例番剧 A', meta: '在看 · 12 集', desc: '配置 bangumisDataUrl 接入你的追番数据。' },
      { title: '示例番剧 B', meta: '已看完', desc: '字段：title / cover / meta / desc / link。' }
    ],
    'equipments': [
      { title: '示例键盘', meta: '桌面装备', desc: '配置 equipmentsDataUrl 接入装备清单。' },
      { title: '示例相机', meta: '摄影装备', desc: '字段：title / cover / meta / desc / link。' }
    ],
    'steam': [
      { title: '示例游戏 A', meta: '游玩 42 小时', desc: '配置 steamDataUrl 接入游戏库数据。' },
      { title: '示例游戏 B', meta: '成就 18/30', desc: '字段：title / cover / meta / desc / link。' }
    ],
    'friends': [
      { title: '朋友的新文章（示例）', meta: '友链站点 · 今天', desc: '配置 friendsDataUrl 接入友链 RSS 聚合 JSON。' },
      { title: '另一位朋友的更新（示例）', meta: '友链站点 · 昨天', desc: '字段：title / cover / meta / desc / link。' }
    ],
    'comments-wall': [
      { title: '访客甲（示例）', meta: '在《示例文章》下', desc: '配置 commentsWallDataUrl 接入全站评论 JSON。' },
      { title: '访客乙（示例）', meta: '在《另一篇文章》下', desc: '字段：title / cover / meta / desc / link。' }
    ]
  };
  document.querySelectorAll('[data-special]').forEach(function (box) {
    var kind = box.dataset.special;
    var esc = function (v) {
      return String(v || '').replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    };
    var render = function (items, isSample) {
      if (!items || !items.length) {
        box.innerHTML = '<p class="empty-state">这里还没有内容。配置数据源后会自动显示。</p>';
        return;
      }
      box.innerHTML = items.map(function (item) {
        var cover = item.cover
          ? '<img class="special-card__cover" src="' + esc(item.cover) + '" alt="" loading="lazy">'
          : '<span class="special-card__cover" aria-hidden="true">' + esc((item.title || '?').slice(0, 1)) + '</span>';
        var inner = cover + '<span class="special-card__body">' +
          (isSample ? '<span class="sample-badge">示例数据</span>' : '') +
          '<span class="special-card__title">' + esc(item.title) + '</span>' +
          (item.meta ? '<span class="special-card__meta">' + esc(item.meta) + '</span>' : '') +
          (item.desc ? '<span class="special-card__desc">' + esc(item.desc) + '</span>' : '') +
          '</span>';
        return item.link
          ? '<a class="special-card" href="' + esc(item.link) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>'
          : '<article class="special-card">' + inner + '</article>';
      }).join('');
    };
    var source = (box.dataset.source || '').trim();
    if (!source) {
      render(box.dataset.sample === '1' ? specialSamples[kind] : [], box.dataset.sample === '1');
      return;
    }
    fetch(source)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); })
      .then(function (data) { render(Array.isArray(data) ? data : (data.items || []), false); })
      .catch(function () {
        box.innerHTML = '<p class="empty-state">数据源暂时读不到，请检查主题设置里的数据源地址。</p>';
      });
  });
})();
