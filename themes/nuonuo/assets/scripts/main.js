/* Nuonuo — Gridea Pro port by Loria (GPL-3.0). Vanilla JS, no runtime deps. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---- color scheme: auto -> light -> dark (original has all three) ---- */
  var MODES = ['auto', 'light', 'dark'];
  function applyScheme(mode, save) {
    var dark = mode === 'dark' || (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.scheme = dark ? 'dark' : 'light';
    root.dataset.themeMode = mode;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = mode === 'auto' ? 'light dark' : mode;
    if (save) { try { localStorage.setItem('nuonuo-color-scheme', mode); } catch (e) {} }
  }
  applyScheme(MODES.indexOf(root.dataset.themeMode) >= 0 ? root.dataset.themeMode : 'auto', false);
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyScheme(MODES[(MODES.indexOf(root.dataset.themeMode || 'auto') + 1) % MODES.length], true);
    });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if ((root.dataset.themeMode || 'auto') === 'auto') applyScheme('auto', false);
  });

  /* ---- mobile nav ---- */
  var navToggle = document.querySelector('[data-nav-toggle]');
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('nav-open'); });
  }

  /* ---- back to top + reading progress ---- */
  var backTop = document.getElementById('back-to-top');
  var bar = document.getElementById('reading-progress-bar');
  var sideBar = document.getElementById('reading-progress-side');
  var sideText = document.getElementById('reading-progress-text');
  var onScroll = function () {
    if (backTop) backTop.classList.toggle('show', window.scrollY > 420);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.min(100, Math.round(window.scrollY / max * 100)) : 0;
    if (bar) bar.style.width = pct + '%';
    if (sideBar) sideBar.style.width = pct + '%';
    if (sideText) sideText.textContent = pct + '%';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (backTop) backTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---- copy link ---- */
  document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var done = function () { btn.textContent = '已复制 ✓'; setTimeout(function () { btn.textContent = '复制文章链接'; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(location.href).then(done).catch(function () {});
      }
    });
  });

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---- memos heatmap + tag filter ---- */
  var memoCards = document.querySelectorAll('.memo-card[data-date]');
  if (memoCards.length) {
    var counts = {};
    memoCards.forEach(function (el) {
      var d = (el.getAttribute('data-date') || '').slice(0, 10);
      if (d) counts[d] = (counts[d] || 0) + 1;
    });
    var fmt = function (date) {
      var p = function (n) { return String(n).padStart(2, '0'); };
      return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate());
    };
    var grid = document.getElementById('heatmap-grid');
    if (grid) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var start = new Date(today); start.setDate(start.getDate() - 370);
      start.setDate(start.getDate() - start.getDay());
      for (var d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
        var key = fmt(d), n = counts[key] || 0;
        var cell = document.createElement('span');
        cell.className = 'heatmap-cell';
        if (n) cell.dataset.level = String(Math.min(4, n));
        cell.title = key + ' · ' + n + ' 条';
        grid.appendChild(cell);
      }
      grid.scrollLeft = grid.scrollWidth;
    }
    var bars = document.getElementById('heatmap-bars');
    if (bars) {
      var year = new Date().getFullYear(), monthly = new Array(12).fill(0);
      Object.keys(counts).forEach(function (key) {
        if (key.slice(0, 4) === String(year)) monthly[parseInt(key.slice(5, 7), 10) - 1] += counts[key];
      });
      var maxM = Math.max.apply(null, monthly.concat([1]));
      monthly.forEach(function (n, idx) {
        var barEl = document.createElement('div');
        barEl.className = 'heatmap-bar';
        barEl.title = (idx + 1) + ' 月 · ' + n + ' 条';
        barEl.innerHTML = '<i style="height:' + Math.max(3, Math.round(n / maxM * 72)) + 'px"></i><span>' + (idx + 1) + '月</span>';
        bars.appendChild(barEl);
      });
    }
    var filterBar = document.getElementById('moments-filter');
    if (filterBar) {
      var tagCounts = {};
      memoCards.forEach(function (item) {
        (item.getAttribute('data-tags') || '').split(',').forEach(function (tag) {
          tag = tag.trim();
          if (tag) tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });
      var tags = Object.keys(tagCounts).sort(function (a, b) { return tagCounts[b] - tagCounts[a]; });
      if (tags.length) {
        filterBar.hidden = false;
        var empty = document.getElementById('moments-filter-empty');
        var makeChip = function (label, value) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = label;
          if (!value) btn.classList.add('active');
          btn.addEventListener('click', function () {
            filterBar.querySelectorAll('button').forEach(function (c) { c.classList.remove('active'); });
            btn.classList.add('active');
            var visible = 0;
            memoCards.forEach(function (item) {
              var list = (item.getAttribute('data-tags') || '').split(',').map(function (t) { return t.trim(); });
              var show = !value || list.indexOf(value) >= 0;
              item.hidden = !show;
              if (show) visible++;
            });
            if (empty) empty.hidden = visible > 0;
          });
          return btn;
        };
        filterBar.appendChild(makeChip('全部', ''));
        tags.forEach(function (tag) { filterBar.appendChild(makeChip('#' + tag + ' ' + tagCounts[tag], tag)); });
      }
    }
  }

  /* ---- global search (/api/search.json), native dialog ---- */
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  if (modal && input && results && typeof modal.showModal === 'function') {
    var entries = null, loading = false;
    var render = function (q) {
      q = q.trim().toLowerCase();
      if (!entries) { results.innerHTML = '<p class="search-empty">正在加载索引…</p>'; return; }
      if (!q) { results.innerHTML = '<p class="search-empty">输入关键词搜索全部文章</p>'; return; }
      var hits = entries.filter(function (e) {
        return (e.title + ' ' + (e.tags || []).join(' ') + ' ' + (e.content || '')).toLowerCase().indexOf(q) >= 0;
      }).slice(0, 20);
      results.innerHTML = hits.length ? hits.map(function (e) {
        var text = String(e.content || '');
        var at = text.toLowerCase().indexOf(q);
        var snippet = at >= 0 ? text.slice(Math.max(0, at - 30), at + 70) : text.slice(0, 90);
        return '<a href="' + esc(e.link) + '"><strong>' + esc(e.title) + '</strong><span>' +
          esc(e.date || '') + (snippet ? ' · ' + esc(snippet) + '…' : '') + '</span></a>';
      }).join('') : '<p class="search-empty">没有找到相关文章</p>';
    };
    var open = function () {
      if (!modal.open) modal.showModal();
      input.focus();
      render(input.value);
      if (!entries && !loading) {
        loading = true;
        fetch('/api/search.json').then(function (r) { return r.ok ? r.json() : []; })
          .then(function (data) { entries = Array.isArray(data) ? data : []; render(input.value); })
          .catch(function () { entries = []; render(input.value); });
      }
    };
    document.querySelectorAll('[data-search-open]').forEach(function (btn) { btn.addEventListener('click', open); });
    document.querySelectorAll('[data-search-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { modal.close(); });
    });
    input.addEventListener('input', function () { render(input.value); });
    document.addEventListener('keydown', function (e) {
      var tag = (document.activeElement || {}).tagName;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
      else if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !modal.open) { e.preventDefault(); open(); }
    });
  }

  /* ---- special pages: external JSON source + sample fallback ---- */
  var special = document.getElementById('special-root');
  if (special) {
    var kind = special.dataset.kind;
    var SAMPLES = {
      schedule: [
        { title: '示例日程：整理书桌', date: '2026-01-05', time: '09:30', note: '这是示例数据，在主题设置里配置外部 JSON 后会被你的日程替换。' },
        { title: '示例日程：去看展', date: '2026-01-12', time: '14:00', note: '字段：title / date / time / note / link。' }
      ],
      watchlist: [
        { title: '示例番剧', cover: '', status: '在追', rating: 5, note: '这是示例数据，配置外部 JSON 后替换为你的追番。', date: '2026-01-01' },
        { title: '示例剧集', cover: '', status: '已看', rating: 4, note: '字段：title / cover / status / rating / note / date / link。', date: '2026-01-02' }
      ],
      photos: [
        { title: '阳台的清晨（示例）', image: '', date: '2026-01-01' },
        { title: '窗边的绿植（示例）', image: '', date: '2026-01-02' },
        { title: '傍晚的天空（示例）', image: '', date: '2026-01-03' }
      ],
      equipments: [
        { name: '示例设备', image: '', category: '桌面', description: '这是示例数据，配置外部 JSON 后会被你的装备替换。' },
        { name: '示例键盘', image: '', category: '外设', description: '字段：name / image / category / description / link。' }
      ],
      projects: [
        { name: '示例项目', image: '', category: '进行中', description: '这是示例数据，配置外部 JSON 后会被你的项目替换。', tags: 'Web · 设计' },
        { name: '示例小工具', image: '', category: '已完成', description: '字段：name / image / category / description / tags / link。', tags: '工具' }
      ],
      daybook: [
        { title: '今日一帧（示例）', date: '2026-01-01', note: '这是示例便签，配置外部 JSON 后会被你的生活记录替换。' },
        { title: '纪念日（示例）', date: '2026-02-14', note: '字段：title / date / note / link。' }
      ],
      keepsakes: [
        { title: '示例藏品', cover: '', status: '收藏', rating: 5, note: '拾光藏馆示例数据，配置外部 JSON 后替换。', date: '2026-01-01' },
        { title: '示例语录', cover: '', status: '语录', rating: 0, note: '字段同番册：title / cover / status / rating / note / date / link。', date: '2026-01-02' }
      ]
    };
    var badge = function (sample) { return sample ? '<span class="sample-badge">示例</span>' : ''; };
    var linkWrap = function (text, link) {
      return link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : esc(text);
    };
    var renderSpecial = function (items, sample) {
      if (!items || !items.length) {
        special.innerHTML = '<div class="empty-card"><p class="empty-state">这里还空着，配置外部数据源后会显示内容。</p></div>';
        return;
      }
      if (kind === 'photos') {
        special.innerHTML = '<div class="photos-grid">' + items.map(function (it) {
          var media = it.image ? '<img src="' + esc(it.image) + '" alt="' + esc(it.title) + '" loading="lazy">'
            : '<span class="photo-placeholder" aria-hidden="true">🍡</span>';
          return '<figure class="photo-card">' + badge(sample) + media +
            '<figcaption>' + esc(it.title || '') + (it.date ? ' · ' + esc(it.date) : '') + '</figcaption></figure>';
        }).join('') + '</div>';
      } else if (kind === 'schedule') {
        special.innerHTML = '<div class="schedule-list">' + items.map(function (it) {
          var parts = String(it.date || '').split('-');
          var day = parts.length === 3 ? parts[2] : (it.date || '·');
          var ym = parts.length === 3 ? parts[0] + '.' + parts[1] : '';
          return '<article class="schedule-item">' + badge(sample) +
            '<div class="schedule-date"><strong>' + esc(day) + '</strong><span>' + esc(ym) + (it.time ? ' ' + esc(it.time) : '') + '</span></div>' +
            '<div><h3>' + linkWrap(it.title || '', it.link) + '</h3>' +
            (it.note ? '<p>' + esc(it.note) + '</p>' : '') + '</div></article>';
        }).join('') + '</div>';
      } else if (kind === 'daybook') {
        special.innerHTML = '<div class="daybook-grid">' + items.map(function (it) {
          return '<article class="daybook-card">' + badge(sample) +
            (it.date ? '<small>' + esc(it.date) + '</small>' : '') +
            '<h3>' + linkWrap(it.title || '', it.link) + '</h3>' +
            (it.note ? '<p>' + esc(it.note) + '</p>' : '') + '</article>';
        }).join('') + '</div>';
      } else if (kind === 'equipments' || kind === 'projects') {
        special.innerHTML = '<div class="equip-grid">' + items.map(function (it) {
          var img = it.image ? '<img src="' + esc(it.image) + '" alt="' + esc(it.name) + '" loading="lazy">' : '';
          return '<article class="equip-card">' + badge(sample) + img +
            '<strong>' + linkWrap(it.name || it.title || '', it.link) + '</strong>' +
            (it.category ? '<span>' + esc(it.category) + (it.tags ? ' · ' + esc(it.tags) : '') + '</span>' : '') +
            (it.description ? '<p>' + esc(it.description) + '</p>' : '') + '</article>';
        }).join('') + '</div>';
      } else { /* watchlist / keepsakes */
        special.innerHTML = '<div class="media-grid">' + items.map(function (it) {
          var stars = it.rating ? '★★★★★'.slice(0, Math.max(0, Math.min(5, it.rating))) : '';
          var cover = it.cover ? '<img src="' + esc(it.cover) + '" alt="' + esc(it.title) + '" loading="lazy">'
            : '<span class="media-placeholder" aria-hidden="true">🍡</span>';
          return '<article class="media-card">' + badge(sample) + cover +
            '<div class="media-body"><strong>' + linkWrap(it.title || '', it.link) + '</strong>' +
            '<span>' + esc(it.status || '') + (it.date ? ' · ' + esc(it.date) : '') + '</span>' +
            (stars ? '<span class="media-rating">' + stars + '</span>' : '') +
            (it.note ? '<span>' + esc(it.note) + '</span>' : '') + '</div></article>';
        }).join('') + '</div>';
      }
    };
    var source = (special.dataset.source || '').trim();
    if (source) {
      fetch(source).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); })
        .then(function (data) { renderSpecial(Array.isArray(data) ? data : (data.items || []), false); })
        .catch(function () {
          special.innerHTML = '<div class="empty-card"><p class="empty-state">数据源加载失败，请检查主题设置中的外部 JSON 地址。</p></div>';
        });
    } else if (special.dataset.sample === '1') {
      renderSpecial(SAMPLES[kind] || [], true);
    } else {
      renderSpecial([], false);
    }
  }
})();
