/*!
 * SkyBlog for Gridea Pro — 页面交互
 * 导航高亮、移动端底栏折叠、明暗切换按钮等行为移植自 sky blog4 原主题（作者 Sky，GPL-3.0-only），
 * 搜索、归档图表、闪念热力图、闪念标签筛选、分享为 Gridea Pro 版本重新实现。
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function announce(text) {
    var status = document.getElementById('app-status');
    if (!status) return;
    status.textContent = '';
    window.setTimeout(function () { status.textContent = text; }, 30);
  }
  function normalizePath(path) {
    try { path = decodeURI(path); } catch (e) {}
    path = path.replace(/index\.html$/, '');
    return path.charAt(path.length - 1) === '/' ? path : path + '/';
  }

  /* ---------- 明暗切换按钮 ---------- */
  function syncThemeButtons() {
    var dark = root.classList.contains('dark');
    var label = dark ? '浅色模式' : '深色模式';
    $$('[data-theme-toggle]').forEach(function (button) {
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-pressed', String(dark));
      var moon = $('[data-theme-icon="moon"]', button);
      var sun = $('[data-theme-icon="sun"]', button);
      if (moon) moon.classList.toggle('hidden', dark);
      if (sun) sun.classList.toggle('hidden', !dark);
    });
  }
  function initThemeToggle() {
    if (root.dataset.themeToggleEnabled === 'false') {
      $$('[data-theme-toggle]').forEach(function (b) { b.hidden = true; });
      return;
    }
    $$('[data-theme-toggle]').forEach(function (button) {
      button.addEventListener('click', function () {
        var rect = button.getBoundingClientRect();
        if (window.skyblogTheme) window.skyblogTheme.toggleColorScheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      });
    });
    window.addEventListener('skyblog:color-scheme-change', syncThemeButtons);
    syncThemeButtons();
  }

  /* ---------- 导航高亮 ---------- */
  function pickNavItem(items) {
    var here = normalizePath(location.pathname);
    var page = document.body.dataset.page || '';
    var best = null;
    var bestLength = 0;
    items.forEach(function (item) {
      if (item.target === '_blank') return;
      var href = item.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || href.indexOf('/#') === 0) return;
      var url;
      try { url = new URL(href, location.href); } catch (e) { return; }
      if (url.origin !== location.origin) return;
      var path = normalizePath(url.pathname);
      if (path === '/') {
        if (here === '/' || /^\/page\/\d+\/$/.test(here)) { if (!best) { best = item; bestLength = 1; } }
        return;
      }
      if (here.indexOf(path) !== 0) return;
      // 同样长度时优先一级菜单，避免子菜单抢走高亮
      var better = path.length > bestLength || (path.length === bestLength && best && best.hasAttribute('data-nav-child') && !item.hasAttribute('data-nav-child'));
      if (better) { best = item; bestLength = path.length; }
    });
    if (best) return best;
    // 没有地址能对上时（文章详情、标签详情等），按页面类型找同类栏目
    if (page && page !== 'none') {
      for (var i = 0; i < items.length; i++) if (items[i].dataset.nav === page && !items[i].hasAttribute('data-nav-child')) return items[i];
    }
    return null;
  }
  function initNavHighlight() {
    $$('.xhs-side-nav, .mobile-app-dock, .sb-menu-list').forEach(function (nav) {
      var items = $$('[data-nav]', nav);
      var current = pickNavItem(items);
      items.forEach(function (item) {
        var active = item === current;
        item.classList.toggle('active', active);
        if (item.classList.contains('mobile-dock-item')) item.classList.toggle('dui-dock-active', active);
        else item.classList.toggle('is-current-page', active && normalizePath(new URL(item.href).pathname) === normalizePath(location.pathname));
        if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
      });
    });
  }

  /* ---------- 移动端底栏：当前项指示条，向下滚动时折叠（原主题逻辑） ---------- */
  function initDock() {
    var dock = $('.mobile-app-dock');
    if (!dock) return;
    var expand = $('.mobile-dock-expand', dock);
    var active = $('[aria-current="page"]', dock);
    var FOLD_DELTA = 8, TOP_ZONE = 48, SETTLE = 320;
    var folded = false, lastY = window.scrollY, travel = 0, settleUntil = 0, timer, switchTimer;
    dock.classList.toggle('has-active', !!active);
    if (!active || !expand) return;
    expand.replaceChildren.apply(expand, Array.prototype.map.call(active.children, function (node) { return node.cloneNode(true); }));
    function measure() {
      if (!dock.offsetWidth) return;
      dock.style.setProperty('--dock-x', active.offsetLeft + 'px');
      dock.style.setProperty('--dock-width', active.offsetWidth + 'px');
      dock.style.setProperty('--compact-width', expand.offsetWidth + 'px');
    }
    function reset() { clearTimeout(timer); travel = 0; lastY = window.scrollY; }
    function setFolded(next) {
      if (folded === next) return;
      folded = next;
      dock.classList.toggle('is-folded', folded);
      clearTimeout(switchTimer);
      dock.classList.toggle('switching', !reducedMotion.matches);
      if (!reducedMotion.matches) switchTimer = setTimeout(function () { dock.classList.remove('switching'); }, 160);
      expand.tabIndex = folded ? 0 : -1;
      expand.setAttribute('aria-expanded', String(!folded));
      if (folded && dock.contains(document.activeElement) && document.activeElement !== expand) expand.focus({ preventScroll: true });
      $$('.mobile-dock-item', dock).forEach(function (item) { item.inert = folded; });
      reset();
      settleUntil = performance.now() + (reducedMotion.matches ? 0 : SETTLE);
    }
    function decide() {
      if (dock.querySelector(':focus-visible')) return;
      if (lastY <= TOP_ZONE || travel <= -FOLD_DELTA) setFolded(false);
      else if (travel >= FOLD_DELTA) setFolded(true);
    }
    function onScroll() {
      var y = window.scrollY, delta = y - lastY;
      lastY = y;
      if (!delta || !dock.offsetWidth) return;
      if (y < 0 || y + window.innerHeight > root.scrollHeight + 1 || Math.abs(delta) > window.innerHeight) {
        travel = 0;
        if (y <= TOP_ZONE) setFolded(false);
        return;
      }
      travel = (travel * delta < 0 ? 0 : travel) + delta;
      clearTimeout(timer);
      var wait = settleUntil - performance.now();
      if (wait > 0) timer = setTimeout(decide, wait); else decide();
    }
    expand.addEventListener('click', function (event) {
      var byKeyboard = !event.detail;
      setFolded(false);
      if (byKeyboard) active.focus({ preventScroll: true });
    });
    expand.tabIndex = -1;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', reset);
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function () { setFolded(false); measure(); });
    measure();
  }

  /* ---------- 顶栏滚动阴影 ---------- */
  function initHeader() {
    var header = $('.app-header');
    if (!header) return;
    function update() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- 横向栏目条：把当前项滚到可见处 ---------- */
  function initChannelTracks() {
    $$('.channel-track, .ac-scroll').forEach(function (track) {
      var current = $('[aria-current]', track);
      if (!current) return;
      var left = current.offsetLeft - (track.clientWidth - current.offsetWidth) / 2;
      track.scrollLeft = Math.max(0, left);
    });
  }

  /* ---------- 分类 / 标签卡片的文章数比例条 ---------- */
  function initTopicGrids() {
    $$('[data-topic-grid]').forEach(function (grid) {
      var peak = 1;
      $$('[data-post-count]', grid).forEach(function (card) { peak = Math.max(peak, Number(card.dataset.postCount) || 0); });
      grid.style.setProperty('--peak', peak);
    });
  }

  /* ---------- 归档：按月份统计本页文章并画柱状图 ---------- */
  function initArchiveChart() {
    var chart = $('[data-archive-chart]');
    if (!chart) return;
    var months = [];
    var counts = {};
    $$('[data-archive-date]').forEach(function (time) {
      var key = time.dataset.archiveDate.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(key)) return;
      if (!counts[key]) { counts[key] = 0; months.push(key); }
      counts[key]++;
    });
    if (months.length < 2) return;
    months.sort();
    var peak = Math.max.apply(null, months.map(function (k) { return counts[k]; }));
    var multiYear = months[0].slice(0, 4) !== months[months.length - 1].slice(0, 4);
    var scroll = $('.ac-scroll', chart);
    months.forEach(function (key) {
      var year = key.slice(0, 4), month = Number(key.slice(5));
      var bar = document.createElement('a');
      bar.className = 'ac-bar';
      bar.href = '#archive-' + key;
      bar.style.setProperty('--bar', (counts[key] / peak).toFixed(3));
      bar.setAttribute('aria-label', year + ' 年 ' + month + ' 月，' + counts[key] + ' 篇文章');
      var b = document.createElement('b'); b.textContent = counts[key];
      var i = document.createElement('i');
      var small = document.createElement('small');
      small.textContent = multiYear ? year.slice(2) + '/' + (month < 10 ? '0' : '') + month : month + ' 月';
      bar.append(b, i, small);
      bar.addEventListener('click', function () {
        $$('.ac-bar', scroll).forEach(function (other) { other.removeAttribute('aria-current'); });
        bar.setAttribute('aria-current', 'true');
      });
      scroll.appendChild(bar);
    });
    chart.hidden = false;
    var target = location.hash && $('.ac-bar[href="' + location.hash.replace(/"/g, '') + '"]', scroll);
    if (target) target.setAttribute('aria-current', 'true');
    scroll.scrollLeft = scroll.scrollWidth;
  }

  /* ---------- 瀑布流：按原主题逻辑把卡片放进最短的一列 ----------
     每张卡片分到的列会记住，只有容器宽度、列数、间距变化或闪念筛选后才重新分列，
     这样封面图加载完成后卡片只在本列内上下移动，不会跨列跳动 */
  var masonries = [];
  function layoutMasonry(state) {
    var box = state.box;
    var width = box.clientWidth;
    if (!box.isConnected || !width) return;
    var style = getComputedStyle(box);
    var cols = Number(style.getPropertyValue('--masonry-columns')) || 2;
    var gap = parseFloat(style.getPropertyValue('--masonry-gap')) || 12;
    var cardWidth = Math.max(0, (width - gap * (cols - 1)) / cols);
    var key = width + '|' + cols + '|' + gap;
    if (state.key !== key || state.reset) {
      state.key = key;
      state.reset = false;
      state.cards.forEach(function (card) {
        delete card.dataset.masonryColumn;
        $$('.cover img, .moment-cover img', card).forEach(function (img) { applyCoverShape(img); });
      });
    }
    var heights = [];
    for (var i = 0; i < cols; i++) heights.push(0);
    var cards = state.cards.filter(function (card) { return !card.hidden; });
    cards.forEach(function (card) { card.style.width = cardWidth + 'px'; });
    cards.forEach(function (card) {
      var col = card.dataset.masonryColumn === undefined ? -1 : Number(card.dataset.masonryColumn);
      if (col < 0 || col >= cols) {
        col = 0;
        for (var c = 1; c < cols; c++) if (heights[c] < heights[col]) col = c;
        card.dataset.masonryColumn = String(col);
      }
      card.style.left = col * (cardWidth + gap) + 'px';
      card.style.top = heights[col] + 'px';
      heights[col] += card.offsetHeight + gap;
    });
    box.style.height = Math.max(0, Math.max.apply(null, heights) - gap) + 'px';
  }
  function scheduleMasonry(state) {
    if (state.frame) return;
    state.frame = requestAnimationFrame(function () { state.frame = 0; layoutMasonry(state); });
  }
  function relayoutMasonry(scope, reset) {
    masonries.forEach(function (state) {
      if (scope && !scope.contains(state.box)) return;
      if (reset) state.reset = true;
      scheduleMasonry(state);
    });
  }
  function initMasonry() {
    $$('[data-masonry]').forEach(function (box) {
      var cards = Array.prototype.filter.call(box.children, function (el) { return el.classList.contains('xhs-card'); });
      if (!cards.length) return;
      var state = { box: box, cards: cards, frame: 0 };
      masonries.push(state);
      cards.forEach(function (card) { card.style.position = 'absolute'; });
      box.dataset.masonryReady = 'true';
      layoutMasonry(state);
      if ('ResizeObserver' in window) {
        var observer = new ResizeObserver(function () { scheduleMasonry(state); });
        observer.observe(box);
        cards.forEach(function (card) { observer.observe(card); });
      } else {
        window.addEventListener('resize', function () { scheduleMasonry(state); });
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { scheduleMasonry(state); });
    });
  }

  /* ---------- 封面图：识别横竖比例、结束加载动画、处理加载失败 ---------- */
  function coverShape(width, height) {
    var ratio = width / height;
    return ratio < 0.9 ? 'portrait' : ratio > 1.1 ? 'landscape' : 'square';
  }
  // 已经排好、而且在屏幕内的卡片不改封面比例，避免眼前的卡片突然变形（原主题同样处理）
  function applyCoverShape(img) {
    var cover = img.closest('.xhs-card .cover, .xhs-card .moment-cover');
    if (!cover || !img.complete || !img.naturalWidth || !img.naturalHeight) return;
    var card = cover.closest('.xhs-card');
    if (card && card.dataset.masonryColumn !== undefined && cover.getBoundingClientRect().top < window.innerHeight) return;
    cover.dataset.coverShape = coverShape(img.naturalWidth, img.naturalHeight);
  }
  function initCovers() {
    $$('.xhs-card .cover img, .xhs-card .moment-cover img, .post-hero img').forEach(function (img) {
      var cover = img.closest('.cover, .moment-cover');
      function loaded() {
        applyCoverShape(img);
        img.classList.remove('is-loading');
        img.classList.add('is-loaded');
        if (cover) {
          cover.classList.remove('is-error');
          var oldError = $('.cover-error', cover);
          if (oldError) oldError.remove();
          cover.classList.add('is-ready');
        }
        relayoutMasonry(img.closest('[data-masonry]'));
      }
      function failed() {
        img.classList.remove('is-loading', 'is-loaded');
        if (!cover || $('.cover-error', cover)) return;
        cover.insertAdjacentHTML('beforeend', '<span class="cover-error icon-[tabler--photo]" aria-hidden="true"></span>');
        cover.classList.add('is-ready', 'is-error');
        relayoutMasonry(img.closest('[data-masonry]'));
      }
      img.addEventListener('load', loaded);
      img.addEventListener('error', failed);
      if (img.complete) { if (img.naturalWidth) loaded(); else if (img.getAttribute('src')) failed(); }
      else img.classList.add('is-loading');
    });
  }

  /* ---------- 闪念：标签筛选 ---------- */
  function initMemoFilter() {
    var bar = $('[data-memo-filter]');
    var memos = $$('[data-memo]');
    if (!bar || !memos.length) return;
    var track = $('.channel-track', bar);
    var allTab = $('[data-memo-tag=""]', track);
    var tags = [];
    memos.forEach(function (memo) {
      (memo.dataset.tags || '').split('|').forEach(function (tag) { if (tag && tags.indexOf(tag) < 0) tags.push(tag); });
    });
    if (!tags.length) return;
    tags.forEach(function (tag) {
      var tab = document.createElement('a');
      tab.className = 'channel-tab min-h-11 shrink-0 py-3 text-sm font-medium text-sub hover:text-ink sm:text-[15px]';
      tab.href = '?tag=' + encodeURIComponent(tag);
      tab.dataset.memoTag = tag;
      tab.textContent = tag;
      track.appendChild(tab);
    });
    bar.hidden = false;
    var empty = $('[data-memo-filter-empty]');
    function apply(tag, push) {
      var shown = 0;
      memos.forEach(function (memo) {
        var match = !tag || ('|' + memo.dataset.tags + '|').indexOf('|' + tag + '|') >= 0;
        memo.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown > 0;
      relayoutMasonry(null, true);
      $$('[data-memo-tag]', track).forEach(function (tab) {
        var on = tab.dataset.memoTag === tag;
        tab.classList.toggle('channel-tab--active', on);
        tab.classList.toggle('text-ink', on);
        tab.classList.toggle('text-sub', !on);
        if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
      });
      if (push) {
        var url = new URL(location.href);
        if (tag) url.searchParams.set('tag', tag); else url.searchParams.delete('tag');
        history.pushState({ memoTag: tag }, '', url);
        announce(tag ? '已筛选标签 ' + tag + '，共 ' + shown + ' 条闪念' : '已显示全部闪念');
      }
    }
    document.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a[data-memo-tag]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      apply(link.dataset.memoTag, true);
      if (!track.contains(link)) bar.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
    window.addEventListener('popstate', function () { apply(new URL(location.href).searchParams.get('tag') || '', false); });
    var initial = new URL(location.href).searchParams.get('tag') || '';
    apply(tags.indexOf(initial) >= 0 ? initial : '', false);
    if (allTab && !initial) allTab.setAttribute('aria-current', 'page');
    initChannelTracks();
  }

  /* ---------- 闪念热力图：最近 53 周 ---------- */
  function dayKey(date) {
    var m = date.getMonth() + 1, d = date.getDate();
    return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  }
  function initHeatmap() {
    var box = $('[data-heatmap]');
    if (!box) return;
    var counts = {};
    var total = 0;
    $$('[data-memo][data-date]').forEach(function (memo) {
      var match = /^(\d{4}-\d{2}-\d{2})/.exec(memo.dataset.date || '');
      if (!match) return;
      var key = match[1];
      counts[key] = (counts[key] || 0) + 1;
    });
    var grid = $('[data-heatmap-grid]', box);
    var monthsRow = $('[data-heatmap-months]', box);
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var start = new Date(today);
    start.setDate(start.getDate() - start.getDay() - 52 * 7);
    var activeDays = 0;
    var lastMonth = -1;
    var fragment = document.createDocumentFragment();
    for (var cursor = new Date(start), index = 0; cursor <= today || cursor.getDay() !== 0; cursor.setDate(cursor.getDate() + 1), index++) {
      var cell = document.createElement('i');
      if (cursor > today) {
        cell.dataset.empty = '';
      } else {
        var key = dayKey(cursor);
        var count = counts[key] || 0;
        total += count;
        if (count) activeDays++;
        cell.dataset.level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
        cell.title = key + '：' + (count ? count + ' 条闪念' : '没有闪念');
        if (cursor.getDay() === 0 && cursor.getMonth() !== lastMonth) {
          lastMonth = cursor.getMonth();
          var label = document.createElement('span');
          label.textContent = (lastMonth + 1) + ' 月';
          label.style.left = Math.floor(index / 7) * 14 + 'px';
          monthsRow.appendChild(label);
        }
      }
      fragment.appendChild(cell);
    }
    grid.appendChild(fragment);
    grid.setAttribute('aria-label', '最近一年发布 ' + total + ' 条闪念，' + activeDays + ' 天有更新');
    var stats = $('[data-heatmap-stats]', box);
    if (stats) stats.textContent = total + ' 条 · ' + activeDays + ' 天';
    var scroll = $('.sb-heatmap-scroll', box);
    if (scroll) scroll.scrollLeft = scroll.scrollWidth;
  }

  /* ---------- 移动端「更多菜单」：放底栏放不下的菜单和子菜单 ---------- */
  function initMenuSheet() {
    var sheet = $('[data-menu-sheet]');
    var buttons = $$('[data-open-menu]');
    if (!sheet || !buttons.length || typeof sheet.showModal !== 'function' || !$('a', sheet)) return;
    var opener = null;
    buttons.forEach(function (button) {
      button.hidden = false;
      button.addEventListener('click', function () {
        opener = button;
        sheet.showModal();
        document.body.classList.add('no-scroll');
        button.setAttribute('aria-expanded', 'true');
      });
    });
    function close() { if (sheet.open) sheet.close(); }
    $('[data-menu-close]', sheet).addEventListener('click', close);
    sheet.addEventListener('click', function (event) {
      if (event.target === sheet || (event.target.closest && event.target.closest('a'))) close();
    });
    sheet.addEventListener('close', function () {
      document.body.classList.remove('no-scroll');
      if (opener) {
        opener.setAttribute('aria-expanded', 'false');
        opener.focus({ preventScroll: true });
      }
    });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (e) { if (e.matches) close(); });
  }


  /* ---------- 搜索：读取 /api/search.json ---------- */
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function highlight(text, words) {
    var parts = words.filter(Boolean).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    if (!parts.length) return escapeHtml(text);
    parts.sort(function (a, b) { return b.length - a.length; });
    var pattern = new RegExp('(' + parts.join('|') + ')', 'gi');
    return String(text).split(pattern).map(function (piece, i) {
      return i % 2 ? '<mark>' + escapeHtml(piece) + '</mark>' : escapeHtml(piece);
    }).join('');
  }
  function snippet(content, words) {
    var lower = content.toLowerCase();
    var at = -1;
    for (var i = 0; i < words.length && at < 0; i++) at = lower.indexOf(words[i]);
    var from = Math.max(0, at - 30);
    var text = content.slice(from, from + 120).replace(/\s+/g, ' ').trim();
    return (from > 0 ? '…' : '') + text + (from + 120 < content.length ? '…' : '');
  }
  function initSearch() {
    var dialog = $('[data-search-dialog]');
    if (!dialog || typeof dialog.showModal !== 'function') {
      $$('[data-open-search]').forEach(function (b) { b.hidden = true; });
      return;
    }
    var input = $('[data-search-input]', dialog);
    var status = $('[data-search-status]', dialog);
    var list = $('[data-search-results]', dialog);
    var form = $('[data-search-form]', dialog);
    var index = null, loading = null, opener = null, selected = -1, timer;
    function load() {
      if (index) return Promise.resolve(index);
      if (!loading) {
        loading = fetch('/api/search.json', { cache: 'no-cache' })
          .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
          .then(function (data) {
            index = (Array.isArray(data) ? data : []).map(function (item) {
              return {
                title: item.title || '',
                link: item.link || '#',
                date: item.date || '',
                tags: Array.isArray(item.tags) ? item.tags : [],
                content: item.content || ''
              };
            });
            return index;
          })
          .catch(function (error) { loading = null; throw error; });
      }
      return loading;
    }
    function select(next) {
      var links = $$('a', list);
      if (!links.length) return;
      selected = (next + links.length) % links.length;
      links.forEach(function (link, i) { link.setAttribute('aria-selected', String(i === selected)); });
      input.setAttribute('aria-activedescendant', links[selected].id);
      links[selected].scrollIntoView({ block: 'nearest' });
    }
    function render(query) {
      var words = query.toLowerCase().split(/\s+/).filter(Boolean);
      list.replaceChildren();
      selected = -1;
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', 'false');
      if (!words.length) { status.textContent = '输入关键词开始搜索'; return; }
      status.textContent = '正在加载搜索数据…';
      load().then(function (items) {
        if (input.value.trim().toLowerCase() !== query.toLowerCase()) return;
        var results = items.map(function (item) {
          var title = item.title.toLowerCase(), tags = item.tags.join(' ').toLowerCase(), content = item.content.toLowerCase();
          var score = 0;
          for (var i = 0; i < words.length; i++) {
            var w = words[i], hit = 0;
            if (title.indexOf(w) >= 0) hit += 10;
            if (tags.indexOf(w) >= 0) hit += 5;
            if (content.indexOf(w) >= 0) hit += 1;
            if (!hit) return null;
            score += hit;
          }
          return { item: item, score: score };
        }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 30);
        input.setAttribute('aria-expanded', String(results.length > 0));
        status.textContent = results.length ? '找到 ' + results.length + ' 篇文章' : '没有找到相关文章';
        list.replaceChildren.apply(list, results.map(function (r, i) {
          var li = document.createElement('li');
          li.setAttribute('role', 'none');
          var meta = [r.item.date].concat(r.item.tags.map(function (t) { return '#' + t; })).filter(Boolean).join(' · ');
          li.innerHTML = '<a id="sb-search-option-' + i + '" role="option" aria-selected="false" href="' + escapeHtml(r.item.link) + '"><strong>' + highlight(r.item.title, words) + '</strong>' +
            (r.item.content ? '<p>' + highlight(snippet(r.item.content, words), words) + '</p>' : '') +
            (meta ? '<small>' + escapeHtml(meta) + '</small>' : '') + '</a>';
          return li;
        }));
      }, function () {
        status.textContent = '搜索数据加载失败，请稍后再试';
      });
    }
    function open(event) {
      opener = event && event.currentTarget instanceof HTMLElement ? event.currentTarget : document.activeElement;
      if (!dialog.open) dialog.showModal();
      document.body.classList.add('no-scroll');
      input.focus();
      input.select();
      load().catch(function () {});
    }
    function close() { if (dialog.open) dialog.close(); }
    $$('[data-open-search]').forEach(function (button) { button.addEventListener('click', open); });
    $('[data-search-close]', dialog).addEventListener('click', close);
    dialog.addEventListener('close', function () {
      document.body.classList.remove('no-scroll');
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', function (event) { if (event.target === dialog) close(); });
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var q = input.value.trim();
      timer = setTimeout(function () { render(q); }, 120);
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') { event.preventDefault(); select(selected + 1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); select(selected - 1); }
    });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var links = $$('a', list);
      var target = links[selected >= 0 ? selected : 0];
      if (target) location.href = target.href;
    });
    document.addEventListener('keydown', function (event) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable);
      if ((event.key === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) {
        event.preventDefault();
        open();
      }
    });
  }

  /* ---------- 分享 ---------- */
  function initShare() {
    $$('[data-share]').forEach(function (button) {
      var resetTimer;
      var label = $('span', button);
      button.addEventListener('click', function () {
        var data = { title: button.dataset.shareTitle || document.title, url: location.href };
        if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
          navigator.share(data).catch(function () {});
          return;
        }
        var done = function () {
          button.classList.add('is-copied');
          if (label) label.textContent = '已复制链接';
          announce('已复制文章链接');
          clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            button.classList.remove('is-copied');
            if (label) label.textContent = '分享';
          }, 1800);
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(data.url).then(done, function () { window.prompt('复制文章链接', data.url); });
        } else {
          window.prompt('复制文章链接', data.url);
        }
      });
    });
  }

  /* ---------- 公安备案：填了 14 位备案号但没填链接时，生成查询地址（原主题逻辑） ---------- */
  function initPoliceRecord() {
    $$('[data-police-code]').forEach(function (link) {
      var code = (link.dataset.policeCode || '').replace(/\D/g, '');
      if (code.length === 14) link.href = 'https://beian.mps.gov.cn/#/query/webSearch?code=' + code;
    });
  }

  function boot() {
    initThemeToggle();
    initNavHighlight();
    initDock();
    initMasonry();
    initCovers();
    initHeader();
    initTopicGrids();
    initArchiveChart();
    initMemoFilter();
    initHeatmap();
    initSearch();
    initMenuSheet();
    initShare();
    initPoliceRecord();
    initChannelTracks();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
