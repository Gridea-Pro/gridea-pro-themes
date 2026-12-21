// Vahlok for Gridea Pro — scheme / search / heatmap / progress / zoom. Ported by Loria.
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
    var toggle = document.getElementById('theme-toggle-button');
    if (toggle) {
      var label = mode === 'dark' ? '深色' : mode === 'light' ? '浅色' : '跟随系统';
      toggle.title = '深浅模式：' + label + '（点击切换）';
      toggle.setAttribute('aria-label', '深浅模式：' + label + '，点击切换');
    }
    if (save) { try { localStorage.setItem('vahlok-color-scheme', mode); } catch (e) {} }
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
    if (e.key === 'vahlok-color-scheme') applyScheme(e.newValue || 'auto', false);
  });

  /* 菜单当前项高亮（前缀匹配，修复原主题子路径不激活）：精确匹配优先，其次最长路径前缀 */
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
  var tocDetails = document.querySelector('.article-toc-inner');
  if (tocDetails && window.matchMedia('(min-width: 1280px)').matches) tocDetails.open = true;

  /* 闪念热力图：PC 53 周格子，移动端月度条形 */
  var grid = document.getElementById('heatmap-grid');
  var bars = document.getElementById('heatmap-bars');
  if (grid || bars) {
    var counts = {};
    document.querySelectorAll('.moment-item[data-date], .memo-item[data-date]').forEach(function (el) {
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


  /* 瞬间日期：MM.dd 大字 + yyyy HH:mm 小字（原主题形态） */
  document.querySelectorAll('[data-moment-date]').forEach(function (time) {
    var iso = time.getAttribute('datetime') || '';
    var m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return;
    var day = time.querySelector('.moment-date__day');
    var small = time.querySelector('.moment-date__time');
    if (day) day.textContent = m[2] + '.' + m[3];
    if (small) {
      var t = (small.textContent || '').match(/(\d{1,2}:\d{2})/);
      small.textContent = m[1] + (t ? ' ' + t[1] : '');
    }
  });

  /* 瞬间标签筛选（原主题服务端筛选的前端等价实现） */
  (function () {
    var bar = document.getElementById('moments-filter');
    var items = Array.prototype.slice.call(document.querySelectorAll('.moment-item'));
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
    var searchBtn = document.getElementById('search-button');
    if (searchBtn) searchBtn.addEventListener('click', openSearch);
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
})();
