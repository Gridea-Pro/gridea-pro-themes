// iEmo for Gridea Pro — theme / drawers / search / heatmap / swiper. Ported by Loria.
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
    try { localStorage.setItem('iemo-theme', mode); } catch (e) {}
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

  /* 左栏菜单高亮：精确匹配优先，其次路径前缀（原主题每个链接都写死 aria-current） */
  (function () {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    var items = document.querySelectorAll('.rail .menu > ul > li > a');
    var best = null, bestLen = -1;
    items.forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) !== '/') return;
      var norm = href.endsWith('/') ? href : href + '/';
      var cur = path.endsWith('/') ? path : path + '/';
      if (norm === cur) { best = a; bestLen = 1e9; }
      else if (norm !== '/' && cur.indexOf(norm) === 0 && norm.length > bestLen) { best = a; bestLen = norm.length; }
    });
    if (best && best.parentElement) {
      best.parentElement.classList.add('current-menu-item');
      best.setAttribute('aria-current', 'page');
    }
  })();

  /* 窄屏抽屉：左栏菜单 / 右侧作者栏 */
  var rail = document.getElementById('rail');
  var aside = document.getElementById('aside');
  var menuBtn = document.getElementById('menu-btn');
  var asideBtn = document.getElementById('aside-btn');
  var scrim = document.getElementById('drawer-scrim');
  function closeDrawers() {
    if (rail) rail.classList.remove('active');
    if (aside) aside.classList.remove('active');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (asideBtn) asideBtn.setAttribute('aria-expanded', 'false');
    if (scrim) scrim.hidden = true;
  }
  function toggleDrawer(panel, btn) {
    var willOpen = panel && !panel.classList.contains('active');
    closeDrawers();
    if (willOpen) {
      panel.classList.add('active');
      if (btn) btn.setAttribute('aria-expanded', 'true');
      if (scrim) scrim.hidden = false;
    }
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { toggleDrawer(rail, menuBtn); });
  if (asideBtn) asideBtn.addEventListener('click', function () { toggleDrawer(aside, asideBtn); });
  if (scrim) scrim.addEventListener('click', closeDrawers);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawers();
  });

  /* 回到顶部（滚动容器是文章区，不是 window） */
  var article = document.getElementById('content-article');
  var backTop = document.getElementById('back-to-top');
  if (article && backTop) {
    var onScroll = function () { backTop.hidden = article.scrollTop < article.clientHeight * 0.6; };
    article.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backTop.addEventListener('click', function () { article.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* 代码复制 */
  document.querySelectorAll('.post-content pre').forEach(function (pre) {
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

  /* 首页推荐轮播（原生 scroll-snap，不打包 Swiper） */
  var swiper = document.getElementById('recommend-swiper');
  if (swiper) {
    var track = swiper.querySelector('.swiper-track');
    var slides = swiper.querySelectorAll('.swiper-slide');
    var dotsWrap = swiper.querySelector('.swiper-dots');
    var dots = [];
    slides.forEach(function (_, i) {
      var dot = document.createElement('span');
      if (i === 0) dot.className = 'active';
      dotsWrap.appendChild(dot);
      dots.push(dot);
    });
    var current = function () {
      var idx = 0, best = Infinity;
      slides.forEach(function (slide, i) {
        var d = Math.abs(slide.offsetLeft - track.scrollLeft);
        if (d < best) { best = d; idx = i; }
      });
      return idx;
    };
    var go = function (idx) {
      idx = Math.max(0, Math.min(slides.length - 1, idx));
      track.scrollTo({ left: slides[idx].offsetLeft, behavior: 'smooth' });
    };
    var prevBtn = swiper.querySelector('.swiper-prev');
    var nextBtn = swiper.querySelector('.swiper-next');
    if (prevBtn) prevBtn.addEventListener('click', function () { go(current() - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(current() + 1); });
    track.addEventListener('scroll', function () {
      var idx = current();
      dots.forEach(function (dot, i) { dot.classList.toggle('active', i === idx); });
    }, { passive: true });
  }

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
      loadIndex();
      render(input.value);
      input.focus();
      input.select();
    };
    var closeSearch = function () {
      modal.hidden = true;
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
