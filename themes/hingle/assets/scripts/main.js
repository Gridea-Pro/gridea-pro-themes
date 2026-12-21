// Hingle for Gridea Pro — scheme / menu / search / heatmap / toc / photos. Ported by Loria from halo-theme-hingle2.0 (MIT).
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
    if (save) { try { localStorage.setItem('hingle-color-scheme', mode); } catch (e) {} }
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
    if (e.key === 'hingle-color-scheme') applyScheme(e.newValue || 'auto', false);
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

  /* 时效性提示（原主题 post-time-tips；填充后才显示，修复空卡） */
  (function () {
    var box = document.getElementById('post-time-tips');
    var span = document.getElementById('post-time-tips-span');
    var time = document.getElementById('post-publish-time');
    if (!box || !span || !time) return;
    var published = new Date(time.getAttribute('datetime') || '');
    if (isNaN(published)) return;
    var days = Math.floor((Date.now() - published.getTime()) / 86400000);
    if (days < 180) return;
    span.textContent = '本文发布于 ' + days + ' 天前，内容可能已经过时，请结合实际情况参考。';
    box.hidden = false;
  })();

  /* 赞赏弹层 */
  (function () {
    var btn = document.getElementById('sponsor-button');
    var page = document.getElementById('sponsor-page');
    if (!btn || !page) return;
    btn.addEventListener('click', function () {
      page.hidden = !page.hidden;
      btn.setAttribute('aria-expanded', page.hidden ? 'false' : 'true');
    });
    document.addEventListener('click', function (e) {
      if (!page.hidden && !page.contains(e.target) && e.target !== btn) {
        page.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  })();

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

  /* 移动端菜单折叠（原主题 toggle-btn / head-menu.active） */
  var menuBtn=document.getElementById('menu-toggle');
  var menu=document.getElementById('menu-main');
  if(menuBtn&&menu){menuBtn.addEventListener('click',function(){var open=menu.classList.toggle('active');menuBtn.setAttribute('aria-expanded',open?'true':'false');});}

  /* 文章目录抽屉（原主题 toggle-list / article-list.active） */
  var tocBtn=document.getElementById('toc-toggle');
  var tocPanel=document.getElementById('article-list');
  if(tocBtn&&tocPanel){tocBtn.addEventListener('click',function(){var open=tocPanel.classList.toggle('active');tocBtn.setAttribute('aria-expanded',open?'true':'false');});
    tocPanel.addEventListener('click',function(e){if(e.target.closest('a')){tocPanel.classList.remove('active');tocBtn.setAttribute('aria-expanded','false');}});}

  /* 相册特殊页：外部 JSON 源（分组或扁平数组），未配置显示示例/空状态 */
  var photosRoot=document.getElementById('photos-root');
  if(photosRoot){
    var esc=function(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
    var renderGroups=function(groups,sample){
      if(!groups.length){photosRoot.innerHTML='<p class="empty-state">还没有照片。</p>';return;}
      photosRoot.innerHTML=groups.map(function(g){
        return '<h2 class="photos-team">'+esc(g.name)+(sample?'<span class="sample-badge">示例</span>':'')+'</h2>'+
          (g.photos||[]).map(function(p){
            if(p.placeholder){return '<figure class="item"><div class="sample-photo" style="background:'+esc(p.placeholder)+'">'+esc(p.title||'')+'</div>'+(p.title?'<figcaption>'+esc(p.title)+'</figcaption>':'')+'</figure>';}
            return '<figure class="item"><img src="'+esc(p.url)+'" alt="'+esc(p.title||'')+'" loading="lazy" decoding="async">'+(p.title?'<figcaption>'+esc(p.title)+'</figcaption>':'')+'</figure>';
          }).join('');
      }).join('');
    };
    var sampleGroups=[{name:'日常',photos:[
      {title:'示例照片 · 把数据源换成你自己的 JSON',placeholder:'linear-gradient(135deg,#6f9fc7,#9fcff7)'},
      {title:'示例照片 · 分组与标题都来自外部数据',placeholder:'linear-gradient(135deg,#ffa628,#ffc670)'}
    ]}];
    var src=photosRoot.getAttribute('data-source')||'';
    var showSample=photosRoot.getAttribute('data-sample')==='1';
    if(src){
      fetch(src).then(function(r){return r.ok?r.json():Promise.reject(new Error(r.status));}).then(function(data){
        var groups=[];
        if(Array.isArray(data)&&data.length&&data[0]&&Array.isArray(data[0].photos)){groups=data;}
        else if(Array.isArray(data)){var by={};data.forEach(function(p){var k=p.group||'相册';(by[k]=by[k]||[]).push(p);});groups=Object.keys(by).map(function(k){return{name:k,photos:by[k]};});}
        renderGroups(groups,false);
      }).catch(function(){photosRoot.innerHTML='<p class="empty-state">相册数据加载失败，请检查数据源地址。</p>';});
    }else if(showSample){renderGroups(sampleGroups,true);}
    else{photosRoot.innerHTML='<p class="empty-state">还没有照片，在主题设置里配置相册数据源后显示。</p>';}
  }
})();
