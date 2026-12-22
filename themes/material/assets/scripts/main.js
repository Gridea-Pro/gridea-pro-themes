/* Material — Gridea Pro port by Loria (GPL-3.0). No jQuery/MDL runtime: vanilla JS. */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---- color scheme: auto -> light -> dark ---- */
  var MODES = ['auto', 'light', 'dark'];
  var LABELS = { auto: '跟随系统', light: '浅色', dark: '深色' };
  function applyScheme(mode, save) {
    var dark = mode === 'dark' || (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.scheme = dark ? 'dark' : 'light';
    root.dataset.themeMode = mode;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = mode === 'auto' ? 'light dark' : mode;
    document.querySelectorAll('[data-theme-label]').forEach(function (el) { el.textContent = LABELS[mode]; });
    if (save) { try { localStorage.setItem('material-color-scheme', mode); } catch (e) {} }
  }
  applyScheme(MODES.indexOf(root.dataset.themeMode) >= 0 ? root.dataset.themeMode : 'auto', false);
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = MODES[(MODES.indexOf(root.dataset.themeMode || 'auto') + 1) % MODES.length];
      applyScheme(next, true);
    });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if ((root.dataset.themeMode || 'auto') === 'auto') applyScheme('auto', false);
  });

  /* ---- sidebar drawer ---- */
  var burger = document.querySelector('.MD-burger-icon');
  function setSidebar(open) {
    document.body.classList.toggle('sidebar-open', open);
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (burger) burger.addEventListener('click', function () { setSidebar(!document.body.classList.contains('sidebar-open')); });
  document.querySelectorAll('[data-sidebar-close]').forEach(function (el) {
    el.addEventListener('click', function () { setSidebar(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setSidebar(false); });

  /* ---- back to top ---- */
  var backTop = document.getElementById('back-to-top');
  if (backTop) {
    var onScroll = function () { backTop.classList.toggle('show', window.scrollY > 400); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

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
      var max = Math.max.apply(null, monthly.concat([1]));
      monthly.forEach(function (n, idx) {
        var bar = document.createElement('div');
        bar.className = 'heatmap-bar';
        bar.title = (idx + 1) + ' 月 · ' + n + ' 条';
        bar.innerHTML = '<i style="height:' + Math.max(3, Math.round(n / max * 72)) + 'px"></i><span>' + (idx + 1) + '月</span>';
        bars.appendChild(bar);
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

  /* ---- global search (/api/search.json) ---- */
  var modal = document.getElementById('search-modal');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  if (modal && input && results && typeof modal.showModal === 'function') {
    var entries = null, loading = false;
    var esc = function (s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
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
    document.querySelectorAll('[data-search-open]').forEach(function (btn) {
      btn.addEventListener('click', open);
    });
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
    var esc2 = function (s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    var SAMPLES = {
      photos: [
        { title: '阳台的清晨（示例）', image: '', date: '2026-01-01' },
        { title: '窗边的绿植（示例）', image: '', date: '2026-01-02' },
        { title: '傍晚的天空（示例）', image: '', date: '2026-01-03' }
      ],
      douban: [
        { title: '示例书目', cover: '', type: 'book', rating: 5, note: '这是示例数据，在主题设置里配置外部 JSON 后会被你的收藏替换。', date: '2026-01-01' },
        { title: '示例电影', cover: '', type: 'movie', rating: 4, note: '支持 book / movie / music 三种类型。', date: '2026-01-02' }
      ],
      equipments: [
        { name: '示例设备', image: '', category: '桌面', description: '这是示例数据，在主题设置里配置外部 JSON 后会被你的装备替换。' },
        { name: '示例键盘', image: '', category: '外设', description: '字段：name / image / category / description / link。' }
      ]
    };
    var badge = function (sample) { return sample ? '<span class="sample-badge">示例</span>' : ''; };
    var renderSpecial = function (items, sample) {
      if (!items || !items.length) {
        special.innerHTML = '<div class="mdl-card empty-card"><p class="empty-state">这里还空着，配置外部数据源后会显示内容。</p></div>';
        return;
      }
      if (kind === 'photos') {
        special.innerHTML = '<div class="photos-grid">' + items.map(function (it) {
          var media = it.image ? '<img src="' + esc2(it.image) + '" alt="' + esc2(it.title) + '" loading="lazy">'
            : '<div style="height:210px;background:linear-gradient(135deg,#31353A,#EA1E63)" aria-hidden="true"></div>';
          return '<figure class="mdl-card photo-card">' + badge(sample) + media +
            '<figcaption>' + esc2(it.title || '') + (it.date ? ' · ' + esc2(it.date) : '') + '</figcaption></figure>';
        }).join('') + '</div>';
      } else if (kind === 'douban') {
        var typeName = { book: '书', movie: '影', music: '音' };
        special.innerHTML = '<div class="media-grid">' + items.map(function (it) {
          var stars = it.rating ? '★★★★★'.slice(0, Math.max(0, Math.min(5, it.rating))) : '';
          var cover = it.cover ? '<img src="' + esc2(it.cover) + '" alt="' + esc2(it.title) + '" loading="lazy">'
            : '<div style="width:84px;height:118px;border-radius:10px;flex:none;background:linear-gradient(160deg,#31353A,#5a6672)" aria-hidden="true"></div>';
          var title = it.link ? '<a href="' + esc2(it.link) + '" target="_blank" rel="noopener noreferrer">' + esc2(it.title) + '</a>' : esc2(it.title);
          return '<article class="mdl-card media-card">' + badge(sample) + cover +
            '<div class="media-body"><strong>' + title + '</strong>' +
            '<span>' + esc2(typeName[it.type] || it.type || '') + (it.date ? ' · ' + esc2(it.date) : '') + '</span>' +
            (stars ? '<span class="media-rating">' + stars + '</span>' : '') +
            (it.note ? '<span class="media-note">' + esc2(it.note) + '</span>' : '') + '</div></article>';
        }).join('') + '</div>';
      } else {
        special.innerHTML = '<div class="equip-grid">' + items.map(function (it) {
          var img = it.image ? '<img src="' + esc2(it.image) + '" alt="' + esc2(it.name) + '" loading="lazy">' : '';
          var name = it.link ? '<a href="' + esc2(it.link) + '" target="_blank" rel="noopener noreferrer">' + esc2(it.name) + '</a>' : esc2(it.name);
          return '<article class="mdl-card equip-card">' + badge(sample) + img +
            '<strong>' + name + '</strong>' +
            (it.category ? '<span>' + esc2(it.category) + '</span>' : '') +
            (it.description ? '<p>' + esc2(it.description) + '</p>' : '') + '</article>';
        }).join('') + '</div>';
      }
    };
    var source = (special.dataset.source || '').trim();
    if (source) {
      fetch(source).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); })
        .then(function (data) { renderSpecial(Array.isArray(data) ? data : (data.items || []), false); })
        .catch(function () {
          special.innerHTML = '<div class="mdl-card empty-card"><p class="empty-state">数据源加载失败，请检查主题设置中的外部 JSON 地址。</p></div>';
        });
    } else if (special.dataset.sample === '1') {
      renderSpecial(SAMPLES[kind] || [], true);
    } else {
      renderSpecial([], false);
    }
  }
})();
