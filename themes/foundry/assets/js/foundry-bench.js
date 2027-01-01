/* ==========================================================================
   Foundry · 泥塑台 — Procedural Canvas 2D PBR-Style Studio Bench Engine
   Zero external libraries · High-DPR · Light & Kiln-Night modes · Mobile 390×844
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("foundry-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var pill = document.getElementById("foundry-pill");
  var pillCode = document.getElementById("foundry-pill-code");
  var pillTitle = document.getElementById("foundry-pill-title");

  var dataEl = document.getElementById("foundry-data");
  var SITE = { posts: [], archives: [], tags: [], categories: [], links: [], memosCount: 0, stampText: "泥塑", blogName: "泥塑台" };
  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || "{}");
      if (parsed && typeof parsed === "object") {
        SITE = Object.assign(SITE, parsed);
      }
    } catch (e) {}
  }

  var GLAZE_PRESETS = [
    { name: "青釉", prefix: "C", base: "#7e998b", hi: "#a8bfb3", lo: "#51695c", type: "celadon" },
    { name: "铁红", prefix: "Fe", base: "#aa5c41", hi: "#cc8366", lo: "#733722", type: "terracotta" },
    { name: "草木灰", prefix: "A", base: "#d6cfc0", hi: "#ece7dc", lo: "#a79f8e", type: "ash" },
    { name: "素坯", prefix: "U", base: "#8b725e", hi: "#b29a84", lo: "#564435", type: "umber" }
  ];

  var width = 0;
  var height = 0;
  var dpr = 1;
  var isMobile = false;
  var hitTargets = [];
  var hoveredId = null;
  var hoverAlpha = {};
  var bgCanvas = document.createElement("canvas");
  var bgCtx = bgCanvas.getContext("2d");
  var rafId = 0;
  var glintPhase = 0;
  var lastDark = null;

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  // Deterministic PRNG for organic plaster grain, flecks & crackles
  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundedRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function renderStaticBackdrop() {
    bgCanvas.width = Math.max(1, Math.round(width * dpr));
    bgCanvas.height = Math.max(1, Math.round(height * dpr));
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var dark = isDark();
    var rand = mulberry32(15030);

    // 1. Chalky studio plaster bat base
    var baseGrad = bgCtx.createLinearGradient(0, 0, width, height);
    if (dark) {
      baseGrad.addColorStop(0, "#24201c");
      baseGrad.addColorStop(0.55, "#1e1a17");
      baseGrad.addColorStop(1, "#161310");
    } else {
      baseGrad.addColorStop(0, "#f1ece3");
      baseGrad.addColorStop(0.52, "#e8e0d2");
      baseGrad.addColorStop(1, "#dbd1c0");
    }
    bgCtx.fillStyle = baseGrad;
    bgCtx.fillRect(0, 0, width, height);

    // 2. Soft north-window daylight falloff
    var winGrad = bgCtx.createRadialGradient(
      width * 0.14, height * 0.08, 10,
      width * 0.25, height * 0.25, Math.max(width, height) * 0.9
    );
    if (dark) {
      winGrad.addColorStop(0, "rgba(195, 118, 86, 0.11)");
      winGrad.addColorStop(0.45, "rgba(138, 168, 153, 0.04)");
      winGrad.addColorStop(1, "rgba(0, 0, 0, 0.24)");
    } else {
      winGrad.addColorStop(0, "rgba(255, 252, 245, 0.62)");
      winGrad.addColorStop(0.5, "rgba(255, 250, 240, 0.12)");
      winGrad.addColorStop(1, "rgba(112, 92, 72, 0.12)");
    }
    bgCtx.fillStyle = winGrad;
    bgCtx.fillRect(0, 0, width, height);

    // 3. Subtle wooden workbench edge lip on top/right
    if (!isMobile) {
      var lipGrad = bgCtx.createLinearGradient(0, 0, 0, 12);
      lipGrad.addColorStop(0, dark ? "rgba(12, 9, 7, 0.55)" : "rgba(122, 98, 76, 0.22)");
      lipGrad.addColorStop(1, "rgba(0,0,0,0)");
      bgCtx.fillStyle = lipGrad;
      bgCtx.fillRect(0, 0, width, 12);
    }

    // 4. Chalky plaster micro-speckles & clay dust
    var speckCount = isMobile ? 950 : 2200;
    for (var i = 0; i < speckCount; i++) {
      var sx = rand() * width;
      var sy = rand() * height;
      var sr = 0.4 + rand() * 1.45;
      var lightTone = rand() > 0.48;
      if (dark) {
        bgCtx.fillStyle = lightTone
          ? "rgba(225, 212, 195, " + (0.015 + rand() * 0.04) + ")"
          : "rgba(12, 9, 7, " + (0.05 + rand() * 0.09) + ")";
      } else {
        bgCtx.fillStyle = lightTone
          ? "rgba(255, 253, 249, " + (0.14 + rand() * 0.22) + ")"
          : "rgba(118, 99, 80, " + (0.03 + rand() * 0.075) + ")";
      }
      bgCtx.beginPath();
      bgCtx.arc(sx, sy, sr, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 5. Dried pale clay-slip wipe arcs across plaster
    bgCtx.save();
    for (var a = 0; a < 5; a++) {
      bgCtx.strokeStyle = dark
        ? "rgba(210, 198, 182, " + (0.015 + a * 0.004) + ")"
        : "rgba(130, 114, 96, " + (0.035 + a * 0.006) + ")";
      bgCtx.lineWidth = 14 + a * 7;
      bgCtx.beginPath();
      bgCtx.arc(
        width * (0.38 + (rand() - 0.5) * 0.22),
        height * (0.5 + (rand() - 0.5) * 0.16),
        Math.min(width, height) * (0.36 + a * 0.08),
        rand() * Math.PI,
        rand() * Math.PI + 1.15
      );
      bgCtx.stroke();
    }
    bgCtx.restore();

    // 6. Dry raw-linen apron edge draped across bottom-left corner
    drawLinenApron(bgCtx, dark);

    // 7. Faint diagonal north-window light bars
    if (!dark && !isMobile) {
      bgCtx.save();
      bgCtx.globalAlpha = 0.09;
      bgCtx.fillStyle = "#fffdf7";
      bgCtx.beginPath();
      bgCtx.moveTo(0, 0);
      bgCtx.lineTo(width * 0.34, 0);
      bgCtx.lineTo(width * 0.12, height);
      bgCtx.lineTo(0, height * 0.85);
      bgCtx.closePath();
      bgCtx.fill();
      bgCtx.restore();
    }
  }

  function drawLinenApron(c, dark) {
    c.save();
    var aw = isMobile ? width * 0.58 : Math.min(340, width * 0.26);
    var ah = isMobile ? 104 : Math.min(188, height * 0.24);

    // Drop shadow onto plaster
    c.shadowColor = dark ? "rgba(0,0,0,0.52)" : "rgba(56,42,28,0.18)";
    c.shadowBlur = 18;
    c.shadowOffsetX = 6;
    c.shadowOffsetY = -2;

    c.beginPath();
    c.moveTo(-10, height + 10);
    c.lineTo(-10, height - ah);
    c.quadraticCurveTo(aw * 0.32, height - ah * 0.72, aw * 0.58, height - ah * 0.42);
    c.quadraticCurveTo(aw * 0.86, height - ah * 0.16, aw, height + 10);
    c.closePath();

    var lGrad = c.createLinearGradient(0, height - ah, aw, height);
    if (dark) {
      lGrad.addColorStop(0, "#3b322a");
      lGrad.addColorStop(0.55, "#2f2821");
      lGrad.addColorStop(1, "#251f1a");
    } else {
      lGrad.addColorStop(0, "#d7cebe");
      lGrad.addColorStop(0.58, "#c9beab");
      lGrad.addColorStop(1, "#b8ac98");
    }
    c.fillStyle = lGrad;
    c.fill();

    // Clip to apron shape for realistic woven linen thread crosshatch
    c.shadowColor = "transparent";
    c.clip();
    c.strokeStyle = dark ? "rgba(235,222,205,0.05)" : "rgba(88,72,56,0.08)";
    c.lineWidth = 1;
    var step = 6;
    for (var i = -height; i < aw + height; i += step) {
      c.beginPath();
      c.moveTo(i, height - ah - 20);
      c.lineTo(i - ah * 0.75, height + 20);
      c.stroke();

      c.beginPath();
      c.moveTo(i - 40, height - ah - 20);
      c.lineTo(i + ah * 0.85, height + 20);
      c.stroke();
    }

    // Fold highlight crease
    c.strokeStyle = dark ? "rgba(255,244,230,0.08)" : "rgba(255,252,245,0.42)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-4, height - ah * 0.78);
    c.quadraticCurveTo(aw * 0.4, height - ah * 0.46, aw * 0.72, height + 4);
    c.stroke();

    // Stitched hem along top folded edge
    c.setLineDash([5, 5]);
    c.strokeStyle = dark ? "rgba(200,112,81,0.38)" : "rgba(130,82,62,0.32)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-4, height - ah + 10);
    c.quadraticCurveTo(aw * 0.3, height - ah * 0.72 + 10, aw * 0.56, height - ah * 0.42 + 10);
    c.quadraticCurveTo(aw * 0.82, height - ah * 0.16 + 10, aw - 10, height + 4);
    c.stroke();
    c.setLineDash([]);

    c.restore();
  }

  function computeLayout() {
    hitTargets = [];
    var posts = Array.isArray(SITE.posts) ? SITE.posts : [];
    var years = Array.isArray(SITE.archives) ? SITE.archives : [];
    var latestYear = years.length > 0 && years[0].year ? String(years[0].year) : "2026";
    var links = Array.isArray(SITE.links) ? SITE.links : [];

    if (isMobile) {
      // Portrait 390×844 layout — centered throwing wheel, crisp tappable tiles (≥ 44px)
      var cx = width * 0.5;
      var cy = height * 0.27;
      var wheelR = Math.min(width * 0.25, 96);

      // Keep top-left & top-right open for breathing room
      // Upper flanking studio objects
      hitTargets.push({
        id: "archives",
        kind: "archives",
        x: Math.max(54, width * 0.16),
        y: Math.max(66, height * 0.11),
        r: 30,
        hitW: 62,
        hitH: 62,
        href: "/archives/",
        code: "归档",
        title: "素坯测温环架 · " + latestYear,
        years: years
      });

      hitTargets.push({
        id: "memos",
        kind: "memos",
        x: width - Math.max(58, width * 0.18),
        y: Math.max(68, height * 0.11),
        w: 62,
        h: 46,
        rot: 0.08,
        hitW: 68,
        hitH: 54,
        href: "/memos/",
        code: "随记",
        title: "泥浆便签卡" + (SITE.memosCount ? " (" + SITE.memosCount + ")" : "")
      });

      // Oxide swatch dots just below wheel
      var swY = cy + wheelR + 34;
      var swLabels = [
        { name: "青釉", color: "#7e998b", href: "/tags/", code: "标签" },
        { name: "铁红", color: "#aa5c41", href: "/tags/", code: "标签" },
        { name: "草木灰", color: "#d6cfc0", href: "/categories/", code: "分类" },
        { name: "素坯", color: "#9a826c", href: "/categories/", code: "分类" }
      ];
      var swGap = 44;
      var swStartX = cx - (swGap * 1.5);
      swLabels.forEach(function (sw, idx) {
        hitTargets.push({
          id: "oxide-" + idx,
          kind: "oxide",
          x: swStartX + idx * swGap,
          y: swY,
          r: 12,
          hitW: 44,
          hitH: 44,
          href: sw.href,
          code: sw.code,
          title: sw.name + " · 釉色分类",
          color: sw.color
        });
      });

      // Glazed test tiles (up to 6 on portrait mobile in neat 2-row × 3-col stoneware rack)
      var mobilePosts = posts.slice(0, 6);
      var cols = 3;
      var tileW = Math.min(92, (width - 68) / 3);
      var tileH = 74;
      var gapX = 14;
      var gapY = 16;
      var rackW = cols * tileW + (cols - 1) * gapX;
      var startX = (width - rackW) / 2;
      var startY = swY + 42;

      mobilePosts.forEach(function (post, idx) {
        var row = Math.floor(idx / cols);
        var col = idx % cols;
        var g = GLAZE_PRESETS[idx % GLAZE_PRESETS.length];
        var num = String(idx + 1).padStart(2, "0");
        hitTargets.push({
          id: "post-" + idx,
          kind: "tile",
          x: startX + col * (tileW + gapX) + tileW / 2,
          y: startY + row * (tileH + gapY) + tileH / 2,
          w: tileW,
          h: tileH,
          rot: (idx % 2 === 0 ? -0.025 : 0.025),
          hitW: Math.max(tileW, 48),
          hitH: Math.max(tileH, 48),
          href: post.link || (document.documentElement.dataset.postList || "/post/"),
          code: g.prefix + "-" + num,
          title: post.title || "釉面试片",
          glaze: g
        });
      });

      // Lower studio row: links medallions, about chop seal, kiln logbook
      var botY = Math.min(height - 96, startY + 2 * (tileH + gapY) + 52);
      hitTargets.push({
        id: "links",
        kind: "links",
        x: width * 0.2,
        y: botY,
        r: 22,
        hitW: 64,
        hitH: 52,
        href: "/links/",
        code: "友链",
        title: "邻舍陶坊印章 (" + links.length + ")"
      });

      hitTargets.push({
        id: "about",
        kind: "about",
        x: width * 0.5,
        y: botY,
        size: 54,
        hitW: 62,
        hitH: 62,
        href: "/about/",
        code: "关于",
        title: "赤陶私章 · 窑主铭牌"
      });

      hitTargets.push({
        id: "guestbook",
        kind: "guestbook",
        x: width * 0.78,
        y: botY,
        w: 68,
        h: 50,
        rot: -0.05,
        hitW: 72,
        hitH: 56,
        href: "/guestbook/",
        code: "留言",
        title: "烧成窑录本 · 留笺"
      });

      return { wheelX: cx, wheelY: cy, wheelR: wheelR };
    }

    // Desktop Overhead Studio Bench (1200×800 / 1440×900+)
    var wcx = width * 0.43;
    var wcy = height * 0.52;
    var wR = Math.min(width * 0.145, height * 0.235, 196);

    // Glazed test tiles arranged in organic horizontal arc / bench tray on upper-right & top
    var maxDesk = Math.min(posts.length, 8);
    var tileSlots = [
      { rx: 0.64, ry: 0.22, rot: -0.06 },
      { rx: 0.74, ry: 0.20, rot: 0.04 },
      { rx: 0.84, ry: 0.24, rot: -0.03 },
      { rx: 0.69, ry: 0.40, rot: 0.05 },
      { rx: 0.79, ry: 0.39, rot: -0.05 },
      { rx: 0.89, ry: 0.43, rot: 0.07 },
      { rx: 0.20, ry: 0.24, rot: 0.05 },
      { rx: 0.31, ry: 0.20, rot: -0.04 }
    ];

    var dTileW = Math.min(92, Math.max(72, width * 0.068));
    var dTileH = Math.round(dTileW * 1.18);

    for (var i = 0; i < maxDesk; i++) {
      var p = posts[i];
      var slot = tileSlots[i];
      var gl = GLAZE_PRESETS[i % GLAZE_PRESETS.length];
      var numStr = String(i + 1).padStart(2, "0");
      hitTargets.push({
        id: "post-" + i,
        kind: "tile",
        x: width * slot.rx,
        y: height * slot.ry,
        w: dTileW,
        h: dTileH,
        rot: slot.rot,
        hitW: dTileW + 8,
        hitH: dTileH + 8,
        href: p.link || (document.documentElement.dataset.postList || "/post/"),
        code: gl.prefix + "-" + numStr,
        title: p.title || "釉面试片",
        glaze: gl
      });
    }

    // Stacked bisque test-ring shelves by year (archives) — left of wheel
    hitTargets.push({
      id: "archives",
      kind: "archives",
      x: width * 0.145,
      y: height * 0.50,
      r: Math.min(54, width * 0.046),
      hitW: 120,
      hitH: 120,
      href: "/archives/",
      code: "归档",
      title: "素坯测温环架 · " + latestYear,
      years: years
    });

    // Small chalky clay-slip memo cards — upper center-left near wheel
    hitTargets.push({
      id: "memos",
      kind: "memos",
      x: width * 0.455,
      y: height * 0.19,
      w: 112,
      h: 72,
      rot: -0.05,
      hitW: 126,
      hitH: 88,
      href: "/memos/",
      code: "随记",
      title: "泥浆便签卡" + (SITE.memosCount ? " (" + SITE.memosCount + ")" : "")
    });

    // Glaze oxide swatch dots (青釉 / 铁红 / 草木灰 / 素坯) — carved wooden tray below wheel
    var oxDefs = [
      { name: "青釉", color: "#7e998b", href: "/tags/", code: "标签" },
      { name: "铁红", color: "#aa5c41", href: "/tags/", code: "标签" },
      { name: "草木灰", color: "#d6cfc0", href: "/categories/", code: "分类" },
      { name: "素坯", color: "#9a826c", href: "/categories/", code: "分类" }
    ];
    var oxY = Math.min(height - 92, wcy + wR + 68);
    var oxStartX = wcx - 84;
    oxDefs.forEach(function (ox, idx) {
      hitTargets.push({
        id: "oxide-" + idx,
        kind: "oxide",
        x: oxStartX + idx * 56,
        y: oxY,
        r: 14,
        hitW: 44,
        hitH: 44,
        href: ox.href,
        code: ox.code,
        title: ox.name + " · 釉色索引",
        color: ox.color
      });
    });

    // Neighboring studio stamp medallions (links) — lower right-middle
    hitTargets.push({
      id: "links",
      kind: "links",
      x: width * 0.67,
      y: height * 0.72,
      r: 30,
      hitW: 108,
      hitH: 70,
      href: "/links/",
      code: "友链",
      title: "邻舍陶坊印章" + (links.length ? " (" + links.length + ")" : "")
    });

    // Impressed maker's terracotta chop/seal plate (about) — lower center-right
    hitTargets.push({
      id: "about",
      kind: "about",
      x: width * 0.80,
      y: height * 0.75,
      size: 72,
      hitW: 82,
      hitH: 82,
      href: "/about/",
      code: "关于",
      title: "赤陶私章 · 窑主铭牌"
    });

    // Open studio firing/kiln logbook (guestbook) — right bottom edge above dot
    hitTargets.push({
      id: "guestbook",
      kind: "guestbook",
      x: width * 0.89,
      y: height * 0.63,
      w: 114,
      h: 78,
      rot: 0.08,
      hitW: 126,
      hitH: 90,
      href: "/guestbook/",
      code: "留言",
      title: "烧成窑录本 · 留笺"
    });

    return { wheelX: wcx, wheelY: wcy, wheelR: wR };
  }

  // ---- Tactile Props Drawing ----

  function drawWheel(cx, cy, r, dark) {
    ctx.save();

    // Recessed cast-iron wheel rim shadow
    ctx.shadowColor = dark ? "rgba(0,0,0,0.62)" : "rgba(44,32,22,0.22)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 12;

    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = dark ? "#2a241f" : "#5e5750";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Metallic bevel highlight
    var rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, dark ? "#4c433b" : "#888078");
    rimGrad.addColorStop(0.5, dark ? "#2c2621" : "#59524c");
    rimGrad.addColorStop(1, dark ? "#191512" : "#3a3530");
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 11, 0, Math.PI * 2);
    ctx.stroke();

    // Chalky plaster bat disc
    var batGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.28, r * 0.1, cx, cy, r);
    if (dark) {
      batGrad.addColorStop(0, "#38312b");
      batGrad.addColorStop(0.7, "#2a241f");
      batGrad.addColorStop(1, "#201b17");
    } else {
      batGrad.addColorStop(0, "#f2ede3");
      batGrad.addColorStop(0.75, "#e4dccd");
      batGrad.addColorStop(1, "#cec4b2");
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = batGrad;
    ctx.fill();

    // Brass bat pins
    var pinOffset = r * 0.84;
    [-1, 1].forEach(function (side) {
      var px = cx + side * pinOffset * 0.72;
      var py = cy - side * pinOffset * 0.56;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = "#b89652";
      ctx.fill();
      ctx.strokeStyle = "rgba(40,28,16,0.35)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // Concentric centering guide rings etched into plaster bat
    [0.9, 0.78, 0.65].forEach(function (frac) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.strokeStyle = dark ? "rgba(235,224,210,0.08)" : "rgba(96,80,64,0.14)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Centered damp stoneware clay wheel mass with concentric throwing rings
    var clayR = r * 0.54;
    ctx.save();
    ctx.shadowColor = dark ? "rgba(0,0,0,0.48)" : "rgba(56,42,28,0.22)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, clayR, 0, Math.PI * 2);
    var clayGrad = ctx.createRadialGradient(cx - clayR * 0.3, cy - clayR * 0.3, 4, cx, cy, clayR);
    if (dark) {
      clayGrad.addColorStop(0, "#756150");
      clayGrad.addColorStop(0.65, "#544538");
      clayGrad.addColorStop(1, "#3b3026");
    } else {
      clayGrad.addColorStop(0, "#bfa994");
      clayGrad.addColorStop(0.58, "#9c8570");
      clayGrad.addColorStop(1, "#6d5b4a");
    }
    ctx.fillStyle = clayGrad;
    ctx.fill();
    ctx.restore();

    // Fine throwing grooves
    for (var rr = clayR * 0.22; rr < clayR * 0.96; rr += (isMobile ? 4.2 : 5.2)) {
      ctx.beginPath();
      ctx.arc(cx + Math.sin(rr) * 0.6, cy + Math.cos(rr) * 0.6, rr, 0, Math.PI * 2);
      ctx.strokeStyle = (Math.floor(rr) % 2 === 0)
        ? "rgba(255,248,236,0.14)"
        : "rgba(44,32,20,0.22)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Hollowed vessel center dimple
    var innerR = clayR * 0.34;
    var holeGrad = ctx.createRadialGradient(cx + 4, cy + 5, 2, cx, cy, innerR);
    holeGrad.addColorStop(0, "rgba(38,28,20,0.52)");
    holeGrad.addColorStop(0.75, "rgba(68,54,40,0.22)");
    holeGrad.addColorStop(1, "rgba(255,248,238,0.16)");
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = holeGrad;
    ctx.fill();

    // Wet specular crescent facing north window
    ctx.save();
    ctx.strokeStyle = dark ? "rgba(235,220,200,0.22)" : "rgba(255,252,246,0.48)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, clayR * 0.78, Math.PI * 1.05, Math.PI * 1.48);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawWoodenRib(x, y, scale, rot, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.shadowColor = dark ? "rgba(0,0,0,0.5)" : "rgba(52,38,24,0.22)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 5;

    // Kidney-shaped beechwood rib
    ctx.beginPath();
    ctx.moveTo(-42, 6);
    ctx.bezierCurveTo(-44, -26, 22, -32, 44, -4);
    ctx.bezierCurveTo(46, 18, 8, 22, -10, 12);
    ctx.bezierCurveTo(-24, 6, -34, 24, -42, 6);
    ctx.closePath();

    var wGrad = ctx.createLinearGradient(-40, -24, 40, 20);
    wGrad.addColorStop(0, dark ? "#8d6b4b" : "#d0ae84");
    wGrad.addColorStop(0.55, dark ? "#73553a" : "#b89062");
    wGrad.addColorStop(1, dark ? "#58402b" : "#966f45");
    ctx.fillStyle = wGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Subtle wood grain lines
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(68,42,20,0.16)";
    ctx.lineWidth = 0.9;
    for (var g = -22; g < 22; g += 5) {
      ctx.beginPath();
      ctx.moveTo(-48, g);
      ctx.quadraticCurveTo(0, g + 4, 52, g - 2);
      ctx.stroke();
    }
    ctx.restore();

    // Finger hole
    ctx.beginPath();
    ctx.arc(8, -2, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = dark ? "#221d19" : "#e3dacb";
    ctx.fill();
    ctx.strokeStyle = "rgba(50,32,16,0.32)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function drawBrassCalipers(x, y, scale, rot, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.shadowColor = dark ? "rgba(0,0,0,0.48)" : "rgba(50,36,22,0.2)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;

    var brassGrad = ctx.createLinearGradient(-20, -40, 26, 42);
    brassGrad.addColorStop(0, "#d8bd7d");
    brassGrad.addColorStop(0.5, "#aa8a48");
    brassGrad.addColorStop(1, "#7b602a");

    ctx.strokeStyle = brassGrad;
    ctx.lineWidth = 5.5;
    ctx.lineCap = "round";

    // Left curved leg
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.bezierCurveTo(-36, -12, -34, 24, -10, 44);
    ctx.stroke();

    // Right curved leg
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.bezierCurveTo(36, -12, 34, 24, 10, 44);
    ctx.stroke();

    // Rivet
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.arc(0, -34, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#c9ab63";
    ctx.fill();
    ctx.strokeStyle = "#5c451b";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawSlipBowl(x, y, r, dark) {
    ctx.save();
    ctx.shadowColor = dark ? "rgba(0,0,0,0.58)" : "rgba(44,32,20,0.24)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 7;

    // Outer stoneware rim
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    var outerGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 4, x, y, r);
    outerGrad.addColorStop(0, dark ? "#5b5147" : "#dfd8cb");
    outerGrad.addColorStop(1, dark ? "#2e2822" : "#9c9182");
    ctx.fillStyle = outerGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Inner creamy water/slip surface
    var innerR = r * 0.80;
    ctx.beginPath();
    ctx.arc(x, y, innerR, 0, Math.PI * 2);
    var waterGrad = ctx.createRadialGradient(x - innerR * 0.25, y - innerR * 0.25, 2, x, y, innerR);
    if (dark) {
      waterGrad.addColorStop(0, "#4b4d49");
      waterGrad.addColorStop(0.7, "#33332f");
      waterGrad.addColorStop(1, "#22211e");
    } else {
      waterGrad.addColorStop(0, "#e9e6de");
      waterGrad.addColorStop(0.6, "#cfc8ba");
      waterGrad.addColorStop(1, "#aba394");
    }
    ctx.fillStyle = waterGrad;
    ctx.fill();

    // Subtle animated north-window water glint
    var glintShift = Math.sin(glintPhase) * 2.2;
    ctx.save();
    ctx.strokeStyle = dark ? "rgba(210,226,220,0.38)" : "rgba(255,255,252,0.78)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, y, innerR * 0.58, Math.PI * 1.12 + glintShift * 0.03, Math.PI * 1.48 + glintShift * 0.03);
    ctx.stroke();

    ctx.globalAlpha = 0.28 + Math.sin(glintPhase * 1.4) * 0.1;
    ctx.beginPath();
    ctx.arc(x - innerR * 0.34, y - innerR * 0.26, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawSponge(x, y, r, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = dark ? "rgba(0,0,0,0.45)" : "rgba(56,42,24,0.2)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;

    ctx.beginPath();
    for (var i = 0; i <= 12; i++) {
      var ang = (i / 12) * Math.PI * 2;
      var rad = r * (0.86 + Math.sin(ang * 3) * 0.1 + Math.cos(ang * 5) * 0.06);
      var px = Math.cos(ang) * rad;
      var py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = dark ? "#7d6847" : "#c5a773";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Pores
    var rand = mulberry32(421);
    for (var p = 0; p < 16; p++) {
      var pa = rand() * Math.PI * 2;
      var pd = rand() * r * 0.65;
      ctx.beginPath();
      ctx.arc(Math.cos(pa) * pd, Math.sin(pa) * pd, 1.4 + rand() * 2.1, 0, Math.PI * 2);
      ctx.fillStyle = dark ? "rgba(38,28,16,0.45)" : "rgba(116,84,42,0.34)";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWireCutter(x1, y1, x2, y2, dark) {
    ctx.save();
    ctx.strokeStyle = dark ? "rgba(210,206,198,0.42)" : "rgba(70,64,58,0.48)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 + 18, (y1 + y2) / 2 + 34, x2, y2);
    ctx.stroke();

    // Wooden toggles
    [{ x: x1, y: y1, r: -0.4 }, { x: x2, y: y2, r: 0.5 }].forEach(function (t) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.r);
      ctx.shadowColor = dark ? "rgba(0,0,0,0.4)" : "rgba(40,30,20,0.18)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 3;
      roundedRectPath(ctx, -18, -5, 36, 10, 4);
      ctx.fillStyle = dark ? "#8d6b4b" : "#b89062";
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  // ---- Interactive Objects Drawing ----

  function drawGlazeTile(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 4);
    ctx.rotate(t.rot);

    var w = t.w;
    var h = t.h;
    var gl = t.glaze;

    // Grounded stoneware slab shadow
    ctx.shadowColor = dark ? "rgba(0,0,0,0.58)" : "rgba(44,32,20," + (0.18 + hover * 0.1) + ")";
    ctx.shadowBlur = 12 + hover * 10;
    ctx.shadowOffsetX = 5 + hover * 2;
    ctx.shadowOffsetY = 7 + hover * 4;

    // Raw bisque stoneware base
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fillStyle = dark ? "#4a4037" : "#cfc4b2";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Dipped glaze coat covering top ~76% with soft organic meniscus wave
    ctx.save();
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.clip();

    var dipY = -h / 2 + h * 0.74;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2, dipY);
    ctx.bezierCurveTo(w * 0.2, dipY + 5, -w * 0.2, dipY - 4, -w / 2, dipY + 3);
    ctx.closePath();

    var gGrad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, dipY);
    gGrad.addColorStop(0, gl.hi);
    gGrad.addColorStop(0.55, gl.base);
    gGrad.addColorStop(1, gl.lo);
    ctx.fillStyle = gGrad;
    ctx.fill();

    // Subtle glaze texture: celadon crackle or ash iron flecks
    if (gl.type === "celadon") {
      ctx.strokeStyle = "rgba(255,252,245,0.22)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, -h * 0.25);
      ctx.lineTo(-w * 0.05, -h * 0.02);
      ctx.lineTo(w * 0.22, -h * 0.14);
      ctx.moveTo(-w * 0.05, -h * 0.02);
      ctx.lineTo(w * 0.08, h * 0.16);
      ctx.stroke();
    } else if (gl.type === "ash") {
      var rf = mulberry32(w + h + (t.code.charCodeAt(2) || 1));
      ctx.fillStyle = "rgba(92,68,48,0.34)";
      for (var fi = 0; fi < 14; fi++) {
        ctx.beginPath();
        ctx.arc((rf() - 0.5) * w * 0.85, -h * 0.45 + rf() * h * 0.68, 0.8 + rf() * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Warm kiln sheen highlight on hover
    var sheenGrad = ctx.createLinearGradient(-w / 2, -h / 2, w * 0.6, h * 0.2);
    sheenGrad.addColorStop(0, "rgba(255,248,232," + (0.14 + hover * 0.28) + ")");
    sheenGrad.addColorStop(0.5, "rgba(255,232,196," + (0.04 + hover * 0.1) + ")");
    sheenGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(-w / 2, -h / 2, w, h * 0.78);

    ctx.restore();

    // Subtle tile outline
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.strokeStyle = hover > 0.1 ? "rgba(169,90,63,0.75)" : (dark ? "rgba(235,224,210,0.16)" : "rgba(62,48,36,0.22)");
    ctx.lineWidth = hover > 0.1 ? 1.5 : 1;
    ctx.stroke();

    // Tiny impressed kiln-batch code on raw stoneware foot
    ctx.fillStyle = dark ? "rgba(235,224,210,0.72)" : "rgba(66,52,40,0.78)";
    ctx.font = "600 " + (isMobile ? "9px" : "10px") + " 'Noto Sans Mono CJK SC', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.code, 0, h * 0.37);

    ctx.restore();
  }

  function drawArchiveRings(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 3);

    var stacks = [
      { ox: 6, oy: 8, r: t.r * 1.02, c: dark ? "#4a423a" : "#c8bfb0" },
      { ox: 2, oy: 2, r: t.r * 0.88, c: dark ? "#5c5247" : "#d8d0c1" },
      { ox: -2, oy: -4, r: t.r * 0.74, c: dark ? "#6e6256" : "#e6dfd2" }
    ];

    stacks.forEach(function (st, idx) {
      ctx.save();
      ctx.shadowColor = dark ? "rgba(0,0,0,0.52)" : "rgba(44,32,20,0.18)";
      ctx.shadowBlur = idx === 0 ? 14 : 8;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 5;

      ctx.beginPath();
      ctx.arc(st.ox, st.oy, st.r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(7, t.r * 0.22);
      ctx.strokeStyle = hover > 0.1 && idx === 2 ? "#a95a3f" : st.c;
      ctx.stroke();
      ctx.restore();
    });

    // Center year label
    var yr = (t.years && t.years[0] && t.years[0].year) ? String(t.years[0].year) : "2026";
    ctx.fillStyle = dark ? "#ebe2d4" : "#3a3026";
    ctx.font = "700 " + (isMobile ? "11px" : "12px") + " 'Noto Sans Mono CJK SC', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(yr, -2, -4);

    ctx.restore();
  }

  function drawMemoCards(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 3);

    // Back slightly fanned card
    ctx.save();
    ctx.rotate(t.rot - 0.12);
    ctx.shadowColor = dark ? "rgba(0,0,0,0.4)" : "rgba(44,32,20,0.14)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;
    roundedRectPath(ctx, -t.w / 2, -t.h / 2, t.w, t.h, 2);
    ctx.fillStyle = dark ? "#332c25" : "#e5ddd0";
    ctx.fill();
    ctx.restore();

    // Front chalky slip card
    ctx.save();
    ctx.rotate(t.rot);
    ctx.shadowColor = dark ? "rgba(0,0,0,0.48)" : "rgba(44,32,20,0.18)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 5;
    roundedRectPath(ctx, -t.w / 2, -t.h / 2, t.w, t.h, 2);
    ctx.fillStyle = dark ? "#3d352d" : "#f5f0e7";
    ctx.fill();
    ctx.strokeStyle = hover > 0.1 ? "#a95a3f" : (dark ? "rgba(235,224,210,0.2)" : "rgba(80,64,48,0.22)");
    ctx.lineWidth = 1;
    ctx.stroke();

    // Tiny ruled pencil ticks
    ctx.strokeStyle = dark ? "rgba(235,224,210,0.2)" : "rgba(100,82,64,0.24)";
    ctx.lineWidth = 1;
    for (var ly = -t.h * 0.14; ly <= t.h * 0.22; ly += 10) {
      ctx.beginPath();
      ctx.moveTo(-t.w * 0.34, ly);
      ctx.lineTo(t.w * 0.28, ly);
      ctx.stroke();
    }

    // Small damp clay pinch holding the card
    ctx.beginPath();
    ctx.arc(t.w * 0.32, -t.h * 0.28, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#9a826c";
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function drawOxideSwatch(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 3);

    // Subtle tray socket
    ctx.beginPath();
    ctx.arc(0, 0, t.r + 4, 0, Math.PI * 2);
    ctx.fillStyle = dark ? "rgba(10,8,6,0.4)" : "rgba(92,74,56,0.12)";
    ctx.fill();

    ctx.shadowColor = dark ? "rgba(0,0,0,0.52)" : "rgba(44,32,20,0.22)";
    ctx.shadowBlur = 7 + hover * 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 3;

    var cg = ctx.createRadialGradient(-t.r * 0.32, -t.r * 0.32, 2, 0, 0, t.r);
    cg.addColorStop(0, "rgba(255,252,245,0.65)");
    cg.addColorStop(0.28, t.color);
    cg.addColorStop(1, "rgba(38,28,20,0.48)");

    ctx.beginPath();
    ctx.arc(0, 0, t.r, 0, Math.PI * 2);
    ctx.fillStyle = cg;
    ctx.fill();

    if (hover > 0.1) {
      ctx.strokeStyle = "#a95a3f";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLinkMedallions(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 3);
    var r = t.r;

    [-1, 1].forEach(function (side, idx) {
      ctx.save();
      ctx.translate(side * (r * 0.98), idx === 0 ? -2 : 3);
      ctx.shadowColor = dark ? "rgba(0,0,0,0.5)" : "rgba(44,32,20,0.2)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 4;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = dark ? "#3b322b" : "#ddd4c4";
      ctx.fill();
      ctx.strokeStyle = hover > 0.1 ? "#a95a3f" : (idx === 0 ? "#a95a3f" : "#7d9689");
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(120,90,70,0.28)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = idx === 0 ? "#a95a3f" : (dark ? "#9ec0ae" : "#556c60");
      ctx.font = "700 " + (isMobile ? "12px" : "14px") + " 'Noto Serif CJK SC', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(idx === 0 ? "坊" : "友", 0, 1);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawAboutChop(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 4);
    var s = t.size;

    ctx.shadowColor = dark ? "rgba(0,0,0,0.58)" : "rgba(64,28,16,0.28)";
    ctx.shadowBlur = 14 + hover * 8;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;

    roundedRectPath(ctx, -s / 2, -s / 2, s, s, 6);
    var cg = ctx.createRadialGradient(-s * 0.2, -s * 0.22, 4, 0, 0, s * 0.72);
    cg.addColorStop(0, "#c87152");
    cg.addColorStop(0.65, "#a95a3f");
    cg.addColorStop(1, "#7c3c27");
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Recessed chop border
    roundedRectPath(ctx, -s / 2 + 6, -s / 2 + 6, s - 12, s - 12, 3);
    ctx.strokeStyle = "rgba(246,236,222,0.45)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    var txt = (SITE.stampText || "泥塑").slice(0, 2);
    ctx.fillStyle = "#f7eee2";
    ctx.font = "700 " + Math.round(s * 0.34) + "px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, 0, 1);

    ctx.restore();
  }

  function drawGuestbook(t, hover, dark) {
    ctx.save();
    ctx.translate(t.x, t.y - hover * 3);
    ctx.rotate(t.rot);

    var w = t.w;
    var h = t.h;
    ctx.shadowColor = dark ? "rgba(0,0,0,0.52)" : "rgba(44,32,20,0.22)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;

    // Cover backing
    roundedRectPath(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 3);
    ctx.fillStyle = dark ? "#3f3229" : "#8b735d";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Open pages
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 2);
    ctx.fillStyle = dark ? "#352e27" : "#f4efe5";
    ctx.fill();

    // Center stitched spine
    ctx.strokeStyle = "rgba(169,90,63,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(0, h / 2);
    ctx.stroke();

    // Ledger line ticks on both pages
    ctx.strokeStyle = dark ? "rgba(235,224,210,0.2)" : "rgba(100,82,64,0.22)";
    ctx.lineWidth = 1;
    for (var y = -h * 0.28; y <= h * 0.30; y += 9) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, y);
      ctx.lineTo(-w * 0.1, y);
      ctx.moveTo(w * 0.1, y);
      ctx.lineTo(w * 0.4, y);
      ctx.stroke();
    }

    if (hover > 0.1) {
      roundedRectPath(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 3);
      ctx.strokeStyle = "#a95a3f";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderFrame() {
    var dark = isDark();
    if (lastDark !== dark) {
      lastDark = dark;
      renderStaticBackdrop();
    }

    glintPhase += 0.025;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(bgCanvas, 0, 0, width, height);

    var layout = computeLayout();

    // Subtle non-interactive studio tools placed harmonically around the wheel
    if (!isMobile) {
      drawWoodenRib(layout.wheelX - layout.wheelR - 54, layout.wheelY + layout.wheelR * 0.45, 0.92, -0.52, dark);
      drawBrassCalipers(layout.wheelX + layout.wheelR + 58, layout.wheelY - layout.wheelR * 0.35, 0.88, 0.36, dark);
      drawSlipBowl(width * 0.26, height * 0.72, 42, dark);
      drawSponge(width * 0.16, height * 0.76, 22, dark);
      drawWireCutter(width * 0.36, height * 0.91, width * 0.52, height * 0.92, dark);
    } else {
      // Compact slip bowl & rib flanking upper wheel on 390×844
      drawSlipBowl(width * 0.14, layout.wheelY + 46, 22, dark);
      drawWoodenRib(width * 0.86, layout.wheelY + 44, 0.46, 0.85, dark);
    }

    // Centered stoneware clay wheel rings
    drawWheel(layout.wheelX, layout.wheelY, layout.wheelR, dark);

    // Interactive studio objects
    hitTargets.forEach(function (t) {
      var target = hoveredId === t.id ? 1 : 0;
      var cur = hoverAlpha[t.id] || 0;
      cur += (target - cur) * 0.18;
      if (Math.abs(cur - target) < 0.01) cur = target;
      hoverAlpha[t.id] = cur;

      if (t.kind === "tile") drawGlazeTile(t, cur, dark);
      else if (t.kind === "archives") drawArchiveRings(t, cur, dark);
      else if (t.kind === "memos") drawMemoCards(t, cur, dark);
      else if (t.kind === "oxide") drawOxideSwatch(t, cur, dark);
      else if (t.kind === "links") drawLinkMedallions(t, cur, dark);
      else if (t.kind === "about") drawAboutChop(t, cur, dark);
      else if (t.kind === "guestbook") drawGuestbook(t, cur, dark);
    });

    rafId = window.requestAnimationFrame(renderFrame);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    isMobile = width <= 768;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    renderStaticBackdrop();
  }

  function findHit(px, py) {
    for (var i = hitTargets.length - 1; i >= 0; i--) {
      var t = hitTargets[i];
      var hw = (t.hitW || t.w || t.r * 2 || 48) / 2;
      var hh = (t.hitH || t.h || t.r * 2 || 48) / 2;
      if (px >= t.x - hw && px <= t.x + hw && py >= t.y - hh && py <= t.y + hh) {
        return t;
      }
    }
    return null;
  }

  function showPill(t) {
    if (!pill || !pillCode || !pillTitle) return;
    if (!t) {
      pill.classList.remove("is-visible");
      return;
    }
    pillCode.textContent = t.code || "";
    pillTitle.textContent = t.title || "";
    var px = Math.min(width - 130, Math.max(130, t.x));
    var py = Math.max(46, t.y - ((t.h || t.r * 2 || 50) / 2));
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    var hit = findHit(e.clientX - rect.left, e.clientY - rect.top);
    hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? "pointer" : "default";
    showPill(hit);
  });

  canvas.addEventListener("pointerleave", function () {
    hoveredId = null;
    canvas.style.cursor = "default";
    showPill(null);
  });

  canvas.addEventListener("click", function (e) {
    var rect = canvas.getBoundingClientRect();
    var hit = findHit(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.href) {
      window.location.href = hit.href;
    }
  });

  window.addEventListener("resize", resize);
  resize();
  lastDark = isDark();
  if (rafId) window.cancelAnimationFrame(rafId);
  rafId = window.requestAnimationFrame(renderFrame);
})();
