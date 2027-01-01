/*!
 * Cellar Vault — Procedural Canvas 2D PBR-style Material Engine
 * Zero external dependencies. Author: 陈知予 (Chloe)
 */
(function () {
  'use strict';

  var dataEl = document.getElementById('cellar-data');
  var DATA = { posts: [], years: [], humidity: '68% RH · 13°C', vaultCode: 'VAULT · 26' };
  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || '{}');
      DATA.posts = Array.isArray(parsed.posts) ? parsed.posts : [];
      DATA.years = Array.isArray(parsed.years) ? parsed.years : [];
      if (parsed.humidity) DATA.humidity = parsed.humidity;
      if (parsed.vaultCode) DATA.vaultCode = parsed.vaultCode;
    } catch (e) {
      // Fallback to defaults
    }
  }

  var canvas = document.getElementById('cellar-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var hitLayer = document.getElementById('cellar-hit-layer');
  var tooltip = document.getElementById('cellar-pill');

  var W = window.innerWidth;
  var H = window.innerHeight;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var isMobile = W <= 768;

  var staticCanvas = document.createElement('canvas');
  var staticCtx = staticCanvas.getContext('2d');

  var hoveredId = null;
  var glintBoost = 0;
  var targetGlint = 0;
  var objects = [];
  var glassPositions = [];
  var t0 = performance.now();

  // Deterministic pseudo-random for rich material textures
  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var WAX_PALETTE = [
    { name: '勃艮第', main: '#7d1e2b', hi: '#b54351', lo: '#420d15' },
    { name: '琥珀', main: '#b3661d', hi: '#df9543', lo: '#592e08' },
    { name: '稻黄', main: '#bfa042', hi: '#e3c76d', lo: '#614e19' },
    { name: '黑醋栗', main: '#462137', hi: '#784060', lo: '#210e1a' }
  ];

  function drawRoundedRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function buildLayout() {
    isMobile = W <= 768;
    objects = [];
    glassPositions = [];

    var cx = W * 0.5;
    var cy = H * 0.5;
    var minDim = Math.min(W, H);
    var R = isMobile ? W * 0.45 : Math.min(minDim * 0.45, W * 0.37);

    // Ambient wine tasting glasses
    if (isMobile) {
      glassPositions.push({ x: cx + R * 0.52, y: cy - R * 0.72, r: 24, color: '#6b1623', rim: '#f4d9b5' });
      glassPositions.push({ x: cx - R * 0.56, y: cy + R * 0.76, r: 22, color: '#9c5616', rim: '#f2dfb8' });
    } else {
      glassPositions.push({ x: cx + R * 0.56, y: cy - R * 0.42, r: Math.max(28, R * 0.115), color: '#6e1724', rim: '#f5d7b0' });
      glassPositions.push({ x: cx - R * 0.62, y: cy + R * 0.36, r: Math.max(25, R * 0.10), color: '#a15a18', rim: '#f5dfb2' });
    }

    // Featured posts -> Chalk lot tags & wax-dipped bottle necks
    var postCount = isMobile ? Math.min(DATA.posts.length, 4) : Math.min(DATA.posts.length, 5);
    var desktopPostCoords = [
      { dx: -0.44, dy: -0.34, rot: -0.11 },
      { dx: -0.02, dy: -0.42, rot: 0.05 },
      { dx: -0.34, dy: 0.05, rot: -0.06 },
      { dx: 0.16, dy: -0.04, rot: 0.09 },
      { dx: -0.04, dy: 0.34, rot: -0.08 }
    ];
    var mobilePostCoords = [
      { dx: -0.42, dy: -0.42, rot: -0.08 },
      { dx: 0.38, dy: -0.22, rot: 0.07 },
      { dx: -0.34, dy: 0.06, rot: -0.06 },
      { dx: 0.28, dy: 0.30, rot: 0.09 }
    ];

    for (var i = 0; i < postCount; i++) {
      var p = DATA.posts[i];
      var coord = isMobile ? mobilePostCoords[i] : desktopPostCoords[i];
      var lot = (p.dateFormat ? p.dateFormat.slice(2, 4) : '26') + '-' + String(i + 1).padStart(2, '0');
      var wax = WAX_PALETTE[i % WAX_PALETTE.length];
      objects.push({
        id: 'post-' + i,
        type: 'post',
        x: cx + coord.dx * R,
        y: cy + coord.dy * R,
        w: isMobile ? 88 : 112,
        h: isMobile ? 62 : 68,
        rot: coord.rot,
        href: p.link || (document.documentElement.dataset.postList || "/post/"),
        label: lot + ' · ' + (p.title || '未命名批次'),
        sub: (p.dateFormat || '') + (p.categories && p.categories[0] ? ' · ' + p.categories[0].name : ''),
        lot: lot,
        title: p.title || '',
        wax: wax
      });
    }

    // Fallback if empty site
    if (postCount === 0) {
      objects.push({
        id: 'post-empty',
        type: 'post',
        x: cx,
        y: cy - 10,
        w: 112,
        h: 68,
        rot: -0.04,
        href: (document.documentElement.dataset.postList || "/post/"),
        label: 'VAULT · 酒窖批次目录',
        sub: '浏览全部酿造手记',
        lot: 'LOT 00',
        title: '初酿记录',
        wax: WAX_PALETTE[0]
      });
    }

    // Stacked vintage bin cards -> /archives/
    objects.push({
      id: 'archives',
      type: 'archives',
      x: isMobile ? W * 0.23 : cx - R * 1.18,
      y: isMobile ? H * 0.14 : cy - R * 0.36,
      w: isMobile ? 82 : 108,
      h: isMobile ? 62 : 80,
      rot: -0.14,
      href: '/archives/',
      label: '年份酒垛 · 归档',
      sub: DATA.years.length ? DATA.years.join(' / ') : '按年份查阅全部批次'
    });

    // Twine-tied barrel-sampling slips -> /memos/
    objects.push({
      id: 'memos',
      type: 'memos',
      x: isMobile ? W * 0.77 : cx + R * 1.15,
      y: isMobile ? H * 0.15 : cy + R * 0.42,
      w: isMobile ? 78 : 96,
      h: isMobile ? 58 : 74,
      rot: 0.11,
      href: '/memos/',
      label: '桶边采样笺 · 随记',
      sub: '发酵观察与短促手记'
    });

    // Wax seal color dots -> /tags/ & /categories/
    var waxBaseX = isMobile ? cx : cx + R * 0.44;
    var waxBaseY = isMobile ? cy + R * 1.12 : cy + R * 0.56;
    var waxSpacing = isMobile ? 48 : 44;
    for (var w = 0; w < 4; w++) {
      var isCat = w >= 2;
      objects.push({
        id: 'wax-' + w,
        type: 'wax',
        x: waxBaseX + (w - 1.5) * waxSpacing,
        y: waxBaseY + (w % 2 === 0 ? -4 : 6),
        w: 44,
        h: 44,
        r: isMobile ? 16 : 15,
        rot: 0,
        href: isCat ? '/categories/' : '/tags/',
        label: WAX_PALETTE[w].name + '火漆 · ' + (isCat ? '发酵分类' : '标签索引'),
        sub: isCat ? '查看全部桶位分类' : '按火漆标签筛选批次',
        wax: WAX_PALETTE[w]
      });
    }

    // Stamped brass barrel-brand plaque -> /about/
    objects.push({
      id: 'about',
      type: 'about',
      x: isMobile ? W * 0.25 : cx - R * 0.02,
      y: isMobile ? H * 0.87 : cy + R * 0.74,
      w: isMobile ? 106 : 132,
      h: isMobile ? 46 : 48,
      rot: 0.02,
      href: '/about/',
      label: '黄铜铭牌 · 关于酒窖',
      sub: DATA.vaultCode + ' · 主理人与风土'
    });

    // Side neighboring cellar cask marks -> /links/
    objects.push({
      id: 'links',
      type: 'links',
      x: isMobile ? W * 0.20 : cx - R * 1.16,
      y: isMobile ? H * 0.74 : cy + R * 0.44,
      w: isMobile ? 64 : 78,
      h: isMobile ? 64 : 78,
      rot: -0.09,
      href: '/links/',
      label: '邻窖火印 · 友链',
      sub: '友好酒庄、工坊与独立站点'
    });

    // Open stained cellar tasting ledger -> /guestbook/
    objects.push({
      id: 'guestbook',
      type: 'guestbook',
      x: isMobile ? W * 0.76 : cx + R * 1.16,
      y: isMobile ? H * 0.86 : cy - R * 0.16,
      w: isMobile ? 102 : 126,
      h: isMobile ? 68 : 88,
      rot: 0.07,
      href: '/guestbook/',
      label: '品鉴留言册 · 留言板',
      sub: '写下品饮感受与酒窖寄语'
    });
  }

  function renderLimestone(c) {
    var rand = mulberry32(202626);
    var grad = c.createRadialGradient(W * 0.56, H * 0.34, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    grad.addColorStop(0, '#2c2721');
    grad.addColorStop(0.5, '#1d1b18');
    grad.addColorStop(1, '#100f0d');
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);

    // Flagstone joints
    var tileW = isMobile ? 110 : 180;
    var tileH = isMobile ? 86 : 124;
    for (var row = -1; row < H / tileH + 2; row++) {
      var offset = (row % 2) * (tileW * 0.45);
      for (var col = -1; col < W / tileW + 2; col++) {
        var tx = col * tileW + offset;
        var ty = row * tileH;
        var shade = Math.floor((rand() - 0.5) * 14);
        c.fillStyle = 'rgba(' + (36 + shade) + ',' + (33 + shade) + ',' + (29 + shade) + ',0.38)';
        c.fillRect(tx + 2, ty + 2, tileW - 4, tileH - 4);
        c.strokeStyle = 'rgba(0,0,0,0.42)';
        c.lineWidth = 2;
        c.strokeRect(tx + 1, ty + 1, tileW - 2, tileH - 2);
        c.strokeStyle = 'rgba(210,196,170,0.04)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(tx + 3, ty + 3);
        c.lineTo(tx + tileW - 3, ty + 3);
        c.stroke();
      }
    }

    // Fine limestone mineral grain
    for (var s = 0; s < (isMobile ? 900 : 2200); s++) {
      var sx = rand() * W;
      var sy = rand() * H;
      var a = rand() * 0.08;
      c.fillStyle = rand() > 0.4 ? 'rgba(220,210,190,' + a + ')' : 'rgba(0,0,0,' + (a * 1.4) + ')';
      c.fillRect(sx, sy, rand() * 2 + 0.6, rand() * 2 + 0.6);
    }
  }

  function renderBarrelHead(c) {
    var cx = W * 0.5;
    var cy = H * 0.5;
    var minDim = Math.min(W, H);
    var R = isMobile ? W * 0.45 : Math.min(minDim * 0.45, W * 0.37);
    var rand = mulberry32(41726);

    // Contact shadow on limestone
    c.save();
    c.beginPath();
    c.arc(cx, cy + 12, R + 22, 0, Math.PI * 2);
    var sh = c.createRadialGradient(cx, cy + 12, R * 0.85, cx, cy + 12, R + 28);
    sh.addColorStop(0, 'rgba(0,0,0,0.68)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh;
    c.fill();
    c.restore();

    // Forged-iron outer hoop
    c.save();
    var hoopGrad = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    hoopGrad.addColorStop(0, '#5a544e');
    hoopGrad.addColorStop(0.28, '#2b2724');
    hoopGrad.addColorStop(0.65, '#46413c');
    hoopGrad.addColorStop(1, '#1d1a18');
    c.beginPath();
    c.arc(cx, cy, R + 12, 0, Math.PI * 2);
    c.fillStyle = hoopGrad;
    c.fill();

    // Iron rivets
    for (var rv = 0; rv < 12; rv++) {
      var ang = (rv / 12) * Math.PI * 2 + 0.14;
      var rx = cx + Math.cos(ang) * (R + 6);
      var ry = cy + Math.sin(ang) * (R + 6);
      c.beginPath();
      c.arc(rx, ry, 2.8, 0, Math.PI * 2);
      c.fillStyle = '#181614';
      c.fill();
      c.beginPath();
      c.arc(rx - 0.8, ry - 0.8, 1.1, 0, Math.PI * 2);
      c.fillStyle = 'rgba(220,200,170,0.38)';
      c.fill();
    }
    c.restore();

    // Clip to charred-oak barrelhead interior
    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();

    // Base oak tone
    var oakBase = c.createRadialGradient(cx + R * 0.18, cy - R * 0.22, R * 0.08, cx, cy, R);
    oakBase.addColorStop(0, '#4c3422');
    oakBase.addColorStop(0.58, '#2d1e14');
    oakBase.addColorStop(1, '#180f0a');
    c.fillStyle = oakBase;
    c.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Individual vertical staves + grain fibers
    var staveCount = 9;
    var sw = (R * 2) / staveCount;
    for (var i = 0; i < staveCount; i++) {
      var sx = cx - R + i * sw;
      var tone = (rand() - 0.5) * 0.14;
      c.fillStyle = tone > 0 ? 'rgba(130,86,48,' + tone + ')' : 'rgba(10,6,4,' + (-tone * 1.4) + ')';
      c.fillRect(sx, cy - R, sw, R * 2);

      // Wood grain streaks
      for (var g = 0; g < 36; g++) {
        var gx = sx + rand() * sw;
        var curve = (rand() - 0.5) * 14;
        c.strokeStyle = rand() > 0.45
          ? 'rgba(15,9,6,' + (0.14 + rand() * 0.22) + ')'
          : 'rgba(165,115,72,' + (0.04 + rand() * 0.06) + ')';
        c.lineWidth = 0.6 + rand() * 1.2;
        c.beginPath();
        c.moveTo(gx, cy - R);
        c.bezierCurveTo(gx + curve, cy - R * 0.35, gx - curve * 0.7, cy + R * 0.35, gx + curve * 0.4, cy + R);
        c.stroke();
      }

      // Stave plank seam
      if (i > 0) {
        c.strokeStyle = 'rgba(0,0,0,0.58)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(sx, cy - R);
        c.lineTo(sx, cy + R);
        c.stroke();
        c.strokeStyle = 'rgba(195,148,100,0.08)';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(sx + 1.5, cy - R);
        c.lineTo(sx + 1.5, cy + R);
        c.stroke();
      }
    }

    // Subtle wine-ring stain on oak
    c.strokeStyle = 'rgba(104,22,34,0.22)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx + R * 0.16, cy + R * 0.12, R * 0.18, 0, Math.PI * 2);
    c.stroke();

    // Recessed wooden bung / spile
    var bx = cx + R * 0.34;
    var by = cy - R * 0.58;
    c.fillStyle = '#17100b';
    c.beginPath();
    c.arc(bx, by, 14, 0, Math.PI * 2);
    c.fill();
    var bungG = c.createRadialGradient(bx - 3, by - 3, 2, bx, by, 11);
    bungG.addColorStop(0, '#8f633e');
    bungG.addColorStop(1, '#3b2414');
    c.fillStyle = bungG;
    c.beginPath();
    c.arc(bx, by, 11, 0, Math.PI * 2);
    c.fill();

    // Inner toasted rim shadow
    var rim = c.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(1, 'rgba(0,0,0,0.52)');
    c.fillStyle = rim;
    c.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Subtle chalk stencil vault mark
    c.font = '500 ' + (isMobile ? '10px' : '11px') + ' "SF Mono", Consolas, monospace';
    c.fillStyle = 'rgba(232,222,204,0.28)';
    c.textAlign = 'center';
    c.fillText(DATA.vaultCode, cx, cy - R * 0.80);

    c.restore();
  }

  function renderAmbientProps(c) {
    var cx = W * 0.5;
    var cy = H * 0.5;
    var minDim = Math.min(W, H);
    var R = isMobile ? W * 0.45 : Math.min(minDim * 0.45, W * 0.37);

    // Brass thief / wine pipette resting near bottom-right rim
    c.save();
    c.translate(cx + R * (isMobile ? 0.54 : 0.74), cy + R * (isMobile ? 0.56 : 0.14));
    c.rotate(isMobile ? -0.68 : -1.18);
    c.fillStyle = 'rgba(0,0,0,0.38)';
    drawRoundedRect(c, -6, -68, 12, 138, 6);
    c.fill();
    var brG = c.createLinearGradient(-5, 0, 5, 0);
    brG.addColorStop(0, '#5a421e');
    brG.addColorStop(0.38, '#e3be77');
    brG.addColorStop(0.68, '#9e7736');
    brG.addColorStop(1, '#3d2c12');
    c.fillStyle = brG;
    drawRoundedRect(c, -5, -70, 10, 134, 5);
    c.fill();
    // Etched hydrometer glass window
    c.fillStyle = 'rgba(220,235,230,0.32)';
    c.fillRect(-2.5, -24, 5, 42);
    c.strokeStyle = 'rgba(20,16,12,0.55)';
    c.lineWidth = 0.8;
    for (var tick = -20; tick <= 16; tick += 6) {
      c.beginPath();
      c.moveTo(-2.5, tick);
      c.lineTo(tick % 12 === 0 ? 2.2 : 0.8, tick);
      c.stroke();
    }
    c.restore();

    // Natural cork stoppers
    var corks = [
      { x: cx + R * (isMobile ? 0.50 : 0.62), y: cy + R * (isMobile ? -0.45 : -0.10), r: 10.5 },
      { x: cx - R * (isMobile ? 0.64 : 0.72), y: cy + R * (isMobile ? -0.60 : 0.08), r: 9.5 }
    ];
    corks.forEach(function (ck) {
      c.save();
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.beginPath();
      c.arc(ck.x + 2, ck.y + 4, ck.r, 0, Math.PI * 2);
      c.fill();
      var cg = c.createRadialGradient(ck.x - 3, ck.y - 3, 1, ck.x, ck.y, ck.r);
      cg.addColorStop(0, '#c8a57a');
      cg.addColorStop(0.7, '#997349');
      cg.addColorStop(1, '#5d3e24');
      c.fillStyle = cg;
      c.beginPath();
      c.arc(ck.x, ck.y, ck.r, 0, Math.PI * 2);
      c.fill();
      // Subtle wine-stained rim
      c.strokeStyle = 'rgba(98,20,30,0.38)';
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();
    });

    // Cellar humidity card (subtle aged cardstock)
    if (!isMobile) {
      c.save();
      c.translate(cx - R * 1.15, cy + R * 0.04);
      c.rotate(0.06);
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.fillRect(-50, -24, 104, 52);
      c.fillStyle = '#d8cbb4';
      c.fillRect(-52, -26, 104, 52);
      c.strokeStyle = 'rgba(65,48,32,0.35)';
      c.lineWidth = 1;
      c.strokeRect(-47, -21, 94, 42);
      c.fillStyle = '#2d241c';
      c.font = '600 9px "SF Mono", Consolas, monospace';
      c.textAlign = 'center';
      c.fillText('HUMIDITY · TEMP', 0, -6);
      c.font = '600 11px "SF Mono", Consolas, monospace';
      c.fillStyle = '#6c1b27';
      c.fillText(DATA.humidity, 0, 12);
      // Brass tack
      c.beginPath();
      c.arc(0, -21, 3, 0, Math.PI * 2);
      c.fillStyle = '#c8a05a';
      c.fill();
      c.restore();
    }
  }

  function drawWaxSeal(c, x, y, r, wax, isHover) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.48)';
    c.beginPath();
    c.arc(x + 2, y + 4, r + 2, 0, Math.PI * 2);
    c.fill();

    // Slightly organic outer rim
    c.beginPath();
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * Math.PI * 2;
      var wob = r + Math.sin(a * 3 + x) * 1.1 + Math.cos(a * 5 + y) * 0.7;
      var px = x + Math.cos(a) * wob;
      var py = y + Math.sin(a) * wob;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    var wg = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 2, x, y, r + 2);
    wg.addColorStop(0, isHover ? '#f0c7a8' : wax.hi);
    wg.addColorStop(0.5, wax.main);
    wg.addColorStop(1, wax.lo);
    c.fillStyle = wg;
    c.fill();

    // Embossed ring
    c.strokeStyle = 'rgba(255,235,210,0.25)';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, y, r * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  function renderObject(c, obj, isHover) {
    c.save();
    c.translate(obj.x, obj.y);
    c.rotate(obj.rot || 0);

    if (obj.type === 'post') {
      var hw = obj.w * 0.5;
      var hh = obj.h * 0.5;
      // Drop shadow
      c.fillStyle = isHover ? 'rgba(0,0,0,0.68)' : 'rgba(0,0,0,0.52)';
      drawRoundedRect(c, -hw + 3, -hh + 6, obj.w, obj.h, 4);
      c.fill();

      // Chalk slate lot tag
      c.fillStyle = isHover ? '#24221f' : '#181715';
      drawRoundedRect(c, -hw, -hh, obj.w, obj.h, 4);
      c.fill();
      c.strokeStyle = isHover ? 'rgba(232,190,120,0.72)' : 'rgba(225,212,188,0.28)';
      c.lineWidth = isHover ? 1.5 : 1;
      c.stroke();

      // Twine tie hole + hemp string
      c.fillStyle = '#0c0b0a';
      c.beginPath();
      c.arc(-hw + 12, 0, 3.2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#a38963';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(-hw - 8, -10);
      c.quadraticCurveTo(-hw + 2, -6, -hw + 12, 0);
      c.stroke();

      // Mini wax-dipped bottle seal dot on corner
      drawWaxSeal(c, hw - 13, -hh + 13, 9, obj.wax, isHover);

      // Chalk lot number
      c.fillStyle = '#ede6d8';
      c.font = '600 ' + (isMobile ? '11px' : '12px') + ' "SF Mono", Consolas, monospace';
      c.textAlign = 'left';
      c.fillText(obj.lot, -hw + 22, -4);

      // Short chalk title line
      var shortT = (obj.title || '').slice(0, isMobile ? 4 : 6);
      if ((obj.title || '').length > (isMobile ? 4 : 6)) shortT += '…';
      c.fillStyle = 'rgba(237,230,216,0.78)';
      c.font = (isMobile ? '10px' : '11px') + ' "Songti SC", "Noto Serif SC", Georgia, serif';
      c.fillText(shortT, -hw + 22, 14);
    } else if (obj.type === 'archives') {
      // Stacked vintage bin cards
      for (var k = 2; k >= 0; k--) {
        c.save();
        c.translate(k * 4 - 4, k * 3 - 3);
        c.rotate((k - 1) * 0.04);
        c.fillStyle = 'rgba(0,0,0,0.42)';
        c.fillRect(-obj.w / 2 + 2, -obj.h / 2 + 4, obj.w, obj.h);
        c.fillStyle = k === 0 ? '#d9cbb3' : k === 1 ? '#c4b397' : '#a89678';
        c.fillRect(-obj.w / 2, -obj.h / 2, obj.w, obj.h);
        c.strokeStyle = 'rgba(70,50,30,0.28)';
        c.lineWidth = 1;
        c.strokeRect(-obj.w / 2 + 5, -obj.h / 2 + 5, obj.w - 10, obj.h - 10);
        c.restore();
      }
      c.fillStyle = isHover ? '#7d1e2b' : '#3a2c20';
      c.font = '600 ' + (isMobile ? '11px' : '13px') + ' "Songti SC", serif';
      c.textAlign = 'center';
      c.fillText('BIN · 年份', 0, -2);
      c.font = '10px "SF Mono", monospace';
      c.fillStyle = '#5c4632';
      c.fillText(DATA.years.slice(0, 2).join(' / ') || 'ARCHIVE', 0, 14);
    } else if (obj.type === 'memos') {
      // Twine-tied barrel-sampling slips
      c.fillStyle = 'rgba(0,0,0,0.46)';
      c.fillRect(-obj.w / 2 + 3, -obj.h / 2 + 5, obj.w, obj.h);
      c.fillStyle = isHover ? '#e5d8c0' : '#d2c3a8';
      c.fillRect(-obj.w / 2, -obj.h / 2, obj.w, obj.h);
      // Hemp twine cross
      c.strokeStyle = '#9b7b4e';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -obj.h / 2);
      c.lineTo(0, obj.h / 2);
      c.moveTo(-obj.w / 2, -2);
      c.lineTo(obj.w / 2, -2);
      c.stroke();
      c.fillStyle = '#3c2c1f';
      c.font = '600 ' + (isMobile ? '10px' : '11px') + ' "Songti SC", serif';
      c.textAlign = 'center';
      c.fillText('采样笺', 0, 18);
    } else if (obj.type === 'wax') {
      drawWaxSeal(c, 0, 0, obj.r, obj.wax, isHover);
    } else if (obj.type === 'about') {
      // Stamped oval brass plaque
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.beginPath();
      c.ellipse(2, 5, obj.w * 0.5, obj.h * 0.46, 0, 0, Math.PI * 2);
      c.fill();
      var bg = c.createLinearGradient(-obj.w / 2, -obj.h / 2, obj.w / 2, obj.h / 2);
      bg.addColorStop(0, isHover ? '#f0d290' : '#d4ae66');
      bg.addColorStop(0.5, '#9d7634');
      bg.addColorStop(1, '#5e441c');
      c.fillStyle = bg;
      c.beginPath();
      c.ellipse(0, 0, obj.w * 0.5, obj.h * 0.46, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(40,26,10,0.6)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(0, 0, obj.w * 0.43, obj.h * 0.36, 0, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#24180b';
      c.font = '600 ' + (isMobile ? '10px' : '11px') + ' "SF Mono", monospace';
      c.textAlign = 'center';
      c.fillText('CELLAR · 关于', 0, 4);
    } else if (obj.type === 'links') {
      // Stenciled neighboring cask brand medallion
      var r = obj.w * 0.46;
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.beginPath();
      c.arc(2, 4, r, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#291c13';
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = isHover ? '#dfb874' : 'rgba(220,196,158,0.42)';
      c.lineWidth = 1.6;
      c.setLineDash([4, 3]);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#e5dac7';
      c.font = '600 ' + (isMobile ? '10px' : '11px') + ' "Songti SC", serif';
      c.textAlign = 'center';
      c.fillText('邻窖', 0, 4);
    } else if (obj.type === 'guestbook') {
      // Open stained cellar tasting ledger
      var lw = obj.w;
      var lh = obj.h;
      c.fillStyle = 'rgba(0,0,0,0.52)';
      c.fillRect(-lw / 2 + 3, -lh / 2 + 6, lw, lh);
      // Cover border
      c.fillStyle = '#3d2226';
      drawRoundedRect(c, -lw / 2, -lh / 2, lw, lh, 3);
      c.fill();
      // Open pages
      c.fillStyle = isHover ? '#efe3cc' : '#dfd1b8';
      c.fillRect(-lw / 2 + 4, -lh / 2 + 4, lw / 2 - 5, lh - 8);
      c.fillRect(1, -lh / 2 + 4, lw / 2 - 5, lh - 8);
      // Ledger lines
      c.strokeStyle = 'rgba(90,70,50,0.22)';
      c.lineWidth = 0.8;
      for (var ly = -lh / 2 + 16; ly < lh / 2 - 10; ly += 10) {
        c.beginPath();
        c.moveTo(-lw / 2 + 10, ly);
        c.lineTo(-8, ly);
        c.moveTo(8, ly);
        c.lineTo(lw / 2 - 10, ly);
        c.stroke();
      }
      // Subtle burgundy wine ring stain
      c.strokeStyle = 'rgba(115,24,36,0.28)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(lw * 0.22, lh * 0.12, 13, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#3a241a';
      c.font = '600 ' + (isMobile ? '10px' : '11px') + ' "Songti SC", serif';
      c.textAlign = 'center';
      c.fillText('留言册', -lw * 0.24, 4);
    }

    c.restore();
  }

  function renderGlassesAndLight(c, now) {
    var pulse = Math.sin(now * 0.0014) * 0.03 + Math.sin(now * 0.0031) * 0.015;
    glintBoost += (targetGlint - glintBoost) * 0.1;

    // Swirling wine tasting glasses
    glassPositions.forEach(function (g, idx) {
      var sw = Math.sin(now * 0.001 + idx * 2.1) * 2;
      c.save();
      c.translate(g.x, g.y);

      // Glass shadow
      c.fillStyle = 'rgba(0,0,0,0.44)';
      c.beginPath();
      c.arc(4, 7, g.r + 3, 0, Math.PI * 2);
      c.fill();

      // Liquid body
      var lg = c.createRadialGradient(-g.r * 0.22 + sw, -g.r * 0.22, 3, 0, 0, g.r);
      lg.addColorStop(0, idx === 0 ? '#b2273a' : '#e08b2c');
      lg.addColorStop(0.55, g.color);
      lg.addColorStop(1, '#1e080c');
      c.fillStyle = lg;
      c.beginPath();
      c.arc(0, 0, g.r - 3, 0, Math.PI * 2);
      c.fill();

      // Warm glass glint caustic (brightens on hover)
      c.strokeStyle = 'rgba(255,232,192,' + (0.48 + pulse * 2 + glintBoost * 0.35) + ')';
      c.lineWidth = 2 + glintBoost * 1.1;
      c.beginPath();
      c.arc(0, 0, g.r, -Math.PI * 0.85, -Math.PI * 0.28);
      c.stroke();

      c.strokeStyle = 'rgba(255,220,170,' + (0.18 + glintBoost * 0.2) + ')';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(0, 0, g.r, Math.PI * 0.15, Math.PI * 0.58);
      c.stroke();

      // Outer rim
      c.strokeStyle = 'rgba(240,224,200,0.28)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, g.r + 0.5, 0, Math.PI * 2);
      c.stroke();

      c.restore();
    });

    // Soft candle / wall-sconce warm pool overlay
    var warmX = W * 0.62;
    var warmY = H * 0.30;
    var warm = c.createRadialGradient(warmX, warmY, 20, warmX, warmY, Math.max(W, H) * 0.62);
    warm.addColorStop(0, 'rgba(236,168,82,' + (0.15 + pulse + glintBoost * 0.06) + ')');
    warm.addColorStop(0.45, 'rgba(180,108,42,' + (0.06 + pulse * 0.4) + ')');
    warm.addColorStop(1, 'rgba(0,0,0,0.34)');
    c.fillStyle = warm;
    c.fillRect(0, 0, W, H);
  }

  function rebuildStatic() {
    staticCanvas.width = W * DPR;
    staticCanvas.height = H * DPR;
    staticCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    renderLimestone(staticCtx);
    renderBarrelHead(staticCtx);
    renderAmbientProps(staticCtx);
  }

  function buildHitLayer() {
    if (!hitLayer) return;
    hitLayer.innerHTML = '';
    objects.forEach(function (obj) {
      var a = document.createElement('a');
      a.className = 'cellar-hit';
      a.href = obj.href;
      a.setAttribute('aria-label', obj.label);
      var hw = Math.max(obj.w, 44);
      var hh = Math.max(obj.h, 44);
      a.style.left = (obj.x - hw / 2) + 'px';
      a.style.top = (obj.y - hh / 2) + 'px';
      a.style.width = hw + 'px';
      a.style.height = hh + 'px';
      a.style.transform = obj.rot ? 'rotate(' + obj.rot + 'rad)' : '';

      a.addEventListener('mouseenter', function () {
        hoveredId = obj.id;
        targetGlint = 1;
        showPill(obj);
      });
      a.addEventListener('focus', function () {
        hoveredId = obj.id;
        targetGlint = 1;
        showPill(obj);
      });
      a.addEventListener('mouseleave', function () {
        hoveredId = null;
        targetGlint = 0;
        hidePill();
      });
      a.addEventListener('blur', function () {
        hoveredId = null;
        targetGlint = 0;
        hidePill();
      });
      hitLayer.appendChild(a);
    });
  }

  function showPill(obj) {
    if (!tooltip) return;
    tooltip.innerHTML = '<strong>' + escapeHtml(obj.label) + '</strong>' +
      (obj.sub ? '<span>' + escapeHtml(obj.sub) + '</span>' : '');
    tooltip.classList.add('is-visible');
    var tx = Math.min(Math.max(obj.x, 120), W - 120);
    var ty = obj.y - (obj.h / 2) - 18;
    if (ty < 48) ty = obj.y + (obj.h / 2) + 46;
    tooltip.style.left = tx + 'px';
    tooltip.style.top = ty + 'px';
  }

  function hidePill() {
    if (tooltip) tooltip.classList.remove('is-visible');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function frame(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(staticCanvas, 0, 0, W, H);

    for (var i = 0; i < objects.length; i++) {
      renderObject(ctx, objects[i], objects[i].id === hoveredId);
    }

    renderGlassesAndLight(ctx, now - t0);
    requestAnimationFrame(frame);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    buildLayout();
    rebuildStatic();
    buildHitLayer();
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
