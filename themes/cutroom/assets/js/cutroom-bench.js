(function () {
  'use strict';

  var canvas = document.getElementById('crBenchCanvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var pill = document.getElementById('crHoverPill');
  var pillCode = document.getElementById('crPillCode');
  var pillTitle = document.getElementById('crPillTitle');
  var pillDate = document.getElementById('crPillDate');

  var bodyEl = document.body;
  var enableLoupe = bodyEl.getAttribute('data-loupe') !== 'false';

  var data = { siteName: '剪辑台', benchLabel: 'UNIT A · 16MM', filmStock: 'KODAK 5219 · 24FPS', posts: [], counts: {} };
  try {
    var raw = document.getElementById('crBenchData');
    if (raw) data = JSON.parse(raw.textContent || '{}');
  } catch (e) {}

  var fallbackPosts = [
    { title: '暗房微光与第一卷 16mm', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-12-28', frame: '01A' },
    { title: '黄昏港口的逆光曝光', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-12-21', frame: '02A' },
    { title: '剪辑台上的三秒留白', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-12-14', frame: '03A' },
    { title: '雨夜霓虹与色彩反差', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-12-06', frame: '04A' },
    { title: '雾中灯塔与声画错位', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-11-29', frame: '05A' },
    { title: '旧式放大镜下的颗粒', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-11-20', frame: '06A' },
    { title: '列车窗外的长镜头', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-11-11', frame: '07A' },
    { title: '屋顶天光与青橙色温', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-11-02', frame: '08A' },
    { title: '台灯书桌的静物调度', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-10-24', frame: '09A' },
    { title: '放映机光束里的尘埃', link: (document.documentElement.dataset.postList || "/post/"), date: '2026-10-16', frame: '10A' }
  ];

  var posts = (Array.isArray(data.posts) && data.posts.length > 0) ? data.posts : fallbackPosts;
  var loadedImages = {};

  posts.forEach(function (p, i) {
    if (p.feature) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        loadedImages[i] = img;
        requestDraw();
      };
      img.src = p.feature;
    }
  });

  var w = window.innerWidth;
  var h = window.innerHeight;
  var dpr = Math.min(2, window.devicePixelRatio || 1);

  var pointer = { x: w * 0.56, y: h * 0.48, active: false };
  var loupePos = { x: w * 0.72, y: h * 0.76 };
  var hoveredFrame = -1;
  var hoveredObject = null;
  var rafId = null;

  var frameHitBoxes = [];
  var objectDefs = {};

  // Deterministic pseudo-random generator
  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isPortrait() {
    return w < 640 || h > w * 1.1;
  }

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function roundRectPath(c, x, y, rw, rh, r) {
    var rad = Math.min(r, rw / 2, rh / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + rw, y, x + rw, y + rh, rad);
    c.arcTo(x + rw, y + rh, x, y + rh, rad);
    c.arcTo(x, y + rh, x, y, rad);
    c.arcTo(x, y, x + rw, y, rad);
    c.closePath();
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    computeObjectLayout();
    syncHitLayer();
    requestDraw();
  }

  function computeObjectLayout() {
    var portrait = isPortrait();
    var rail = portrait ? 14 : Math.max(28, Math.min(44, w * 0.032));
    if (portrait) {
      var innerW = w - rail * 2;
      var padX = rail + 14;
      var halfW = Math.floor((innerW - 42) / 2);
      objectDefs = {
        tags: { x: padX, y: rail + 22, w: Math.min(206, innerW - 108), h: 50, route: '/tags/', code: 'GEL', title: '色片色卡', meta: '透光标签' },
        archives: { x: w - rail - 92, y: rail + 10, w: 78, h: 78, route: '/archives/', code: 'ARCH', title: '片盒归档', meta: '按年份封存' },
        categories: { x: padX, y: Math.round(h * 0.61), w: innerW - 28, h: 46, route: '/categories/', code: 'REEL', title: '分卷隔板', meta: 'A卷/B卷/剪余/样片' },
        memos: { x: padX, y: Math.round(h * 0.69), w: halfW, h: 76, route: '/memos/', code: 'SLATE', title: '蜡笔场记', meta: '即时碎念' },
        guestbook: { x: padX + halfW + 14, y: Math.round(h * 0.69), w: halfW, h: 76, route: '/guestbook/', code: 'SYNC', title: '声画同步单', meta: '留言日志' },
        about: { x: padX, y: Math.round(h * 0.805), w: Math.max(82, Math.round(halfW * 0.56)), h: 80, route: '/about/', code: 'UNIT', title: '导演拍板', meta: '关于站点' },
        links: { x: w - padX - Math.max(132, halfW), y: Math.round(h * 0.81), w: Math.max(132, halfW), h: 72, route: '/links/', code: 'LAB', title: '片盒交换', meta: '同行友链' }
      };
    } else {
      objectDefs = {
        archives: { x: w - rail - 152, y: rail + 18, w: 128, h: 128, route: '/archives/', code: 'ARCH', title: '片盒归档', meta: '按年份封存' },
        guestbook: { x: w - rail - 168, y: rail + 168, w: 142, h: 108, route: '/guestbook/', code: 'SYNC', title: '声画同步单', meta: '留言日志' },
        links: { x: w - rail - 164, y: h - rail - 104, w: 138, h: 78, route: '/links/', code: 'LAB', title: '片盒交换', meta: '同行友链' },
        tags: { x: w * 0.24, y: rail + 10, w: 230, h: 52, route: '/tags/', code: 'GEL', title: '色片色卡', meta: '透光标签' },
        categories: { x: rail + 10, y: h * 0.28, w: 54, h: 204, route: '/categories/', code: 'REEL', title: '分卷隔板', meta: 'A卷/B卷/剪余/样片' },
        memos: { x: rail + 88, y: h - rail - 118, w: 146, h: 86, route: '/memos/', code: 'SLATE', title: '蜡笔场记', meta: '即时碎念' },
        about: { x: rail + 10, y: h - rail - 122, w: 64, h: 92, route: '/about/', code: 'UNIT', title: '导演拍板', meta: '关于站点' }
      };
    }
  }

  function syncHitLayer() {
    var keys = Object.keys(objectDefs);
    keys.forEach(function (k) {
      var el = document.querySelector('[data-bench-object="' + k + '"]');
      if (!el) return;
      var d = objectDefs[k];
      el.style.left = d.x + 'px';
      el.style.top = d.y + 'px';
      el.style.width = d.w + 'px';
      el.style.height = d.h + 'px';
    });
  }

  // Draw brushed matte-slate aluminum frame rail
  function drawFrameRails(dark) {
    var rail = isPortrait() ? 14 : Math.max(28, Math.min(44, w * 0.032));
    var grad = ctx.createLinearGradient(0, 0, w, h);
    if (dark) {
      grad.addColorStop(0, '#1e2126');
      grad.addColorStop(0.5, '#15171b');
      grad.addColorStop(1, '#101215');
    } else {
      grad.addColorStop(0, '#32373f');
      grad.addColorStop(0.45, '#252930');
      grad.addColorStop(1, '#1c1f24');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal brushed-aluminum grain
    ctx.save();
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    var rng = mulberry32(42);
    for (var i = 0; i < 110; i++) {
      var y = rng() * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Recessed chamfer bevel around acrylic glass
    var gx = rail, gy = rail, gw = w - rail * 2, gh = h - rail * 2;
    roundRectPath(ctx, gx - 3, gy - 3, gw + 6, gh + 6, 12);
    ctx.fillStyle = dark ? '#0b0c0e' : '#14171b';
    ctx.fill();

    // Corner hex screws
    var screws = [
      [rail * 0.5, rail * 0.5],
      [w - rail * 0.5, rail * 0.5],
      [rail * 0.5, h - rail * 0.5],
      [w - rail * 0.5, h - rail * 0.5]
    ];
    screws.forEach(function (pt) {
      var sg = ctx.createRadialGradient(pt[0] - 2, pt[1] - 2, 1, pt[0], pt[1], 7);
      sg.addColorStop(0, '#9ba2ab');
      sg.addColorStop(0.6, '#4c525c');
      sg.addColorStop(1, '#1d2026');
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 6, 0, Math.PI * 2);
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pt[0] - 3, pt[1]);
      ctx.lineTo(pt[0] + 3, pt[1]);
      ctx.stroke();
    });

    return { gx: gx, gy: gy, gw: gw, gh: gh, rail: rail };
  }

  // Draw backlit frosted-acrylic viewing light-table
  function drawLightGlass(box, dark) {
    ctx.save();
    roundRectPath(ctx, box.gx, box.gy, box.gw, box.gh, 9);
    ctx.clip();

    var bg = ctx.createRadialGradient(
      box.gx + box.gw * 0.46, box.gy + box.gh * 0.45, box.gw * 0.04,
      box.gx + box.gw * 0.5, box.gy + box.gh * 0.5, Math.max(box.gw, box.gh) * 0.68
    );
    if (dark) {
      bg.addColorStop(0, '#3a2d20');
      bg.addColorStop(0.55, '#221a13');
      bg.addColorStop(1, '#110e0b');
    } else {
      bg.addColorStop(0, '#fff9ea');
      bg.addColorStop(0.52, '#f6ebd2');
      bg.addColorStop(1, '#e0d0ad');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(box.gx, box.gy, box.gw, box.gh);

    // Subtle pointer backlight sweep
    if (pointer.active) {
      var glow = ctx.createRadialGradient(pointer.x, pointer.y, 12, pointer.x, pointer.y, 260);
      glow.addColorStop(0, dark ? 'rgba(235, 168, 72, 0.22)' : 'rgba(255, 248, 224, 0.55)');
      glow.addColorStop(1, 'rgba(255, 248, 224, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(box.gx, box.gy, box.gw, box.gh);
    }

    // Etched millimeter light-table grid
    ctx.strokeStyle = dark ? 'rgba(232, 184, 110, 0.065)' : 'rgba(98, 76, 44, 0.08)';
    ctx.lineWidth = 1;
    var step = 38;
    for (var x = box.gx; x < box.gx + box.gw; x += step) {
      ctx.beginPath();
      ctx.moveTo(Math.floor(x) + 0.5, box.gy);
      ctx.lineTo(Math.floor(x) + 0.5, box.gy + box.gh);
      ctx.stroke();
    }
    for (var y = box.gy; y < box.gy + box.gh; y += step) {
      ctx.beginPath();
      ctx.moveTo(box.gx, Math.floor(y) + 0.5);
      ctx.lineTo(box.gx + box.gw, Math.floor(y) + 0.5);
      ctx.stroke();
    }

    // Subtle center optical crosshair
    var cx = box.gx + box.gw * 0.5;
    var cy = box.gy + box.gh * 0.5;
    ctx.strokeStyle = dark ? 'rgba(232, 184, 110, 0.14)' : 'rgba(98, 76, 44, 0.16)';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy);
    ctx.lineTo(cx + 18, cy);
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx, cy + 18);
    ctx.stroke();

    // Micro frosted dust & hairline scratches
    var rng = mulberry32(2026);
    ctx.fillStyle = dark ? 'rgba(255, 220, 165, 0.05)' : 'rgba(90, 70, 42, 0.06)';
    for (var d = 0; d < 140; d++) {
      ctx.fillRect(box.gx + rng() * box.gw, box.gy + rng() * box.gh, 1.3, 1.3);
    }

    // Soft recessed edge shadow from aluminum rail
    var edgeShadow = ctx.createLinearGradient(0, box.gy, 0, box.gy + 26);
    edgeShadow.addColorStop(0, 'rgba(0,0,0,0.22)');
    edgeShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = edgeShadow;
    ctx.fillRect(box.gx, box.gy, box.gw, 26);

    ctx.restore();
  }

  // Paint evocative procedural cinema frame inside celluloid gate
  function paintCinemaFrame(c, x, y, fw, fh, idx, dark) {
    c.save();
    roundRectPath(c, x, y, fw, fh, 2);
    c.clip();

    if (loadedImages[idx]) {
      var img = loadedImages[idx];
      var s = Math.max(fw / img.width, fh / img.height);
      var dw = img.width * s, dh = img.height * s;
      c.drawImage(img, x + (fw - dw) / 2, y + (fh - dh) / 2, dw, dh);
      // Warm backlight film tone wash
      c.fillStyle = dark ? 'rgba(255, 198, 120, 0.08)' : 'rgba(255, 224, 168, 0.1)';
      c.fillRect(x, y, fw, fh);
    } else {
      var themes = [
        ['#1e2730', '#4f6d7a', '#e6a856'],
        ['#2c1b18', '#9e4731', '#f0be7a'],
        ['#1b2421', '#47685c', '#d8c9a1'],
        ['#211d2b', '#604b73', '#e0a27e'],
        ['#2c2419', '#8a6234', '#f2cf8c'],
        ['#19232c', '#3c5b75', '#d9985a']
      ];
      var pal = themes[idx % themes.length];
      var g = c.createLinearGradient(x, y, x + fw * 0.25, y + fh);
      g.addColorStop(0, pal[0]);
      g.addColorStop(0.55, pal[1]);
      g.addColorStop(1, pal[2]);
      c.fillStyle = g;
      c.fillRect(x, y, fw, fh);

      // Cinematic silhouette & sun/lamp bloom
      var sx = x + fw * (0.28 + ((idx * 37) % 45) / 100);
      var sy = y + fh * (0.34 + ((idx * 19) % 28) / 100);
      var sun = c.createRadialGradient(sx, sy, 2, sx, sy, fh * 0.55);
      sun.addColorStop(0, 'rgba(255, 236, 192, 0.85)');
      sun.addColorStop(0.35, 'rgba(232, 164, 74, 0.35)');
      sun.addColorStop(1, 'rgba(232, 164, 74, 0)');
      c.fillStyle = sun;
      c.fillRect(x, y, fw, fh);

      // Distant horizon / roofline silhouette
      c.fillStyle = 'rgba(14, 13, 12, 0.55)';
      var horizonY = y + fh * (0.64 + (idx % 3) * 0.05);
      c.fillRect(x, horizonY, fw, fh - (horizonY - y));
      c.beginPath();
      c.moveTo(x, horizonY);
      for (var k = 0; k <= 5; k++) {
        var hx = x + (fw / 5) * k;
        var hh = ((idx + k * 7) % 4) * 5;
        c.lineTo(hx, horizonY - hh);
      }
      c.lineTo(x + fw, horizonY);
      c.closePath();
      c.fill();
    }

    // Fine emulsion grain speckles
    var rng = mulberry32(900 + idx * 17);
    c.fillStyle = 'rgba(255, 240, 210, 0.08)';
    for (var gIdx = 0; gIdx < 36; gIdx++) {
      c.fillRect(x + rng() * fw, y + rng() * fh, 1.2, 1.2);
    }

    // Frame vignette
    var vig = c.createRadialGradient(x + fw / 2, y + fh / 2, fw * 0.2, x + fw / 2, y + fh / 2, fw * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    c.fillStyle = vig;
    c.fillRect(x, y, fw, fh);

    c.restore();
  }

  // Draw one angled celluloid film strip with accurate sprocket perforations
  function drawFilmStrip(strip, dark) {
    var count = strip.indices.length;
    var fw = strip.fw;
    var fh = strip.fh;
    var gap = 10;
    var padX = 24;
    var perfH = 25;
    var totalW = padX * 2 + count * fw + (count - 1) * gap;
    var totalH = fh + perfH * 2;

    ctx.save();
    ctx.translate(strip.cx, strip.cy);
    ctx.rotate(strip.angle);

    // Soft cast shadow on backlit acrylic glass
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.68)' : 'rgba(30,22,10,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 9;
    roundRectPath(ctx, -totalW / 2, -totalH / 2, totalW, totalH, 4);
    ctx.fillStyle = dark ? '#0b0c0e' : '#131518';
    ctx.fill();
    ctx.restore();

    // Acetate sheen outline
    roundRectPath(ctx, -totalW / 2, -totalH / 2, totalW, totalH, 4);
    ctx.strokeStyle = 'rgba(255, 232, 190, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Punched sprocket holes revealing bright frosted light-table underneath
    var holeW = 11, holeH = 11, holeStep = 22;
    ctx.fillStyle = dark ? '#32261b' : '#f4e8cc';
    for (var hx = -totalW / 2 + 12; hx < totalW / 2 - 14; hx += holeStep) {
      roundRectPath(ctx, hx, -totalH / 2 + 5.5, holeW, holeH, 2.5);
      ctx.fill();
      roundRectPath(ctx, hx, totalH / 2 - 16.5, holeW, holeH, 2.5);
      ctx.fill();
    }

    // Subtle amber edge-code lettering
    ctx.font = '600 8.5px "JetBrains Mono", Menlo, monospace';
    ctx.fillStyle = 'rgba(232, 174, 88, 0.72)';
    ctx.textBaseline = 'middle';
    ctx.fillText(data.filmStock || 'KODAK 5219 · 24FPS', -totalW / 2 + 24, -totalH / 2 + 19.5);

    // Individual frames & hit-box tracking
    for (var i = 0; i < count; i++) {
      var pIdx = strip.indices[i];
      var fx = -totalW / 2 + padX + i * (fw + gap);
      var fy = -fh / 2;

      var isHovered = (hoveredFrame === pIdx);
      if (isHovered) {
        ctx.save();
        ctx.shadowColor = 'rgba(232, 152, 42, 0.85)';
        ctx.shadowBlur = 22;
        roundRectPath(ctx, fx - 2, fy - 2, fw + 4, fh + 4, 3);
        ctx.fillStyle = 'rgba(232, 168, 72, 0.45)';
        ctx.fill();
        ctx.restore();
      }

      paintCinemaFrame(ctx, fx, fy, fw, fh, pIdx, dark);

      // Frame number below gate
      var p = posts[pIdx];
      var code = (p && p.frame) ? p.frame : ((pIdx + 1 < 10 ? '0' : '') + (pIdx + 1) + 'A');
      ctx.font = '600 8px "JetBrains Mono", Menlo, monospace';
      ctx.fillStyle = isHovered ? '#ffd48a' : 'rgba(232, 174, 88, 0.62)';
      ctx.fillText('▸ ' + code, fx + 2, totalH / 2 - 21);

      // Subtle red grease-pencil crop mark on hovered or featured frame
      if (isHovered || (strip.markIndex === i)) {
        ctx.strokeStyle = isHovered ? '#e8493a' : 'rgba(209, 59, 46, 0.72)';
        ctx.lineWidth = isHovered ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(fx - 4, fy + 10);
        ctx.lineTo(fx - 4, fy - 4);
        ctx.lineTo(fx + 10, fy - 4);
        ctx.moveTo(fx + fw - 10, fy + fh + 4);
        ctx.lineTo(fx + fw + 4, fy + fh + 4);
        ctx.lineTo(fx + fw + 4, fy + fh - 10);
        ctx.stroke();
      }

      // Store screen-space bounding center & half-sizes for hit testing
      var cos = Math.cos(strip.angle);
      var sin = Math.sin(strip.angle);
      var lx = fx + fw / 2;
      var ly = fy + fh / 2;
      frameHitBoxes.push({
        postIndex: pIdx,
        post: p,
        cx: strip.cx + lx * cos - ly * sin,
        cy: strip.cy + lx * sin + ly * cos,
        angle: strip.angle,
        hw: fw / 2,
        hh: fh / 2
      });
    }

    ctx.restore();
  }

  // Draw tactile bench objects around the light-table
  function drawBenchObjects(dark) {
    // 1. Stacked aluminum film reel canisters (Archives)
    var a = objectDefs.archives;
    var active = hoveredObject === 'archives';
    ctx.save();
    var r = a.w * 0.46;
    var acx = a.x + a.w / 2;
    var acy = a.y + a.h / 2;
    // Lower stacked can shadow offset
    ctx.beginPath();
    ctx.arc(acx + 5, acy + 8, r, 0, Math.PI * 2);
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.62)' : 'rgba(25,20,14,0.28)';
    ctx.fill();
    // Upper turned-aluminum lid
    var ag = ctx.createLinearGradient(acx - r, acy - r, acx + r, acy + r);
    ag.addColorStop(0, '#cfd4da');
    ag.addColorStop(0.45, '#8c939b');
    ag.addColorStop(0.68, '#dde0e4');
    ag.addColorStop(1, '#6f757d');
    ctx.beginPath();
    ctx.arc(acx, acy, r, 0, Math.PI * 2);
    ctx.fillStyle = ag;
    ctx.fill();
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.strokeStyle = active ? '#e05242' : '#4a4f56';
    ctx.stroke();
    // Concentric embossed rings
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(acx, acy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    // Paper label disc
    ctx.beginPath();
    ctx.arc(acx, acy, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = '#f6ecd7';
    ctx.fill();
    ctx.strokeStyle = '#736857';
    ctx.stroke();
    ctx.fillStyle = '#1f1c17';
    ctx.font = '700 10px "JetBrains Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ARCH', acx, acy - 4);
    ctx.fillStyle = '#c93a2b';
    ctx.font = '600 9px "Noto Sans SC", sans-serif';
    ctx.font = (isPortrait() ? '600 8px' : '600 9px') + ' "Noto Sans SC", sans-serif';
    ctx.fillText('归档片盒', acx, acy + (isPortrait() ? 8 : 10));
    ctx.restore();

    // 2. Open editing log / sound-sync sheet (Guestbook)
    var g = objectDefs.guestbook;
    active = hoveredObject === 'guestbook';
    ctx.save();
    ctx.translate(g.x + g.w / 2, g.y + g.h / 2);
    ctx.rotate(0.055);
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    roundRectPath(ctx, -g.w / 2, -g.h / 2, g.w, g.h, 3);
    ctx.fillStyle = '#f8f0dd';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = active ? 2.2 : 1;
    ctx.strokeStyle = active ? '#c93a2b' : 'rgba(62,52,36,0.35)';
    ctx.stroke();
    // Ruled cyan sync lines
    ctx.strokeStyle = 'rgba(68,118,152,0.32)';
    ctx.lineWidth = 1;
    for (var ly = -g.h / 2 + 26; ly < g.h / 2 - 10; ly += 14) {
      ctx.beginPath();
      ctx.moveTo(-g.w / 2 + 10, ly);
      ctx.lineTo(g.w / 2 - 10, ly);
      ctx.stroke();
    }
    ctx.fillStyle = '#c93a2b';
    ctx.font = '700 9px "JetBrains Mono", Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SOUND SYNC LOG', -g.w / 2 + 10, -g.h / 2 + 16);
    ctx.fillStyle = '#3b342b';
    ctx.font = '600 10px "Noto Sans SC", sans-serif';
    ctx.fillText('声画同步 · 留言', -g.w / 2 + 10, g.h / 2 - 12);
    ctx.restore();

    // 3. Film-exchange tin label (Links)
    var l = objectDefs.links;
    active = hoveredObject === 'links';
    ctx.save();
    ctx.translate(l.x + l.w / 2, l.y + l.h / 2);
    ctx.rotate(-0.04);
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    roundRectPath(ctx, -l.w / 2, -l.h / 2, l.w, l.h, 3);
    ctx.fillStyle = '#efe3c6';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.strokeStyle = active ? '#c93a2b' : '#6e624d';
    ctx.stroke();
    ctx.strokeStyle = '#c93a2b';
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-l.w / 2 + 6, -l.h / 2 + 6, l.w - 12, l.h - 12);
    ctx.setLineDash([]);
    ctx.fillStyle = '#c93a2b';
    ctx.font = '700 9px "JetBrains Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXCHANGE LAB', 0, -6);
    ctx.fillStyle = '#1f1c17';
    ctx.font = '600 11px "Noto Sans SC", sans-serif';
    ctx.fillText('片盒交换 · 友链', 0, 14);
    ctx.restore();

    // 4. Translucent color-gel swatches (Tags)
    var t = objectDefs.tags;
    active = hoveredObject === 'tags';
    var gelColors = [
      'rgba(224, 142, 44, 0.72)',
      'rgba(58, 128, 174, 0.70)',
      'rgba(201, 58, 43, 0.68)',
      'rgba(74, 148, 114, 0.70)'
    ];
    ctx.save();
    var gelStep = isPortrait() ? 46 : 54;
    var gelW = isPortrait() ? 38 : 44;
    var gelH = isPortrait() ? 36 : 40;
    for (var gi = 0; gi < 4; gi++) {
      var gx = t.x + gi * gelStep;
      var gy = t.y + (gi % 2) * 3;
      ctx.save();
      ctx.translate(gx + gelW / 2, gy + gelH / 2 + 2);
      ctx.rotate((gi - 1.5) * 0.04);
      roundRectPath(ctx, -gelW / 2, -gelH / 2, gelW, gelH, 3);
      ctx.fillStyle = gelColors[gi];
      ctx.fill();
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeStyle = active ? '#f6eedb' : 'rgba(255,255,255,0.45)';
      ctx.stroke();
      // punched hole
      ctx.beginPath();
      ctx.arc(13, -11, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#221a13' : '#f4e8cc';
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 5. Metal editing rack dividers (Categories: A卷 / B卷 / 剪余 / 样片)
    var cat = objectDefs.categories;
    active = hoveredObject === 'categories';
    var catLabels = ['A卷', 'B卷', '剪余', '样片'];
    ctx.save();
    if (isPortrait()) {
      var gapC = 8;
      var twC = (cat.w - gapC * 3) / 4;
      catLabels.forEach(function (lbl, ci) {
        var cxC = cat.x + ci * (twC + gapC);
        roundRectPath(ctx, cxC, cat.y, twC, cat.h, 5);
        ctx.fillStyle = active ? '#3c424b' : '#2a2f36';
        ctx.fill();
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.strokeStyle = active ? '#e69d3b' : '#525862';
        ctx.stroke();
        ctx.fillStyle = ci === 0 ? '#e8a24a' : '#e8e0ce';
        ctx.font = '700 12px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, cxC + twC / 2, cat.y + cat.h / 2);
      });
    } else {
      catLabels.forEach(function (lbl, ci) {
        var cy = cat.y + ci * 50;
        roundRectPath(ctx, cat.x, cy, 46, 40, 4);
        ctx.fillStyle = active ? '#3c424b' : '#2a2f36';
        ctx.fill();
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.strokeStyle = active ? '#e69d3b' : '#525862';
        ctx.stroke();
        ctx.fillStyle = ci === 0 ? '#e8a24a' : '#e8e0ce';
        ctx.font = '700 11px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, cat.x + 23, cy + 20);
      });
    }
    ctx.restore();

    // 6. Grease-pencil slate tags (Memos)
    var m = objectDefs.memos;
    active = hoveredObject === 'memos';
    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    ctx.rotate(-0.07);
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    roundRectPath(ctx, -m.w / 2, -m.h / 2, m.w, m.h, 2);
    ctx.fillStyle = '#fbf6ea';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = active ? 2.2 : 1;
    ctx.strokeStyle = active ? '#c93a2b' : 'rgba(55,46,34,0.32)';
    ctx.stroke();
    // Drafting tape
    ctx.fillStyle = 'rgba(232, 212, 166, 0.78)';
    ctx.fillRect(-26, -m.h / 2 - 7, 52, 14);
    ctx.fillStyle = '#c93a2b';
    ctx.font = '700 9.5px "JetBrains Mono", Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SLATE · NOTE', -m.w / 2 + 12, -10);
    ctx.fillStyle = '#2a241d';
    ctx.font = '600 11px "Noto Sans SC", sans-serif';
    ctx.fillText('蜡笔场记 · 随记', -m.w / 2 + 12, 14);
    ctx.restore();

    // 7. Engraved director's clapboard corner plate (About)
    var ab = objectDefs.about;
    active = hoveredObject === 'about';
    ctx.save();
    roundRectPath(ctx, ab.x, ab.y, ab.w, ab.h, 4);
    ctx.fillStyle = '#1b1d21';
    ctx.fill();
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.strokeStyle = active ? '#e69d3b' : '#4f5560';
    ctx.stroke();
    // Diagonal clapper stripes at top
    ctx.save();
    roundRectPath(ctx, ab.x, ab.y, ab.w, 18, 4);
    ctx.clip();
    ctx.fillStyle = '#f2ead7';
    for (var s = -12; s < ab.w + 18; s += 16) {
      ctx.beginPath();
      ctx.moveTo(ab.x + s, ab.y + 18);
      ctx.lineTo(ab.x + s + 8, ab.y);
      ctx.lineTo(ab.x + s + 16, ab.y);
      ctx.lineTo(ab.x + s + 8, ab.y + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#eab361';
    ctx.font = '700 8.5px "JetBrains Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('UNIT A', ab.x + ab.w / 2, ab.y + 42);
    ctx.fillStyle = '#f2ead7';
    ctx.font = '600 11px "Noto Sans SC", sans-serif';
    ctx.fillText('关于', ab.x + ab.w / 2, ab.y + 66);
    ctx.restore();
  }

  // Draw machined brass optical loupe magnifier
  function drawBrassLoupe() {
    var x = loupePos.x;
    var y = loupePos.y;
    var outerR = isPortrait() ? 31 : 46;
    var innerR = isPortrait() ? 21 : 32;

    ctx.save();
    // Cast shadow
    ctx.beginPath();
    ctx.arc(x + 8, y + 12, outerR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.fill();

    // Knurled brass outer ring
    var brass = ctx.createLinearGradient(x - outerR, y - outerR, x + outerR, y + outerR);
    brass.addColorStop(0, '#e3be75');
    brass.addColorStop(0.32, '#9e7430');
    brass.addColorStop(0.65, '#f0d28c');
    brass.addColorStop(1, '#5e4318');
    ctx.beginPath();
    ctx.arc(x, y, outerR, 0, Math.PI * 2);
    ctx.fillStyle = brass;
    ctx.fill();

    // Black anodized collar
    ctx.beginPath();
    ctx.arc(x, y, outerR - 6, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1d20';
    ctx.fill();

    // Optical glass interior sheen
    var lens = ctx.createRadialGradient(x - 10, y - 10, 4, x, y, innerR);
    lens.addColorStop(0, 'rgba(255, 252, 240, 0.28)');
    lens.addColorStop(0.6, 'rgba(255, 232, 185, 0.08)');
    lens.addColorStop(1, 'rgba(180, 220, 245, 0.16)');
    ctx.beginPath();
    ctx.arc(x, y, innerR, 0, Math.PI * 2);
    ctx.fillStyle = lens;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 242, 210, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Subtle specular arc
    ctx.beginPath();
    ctx.arc(x, y, innerR - 6, -Math.PI * 0.85, -Math.PI * 0.32);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    rafId = null;
    var dark = isDark();
    frameHitBoxes = [];

    // Smoothly ease loupe toward pointer when active
    if (enableLoupe && pointer.active && !isPortrait()) {
      loupePos.x += (pointer.x - loupePos.x) * 0.12;
      loupePos.y += (pointer.y - loupePos.y) * 0.12;
      if (Math.hypot(pointer.x - loupePos.x, pointer.y - loupePos.y) > 0.6) {
        requestDraw();
      }
    }

    var box = drawFrameRails(dark);
    drawLightGlass(box, dark);

    if (isPortrait()) {
      var pfw = Math.max(82, Math.min(96, Math.floor((w - 110) / 3)));
      var pfh = Math.round(pfw * 0.68);
      var ps1 = { cx: w * 0.5, cy: h * 0.205, angle: -0.028, fw: pfw, fh: pfh, indices: [0, 1, 2].filter(function (i) { return i < posts.length; }), markIndex: 1 };
      var ps2 = { cx: w * 0.5, cy: h * 0.365, angle: 0.024, fw: pfw, fh: pfh, indices: [3, 4, 5].filter(function (i) { return i < posts.length; }), markIndex: 0 };
      var ps3 = { cx: w * 0.39, cy: h * 0.52, angle: -0.018, fw: pfw, fh: pfh, indices: [6, 7].filter(function (i) { return i < posts.length; }), markIndex: 1 };
      if (ps1.indices.length) drawFilmStrip(ps1, dark);
      if (ps2.indices.length) drawFilmStrip(ps2, dark);
      if (ps3.indices.length) drawFilmStrip(ps3, dark);
      drawBenchObjects(dark);
      loupePos.x = w - 68;
      loupePos.y = h * 0.515;
      drawBrassLoupe();
    } else {
      // Three organic overlapping 16mm/35mm film strips
      var fw = Math.max(106, Math.min(158, w * 0.115));
      var fh = Math.round(fw * 0.67);
      var strip1 = { cx: w * 0.45, cy: h * 0.29, angle: -0.055, fw: fw, fh: fh, indices: [0, 1, 2, 3].filter(function (i) { return i < posts.length; }), markIndex: 1 };
      var strip2 = { cx: w * 0.47, cy: h * 0.54, angle: 0.032, fw: fw, fh: fh, indices: [4, 5, 6, 7].filter(function (i) { return i < posts.length; }), markIndex: 2 };
      var strip3 = { cx: w * 0.50, cy: h * 0.78, angle: -0.025, fw: fw, fh: fh, indices: [8, 9].filter(function (i) { return i < posts.length; }), markIndex: 0 };

      if (strip1.indices.length) drawFilmStrip(strip1, dark);
      if (strip2.indices.length) drawFilmStrip(strip2, dark);
      if (strip3.indices.length) drawFilmStrip(strip3, dark);

      drawBenchObjects(dark);
      drawBrassLoupe();
    }
  }

  function requestDraw() {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(draw);
    }
  }

  function hitTestFrame(px, py) {
    for (var i = frameHitBoxes.length - 1; i >= 0; i--) {
      var hb = frameHitBoxes[i];
      var dx = px - hb.cx;
      var dy = py - hb.cy;
      var cos = Math.cos(-hb.angle);
      var sin = Math.sin(-hb.angle);
      var lx = dx * cos - dy * sin;
      var ly = dx * sin + dy * cos;
      if (Math.abs(lx) <= hb.hw && Math.abs(ly) <= hb.hh) {
        return hb;
      }
    }
    return null;
  }

  function showPill(code, title, date, x, y) {
    if (!pill) return;
    pillCode.textContent = code || '';
    pillTitle.textContent = title || '';
    pillDate.textContent = date || '';
    pill.style.left = Math.max(120, Math.min(w - 120, x)) + 'px';
    pill.style.top = Math.max(54, y) + 'px';
    pill.hidden = false;
  }

  function hidePill() {
    if (pill) pill.hidden = true;
  }

  canvas.addEventListener('pointermove', function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;

    var hit = hitTestFrame(e.clientX, e.clientY);
    if (hit && hit.post) {
      hoveredFrame = hit.postIndex;
      hoveredObject = null;
      canvas.style.cursor = 'pointer';
      showPill(hit.post.frame || 'FRAME', hit.post.title, hit.post.date, hit.cx, hit.cy - hit.hh);
    } else {
      hoveredFrame = -1;
      canvas.style.cursor = 'default';
      if (!hoveredObject) hidePill();
    }
    requestDraw();
  });

  canvas.addEventListener('pointerleave', function () {
    pointer.active = false;
    hoveredFrame = -1;
    hidePill();
    requestDraw();
  });

  canvas.addEventListener('click', function (e) {
    var hit = hitTestFrame(e.clientX, e.clientY);
    if (hit && hit.post && hit.post.link) {
      window.location.href = hit.post.link;
    }
  });

  document.querySelectorAll('[data-bench-object]').forEach(function (el) {
    var key = el.getAttribute('data-bench-object');
    el.addEventListener('pointerenter', function () {
      hoveredObject = key;
      hoveredFrame = -1;
      var d = objectDefs[key];
      if (d) showPill(d.code, d.title, d.meta, d.x + d.w / 2, d.y);
      requestDraw();
    });
    el.addEventListener('pointerleave', function () {
      hoveredObject = null;
      hidePill();
      requestDraw();
    });
  });

  window.addEventListener('resize', resize);
  window.addEventListener('cutroom:theme-change', requestDraw);
  resize();
})();
