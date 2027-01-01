(function () {
  'use strict';

  var canvas = document.getElementById('atelier-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  var dataEl = document.getElementById('atelier-data');
  var siteData = {
    posts: [],
    archivesCount: 0,
    years: [],
    categories: [],
    tags: [],
    linksCount: 0,
    memosCount: 0,
    studioCode: 'ATELIER · 04',
    accent: '#b33a2e',
    urls: {
      archives: '/archives/',
      memos: '/memos/',
      tags: '/tags/',
      categories: '/categories/',
      links: '/links/',
      about: '/about/',
      guestbook: '/guestbook/',
      blog: (document.documentElement.dataset.postList || "/post/")
    }
  };

  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || '{}');
      Object.keys(parsed).forEach(function (k) {
        if (parsed[k] !== undefined && parsed[k] !== null) siteData[k] = parsed[k];
      });
    } catch (e) {}
  }

  var state = {
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    isPortrait: window.innerWidth < 720 || window.innerWidth < window.innerHeight * 0.9,
    mx: -9999,
    my: -9999,
    hoveredId: null,
    time: 0,
    dark: document.documentElement.getAttribute('data-theme') === 'dark',
    accent: siteData.accent || '#b33a2e'
  };

  var hoverPill = document.getElementById('atelier-hover-pill');
  var linenTile = null;
  var linenTileDark = null;
  var grainCanvas = null;
  var items = [];
  var animValues = {};

  function rand(seed) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function buildLinenTile(isDark) {
    var size = 256;
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var g = c.getContext('2d');

    g.fillStyle = isDark ? '#252320' : '#ebe4d6';
    g.fillRect(0, 0, size, size);

    var step = 4;
    for (var x = 0; x < size; x += step) {
      var v = rand(x * 0.37);
      var alpha = isDark ? 0.035 + v * 0.045 : 0.028 + v * 0.042;
      g.fillStyle = v > 0.5
        ? (isDark ? 'rgba(235,226,210,' + alpha + ')' : 'rgba(255,252,244,' + (alpha + 0.03) + ')')
        : (isDark ? 'rgba(10,9,8,' + (alpha + 0.04) + ')' : 'rgba(122,106,82,' + alpha + ')');
      g.fillRect(x, 0, step * 0.55, size);
    }
    for (var y = 0; y < size; y += step) {
      var vy = rand(y * 0.53 + 19);
      var ay = isDark ? 0.032 + vy * 0.045 : 0.026 + vy * 0.04;
      g.fillStyle = vy > 0.45
        ? (isDark ? 'rgba(235,226,210,' + ay + ')' : 'rgba(255,252,246,' + (ay + 0.025) + ')')
        : (isDark ? 'rgba(12,10,8,' + (ay + 0.04) + ')' : 'rgba(116,99,75,' + ay + ')');
      g.fillRect(0, y, size, step * 0.55);
    }

    for (var s = 0; s < 140; s++) {
      var sx = rand(s * 3.1) * size;
      var sy = rand(s * 7.3) * size;
      var len = 5 + rand(s * 11.7) * 14;
      var horiz = rand(s * 5.9) > 0.5;
      g.fillStyle = isDark
        ? 'rgba(218,205,184,' + (0.04 + rand(s * 2.3) * 0.06) + ')'
        : 'rgba(138,118,88,' + (0.06 + rand(s * 2.3) * 0.09) + ')';
      if (horiz) g.fillRect(sx, sy, len, 1 + rand(s) * 0.8);
      else g.fillRect(sx, sy, 1 + rand(s) * 0.8, len);
    }

    var img = g.getImageData(0, 0, size, size);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var n = (rand(i * 0.013) - 0.5) * (isDark ? 9 : 11);
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function buildPaperGrain() {
    var c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    var g = c.getContext('2d');
    var img = g.createImageData(160, 160);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = 220 + (rand(i * 0.07) - 0.5) * 40;
      img.data[i] = v;
      img.data[i + 1] = v - 4;
      img.data[i + 2] = v - 14;
      img.data[i + 3] = 22;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawPearlPin(x, y, color, radius, isDark) {
    var r = radius || 5.4;
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(0,0,0,0.48)' : 'rgba(60,42,24,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + r * 2, y + r * 1.25);
    ctx.stroke();

    ctx.strokeStyle = '#9aa1a8';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 0.5);
    ctx.lineTo(x + r * 1.35, y + r * 0.65);
    ctx.stroke();

    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(54,38,22,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.5, y + r * 0.62, r * 0.98, r * 0.85, 0.3, 0, Math.PI * 2);
    ctx.fill();

    var grad = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.12, x, y, r);
    if (color === 'ivory') {
      grad.addColorStop(0, '#fffdf7');
      grad.addColorStop(0.5, '#ede4d2');
      grad.addColorStop(1, '#a99a82');
    } else if (color === 'brass') {
      grad.addColorStop(0, '#fff3c4');
      grad.addColorStop(0.45, '#c89e4b');
      grad.addColorStop(1, '#6f521f');
    } else {
      grad.addColorStop(0, '#ff9c8f');
      grad.addColorStop(0.28, '#cc4335');
      grad.addColorStop(0.76, '#96241b');
      grad.addColorStop(1, '#58120c');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.19, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function tracePatternShape(kind, w, h) {
    ctx.beginPath();
    if (kind === 'bodice') {
      ctx.moveTo(-w * 0.44, -h * 0.42);
      ctx.lineTo(-w * 0.14, -h * 0.46);
      ctx.quadraticCurveTo(w * 0.04, -h * 0.24, w * 0.28, -h * 0.34);
      ctx.quadraticCurveTo(w * 0.44, -h * 0.12, w * 0.46, h * 0.1);
      ctx.lineTo(w * 0.38, h * 0.44);
      ctx.lineTo(-w * 0.42, h * 0.44);
      ctx.closePath();
    } else if (kind === 'sleeve') {
      ctx.moveTo(-w * 0.38, h * 0.42);
      ctx.lineTo(-w * 0.46, -h * 0.08);
      ctx.bezierCurveTo(-w * 0.24, -h * 0.56, w * 0.24, -h * 0.56, w * 0.46, -h * 0.08);
      ctx.lineTo(w * 0.36, h * 0.42);
      ctx.closePath();
    } else if (kind === 'collar') {
      ctx.moveTo(-w * 0.48, -h * 0.14);
      ctx.quadraticCurveTo(0, -h * 0.46, w * 0.48, -h * 0.14);
      ctx.lineTo(w * 0.42, h * 0.34);
      ctx.quadraticCurveTo(0, h * 0.12, -w * 0.42, h * 0.34);
      ctx.closePath();
    } else if (kind === 'skirt') {
      ctx.moveTo(-w * 0.28, -h * 0.44);
      ctx.quadraticCurveTo(0, -h * 0.38, w * 0.28, -h * 0.44);
      ctx.lineTo(w * 0.46, h * 0.4);
      ctx.quadraticCurveTo(0, h * 0.48, -w * 0.46, h * 0.4);
      ctx.closePath();
    } else {
      ctx.moveTo(-w * 0.42, -h * 0.38);
      ctx.lineTo(w * 0.42, -h * 0.38);
      ctx.lineTo(w * 0.42, h * 0.22);
      ctx.lineTo(0, h * 0.46);
      ctx.lineTo(-w * 0.42, h * 0.22);
      ctx.closePath();
    }
  }

  function layoutItems() {
    var w = state.w;
    var h = state.h;
    var isPortrait = w < 720 || w < h * 0.9;
    state.isPortrait = isPortrait;
    items = [];

    var posts = siteData.posts && siteData.posts.length ? siteData.posts : [];

    if (isPortrait) {
      var ms = Math.min(w / 390, 1.15);

      // Top atelier shelf: bolts (archives), spools (tags), pincushion (memos)
      items.push({
        id: 'archives', type: 'bolts',
        x: w * 0.21, y: h * 0.145,
        bw: 112 * ms, bh: 82 * ms, rot: -0.05,
        url: siteData.urls.archives,
        label: '折布账本 · 归档', sub: (siteData.archivesCount || 0) + ' 匹'
      });
      items.push({
        id: 'tags', type: 'spools',
        x: w * 0.56, y: h * 0.135,
        bw: 122 * ms, bh: 56 * ms, rot: -0.03,
        url: siteData.urls.tags,
        label: '真丝线轴 · 标签', sub: (siteData.tags.length || 0) + ' 色线'
      });
      items.push({
        id: 'memos', type: 'pincushion',
        x: w * 0.85, y: h * 0.15,
        bw: 72 * ms, bh: 72 * ms, rot: 0.08,
        url: siteData.urls.memos,
        label: '针插随记 · 随记', sub: (siteData.memosCount || 0) + ' 枚吊牌'
      });

      // Main center cloth: 5 crisp, tappable pattern drafting pieces (>=44px touch targets)
      var mSlots = [
        { x: 0.28, y: 0.305, pw: 138, ph: 148, rot: -0.06, kind: 'bodice' },
        { x: 0.72, y: 0.315, pw: 132, ph: 144, rot: 0.05, kind: 'sleeve' },
        { x: 0.30, y: 0.50,  pw: 148, ph: 108, rot: -0.03, kind: 'collar' },
        { x: 0.73, y: 0.515, pw: 122, ph: 138, rot: 0.07, kind: 'skirt' },
        { x: 0.27, y: 0.655, pw: 106, ph: 104, rot: -0.08, kind: 'pocket' }
      ];
      var mCount = Math.min(posts.length, mSlots.length);
      for (var mi = 0; mi < mCount; mi++) {
        var sl = mSlots[mi];
        var mp = posts[mi];
        items.push({
          id: 'post-' + mi, type: 'pattern', kind: sl.kind,
          code: 'P-' + (mi < 9 ? '0' + (mi + 1) : (mi + 1)),
          x: w * sl.x, y: h * sl.y,
          bw: sl.pw * ms, bh: sl.ph * ms, rot: sl.rot,
          url: mp.url || (document.documentElement.dataset.postList || "/post/"),
          label: mp.title || '无题版片', sub: mp.date || ''
        });
      }

      // Lower tools row: folders (categories), labels (links), fitting sheet (guestbook), plaque (about)
      items.push({
        id: 'links', type: 'labels',
        x: w * 0.73, y: h * 0.66,
        bw: 96 * ms, bh: 104 * ms, rot: 0.025,
        url: siteData.urls.links,
        label: '织唛集 · 友链', sub: (siteData.linksCount || 0) + ' 家工坊'
      });
      items.push({
        id: 'categories', type: 'folders',
        x: w * 0.25, y: h * 0.79,
        bw: 136 * ms, bh: 88 * ms, rot: 0.035,
        url: siteData.urls.categories,
        label: '版夹挂耳 · 分类', sub: '领 / 袖 / 襟 / 褶'
      });
      items.push({
        id: 'guestbook', type: 'sheet',
        x: w * 0.72, y: h * 0.795,
        bw: 130 * ms, bh: 92 * ms, rot: 0.05,
        url: siteData.urls.guestbook,
        label: '量体记录单 · 留言板', sub: '点击落笔留尺码'
      });
      items.push({
        id: 'about', type: 'plaque',
        x: w * 0.26, y: h * 0.915,
        bw: 122 * ms, bh: 54 * ms, rot: -0.015,
        url: siteData.urls.about,
        label: '黄铜铭牌 · 关于', sub: siteData.studioCode || 'ATELIER · 04'
      });
      return;
    }

    // Desktop landscape layout
    var s = Math.min(w / 1200, h / 800);
    items.push({
      id: 'archives', type: 'bolts',
      x: w * 0.115, y: h * 0.255, bw: 158 * s, bh: 126 * s, rot: -0.06,
      url: siteData.urls.archives, label: '折布账本 · 归档', sub: (siteData.archivesCount || 0) + ' 匹'
    });
    items.push({
      id: 'categories', type: 'folders',
      x: w * 0.135, y: h * 0.72, bw: 168 * s, bh: 120 * s, rot: 0.04,
      url: siteData.urls.categories, label: '版夹挂耳 · 分类', sub: '领 / 袖 / 襟 / 褶'
    });
    items.push({
      id: 'about', type: 'plaque',
      x: w * 0.32, y: h * 0.875, bw: 146 * s, bh: 66 * s, rot: -0.015,
      url: siteData.urls.about, label: '黄铜铭牌 · 关于', sub: siteData.studioCode || 'ATELIER · 04'
    });
    items.push({
      id: 'memos', type: 'pincushion',
      x: w * 0.88, y: h * 0.195, bw: 142 * s, bh: 126 * s, rot: 0.08,
      url: siteData.urls.memos, label: '针插随记 · 随记', sub: (siteData.memosCount || 0) + ' 枚吊牌'
    });
    items.push({
      id: 'tags', type: 'spools',
      x: w * 0.72, y: h * 0.125, bw: 186 * s, bh: 84 * s, rot: -0.04,
      url: siteData.urls.tags, label: '真丝线轴 · 标签', sub: (siteData.tags.length || 0) + ' 色线'
    });
    items.push({
      id: 'links', type: 'labels',
      x: w * 0.905, y: h * 0.505, bw: 112 * s, bh: 174 * s, rot: 0.03,
      url: siteData.urls.links, label: '织唛集 · 友链', sub: (siteData.linksCount || 0) + ' 家工坊'
    });
    items.push({
      id: 'guestbook', type: 'sheet',
      x: w * 0.775, y: h * 0.765, bw: 168 * s, bh: 132 * s, rot: 0.065,
      url: siteData.urls.guestbook, label: '量体记录单 · 留言板', sub: '点击落笔留尺码'
    });

    var slots = [
      { x: 0.34, y: 0.33, pw: 210, ph: 230, rot: -0.075, kind: 'bodice' },
      { x: 0.56, y: 0.36, pw: 196, ph: 224, rot: 0.055, kind: 'sleeve' },
      { x: 0.43, y: 0.62, pw: 222, ph: 158, rot: -0.035, kind: 'collar' },
      { x: 0.66, y: 0.58, pw: 156, ph: 192, rot: 0.09, kind: 'skirt' },
      { x: 0.27, y: 0.58, pw: 146, ph: 156, rot: -0.11, kind: 'pocket' }
    ];
    var count = Math.min(Math.max(posts.length, 0), slots.length);
    for (var i = 0; i < count; i++) {
      var slot = slots[i];
      var post = posts[i];
      items.push({
        id: 'post-' + i, type: 'pattern', kind: slot.kind,
        code: 'P-' + (i < 9 ? '0' + (i + 1) : (i + 1)),
        x: w * slot.x, y: h * slot.y,
        bw: slot.pw * s, bh: slot.ph * s, rot: slot.rot,
        url: post.url || (document.documentElement.dataset.postList || "/post/"), label: post.title || '无题版片', sub: post.date || ''
      });
    }
  }

  function drawMeasuringTape(s, isDark) {
    ctx.save();
    if (state.isPortrait) {
      ctx.translate(state.w * 0.04, state.h * 0.032);
      ctx.rotate(0.012);
      var len = state.w * 0.92;
      var tw = 20 * s;
    } else {
      ctx.translate(state.w * 0.035, state.h * 0.065);
      ctx.rotate(0.03);
      var len = state.w * 0.5;
      var tw = 24 * s;
    }

    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(62,46,28,0.18)';
    ctx.fillRect(3, 4, len, tw);

    var g = ctx.createLinearGradient(0, 0, 0, tw);
    g.addColorStop(0, isDark ? '#c4b493' : '#f4ebd4');
    g.addColorStop(0.5, isDark ? '#ae9e7d' : '#e6d7b8');
    g.addColorStop(1, isDark ? '#8e7e60' : '#d2bf9a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, len, tw);

    var bg = ctx.createLinearGradient(0, 0, 0, tw);
    bg.addColorStop(0, '#f0d98e');
    bg.addColorStop(0.5, '#b88b3a');
    bg.addColorStop(1, '#79581e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 12 * s, tw);
    ctx.fillStyle = '#5c4114';
    ctx.beginPath();
    ctx.arc(6 * s, tw * 0.5, 2 * s, 0, Math.PI * 2);
    ctx.fill();

    var cmStep = (state.isPortrait ? 12 : 14) * s;
    ctx.strokeStyle = isDark ? '#2f271e' : '#4a3a29';
    ctx.fillStyle = isDark ? '#2f271e' : '#4a3a29';
    ctx.font = Math.max(8, Math.round(8.5 * s)) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (var i = 1; i * cmStep < len - 10; i++) {
      var tx = i * cmStep + 9 * s;
      var th = i % 5 === 0 ? tw * 0.48 : tw * 0.25;
      ctx.lineWidth = i % 5 === 0 ? 1.05 : 0.7;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, th);
      ctx.stroke();
      if (i % 5 === 0) ctx.fillText(String(i), tx, tw * 0.84);
    }
    ctx.restore();
  }

  function drawFrenchCurve(s, isDark) {
    ctx.save();
    if (state.isPortrait) {
      ctx.translate(state.w * 0.5, state.h * 0.215);
      ctx.rotate(-0.08);
      s = s * 0.58;
    } else {
      ctx.translate(state.w * 0.45, state.h * 0.145);
      ctx.rotate(-0.14);
    }

    ctx.save();
    ctx.translate(5, 7);
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.48)' : 'rgba(54,36,20,0.22)';
    ctx.beginPath();
    ctx.moveTo(-140 * s, 24 * s);
    ctx.bezierCurveTo(-75 * s, -48 * s, 50 * s, -36 * s, 148 * s, 22 * s);
    ctx.quadraticCurveTo(96 * s, 44 * s, 30 * s, 26 * s);
    ctx.quadraticCurveTo(-55 * s, 14 * s, -140 * s, 24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    var wg = ctx.createLinearGradient(-140 * s, -30 * s, 140 * s, 36 * s);
    wg.addColorStop(0, isDark ? '#6f4c2f' : '#c89b66');
    wg.addColorStop(0.5, isDark ? '#8a603b' : '#b4824f');
    wg.addColorStop(1, isDark ? '#5a3b22' : '#966638');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-140 * s, 24 * s);
    ctx.bezierCurveTo(-75 * s, -48 * s, 50 * s, -36 * s, 148 * s, 22 * s);
    ctx.quadraticCurveTo(96 * s, 44 * s, 30 * s, 26 * s);
    ctx.quadraticCurveTo(-55 * s, 14 * s, -140 * s, 24 * s);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(65,38,16,0.16)';
    ctx.lineWidth = 1;
    for (var gi = -35; gi < 42; gi += 6) {
      ctx.beginPath();
      ctx.moveTo(-150 * s, gi * s);
      ctx.quadraticCurveTo(0, (gi + 8) * s, 155 * s, (gi - 4) * s);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#d9b561';
    ctx.beginPath();
    ctx.arc(-112 * s, 12 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isDark ? '#252320' : '#ebe4d6';
    ctx.beginPath();
    ctx.arc(-112 * s, 12 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTailorShears(s, isDark) {
    ctx.save();
    if (state.isPortrait) {
      ctx.translate(state.w * 0.62, state.h * 0.915);
      ctx.rotate(-0.22);
      s = s * 0.68;
    } else {
      ctx.translate(state.w * 0.57, state.h * 0.855);
      ctx.rotate(-0.34);
    }

    ctx.save();
    ctx.translate(4, 6);
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(46,32,18,0.26)';
    ctx.beginPath();
    ctx.moveTo(-18 * s, -6 * s);
    ctx.lineTo(106 * s, -1 * s);
    ctx.lineTo(102 * s, 6 * s);
    ctx.lineTo(-18 * s, 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-44 * s, -13 * s, 24 * s, 12 * s, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-48 * s, 15 * s, 28 * s, 14 * s, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var b1 = ctx.createLinearGradient(0, -10 * s, 0, 10 * s);
    b1.addColorStop(0, '#f4e4b5');
    b1.addColorStop(0.42, '#c8a252');
    b1.addColorStop(1, '#7c5d22');
    ctx.fillStyle = b1;
    ctx.beginPath();
    ctx.moveTo(-14 * s, -4 * s);
    ctx.lineTo(108 * s, 1 * s);
    ctx.lineTo(96 * s, 8 * s);
    ctx.lineTo(-16 * s, 8 * s);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,250,232,0.7)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -2.5 * s);
    ctx.lineTo(105 * s, 1 * s);
    ctx.stroke();

    ctx.lineWidth = 6.2 * s;
    ctx.strokeStyle = '#b99041';
    ctx.beginPath();
    ctx.ellipse(-42 * s, -13 * s, 20 * s, 9.5 * s, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-47 * s, 15 * s, 24 * s, 11.5 * s, 0.18, 0, Math.PI * 2);
    ctx.stroke();

    var pv = ctx.createRadialGradient(-2 * s, -1 * s, 1, 0, 2 * s, 5.5 * s);
    pv.addColorStop(0, '#fff2c2');
    pv.addColorStop(0.6, '#b58a3a');
    pv.addColorStop(1, '#584014');
    ctx.fillStyle = pv;
    ctx.beginPath();
    ctx.arc(4 * s, 2 * s, 5.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBolts(item, lift, s, isDark) {
    var swatches = isDark
      ? ['#6f4b3e', '#3e4f58', '#526050', '#8c7d65']
      : ['#c68a73', '#6e818c', '#8b9984', '#dfd4bf'];
    ctx.save();
    ctx.translate(item.x, item.y - lift * 4);
    ctx.rotate(item.rot);
    for (var i = 0; i < swatches.length; i++) {
      var ox = (i - 1.5) * 6 * s;
      var oy = (i - 1.5) * 10 * s;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate((i - 1.5) * 0.045);
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.42)' : 'rgba(54,39,23,0.18)';
      drawRoundedRect(-item.bw * 0.44 + 3, -item.bh * 0.28 + 4, item.bw * 0.88, item.bh * 0.56, 5 * s);
      ctx.fill();
      ctx.fillStyle = swatches[i];
      drawRoundedRect(-item.bw * 0.44, -item.bh * 0.28, item.bw * 0.88, item.bh * 0.56, 5 * s);
      ctx.fill();
      if (i === swatches.length - 1) {
        ctx.fillStyle = isDark ? '#322d27' : '#f7f2e7';
        ctx.fillRect(-17 * s, -item.bh * 0.28, 34 * s, item.bh * 0.56);
        ctx.strokeStyle = state.accent;
        ctx.lineWidth = 0.9;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(-12 * s, -item.bh * 0.28);
        ctx.lineTo(-12 * s, item.bh * 0.28);
        ctx.moveTo(12 * s, -item.bh * 0.28);
        ctx.lineTo(12 * s, item.bh * 0.28);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? '#e6dac5' : '#3a2e22';
        ctx.font = Math.max(9, Math.round(9.5 * s)) + 'px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var yr = (siteData.years && siteData.years[0]) ? String(siteData.years[0]) : '2026';
        ctx.fillText(yr, 0, 0);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFolders(item, lift, s, isDark) {
    var chars = ['领', '袖', '襟', '褶'];
    var colors = isDark
      ? ['#574636', '#4a3d31', '#634f3c', '#3f342a']
      : ['#d8c2a0', '#ccb28c', '#e0cca9', '#bfa37b'];
    var fw = item.bw * 0.29;
    var fh = item.bh * 0.78;
    ctx.save();
    ctx.translate(item.x, item.y - lift * 4);
    ctx.rotate(item.rot);
    for (var i = 0; i < 4; i++) {
      var tx = (i - 1.5) * (item.bw * 0.21);
      var ty = (i % 2 === 0 ? -4 : 4) * s;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate((i - 1.5) * 0.08);
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(54,39,23,0.18)';
      drawRoundedRect(-fw / 2 + 2.5, -fh / 2 + 3.5, fw, fh, 4 * s);
      ctx.fill();
      ctx.fillStyle = colors[i];
      drawRoundedRect(-fw / 2, -fh / 2, fw, fh, 4 * s);
      ctx.fill();
      ctx.fillStyle = '#9f7d3a';
      ctx.beginPath();
      ctx.arc(0, -fh * 0.34, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? '#252320' : '#ebe4d6';
      ctx.beginPath();
      ctx.arc(0, -fh * 0.34, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? '#efe3cc' : '#3a2c1e';
      ctx.font = '600 ' + Math.max(12, Math.round(15 * s)) + 'px "Noto Serif CJK SC", "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chars[i], 0, fh * 0.12);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlaque(item, lift, s, isDark) {
    ctx.save();
    ctx.translate(item.x, item.y - lift * 3);
    ctx.rotate(item.rot);
    var w = item.bw;
    var h = item.bh;
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.5)' : 'rgba(52,36,20,0.24)';
    drawRoundedRect(-w / 2 + 3, -h / 2 + 4, w, h, 4 * s);
    ctx.fill();
    var bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    bg.addColorStop(0, '#ebd493');
    bg.addColorStop(0.45, '#be9543');
    bg.addColorStop(0.75, '#d5af5d');
    bg.addColorStop(1, '#7c5d22');
    ctx.fillStyle = bg;
    drawRoundedRect(-w / 2, -h / 2, w, h, 4 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(68,48,16,0.55)';
    ctx.lineWidth = 1;
    drawRoundedRect(-w / 2 + 5 * s, -h / 2 + 5 * s, w - 10 * s, h - 10 * s, 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#3d2a0d';
    ctx.font = '600 ' + Math.max(9, Math.round(10.5 * s)) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(siteData.studioCode || 'ATELIER · 04', 0, -5 * s);
    ctx.font = Math.max(8, Math.round(9 * s)) + 'px "Noto Serif CJK SC", serif';
    ctx.fillText('裁剪工坊', 0, 10 * s);
    ctx.restore();
  }

  function drawPincushion(item, lift, s, isDark) {
    var rad = Math.min(item.bw, item.bh) * 0.31;
    ctx.save();
    ctx.translate(item.x, item.y - lift * 3.5);
    ctx.rotate(item.rot);
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.48)' : 'rgba(54,36,20,0.22)';
    ctx.beginPath();
    ctx.arc(3, 5, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isDark ? '#543c24' : '#8f653b';
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    var dg = ctx.createRadialGradient(-rad * 0.3, -rad * 0.3, rad * 0.12, 0, 0, rad * 0.86);
    dg.addColorStop(0, isDark ? '#9a4339' : '#c95c4e');
    dg.addColorStop(1, isDark ? '#541e18' : '#8f2c22');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.86, 0, Math.PI * 2);
    ctx.fill();
    drawPearlPin(-rad * 0.32, -rad * 0.24, 'ivory', 3.6 * s, isDark);
    drawPearlPin(rad * 0.28, -rad * 0.32, 'brass', 3.5 * s, isDark);
    drawPearlPin(rad * 0.12, rad * 0.26, 'ivory', 3.5 * s, isDark);
    ctx.restore();
  }

  function drawSpools(item, lift, s, isDark) {
    var colors = ['#b33a2e', '#4f6c7d', '#758a6c', '#c79b44', '#e5dac3'];
    var sp = item.bw / 5.4;
    var r = Math.min(13.5 * s, sp * 0.44);
    ctx.save();
    ctx.translate(item.x, item.y - lift * 3.5);
    ctx.rotate(item.rot);
    ctx.strokeStyle = colors[0];
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-sp * 1.8, r * 1.2);
    ctx.bezierCurveTo(-sp, r * 2.4, sp * 0.4, r * 1.6, sp * 1.3, r * 2.5);
    ctx.stroke();
    for (var i = 0; i < colors.length; i++) {
      var sx = (i - 2) * sp;
      var sy = (i % 2 === 0 ? -3 : 4) * s;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(54,36,20,0.2)';
      ctx.beginPath();
      ctx.arc(2.5, 4, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? '#6f5033' : '#b88b59';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? '#252320' : '#ebe4d6';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawLabels(item, lift, s, isDark) {
    var lw = item.bw * 0.84;
    var lh = item.bh * 0.24;
    ctx.save();
    ctx.translate(item.x, item.y - lift * 3.5);
    ctx.rotate(item.rot);
    for (var i = 0; i < 3; i++) {
      var ly = (i - 1) * (item.bh * 0.32);
      ctx.save();
      ctx.translate((i % 2 === 0 ? -3 : 4) * s, ly);
      ctx.rotate((i - 1) * 0.045);
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.4)' : 'rgba(54,36,20,0.16)';
      ctx.fillRect(-lw / 2 + 2, -lh / 2 + 2.5, lw, lh);
      ctx.fillStyle = isDark ? '#3a342c' : '#f8f3e9';
      ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
      ctx.strokeStyle = state.accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-lw * 0.41, -lh * 0.36);
      ctx.lineTo(-lw * 0.41, lh * 0.36);
      ctx.moveTo(lw * 0.41, -lh * 0.36);
      ctx.lineTo(lw * 0.41, lh * 0.36);
      ctx.stroke();
      ctx.fillStyle = isDark ? '#d8ccb8' : '#574836';
      ctx.fillRect(-lw * 0.26, -2.5 * s, lw * 0.42, 2.2 * s);
      ctx.fillRect(-lw * 0.26, 2.5 * s, lw * 0.28, 1.6 * s);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSheet(item, lift, s, isDark) {
    ctx.save();
    ctx.translate(item.x, item.y - lift * 4);
    ctx.rotate(item.rot);
    var w = item.bw;
    var h = item.bh;
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.46)' : 'rgba(52,36,20,0.2)';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
    ctx.fillStyle = isDark ? '#332e27' : '#faf5eb';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = isDark ? 'rgba(215,198,172,0.16)' : 'rgba(130,110,82,0.22)';
    ctx.lineWidth = 0.8;
    for (var y = -h / 2 + 20 * s; y < h / 2 - 10 * s; y += 13 * s) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 12 * s, y);
      ctx.lineTo(w / 2 - 12 * s, y);
      ctx.stroke();
    }
    ctx.fillStyle = state.accent;
    ctx.font = '600 ' + Math.max(8, Math.round(9 * s)) + 'px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FITTING SHEET', -w / 2 + 12 * s, -h / 2 + 13 * s);
    drawPearlPin(w / 2 - 12 * s, -h / 2 + 12 * s, 'red', 4.2 * s, isDark);
    ctx.restore();
  }

  function drawPatternPiece(item, lift, s, isDark) {
    ctx.save();
    ctx.translate(item.x, item.y - lift * 6);
    ctx.rotate(item.rot - lift * 0.015);
    var w = item.bw;
    var h = item.bh;

    ctx.save();
    ctx.translate(4 + lift * 5, 6 + lift * 8);
    tracePatternShape(item.kind, w, h);
    ctx.fillStyle = isDark
      ? 'rgba(0,0,0,' + (0.34 + lift * 0.16) + ')'
      : 'rgba(64,46,26,' + (0.14 + lift * 0.1) + ')';
    ctx.fill();
    ctx.restore();

    tracePatternShape(item.kind, w, h);
    ctx.fillStyle = isDark
      ? 'rgba(222,208,184,' + (0.12 + lift * 0.06) + ')'
      : 'rgba(250,242,224,' + (0.78 + lift * 0.12) + ')';
    ctx.fill();

    if (grainCanvas) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat');
      ctx.fillRect(-w, -h, w * 2, h * 2);
      ctx.restore();
    }

    tracePatternShape(item.kind, w, h);
    ctx.strokeStyle = isDark ? 'rgba(232,216,188,0.55)' : 'rgba(104,80,52,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.save();
    ctx.scale(0.86, 0.86);
    tracePatternShape(item.kind, w, h);
    ctx.setLineDash([4.5, 3.5]);
    ctx.strokeStyle = lift > 0.15 ? state.accent : (isDark ? 'rgba(210,120,104,0.68)' : 'rgba(179,58,46,0.55)');
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.strokeStyle = isDark ? 'rgba(225,210,185,0.45)' : 'rgba(90,72,50,0.44)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.23);
    ctx.lineTo(0, h * 0.2);
    ctx.stroke();

    ctx.fillStyle = isDark ? 'rgba(235,222,198,0.68)' : 'rgba(84,64,42,0.64)';
    ctx.font = Math.max(9, Math.round(9.5 * s)) + 'px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.code, 0, h * 0.31);

    ctx.fillStyle = state.accent;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.34);
    ctx.lineTo(-3.6 * s, -h * 0.42);
    ctx.lineTo(3.6 * s, -h * 0.42);
    ctx.closePath();
    ctx.fill();

    drawPearlPin(-w * 0.24, -h * 0.26, 'red', 4.6 * s, isDark);
    drawPearlPin(w * 0.24, h * 0.24, item.code === 'P-02' ? 'ivory' : 'red', 4.4 * s, isDark);
    ctx.restore();
  }

  function render() {
    var w = state.w;
    var h = state.h;
    var s = state.isPortrait ? Math.min(w / 390, 1.15) : Math.min(w / 1200, h / 800);
    var isDark = state.dark;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    var tile = isDark ? linenTileDark : linenTile;
    if (tile) {
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(0, 0, w, h);
    }

    var light = ctx.createRadialGradient(w * 0.22, h * 0.16, 40, w * 0.46, h * 0.48, Math.max(w, h) * 0.85);
    if (isDark) {
      light.addColorStop(0, 'rgba(255,216,158,0.12)');
      light.addColorStop(0.55, 'rgba(20,18,16,0.06)');
      light.addColorStop(1, 'rgba(0,0,0,0.48)');
    } else {
      light.addColorStop(0, 'rgba(255,250,236,0.44)');
      light.addColorStop(0.55, 'rgba(235,226,210,0.04)');
      light.addColorStop(1, 'rgba(92,76,54,0.18)');
    }
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);

    if (!isDark) {
      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = '#4a3d2c';
      ctx.beginPath();
      ctx.moveTo(w * 0.52, 0);
      ctx.lineTo(w * 0.59, 0);
      ctx.lineTo(w * 0.24, h);
      ctx.lineTo(w * 0.17, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawMeasuringTape(s, isDark);
    drawFrenchCurve(s, isDark);
    drawTailorShears(s, isDark);

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var target = state.hoveredId === it.id ? 1 : 0;
      var cur = animValues[it.id] || 0;
      cur += (target - cur) * 0.16;
      if (Math.abs(cur - target) < 0.005) cur = target;
      animValues[it.id] = cur;

      if (it.type === 'bolts') drawBolts(it, cur, s, isDark);
      else if (it.type === 'folders') drawFolders(it, cur, s, isDark);
      else if (it.type === 'plaque') drawPlaque(it, cur, s, isDark);
      else if (it.type === 'pincushion') drawPincushion(it, cur, s, isDark);
      else if (it.type === 'spools') drawSpools(it, cur, s, isDark);
      else if (it.type === 'labels') drawLabels(it, cur, s, isDark);
      else if (it.type === 'sheet') drawSheet(it, cur, s, isDark);
      else if (it.type === 'pattern') drawPatternPiece(it, cur, s, isDark);
    }

    state.time += 1;
    window.requestAnimationFrame(render);
  }

  function hitTest(mx, my) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      var dx = mx - it.x;
      var dy = my - it.y;
      var cos = Math.cos(-it.rot);
      var sin = Math.sin(-it.rot);
      var lx = dx * cos - dy * sin;
      var ly = dx * sin + dy * cos;
      // Enforce >= 44x44px touch target on mobile and small objects
      var hw = Math.max(it.bw * 0.5, 22);
      var hh = Math.max(it.bh * 0.5, 22);
      if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) {
        return it;
      }
    }
    return null;
  }

  function updateHoverPill(hit) {
    if (!hoverPill) return;
    if (!hit) {
      hoverPill.classList.remove('is-visible');
      return;
    }
    hoverPill.innerHTML = '<strong>' + hit.label.replace(/</g, '&lt;') + '</strong>' +
      (hit.sub ? '<span>' + hit.sub.replace(/</g, '&lt;') + '</span>' : '');
    var px = Math.min(Math.max(hit.x, 96), state.w - 96);
    var py = Math.max(hit.y - hit.bh * 0.48 - 18, 36);
    hoverPill.style.left = px + 'px';
    hoverPill.style.top = py + 'px';
    hoverPill.classList.add('is-visible');
  }

  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    canvas.style.width = state.w + 'px';
    canvas.style.height = state.h + 'px';
    layoutItems();
  }

  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var rect = canvas.getBoundingClientRect();
    state.mx = e.clientX - rect.left;
    state.my = e.clientY - rect.top;
    var hit = hitTest(state.mx, state.my);
    state.hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
    updateHoverPill(hit);
  });

  canvas.addEventListener('pointerleave', function () {
    state.hoveredId = null;
    updateHoverPill(null);
  });

  canvas.addEventListener('click', function (e) {
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  new MutationObserver(function () {
    state.dark = document.documentElement.getAttribute('data-theme') === 'dark';
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('resize', resize);

  linenTile = buildLinenTile(false);
  linenTileDark = buildLinenTile(true);
  grainCanvas = buildPaperGrain();
  resize();
  window.requestAnimationFrame(render);
})();
