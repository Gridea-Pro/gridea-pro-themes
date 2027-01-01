(function () {
  'use strict';

  var canvas = document.getElementById('catalog-desk');
  var hotspotLayer = document.getElementById('desk-hotspots');
  var tooltipEl = document.getElementById('desk-pill');
  var dataEl = document.getElementById('catalog-data');
  if (!canvas || !hotspotLayer) return;

  var ctx = canvas.getContext('2d');
  var data = {
    siteName: '知予札记',
    subtitle: '阅览室 · 卡片总目',
    callPrefix: 'Z 695',
    stampText: '阅讫存档',
    enableDust: true,
    posts: [],
    years: ['2026', '2025', '2024'],
    tabs: [
      { name: '文学', url: '/categories/', color: '#B64E3E' },
      { name: '历史', url: '/categories/', color: '#496F5A' },
      { name: '观察', url: '/categories/', color: '#426685' },
      { name: '书评', url: '/categories/', color: '#B88636' }
    ],
    memoCount: 0,
    linkCount: 0,
    postCount: 0
  };

  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || '{}');
      Object.keys(parsed).forEach(function (k) {
        if (parsed[k] !== undefined && parsed[k] !== null && parsed[k] !== '') {
          data[k] = parsed[k];
        }
      });
    } catch (e) {}
  }

  var state = {
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    isMobile: window.innerWidth < 768,
    dark: document.documentElement.getAttribute('data-theme') === 'dark',
    hoveredId: null,
    objects: [],
    lifts: {},
    dust: [],
    woodCanvas: null,
    woodDark: null,
    paperCanvas: null,
    paperDark: null,
    woodW: 0,
    woodH: 0,
    rafId: null,
    pointerX: 0.5,
    pointerY: 0.5
  };

  function seededRandom(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function initDust() {
    var rng = seededRandom(13030);
    state.dust = [];
    for (var i = 0; i < 42; i++) {
      state.dust.push({
        x: rng(),
        y: rng(),
        r: 0.8 + rng() * 1.9,
        vx: 0.004 + rng() * 0.007,
        vy: 0.002 + rng() * 0.005,
        a: 0.14 + rng() * 0.34,
        phase: rng() * Math.PI * 2
      });
    }
  }

  function buildWoodTexture(w, h, dark) {
    var off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(w));
    off.height = Math.max(1, Math.floor(h));
    var c = off.getContext('2d');
    var rng = seededRandom(dark ? 9123 : 4217);

    // Base warm oiled oak / walnut gradient
    var bg = c.createLinearGradient(0, 0, off.width, off.height);
    if (dark) {
      bg.addColorStop(0, '#33241A');
      bg.addColorStop(0.45, '#261A12');
      bg.addColorStop(1, '#19100B');
    } else {
      bg.addColorStop(0, '#AD7C4B');
      bg.addColorStop(0.45, '#8F6034');
      bg.addColorStop(1, '#6C4422');
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, off.width, off.height);

    // Horizontal plank bands with subtle tone variation
    var plankH = Math.max(68, Math.round(off.height / 7));
    for (var py = 0; py < off.height; py += plankH) {
      var shift = (rng() - 0.5) * (dark ? 0.07 : 0.09);
      c.fillStyle = shift > 0
        ? 'rgba(255, 224, 178, ' + Math.abs(shift).toFixed(3) + ')'
        : 'rgba(20, 10, 4, ' + Math.abs(shift).toFixed(3) + ')';
      c.fillRect(0, py, off.width, plankH);

      // Cathedral woodgrain fibers
      var grainCount = 26;
      for (var g = 0; g < grainCount; g++) {
        var gy = py + (g / grainCount) * plankH + (rng() - 0.5) * 3;
        var amp = 1.8 + rng() * 5.2;
        var freq = 0.003 + rng() * 0.004;
        var ph = rng() * Math.PI * 2;
        c.beginPath();
        for (var x = 0; x <= off.width; x += 28) {
          var y = gy + Math.sin(x * freq + ph) * amp + Math.cos(x * freq * 0.43 + g) * (amp * 0.5);
          if (x === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        var darkAlpha = dark ? (0.14 + rng() * 0.16) : (0.09 + rng() * 0.14);
        c.strokeStyle = g % 5 === 0
          ? (dark ? 'rgba(130, 88, 52, 0.08)' : 'rgba(235, 196, 140, 0.11)')
          : 'rgba(32, 16, 6, ' + darkAlpha.toFixed(3) + ')';
        c.lineWidth = g % 6 === 0 ? 1.8 : 0.9;
        c.stroke();
      }

      // Plank seam
      c.fillStyle = dark ? 'rgba(0,0,0,0.42)' : 'rgba(34,18,7,0.28)';
      c.fillRect(0, py, off.width, 1.5);
      c.fillStyle = dark ? 'rgba(215,170,120,0.05)' : 'rgba(255,226,184,0.12)';
      c.fillRect(0, py + 1.5, off.width, 1);
    }

    // Subtle pore speckles
    var speckles = Math.min(2600, Math.floor((off.width * off.height) / 420));
    for (var s = 0; s < speckles; s++) {
      var sx = rng() * off.width;
      var sy = rng() * off.height;
      c.fillStyle = rng() > 0.5
        ? 'rgba(28, 14, 5, 0.09)'
        : (dark ? 'rgba(220, 175, 120, 0.04)' : 'rgba(255, 232, 195, 0.07)');
      c.fillRect(sx, sy, 2 + rng() * 7, 1);
    }

    // Satin overhead oil sheen
    var sheen = c.createRadialGradient(
      off.width * 0.28, off.height * 0.18, 20,
      off.width * 0.5, off.height * 0.5, Math.max(off.width, off.height) * 0.85
    );
    if (dark) {
      sheen.addColorStop(0, 'rgba(232, 178, 96, 0.12)');
      sheen.addColorStop(0.5, 'rgba(0, 0, 0, 0.08)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
    } else {
      sheen.addColorStop(0, 'rgba(255, 240, 204, 0.20)');
      sheen.addColorStop(0.55, 'rgba(0, 0, 0, 0.0)');
      sheen.addColorStop(1, 'rgba(38, 20, 8, 0.36)');
    }
    c.fillStyle = sheen;
    c.fillRect(0, 0, off.width, off.height);

    return off;
  }

  function buildPaperPattern(dark) {
    var off = document.createElement('canvas');
    off.width = 160;
    off.height = 160;
    var c = off.getContext('2d');
    var rng = seededRandom(dark ? 881 : 319);
    c.fillStyle = dark ? '#31281E' : '#F8F1E1';
    c.fillRect(0, 0, 160, 160);
    for (var i = 0; i < 650; i++) {
      var x = rng() * 160;
      var y = rng() * 160;
      c.fillStyle = rng() > 0.45
        ? (dark ? 'rgba(255, 232, 190, 0.03)' : 'rgba(130, 98, 56, 0.045)')
        : (dark ? 'rgba(0, 0, 0, 0.09)' : 'rgba(255, 255, 255, 0.22)');
      c.fillRect(x, y, 1 + rng() * 2.5, 1);
    }
    return off;
  }

  function ensureTextures() {
    if (!state.paperCanvas) {
      state.paperCanvas = buildPaperPattern(false);
      state.paperDark = buildPaperPattern(true);
    }
    if (state.woodW !== state.w || state.woodH !== state.h || !state.woodCanvas) {
      state.woodW = state.w;
      state.woodH = state.h;
      state.woodCanvas = buildWoodTexture(state.w, state.h, false);
      state.woodDark = buildWoodTexture(state.w, state.h, true);
    }
  }

  function roundRect(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function drawBrassPlate(c, x, y, w, h, r) {
    var g = c.createLinearGradient(x, y, x + w, y + h);
    if (state.dark) {
      g.addColorStop(0, '#B98A3F');
      g.addColorStop(0.32, '#E2BE72');
      g.addColorStop(0.65, '#9A6F2B');
      g.addColorStop(1, '#C79B4C');
    } else {
      g.addColorStop(0, '#C2943E');
      g.addColorStop(0.28, '#EAD088');
      g.addColorStop(0.55, '#B28230');
      g.addColorStop(0.82, '#E0C070');
      g.addColorStop(1, '#8E6420');
    }
    roundRect(c, x, y, w, h, r || 4);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(60, 38, 12, 0.55)';
    c.lineWidth = 1.2;
    c.stroke();

    // Inner bevel line
    roundRect(c, x + 2.5, y + 2.5, w - 5, h - 5, Math.max(1, (r || 4) - 2));
    c.strokeStyle = 'rgba(255, 245, 210, 0.45)';
    c.lineWidth = 0.8;
    c.stroke();
  }

  function drawScrew(c, cx, cy, r) {
    c.save();
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    var g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0.5, cx, cy, r);
    g.addColorStop(0, '#F3DFAA');
    g.addColorStop(1, '#71511D');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(40, 24, 8, 0.6)';
    c.lineWidth = 0.7;
    c.stroke();
    c.beginPath();
    c.moveTo(cx - r * 0.65, cy - r * 0.25);
    c.lineTo(cx + r * 0.65, cy + r * 0.25);
    c.strokeStyle = 'rgba(42, 26, 8, 0.72)';
    c.lineWidth = 0.9;
    c.stroke();
    c.restore();
  }

  function drawTruncatedText(c, text, x, y, maxW) {
    if (!text) return;
    if (c.measureText(text).width <= maxW) {
      c.fillText(text, x, y);
      return;
    }
    var trimmed = text;
    while (trimmed.length > 1 && c.measureText(trimmed + '…').width > maxW) {
      trimmed = trimmed.slice(0, -1);
    }
    c.fillText(trimmed + '…', x, y);
  }

  function computeLayout() {
    var w = state.w;
    var h = state.h;
    var mob = w < 768;
    state.isMobile = mob;
    var objs = [];

    var posts = data.posts || [];
    var fallbacks = [
      { title: '论卡片目录与记忆的秩序', url: (document.documentElement.dataset.postList || "/post/"), date: '2026-04-12', callNumber: data.callPrefix + ' .A12' },
      { title: '旧书店巡礼与铅字气味', url: (document.documentElement.dataset.postList || "/post/"), date: '2026-03-28', callNumber: data.callPrefix + ' .B08' },
      { title: '馆际互借单上的手写注记', url: (document.documentElement.dataset.postList || "/post/"), date: '2026-03-04', callNumber: data.callPrefix + ' .C19' },
      { title: '杜威十进制里的诗意偏差', url: (document.documentElement.dataset.postList || "/post/"), date: '2026-02-17', callNumber: data.callPrefix + ' .D05' },
      { title: '阅览室午后的光束与尘埃', url: (document.documentElement.dataset.postList || "/post/"), date: '2026-01-29', callNumber: data.callPrefix + ' .E21' },
      { title: '书页夹片与失踪的借阅卡', url: (document.documentElement.dataset.postList || "/post/"), date: '2026-01-08', callNumber: data.callPrefix + ' .F14' }
    ];
    function getPost(i) {
      return posts[i] || fallbacks[i % fallbacks.length];
    }

    if (mob) {
      // Portrait 390x844 composition: clean, airy, zero overlap, >=44px tap targets
      var pad = 16;
      var plaqueW = Math.min(w - pad * 2, 232);
      var plaqueH = 54;
      objs.push({
        id: 'plaque',
        type: 'plaque',
        x: pad,
        y: 16,
        w: plaqueW,
        h: plaqueH,
        label: data.siteName + ' · 关于',
        pill: '馆藏铭牌 · 关于本馆',
        url: '/about/'
      });

      // Top-right small crimson stamp & ink pad decorative/quick area
      var stampBox = { x: w - pad - 102, y: 16, w: 102, h: 58 };

      // Main center drawer
      var dX = pad;
      var dW = w - pad * 2;
      var dY = 122;
      var dH = Math.min(440, h - 308);
      var drawer = { x: dX, y: dY, w: dW, h: dH };

      // 4 colored tab guide cards across top well of drawer
      var tabColors = data.tabs;
      var tabW = (dW - 36) / 4;
      for (var t = 0; t < 4; t++) {
        var tab = tabColors[t] || { name: '分类', url: '/categories/', color: '#B64E3E' };
        objs.push({
          id: 'tab-' + t,
          type: 'tab',
          x: dX + 18 + t * tabW,
          y: dY - 22,
          w: tabW - 4,
          h: 46,
          color: tab.color,
          title: tab.name,
          label: '分类：' + tab.name,
          pill: '分类隔片 · ' + tab.name,
          url: t % 2 === 0 ? '/categories/' : '/tags/'
        });
      }

      // 4 fanned cream catalog index cards inside the drawer
      var cardW = dW - 42;
      var cardH = 126;
      var cardStep = Math.max(54, Math.floor((dH - 170) / 3));
      for (var c = 0; c < 4; c++) {
        var p = getPost(c);
        var cx = dX + 21 + (c % 2 === 0 ? -3 : 3);
        var cy = dY + 26 + c * cardStep;
        objs.push({
          id: 'card-' + c,
          type: 'card',
          index: c,
          x: cx,
          y: cy,
          w: cardW,
          h: cardH,
          rot: (c % 2 === 0 ? -0.012 : 0.011),
          post: p,
          label: p.title,
          pill: (p.callNumber || (data.callPrefix + ' .' + (10 + c))) + ' · ' + p.title,
          url: p.url
        });
      }

      // Drawer front apron with brass year label frame
      var apronY = dY + dH - 76;
      objs.push({
        id: 'archive-0',
        type: 'drawer-label',
        x: dX + dW / 2 - 78,
        y: apronY + 12,
        w: 156,
        h: 52,
        year: (data.years && data.years[0]) ? data.years[0] : '2026',
        label: '归档 · ' + ((data.years && data.years[0]) || '2026'),
        pill: '黄铜年份标签 · 编年归档',
        url: '/archives/'
      });

      // Bottom utility row: ILL slips (links), Yellow Memo slip (memos), Visitor Ledger (guestbook)
      var botY = dY + dH + 22;
      var botH = Math.max(108, Math.min(138, h - botY - 24));
      var colW = (w - pad * 2 - 18) / 3;
      objs.push({
        id: 'links',
        type: 'ill',
        x: pad,
        y: botY,
        w: colW,
        h: botH,
        rot: -0.025,
        label: '馆际互借 · 友链',
        pill: '馆际互借交换单 · 友链',
        url: '/links/'
      });
      objs.push({
        id: 'memos',
        type: 'memo',
        x: pad + colW + 9,
        y: botY + 4,
        w: colW,
        h: botH - 8,
        rot: 0.018,
        label: '调阅便签 · 随记',
        pill: '黄色调阅便签 · 随记',
        url: '/memos/'
      });
      objs.push({
        id: 'guestbook',
        type: 'ledger',
        x: pad + (colW + 9) * 2,
        y: botY - 2,
        w: colW,
        h: botH,
        rot: -0.012,
        label: '读者登记簿 · 留言板',
        pill: '阅览室登记簿 · 留言板',
        url: '/guestbook/'
      });

      state.layoutMeta = {
        drawers: [drawer],
        stampBox: stampBox,
        isMobile: true
      };
    } else {
      // Desktop 100vw x 100vh overhead flatlay desk
      var marginX = Math.max(36, w * 0.055);
      var plaqueW = Math.min(268, w * 0.24);
      var plaqueH = 74;
      objs.push({
        id: 'plaque',
        type: 'plaque',
        x: marginX,
        y: Math.max(26, h * 0.042),
        w: plaqueW,
        h: plaqueH,
        label: data.siteName + ' · 关于',
        pill: '馆藏黄铜铭牌 · 关于本馆',
        url: '/about/'
      });

      // Decorative wooden rubber stamp + crimson ink pad (upper right)
      var stampBox = {
        x: w - marginX - 216,
        y: Math.max(24, h * 0.038),
        w: 216,
        h: 96
      };

      // Two main side-by-side open oak card-catalog drawers
      var gap = Math.max(28, w * 0.032);
      var drawerAreaW = Math.min(w - marginX * 2 - 190, 880);
      var dW = (drawerAreaW - gap) / 2;
      var dH = Math.min(h * 0.56, 448);
      var startX = (w - drawerAreaW) * 0.44;
      var dY = Math.max(138, (h - dH) * 0.46);

      var leftDrawer = { x: startX, y: dY, w: dW, h: dH };
      var rightDrawer = { x: startX + dW + gap, y: dY, w: dW, h: dH };

      // Colored guide tabs sticking up inside both drawers
      var tabW = Math.min(82, (dW - 56) / 2);
      var t0 = data.tabs[0] || { name: '文学', color: '#B64E3E' };
      var t1 = data.tabs[1] || { name: '历史', color: '#496F5A' };
      var t2 = data.tabs[2] || { name: '观察', color: '#426685' };
      var t3 = data.tabs[3] || { name: '书评', color: '#B88636' };

      objs.push({
        id: 'tab-0', type: 'tab',
        x: leftDrawer.x + 28, y: leftDrawer.y - 24, w: tabW, h: 48,
        color: t0.color, title: t0.name, label: '分类：' + t0.name, pill: '分类隔片 · ' + t0.name, url: '/categories/'
      });
      objs.push({
        id: 'tab-1', type: 'tab',
        x: leftDrawer.x + 28 + tabW + 14, y: leftDrawer.y - 24, w: tabW, h: 48,
        color: t1.color, title: t1.name, label: '标签：' + t1.name, pill: '标签隔片 · ' + t1.name, url: '/tags/'
      });
      objs.push({
        id: 'tab-2', type: 'tab',
        x: rightDrawer.x + 28, y: rightDrawer.y - 24, w: tabW, h: 48,
        color: t2.color, title: t2.name, label: '分类：' + t2.name, pill: '分类隔片 · ' + t2.name, url: '/categories/'
      });
      objs.push({
        id: 'tab-3', type: 'tab',
        x: rightDrawer.x + 28 + tabW + 14, y: rightDrawer.y - 24, w: tabW, h: 48,
        color: t3.color, title: t3.name, label: '标签：' + t3.name, pill: '标签隔片 · ' + t3.name, url: '/tags/'
      });

      // Left drawer: 3 fanned/pulled cream index cards
      var cardW = dW - 44;
      var cardH = Math.min(182, dH * 0.43);
      var cardStep = Math.max(66, (dH - cardH - 102) / 2);
      for (var lc = 0; lc < 3; lc++) {
        var lp = getPost(lc);
        objs.push({
          id: 'card-' + lc,
          type: 'card',
          index: lc,
          x: leftDrawer.x + 22 + (lc === 1 ? 5 : -3),
          y: leftDrawer.y + 24 + lc * cardStep,
          w: cardW,
          h: cardH,
          rot: lc === 0 ? -0.022 : (lc === 1 ? 0.015 : -0.008),
          post: lp,
          label: lp.title,
          pill: (lp.callNumber || (data.callPrefix + ' .0' + (lc + 1))) + ' · ' + lp.title,
          url: lp.url
        });
      }

      // Right drawer: 3 fanned/pulled cream index cards
      for (var rc = 0; rc < 3; rc++) {
        var rp = getPost(rc + 3);
        objs.push({
          id: 'card-' + (rc + 3),
          type: 'card',
          index: rc + 3,
          x: rightDrawer.x + 22 + (rc === 1 ? -5 : 4),
          y: rightDrawer.y + 24 + rc * cardStep,
          w: cardW,
          h: cardH,
          rot: rc === 0 ? 0.02 : (rc === 1 ? -0.016 : 0.01),
          post: rp,
          label: rp.title,
          pill: (rp.callNumber || (data.callPrefix + ' .0' + (rc + 4))) + ' · ' + rp.title,
          url: rp.url
        });
      }

      // Front drawer aprons with brass year label holders + brass pulls
      var y0 = (data.years && data.years[0]) ? data.years[0] : '2026';
      var y1 = (data.years && data.years[1]) ? data.years[1] : '2025';
      objs.push({
        id: 'archive-0',
        type: 'drawer-label',
        x: leftDrawer.x + leftDrawer.w / 2 - 74,
        y: leftDrawer.y + leftDrawer.h - 72,
        w: 148,
        h: 56,
        year: y0,
        label: '归档 · ' + y0,
        pill: '黄铜年份签 · ' + y0 + ' 归档',
        url: '/archives/'
      });
      objs.push({
        id: 'archive-1',
        type: 'drawer-label',
        x: rightDrawer.x + rightDrawer.w / 2 - 74,
        y: rightDrawer.y + rightDrawer.h - 72,
        w: 148,
        h: 56,
        year: y1,
        label: '归档 · ' + y1,
        pill: '黄铜年份签 · ' + y1 + ' 归档',
        url: '/archives/'
      });

      // Right-side yellow slip-in call-slip memos
      var sideX = rightDrawer.x + rightDrawer.w + Math.max(26, w * 0.026);
      var memoW = Math.min(168, Math.max(122, w - sideX - 24));
      objs.push({
        id: 'memos',
        type: 'memo',
        x: sideX,
        y: rightDrawer.y + 34,
        w: memoW,
        h: 192,
        rot: 0.048,
        label: '调阅便签 · 随记',
        pill: '黄色调阅便签 · 随记',
        url: '/memos/'
      });

      // Lower-left interlibrary-loan (ILL) exchange slips
      objs.push({
        id: 'links',
        type: 'ill',
        x: Math.max(22, leftDrawer.x - 16),
        y: leftDrawer.y + leftDrawer.h + Math.max(20, h * 0.032),
        w: Math.min(246, leftDrawer.w * 0.72),
        h: Math.min(120, Math.max(88, h - (leftDrawer.y + leftDrawer.h) - 34)),
        rot: -0.026,
        label: '馆际互借 · 友链',
        pill: '馆际互借交换单 · 友链',
        url: '/links/'
      });

      // Lower-right open reading-room visitor sign-in ledger + cloth bookmark ribbon
      var ledgerW = Math.min(278, rightDrawer.w * 0.86);
      var ledgerH = Math.min(138, Math.max(96, h - (rightDrawer.y + rightDrawer.h) - 28));
      objs.push({
        id: 'guestbook',
        type: 'ledger',
        x: Math.min(w - ledgerW - 76, rightDrawer.x + rightDrawer.w - ledgerW + 26),
        y: rightDrawer.y + rightDrawer.h + Math.max(16, h * 0.026),
        w: ledgerW,
        h: ledgerH,
        rot: 0.022,
        label: '读者登记簿 · 留言板',
        pill: '阅览室登记簿 · 留言板',
        url: '/guestbook/'
      });

      state.layoutMeta = {
        drawers: [leftDrawer, rightDrawer],
        stampBox: stampBox,
        isMobile: false
      };
    }

    state.objects = objs;
    syncHotspots();
  }

  function syncHotspots() {
    hotspotLayer.innerHTML = '';
    state.objects.forEach(function (obj) {
      var a = document.createElement('a');
      a.className = 'desk-hotspot';
      a.href = obj.url;
      a.setAttribute('aria-label', obj.label);
      a.setAttribute('data-obj-id', obj.id);
      a.style.left = obj.x + 'px';
      a.style.top = obj.y + 'px';
      a.style.width = Math.max(44, obj.w) + 'px';
      a.style.height = Math.max(44, obj.h) + 'px';

      a.addEventListener('mouseenter', function () {
        state.hoveredId = obj.id;
        showPill(obj);
      });
      a.addEventListener('mouseleave', function () {
        if (state.hoveredId === obj.id) {
          state.hoveredId = null;
          hidePill();
        }
      });
      a.addEventListener('focus', function () {
        state.hoveredId = obj.id;
        showPill(obj);
      });
      a.addEventListener('blur', function () {
        if (state.hoveredId === obj.id) {
          state.hoveredId = null;
          hidePill();
        }
      });
      hotspotLayer.appendChild(a);
    });
  }

  function showPill(obj) {
    if (!tooltipEl) return;
    tooltipEl.textContent = obj.pill || obj.label;
    var left = Math.max(16, Math.min(state.w - 280, obj.x + obj.w / 2 - 110));
    var top = obj.y - 40;
    if (top < 12) top = obj.y + obj.h + 10;
    tooltipEl.style.left = left + 'px';
    tooltipEl.style.top = top + 'px';
    tooltipEl.classList.add('is-visible');
  }

  function hidePill() {
    if (!tooltipEl) return;
    tooltipEl.classList.remove('is-visible');
  }

  function drawDrawerBox(c, d) {
    c.save();
    // Soft ambient shadow cast on desk
    c.shadowColor = state.dark ? 'rgba(0,0,0,0.72)' : 'rgba(32,16,4,0.48)';
    c.shadowBlur = 32;
    c.shadowOffsetX = 6;
    c.shadowOffsetY = 14;
    roundRect(c, d.x, d.y, d.w, d.h, 8);
    c.fillStyle = state.dark ? '#38261A' : '#85582E';
    c.fill();
    c.restore();

    // Outer bevelled oak frame
    var frameG = c.createLinearGradient(d.x, d.y, d.x + d.w, d.y + d.h);
    if (state.dark) {
      frameG.addColorStop(0, '#4E3625');
      frameG.addColorStop(0.5, '#3A2618');
      frameG.addColorStop(1, '#26180F');
    } else {
      frameG.addColorStop(0, '#A57444');
      frameG.addColorStop(0.5, '#82552B');
      frameG.addColorStop(1, '#5D391A');
    }
    roundRect(c, d.x, d.y, d.w, d.h, 8);
    c.fillStyle = frameG;
    c.fill();
    c.strokeStyle = state.dark ? 'rgba(220,175,115,0.16)' : 'rgba(255,232,192,0.28)';
    c.lineWidth = 1.2;
    c.stroke();

    // Recessed dark drawer well
    var pad = 12;
    var wellH = d.h - 90;
    c.save();
    roundRect(c, d.x + pad, d.y + pad, d.w - pad * 2, wellH, 4);
    var wellG = c.createLinearGradient(0, d.y + pad, 0, d.y + pad + wellH);
    wellG.addColorStop(0, state.dark ? '#0A0604' : '#1E120A');
    wellG.addColorStop(0.5, state.dark ? '#140D09' : '#2C1B10');
    wellG.addColorStop(1, state.dark ? '#0C0805' : '#22140B');
    c.fillStyle = wellG;
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.65)';
    c.lineWidth = 2;
    c.stroke();

    // Subtle background stack of archival card edges
    for (var i = 0; i < 6; i++) {
      c.fillStyle = state.dark
        ? (i % 2 === 0 ? '#272018' : '#211A14')
        : (i % 2 === 0 ? '#ECE1C7' : '#DFD2B4');
      c.fillRect(d.x + pad + 10 + i * 0.5, d.y + pad + 5 + i * 2.5, d.w - pad * 2 - 20 - i, 4);
    }
    c.restore();

    // Lower front drawer face (apron)
    var apronY = d.y + d.h - 76;
    var apronG = c.createLinearGradient(0, apronY, 0, d.y + d.h);
    if (state.dark) {
      apronG.addColorStop(0, '#493120');
      apronG.addColorStop(1, '#2D1D12');
    } else {
      apronG.addColorStop(0, '#9B6C3D');
      apronG.addColorStop(1, '#6C4522');
    }
    roundRect(c, d.x + 2, apronY, d.w - 4, 74, 5);
    c.fillStyle = apronG;
    c.fill();
    c.strokeStyle = 'rgba(25, 12, 4, 0.45)';
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.moveTo(d.x + 6, apronY + 1.5);
    c.lineTo(d.x + d.w - 6, apronY + 1.5);
    c.strokeStyle = 'rgba(255, 232, 195, 0.24)';
    c.lineWidth = 1;
    c.stroke();
  }

  function drawTab(c, obj, lift) {
    c.save();
    var ty = obj.y - lift * 10;
    c.shadowColor = 'rgba(0,0,0,0.35)';
    c.shadowBlur = 8 + lift * 6;
    c.shadowOffsetY = 2;
    roundRect(c, obj.x, ty, obj.w, obj.h, 5);
    c.fillStyle = obj.color;
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 0.8;
    c.stroke();

    c.shadowColor = 'transparent';
    c.fillStyle = '#FCF7EC';
    c.font = '600 13px "Noto Serif CJK SC", "Noto Serif SC", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(obj.title, obj.x + obj.w / 2, ty + 14);
    c.restore();
  }

  function drawIndexCard(c, obj, lift) {
    c.save();
    var cx = obj.x + obj.w / 2;
    var cy = obj.y + obj.h / 2 - lift * 18;
    c.translate(cx, cy);
    c.rotate((obj.rot || 0) * (1 - lift * 0.55));
    var x = -obj.w / 2;
    var y = -obj.h / 2;
    var w = obj.w;
    var h = obj.h;

    // Shadow
    c.shadowColor = state.dark ? 'rgba(0,0,0,0.68)' : 'rgba(24,14,4,0.36)';
    c.shadowBlur = 12 + lift * 16;
    c.shadowOffsetX = 1;
    c.shadowOffsetY = 5 + lift * 10;

    var pat = c.createPattern(state.dark ? state.paperDark : state.paperCanvas, 'repeat');
    roundRect(c, x, y, w, h, 3);
    c.fillStyle = pat || (state.dark ? '#31281E' : '#F8F1E1');
    c.fill();
    c.strokeStyle = state.dark ? 'rgba(215,190,150,0.25)' : 'rgba(130,104,70,0.42)';
    c.lineWidth = lift > 0.1 ? 1.5 : 1;
    c.stroke();
    c.shadowColor = 'transparent';

    // Clip to card for ruling lines
    c.save();
    roundRect(c, x, y, w, h, 3);
    c.clip();

    // Horizontal thin pale-blue ledger lines
    c.strokeStyle = state.dark ? 'rgba(120,165,210,0.18)' : 'rgba(72,118,166,0.28)';
    c.lineWidth = 0.8;
    for (var ly = y + 48; ly < y + h - 18; ly += 18) {
      c.beginPath();
      c.moveTo(x + 10, ly);
      c.lineTo(x + w - 10, ly);
      c.stroke();
    }

    // Top red ledger line
    c.strokeStyle = state.dark ? 'rgba(212,92,86,0.5)' : 'rgba(170,52,44,0.52)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x + 10, y + 30);
    c.lineTo(x + w - 10, y + 30);
    c.stroke();

    // Double red vertical margin line
    var mX = x + (state.isMobile ? 48 : 56);
    c.strokeStyle = state.dark ? 'rgba(212,92,86,0.38)' : 'rgba(170,52,44,0.4)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(mX, y + 6);
    c.lineTo(mX, y + h - 6);
    c.moveTo(mX + 3, y + 6);
    c.lineTo(mX + 3, y + h - 6);
    c.stroke();

    // Dewey / Call number in left margin
    var cn = (obj.post && obj.post.callNumber) ? obj.post.callNumber : (data.callPrefix + ' .0' + (obj.index + 1));
    var cnParts = cn.split(' ');
    c.fillStyle = state.dark ? '#E28179' : '#9E2420';
    c.font = '600 10px "Noto Sans Mono CJK SC", monospace';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText(cnParts[0] || 'Z695', x + 9, y + 12);
    if (cnParts[1]) {
      c.fillStyle = state.dark ? '#C7B89E' : '#574331';
      c.fillText(cnParts[1], x + 9, y + 35);
    }

    // Card title
    c.fillStyle = state.dark ? '#EFE6D5' : '#261D15';
    c.font = (state.isMobile ? '600 13.5px' : '600 14.5px') + ' "Noto Serif CJK SC", "Noto Serif SC", serif';
    drawTruncatedText(c, obj.post.title, mX + 10, y + 11, w - (mX - x) - 22);

    // Date metadata line
    c.fillStyle = state.dark ? '#B8A98E' : '#735E49';
    c.font = '11px "Noto Sans Mono CJK SC", monospace';
    c.fillText(obj.post.date || '2026-04-12', mX + 10, y + 34);

    // Faint red stamp mark on corner
    if (obj.index % 2 === 0 && w > 180) {
      c.save();
      c.translate(x + w - 34, y + h - 30);
      c.rotate(-0.18);
      c.strokeStyle = state.dark ? 'rgba(210,85,78,0.42)' : 'rgba(158,36,32,0.34)';
      c.lineWidth = 1.2;
      roundRect(c, -22, -10, 44, 20, 2);
      c.stroke();
      c.fillStyle = state.dark ? 'rgba(210,85,78,0.52)' : 'rgba(158,36,32,0.42)';
      c.font = '700 8.5px "Noto Serif CJK SC", serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(data.stampText.slice(0, 4), 0, 0);
      c.restore();
    }

    // Bottom center brass rod punch hole
    c.beginPath();
    c.arc(0, y + h - 11, 5.2, 0, Math.PI * 2);
    c.fillStyle = state.dark ? '#17100B' : '#2E1E12';
    c.fill();
    c.strokeStyle = state.dark ? 'rgba(200,155,80,0.4)' : 'rgba(130,96,52,0.55)';
    c.lineWidth = 1;
    c.stroke();

    c.restore();
    c.restore();
  }

  function drawDrawerLabel(c, obj, lift) {
    c.save();
    var x = obj.x;
    var y = obj.y - lift * 2;
    var w = obj.w;
    var h = obj.h;

    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 8;
    c.shadowOffsetY = 3;
    drawBrassPlate(c, x, y, w, h, 4);
    c.shadowColor = 'transparent';

    // Inner cream year insert card
    roundRect(c, x + 14, y + 7, w - 28, h - 22, 2);
    c.fillStyle = state.dark ? '#2E251B' : '#F6EEDB';
    c.fill();
    c.strokeStyle = 'rgba(60,38,14,0.45)';
    c.lineWidth = 0.8;
    c.stroke();

    c.fillStyle = state.dark ? '#F0E6D2' : '#2B2017';
    c.font = '700 15px "Noto Sans Mono CJK SC", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(obj.year, x + w / 2, y + 7 + (h - 22) / 2 + 0.5);

    // Lower brass cup pull lip
    roundRect(c, x + w / 2 - 28, y + h - 13, 56, 7, 3);
    c.fillStyle = '#4A3111';
    c.fill();
    c.beginPath();
    c.moveTo(x + w / 2 - 26, y + h - 6);
    c.lineTo(x + w / 2 + 26, y + h - 6);
    c.strokeStyle = 'rgba(255,244,205,0.65)';
    c.lineWidth = 1.2;
    c.stroke();

    drawScrew(c, x + 7.5, y + h / 2, 2.8);
    drawScrew(c, x + w - 7.5, y + h / 2, 2.8);
    c.restore();
  }

  function drawPlaque(c, obj, lift) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.48)';
    c.shadowBlur = 16 + lift * 6;
    c.shadowOffsetY = 6;
    drawBrassPlate(c, obj.x, obj.y - lift * 2, obj.w, obj.h, 5);
    c.shadowColor = 'transparent';

    var py = obj.y - lift * 2;
    drawScrew(c, obj.x + 11, py + 11, 3.2);
    drawScrew(c, obj.x + obj.w - 11, py + 11, 3.2);
    drawScrew(c, obj.x + 11, py + obj.h - 11, 3.2);
    drawScrew(c, obj.x + obj.w - 11, py + obj.h - 11, 3.2);

    c.fillStyle = '#2B1B0B';
    c.font = (state.isMobile ? '700 17px' : '700 22px') + ' "Noto Serif CJK SC", "Noto Serif SC", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    drawTruncatedText(c, data.siteName, obj.x + obj.w / 2, py + obj.h * 0.42, obj.w - 42);

    c.fillStyle = 'rgba(43, 27, 11, 0.78)';
    c.font = (state.isMobile ? '500 9.5px' : '500 11px') + ' "Noto Sans Mono CJK SC", monospace';
    drawTruncatedText(c, data.subtitle, obj.x + obj.w / 2, py + obj.h * 0.73, obj.w - 42);
    c.restore();
  }

  function drawStampAndPad(c, box) {
    if (!box) return;
    c.save();
    // Crimson ink pad box (right half)
    var padX = state.isMobile ? box.x + 40 : box.x + 98;
    var padY = state.isMobile ? box.y + 4 : box.y + 18;
    var padW = state.isMobile ? 60 : 108;
    var padH = state.isMobile ? 46 : 68;

    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 5;
    roundRect(c, padX, padY, padW, padH, 6);
    c.fillStyle = '#23201E';
    c.fill();
    c.strokeStyle = 'rgba(200,165,110,0.35)';
    c.lineWidth = 1;
    c.stroke();

    // Inner glistening crimson felt pad
    c.shadowColor = 'transparent';
    roundRect(c, padX + 7, padY + 7, padW - 14, padH - 14, 3);
    var inkG = c.createRadialGradient(padX + padW * 0.4, padY + padH * 0.4, 3, padX + padW / 2, padY + padH / 2, padW * 0.6);
    inkG.addColorStop(0, '#BC2E28');
    inkG.addColorStop(1, '#7B1815');
    c.fillStyle = inkG;
    c.fill();

    // Wooden rubber date-stamp (overhead view)
    var stX = state.isMobile ? box.x + 16 : box.x + 42;
    var stY = state.isMobile ? box.y + 28 : box.y + 52;
    var stR = state.isMobile ? 16 : 26;
    c.shadowColor = 'rgba(0,0,0,0.48)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 6;
    c.beginPath();
    c.arc(stX, stY, stR, 0, Math.PI * 2);
    var knobG = c.createRadialGradient(stX - stR * 0.3, stY - stR * 0.3, 2, stX, stY, stR);
    knobG.addColorStop(0, '#9E683B');
    knobG.addColorStop(0.65, '#643B1B');
    knobG.addColorStop(1, '#3D220E');
    c.fillStyle = knobG;
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255,220,175,0.28)';
    c.lineWidth = 1;
    c.stroke();
    // Brass ferrule ring
    c.beginPath();
    c.arc(stX, stY, stR * 0.38, 0, Math.PI * 2);
    c.fillStyle = '#C99E4E';
    c.fill();
    c.restore();
  }

  function drawMemoSlip(c, obj, lift) {
    c.save();
    var cx = obj.x + obj.w / 2;
    var cy = obj.y + obj.h / 2 - lift * 8;
    c.translate(cx, cy);
    c.rotate((obj.rot || 0) * (1 - lift * 0.4));
    var x = -obj.w / 2;
    var y = -obj.h / 2;
    var w = obj.w;
    var h = obj.h;

    c.shadowColor = 'rgba(0,0,0,0.38)';
    c.shadowBlur = 12 + lift * 8;
    c.shadowOffsetY = 5;
    roundRect(c, x, y, w, h, 2);
    var mg = c.createLinearGradient(x, y, x, y + h);
    if (state.dark) {
      mg.addColorStop(0, '#6E5E32');
      mg.addColorStop(1, '#544723');
    } else {
      mg.addColorStop(0, '#F7EA9D');
      mg.addColorStop(1, '#E8D373');
    }
    c.fillStyle = mg;
    c.fill();
    c.shadowColor = 'transparent';

    // Header rule
    c.fillStyle = state.dark ? '#F2E5BC' : '#4C3B14';
    c.font = '700 11px "Noto Serif CJK SC", serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText('调阅便签', x + 12, y + 14);
    c.strokeStyle = state.dark ? 'rgba(240,220,170,0.35)' : 'rgba(92,70,22,0.32)';
    c.lineWidth = 0.8;
    for (var ly = y + 36; ly < y + h - 14; ly += 16) {
      c.beginPath();
      c.moveTo(x + 10, ly);
      c.lineTo(x + w - 10, ly);
      c.stroke();
    }
    c.fillStyle = state.dark ? '#E2D4A6' : '#5E4B1C';
    c.font = '10px "Noto Sans Mono CJK SC", monospace';
    c.fillText('CALL SLIP · ' + (data.memoCount || 4), x + 12, y + h - 24);

    // Wire paperclip at upper-right edge (clear of label)
    var pcX = x + w * 0.80;
    c.strokeStyle = '#CFCBC2';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pcX - 5, y - 6);
    c.lineTo(pcX - 5, y + 18);
    c.arc(pcX, y + 18, 5, Math.PI, 0, true);
    c.lineTo(pcX + 5, y + 2);
    c.stroke();
    c.restore();
  }

  function drawILLSlips(c, obj, lift) {
    c.save();
    var cx = obj.x + obj.w / 2;
    var cy = obj.y + obj.h / 2 - lift * 8;
    c.translate(cx, cy);
    c.rotate((obj.rot || 0) * (1 - lift * 0.4));
    var x = -obj.w / 2;
    var y = -obj.h / 2;
    var w = obj.w;
    var h = obj.h;

    // Back slip
    c.save();
    c.translate(6, -5);
    c.rotate(0.05);
    roundRect(c, x, y, w, h, 2);
    c.fillStyle = state.dark ? '#2B241D' : '#EAE0C9';
    c.fill();
    c.restore();

    // Front ILL exchange slip
    c.shadowColor = 'rgba(0,0,0,0.4)';
    c.shadowBlur = 12 + lift * 6;
    c.shadowOffsetY = 5;
    roundRect(c, x, y, w, h, 2);
    c.fillStyle = state.dark ? '#332920' : '#F4EBDA';
    c.fill();
    c.strokeStyle = state.dark ? 'rgba(200,175,140,0.28)' : 'rgba(130,104,70,0.42)';
    c.lineWidth = 1;
    c.stroke();
    c.shadowColor = 'transparent';

    c.fillStyle = state.dark ? '#DF7E75' : '#9E2420';
    c.font = '700 11px "Noto Serif CJK SC", serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText('馆际互借单', x + 12, y + 12);

    c.strokeStyle = state.dark ? 'rgba(200,85,78,0.42)' : 'rgba(158,36,32,0.4)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 10, y + 30);
    c.lineTo(x + w - 10, y + 30);
    c.stroke();

    c.fillStyle = state.dark ? '#CFC1AA' : '#574331';
    c.font = '10px "Noto Sans Mono CJK SC", monospace';
    c.fillText('ILL EXCHANGE', x + 12, y + 40);
    c.fillText('友链 · ' + (data.linkCount || 6) + ' 馆', x + 12, y + h - 24);
    c.restore();
  }

  function drawGuestLedger(c, obj, lift) {
    c.save();
    var cx = obj.x + obj.w / 2;
    var cy = obj.y + obj.h / 2 - lift * 8;
    c.translate(cx, cy);
    c.rotate((obj.rot || 0) * (1 - lift * 0.4));
    var x = -obj.w / 2;
    var y = -obj.h / 2;
    var w = obj.w;
    var h = obj.h;

    // Hardcover cloth ledger cover
    c.shadowColor = 'rgba(0,0,0,0.48)';
    c.shadowBlur = 14 + lift * 8;
    c.shadowOffsetY = 6;
    roundRect(c, x - 5, y - 5, w + 10, h + 10, 4);
    c.fillStyle = state.dark ? '#3A1C1B' : '#5A221F';
    c.fill();
    c.shadowColor = 'transparent';

    // Open double spread pages
    roundRect(c, x, y, w, h, 2);
    c.fillStyle = state.dark ? '#2E261E' : '#F8F1E1';
    c.fill();

    // Spine gutter shadow
    var g = c.createLinearGradient(x + w / 2 - 12, 0, x + w / 2 + 12, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x + w / 2 - 12, y, 24, h);

    // Ledger ruled lines
    c.strokeStyle = state.dark ? 'rgba(130,170,210,0.2)' : 'rgba(72,118,166,0.24)';
    c.lineWidth = 0.7;
    for (var ly = y + 28; ly < y + h - 10; ly += 15) {
      c.beginPath();
      c.moveTo(x + 8, ly);
      c.lineTo(x + w / 2 - 6, ly);
      c.moveTo(x + w / 2 + 6, ly);
      c.lineTo(x + w - 8, ly);
      c.stroke();
    }

    c.fillStyle = state.dark ? '#EFE6D5' : '#2C2117';
    c.font = (state.isMobile ? '700 9.5px' : '700 10.5px') + ' "Noto Serif CJK SC", serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText('读者登记', x + (state.isMobile ? 6 : 10), y + 10);
    if (w > 140) {
      c.fillText('SIGN-IN', x + w / 2 + 12, y + 11);
    }

    // Crimson cloth bookmark ribbon cascading past bottom edge
    c.fillStyle = '#8C1F22';
    c.beginPath();
    c.moveTo(x + w / 2 - 5, y);
    c.lineTo(x + w / 2 + 5, y);
    c.lineTo(x + w / 2 + 5, y + h + 22);
    c.lineTo(x + w / 2, y + h + 15);
    c.lineTo(x + w / 2 - 5, y + h + 22);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawDustBeams(c, timeSec) {
    if (!data.enableDust) return;
    c.save();
    // Diagonal sunlit reading-room beam
    var beam = c.createLinearGradient(0, 0, state.w * 0.72, state.h * 0.78);
    if (state.dark) {
      beam.addColorStop(0, 'rgba(235, 185, 102, 0.08)');
      beam.addColorStop(0.5, 'rgba(235, 185, 102, 0.025)');
      beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      beam.addColorStop(0, 'rgba(255, 244, 210, 0.16)');
      beam.addColorStop(0.48, 'rgba(255, 236, 184, 0.06)');
      beam.addColorStop(1, 'rgba(255, 230, 175, 0)');
    }
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(state.w * 0.56, 0);
    c.lineTo(state.w * 0.92, state.h);
    c.lineTo(state.w * 0.12, state.h);
    c.closePath();
    c.fill();

    // Floating dust motes
    state.dust.forEach(function (m) {
      var mx = ((m.x + timeSec * m.vx) % 1) * state.w;
      var my = ((m.y + timeSec * m.vy) % 1) * state.h;
      var pulse = 0.55 + 0.45 * Math.sin(timeSec * 0.8 + m.phase);
      c.beginPath();
      c.arc(mx, my, m.r, 0, Math.PI * 2);
      c.fillStyle = state.dark
        ? 'rgba(245, 210, 138, ' + (m.a * pulse * 0.65).toFixed(3) + ')'
        : 'rgba(255, 248, 224, ' + (m.a * pulse).toFixed(3) + ')';
      c.fill();
    });
    c.restore();
  }

  function render(ts) {
    var timeSec = (ts || 0) * 0.001;
    state.dark = document.documentElement.getAttribute('data-theme') === 'dark';
    ensureTextures();

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.drawImage(state.dark ? state.woodDark : state.woodCanvas, 0, 0, state.w, state.h);

    // Update smooth hover lifts
    state.objects.forEach(function (obj) {
      var target = state.hoveredId === obj.id ? 1 : 0;
      var cur = state.lifts[obj.id] || 0;
      state.lifts[obj.id] = cur + (target - cur) * 0.16;
    });

    // Draw guide tabs behind drawer frames
    state.objects.forEach(function (obj) {
      if (obj.type === 'tab') drawTab(ctx, obj, state.lifts[obj.id] || 0);
    });

    // Draw oak drawer boxes
    if (state.layoutMeta && state.layoutMeta.drawers) {
      state.layoutMeta.drawers.forEach(function (d) {
        drawDrawerBox(ctx, d);
      });
    }

    // Draw index cards inside drawers (hovered card on top)
    var cards = state.objects.filter(function (o) { return o.type === 'card'; });
    cards.sort(function (a, b) {
      var ah = a.id === state.hoveredId ? 1 : 0;
      var bh = b.id === state.hoveredId ? 1 : 0;
      return ah - bh || a.index - b.index;
    });
    cards.forEach(function (obj) {
      drawIndexCard(ctx, obj, state.lifts[obj.id] || 0);
    });

    // Draw brass year label frames on top of drawer aprons
    state.objects.forEach(function (obj) {
      if (obj.type === 'drawer-label') drawDrawerLabel(ctx, obj, state.lifts[obj.id] || 0);
    });

    // Draw desk plaque, stamp + crimson ink pad, memo slip, ILL slips, visitor ledger
    if (state.layoutMeta && state.layoutMeta.stampBox) {
      drawStampAndPad(ctx, state.layoutMeta.stampBox);
    }
    state.objects.forEach(function (obj) {
      var lift = state.lifts[obj.id] || 0;
      if (obj.type === 'plaque') drawPlaque(ctx, obj, lift);
      else if (obj.type === 'memo') drawMemoSlip(ctx, obj, lift);
      else if (obj.type === 'ill') drawILLSlips(ctx, obj, lift);
      else if (obj.type === 'ledger') drawGuestLedger(ctx, obj, lift);
    });

    drawDustBeams(ctx, timeSec);
    state.rafId = window.requestAnimationFrame(render);
  }

  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(state.w * state.dpr);
    canvas.height = Math.floor(state.h * state.dpr);
    canvas.style.width = state.w + 'px';
    canvas.style.height = state.h + 'px';
    computeLayout();
  }

  initDust();
  resize();
  window.addEventListener('resize', resize);
  state.rafId = window.requestAnimationFrame(render);
})();
