// Terminal for Gridea Pro — scheme / palette / pixel / search / heatmap / portfolio. Ported by Loria from Erzbir/halo-theme-terminal (MIT), origin panr/hugo-theme-terminal.
(function () {
  'use strict';
  var root = document.documentElement;

  /* 深浅模式：跟随系统 / 浅色 / 深色 三态循环（原主题无暗色，移植补齐） */
  var meta = document.querySelector('meta[name="color-scheme"]');
  function applyScheme(mode, save) {
    if (mode !== 'light' && mode !== 'dark') mode = 'auto';
    root.dataset.themeMode = mode;
    var dark = mode === 'dark' ||
      (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.dataset.scheme = dark ? 'dark' : 'light';
    if (meta) meta.content = mode === 'auto' ? 'light dark' : mode;
    var label = mode === 'auto' ? '跟随系统（点击切深色）' : mode === 'dark' ? '深色（点击切浅色）' : '浅色（点击跟随系统）';
    document.querySelectorAll('[data-scheme-toggle]').forEach(function (btn) {
      btn.title = label;
      btn.setAttribute('aria-label', '深浅模式：' + label);
    });
    if (save) { try { localStorage.setItem('terminal-color-scheme', mode); } catch (e) {} }
  }
  applyScheme(root.dataset.themeMode || 'auto', false);
  document.querySelectorAll('[data-scheme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cur = root.dataset.themeMode || 'auto';
      applyScheme(cur === 'auto' ? 'dark' : cur === 'dark' ? 'light' : 'auto', true);
    });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if ((root.dataset.themeMode || 'auto') === 'auto') applyScheme('auto', false);
  });
  window.addEventListener('storage', function (e) {
    if (e.key === 'terminal-color-scheme') applyScheme(e.newValue || 'auto', false);
  });

  /* 菜单当前项高亮 */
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
    if (best) { best.classList.add('is-current'); best.setAttribute('aria-current', 'page'); }
  })();

  /* 回到顶部（原主题 .to-top 滑入） */
  var backTop = document.getElementById('back-to-top');
  if (backTop) {
    var onScroll = function () { backTop.classList.toggle('active', window.scrollY > 400); };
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

  /* 闪念标签筛选 */
  (function () {
    var bar = document.getElementById('moments-filter');
    var items = Array.prototype.slice.call(document.querySelectorAll('.moment-card'));
    if (!bar || !items.length) return;
    var tagCounts = {};
    items.forEach(function (item) {
      (item.getAttribute('data-tags') || '').split(',').forEach(function (tag) {
        tag = tag.trim();
        if (tag) tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    var tags = Object.keys(tagCounts);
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
    tags.forEach(function (tag) { bar.appendChild(makeChip(tag + ' ' + tagCounts[tag], tag)); });
    bar.hidden = false;
  })();

  /* 全局搜索：/api/search.json + 原生 dialog（closedby 回退） */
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
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      modal.addEventListener('click', function (event) {
        if (event.target !== modal) return;
        var rect = modal.getBoundingClientRect();
        var inside = rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX && event.clientX <= rect.left + rect.width;
        if (!inside) closeSearch();
      });
    }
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

  /* 文章目录滚动高亮（原主题 TOC active 态） */
  var tocLinks = document.querySelectorAll('#toc a[href^="#"]');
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

  var menuBtn=document.getElementById('menu-toggle');
  var menu=document.getElementById('menu-main');
  if(menuBtn&&menu){menuBtn.addEventListener('click',function(){var open=menu.classList.toggle('active');menuBtn.setAttribute('aria-expanded',open?'true':'false');});}

  var tocBtn=document.getElementById('toc-toggle');
  var tocPanel=document.getElementById('article-list');
  if(tocBtn&&tocPanel){tocBtn.addEventListener('click',function(){var open=tocPanel.classList.toggle('active');tocBtn.setAttribute('aria-expanded',open?'true':'false');});
    tocPanel.addEventListener('click',function(e){if(e.target.closest('a')){tocPanel.classList.remove('active');tocBtn.setAttribute('aria-expanded','false');}});}
  /* 配色方案选择（原主题 color-scheme-picker，方案表见 scheme.scss） */
  (function () {
    var wrap = document.querySelector('.color-scheme-picker');
    if (!wrap) return;
    var trigger = wrap.querySelector('.color-scheme-trigger');
    var menu = wrap.querySelector('.color-scheme-menu');
    var schemes = ['default','day','night','niello','matrix','ink','paper','hopbush','pistachio','blue','vanilla','studio','blood'];
    var saved = '';
    try { saved = localStorage.getItem('terminal-color-palette') || ''; } catch (e) {}
    if (schemes.indexOf(saved) > 0) root.dataset.colorScheme = saved;
    schemes.forEach(function (name) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'color-scheme-option'; b.textContent = name;
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', (root.dataset.colorScheme || 'default') === name ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (name === 'default') delete root.dataset.colorScheme; else root.dataset.colorScheme = name;
        try { localStorage.setItem('terminal-color-palette', name); } catch (e) {}
        menu.querySelectorAll('.color-scheme-option').forEach(function (o) {
          o.setAttribute('aria-selected', o.textContent === name ? 'true' : 'false');
        });
        menu.hidden = true; trigger.setAttribute('aria-expanded', 'false');
      });
      menu.appendChild(b);
    });
    trigger.addEventListener('click', function () {
      var open = menu.hidden;
      menu.hidden = !open;
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); }
    });
  })();

  /* 像素风格开关（原主题 pixel-toggle；像素字体未打包，见 README） */
  (function () {
    var btn = document.querySelector('[data-pixel-toggle]');
    if (!btn) return;
    var saved = '';
    try { saved = localStorage.getItem('terminal-pixel-style') || ''; } catch (e) {}
    if (saved === 'true') { root.dataset.pixelStyle = 'true'; btn.setAttribute('aria-pressed', 'true'); }
    btn.addEventListener('click', function () {
      var on = root.dataset.pixelStyle !== 'true';
      if (on) root.dataset.pixelStyle = 'true'; else delete root.dataset.pixelStyle;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      try { localStorage.setItem('terminal-pixel-style', on ? 'true' : 'false'); } catch (e) {}
    });
  })();

  /* 作品特殊页：外部 JSON 源，未配置显示示例/空状态（原主题 portfolio） */
  var pfRoot = document.getElementById('portfolio-root');
  if (pfRoot) {
    var esc = function (s) { return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var renderPf = function (items, sample) {
      if (!items.length) { pfRoot.innerHTML = '<p class="empty-state">No projects found.</p>'; return; }
      pfRoot.innerHTML = items.map(function (p) {
        var meta = [];
        if (p.featured) meta.push('<span>Featured</span>');
        if (p.platform) meta.push('<span class="portfolio-card-label">[' + esc(p.platform) + ']</span>');
        if (p.type) meta.push('<span class="portfolio-card-label">[' + esc(p.type) + ']</span>');
        (p.tags || []).forEach(function (t) { meta.push('<span class="post-tag">#' + esc(t) + '</span>'); });
        (p.techStacks || []).forEach(function (t) { meta.push('<span>[' + esc(t) + ']</span>'); });
        var actions = '';
        if (p.url) actions += '<a class="button inline" href="' + esc(p.url) + '">Detail ></a> ';
        if (p.repoUrl) actions += '<a class="button inline" href="' + esc(p.repoUrl) + '" target="_blank" rel="noopener noreferrer">Repository ></a> ';
        if (p.demoUrl) actions += '<a class="button inline" href="' + esc(p.demoUrl) + '" target="_blank" rel="noopener noreferrer">Demo ></a>';
        return '<article class="post on-list portfolio-item">' +
          (p.cover ? '<img class="portfolio-cover" src="' + esc(p.cover) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async">' : '') +
          '<h2 class="post-title">' + (p.url ? '<a href="' + esc(p.url) + '">' + esc(p.title) + '</a>' : esc(p.title)) +
          (sample ? '<span class="sample-badge">示例</span>' : '') + '</h2>' +
          (meta.length ? '<div class="post-meta">' + meta.join(' ') + '</div>' : '') +
          (p.summary ? '<div class="post-excerpt"><span>' + esc(p.summary) + '</span></div>' : '') +
          (actions ? '<div class="portfolio-actions">' + actions + '</div>' : '') + '</article>';
      }).join('');
    };
    var samplePf = [
      { title: '示例项目 · 把数据源换成你自己的 JSON', platform: 'GitHub', type: 'Open Source',
        tags: ['demo'], techStacks: ['JavaScript'], featured: true,
        summary: '在主题设置「特殊页」里填外部 JSON 地址即可替换示例数据，字段结构见主题 README。' },
      { title: '示例项目 · 仓库与演示链接', platform: 'GitHub', tags: ['demo'],
        summary: 'repoUrl / demoUrl / url / cover / summary 都是可选字段，缺失时优雅隐藏。' }
    ];
    var pfSrc = pfRoot.getAttribute('data-source') || '';
    var pfSample = pfRoot.getAttribute('data-sample') === '1';
    if (pfSrc) {
      fetch(pfSrc).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); })
        .then(function (data) { renderPf(Array.isArray(data) ? data : (data.items || []), false); })
        .catch(function () { pfRoot.innerHTML = '<p class="empty-state">作品数据加载失败，请检查数据源地址。</p>'; });
    } else if (pfSample) { renderPf(samplePf, true); }
    else { pfRoot.innerHTML = '<p class="empty-state">No projects found.</p>'; }
  }
})();
