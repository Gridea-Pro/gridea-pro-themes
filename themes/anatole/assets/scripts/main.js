// Anatole for Gridea Pro — theme / nav / search / heatmap / misc. Ported by Loria.
(function () {
  'use strict';
  var root = document.documentElement;

  /* 深浅模式：auto → light → dark 循环 */
  var themeBtn = document.getElementById('theme-btn');
  function applyTheme(mode) {
    root.dataset.themeMode = mode;
    var dark = mode === 'dark' ||
      (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', dark);
    try { localStorage.setItem('anatole-theme', mode); } catch (e) {}
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var order = ['auto', 'light', 'dark'];
      var next = order[(order.indexOf(root.dataset.themeMode || 'auto') + 1) % order.length];
      applyTheme(next);
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
      if ((root.dataset.themeMode || 'auto') === 'auto') applyTheme('auto');
    });
  }

  /* 导航高亮：精确匹配优先，其次路径前缀（原主题只精确匹配，子页面不高亮） */
  (function () {
    var path = location.pathname;
    var items = document.querySelectorAll('.page-top .nav-item > a');
    var best = null, bestLen = -1;
    items.forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) !== '/') return;
      var norm = href.endsWith('/') ? href : href + '/';
      var cur = path.endsWith('/') ? path : path + '/';
      if (norm === cur) { best = a; bestLen = 1e9; }
      else if (norm !== '/' && cur.indexOf(norm) === 0 && norm.length > bestLen) { best = a; bestLen = norm.length; }
    });
    if (best && best.parentElement) best.parentElement.classList.add('current');
  })();

  /* 回到顶部 */
  var backTop = document.getElementById('back-to-top');
  if (backTop) {
    var onScroll = function () { backTop.hidden = window.scrollY < window.innerHeight * 0.6; };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* 代码复制 */
  document.querySelectorAll('.markdown pre').forEach(function (pre) {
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

  /* 闪念热力图：PC 53 周格子，移动端月度条形 */
  var grid = document.getElementById('heatmap-grid');
  var bars = document.getElementById('heatmap-bars');
  if (grid || bars) {
    var counts = {};
    document.querySelectorAll('.memo-item[data-date]').forEach(function (el) {
      var d = el.getAttribute('data-date');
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

  /* 全局搜索：/api/search.json */
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  var searchBtn = document.getElementById('search-btn');
  if (modal && input && results) {
    var index = null, loading = null, lastFocus = null;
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
          return '<a class="search-result" href="' + escapeHtml(e.link) + '">' +
            '<div class="search-result-title">' + highlight(e.title, q) + '</div>' +
            '<div class="search-result-meta">' + escapeHtml(e.date || '') +
            ((e.tags && e.tags.length) ? ' · ' + escapeHtml(e.tags.join(' / ')) : '') + '</div>' +
            '<div class="search-result-excerpt">' + highlight(excerpt, q) + '</div></a>';
        }).join('');
      });
    };
    var openSearch = function () {
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      loadIndex();
      render(input.value);
      input.focus();
      input.select();
    };
    var closeSearch = function () {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };
    if (searchBtn) searchBtn.addEventListener('click', openSearch);
    modal.querySelectorAll('[data-search-close]').forEach(function (el) {
      el.addEventListener('click', closeSearch);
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
        if (modal.hidden) openSearch(); else closeSearch();
      } else if (e.key === 'Escape' && !modal.hidden) {
        closeSearch();
      }
    });
  }
})();
