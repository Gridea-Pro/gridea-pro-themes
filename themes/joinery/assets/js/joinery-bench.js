/* ==========================================================================
   木作台 · Joinery — Procedural Canvas 2D PBR-Style Workbench Engine
   Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
   Zero external images · Zero external CDN · Responsive Desktop & 390×844 Mobile
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("joinery-bench-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var tooltip = document.getElementById("bench-tooltip");

  var data = window.JOINERY_BENCH_DATA || {};
  var posts = Array.isArray(data.posts) ? data.posts : [];
  var archiveYears = Array.isArray(data.archiveYears) ? data.archiveYears : ["2026", "2025", "2024"];
  var benchTitle = data.benchTitle || "知予木作";
  var woodKind = data.primaryWood || "beech";
  var showShavings = data.showShavings !== false;

  var W = window.innerWidth;
  var H = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var isPortrait = W < 768 || W < H * 0.92;

  /* Offscreen static workbench texture cache for buttery 60fps hover */
  var bgCanvas = document.createElement("canvas");
  var bgCtx = bgCanvas.getContext("2d");

  var items = [];
  var hoveredId = null;
  var hoverAnim = {};
  var rafId = null;
  var mouseX = -9999;
  var mouseY = -9999;

  /* Deterministic seeded PRNG so wood grain never flickers on resize */
  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function getWoodPalette() {
    if (isDark()) {
      return {
        plankA: "#3b2c20",
        plankB: "#433224",
        plankC: "#35271c",
        grain: "rgba(18, 11, 6, 0.24)",
        ray: "rgba(218, 184, 138, 0.055)",
        seam: "rgba(10, 6, 3, 0.65)",
        lightColor: "rgba(255, 214, 152, 0.16)",
        vignette: "rgba(8, 5, 2, 0.62)"
      };
    }
    if (woodKind === "ash") {
      return {
        plankA: "#dfd2bd",
        plankB: "#e6dac6",
        plankC: "#d7c8b1",
        grain: "rgba(116, 92, 66, 0.16)",
        ray: "rgba(255, 250, 240, 0.22)",
        seam: "rgba(92, 68, 42, 0.28)",
        lightColor: "rgba(255, 248, 228, 0.42)",
        vignette: "rgba(84, 58, 34, 0.24)"
      };
    }
    if (woodKind === "oak") {
      return {
        plankA: "#c9a87c",
        plankB: "#d2b388",
        plankC: "#be9b6f",
        grain: "rgba(88, 58, 28, 0.20)",
        ray: "rgba(255, 240, 208, 0.16)",
        seam: "rgba(74, 46, 20, 0.34)",
        lightColor: "rgba(255, 242, 212, 0.32)",
        vignette: "rgba(68, 42, 18, 0.28)"
      };
    }
    /* Default: Oiled European Beech */
    return {
      plankA: "#d9b990",
      plankB: "#e0c39c",
      plankC: "#cfa97e",
      grain: "rgba(118, 76, 42, 0.165)",
      ray: "rgba(148, 96, 54, 0.11)",
      seam: "rgba(86, 54, 28, 0.30)",
      lightColor: "rgba(255, 246, 220, 0.36)",
      vignette: "rgba(74, 46, 22, 0.26)"
    };
  }

  function roundedRectPath(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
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

  /* ========================================================================
     1. Static Workbench Surface (Oiled Beech Planks, Rays, Dog-Holes, Light)
     ======================================================================== */
  function renderStaticBench() {
    bgCanvas.width = Math.round(W * dpr);
    bgCanvas.height = Math.round(H * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var pal = getWoodPalette();
    var rand = mulberry32(16030);
    var plankH = isPortrait ? 92 : 112;
    var plankCount = Math.ceil(H / plankH) + 1;

    for (var i = 0; i < plankCount; i++) {
      var py = i * plankH;
      var base = i % 3 === 0 ? pal.plankA : i % 3 === 1 ? pal.plankB : pal.plankC;

      /* Base plank oil gradient */
      var pg = bgCtx.createLinearGradient(0, py, 0, py + plankH);
      pg.addColorStop(0, base);
      pg.addColorStop(0.5, base);
      pg.addColorStop(1, isDark() ? "#2c2017" : "#c7a176");
      bgCtx.fillStyle = pg;
      bgCtx.fillRect(0, py, W, plankH);

      /* Longitudinal wood grain waves */
      bgCtx.save();
      bgCtx.beginPath();
      bgCtx.rect(0, py, W, plankH);
      bgCtx.clip();

      var grainLines = 22;
      for (var g = 0; g < grainLines; g++) {
        var gy = py + (g / grainLines) * plankH + (rand() - 0.5) * 6;
        var amp = 1.8 + rand() * 3.8;
        var freq = 0.002 + rand() * 0.004;
        var phase = rand() * Math.PI * 2;
        bgCtx.beginPath();
        bgCtx.moveTo(0, gy);
        for (var x = 0; x <= W; x += 24) {
          bgCtx.lineTo(x, gy + Math.sin(x * freq + phase) * amp);
        }
        bgCtx.strokeStyle = pal.grain;
        bgCtx.lineWidth = 0.7 + rand() * 1.3;
        bgCtx.stroke();
      }

      /* Signature beech medullary ray flecks */
      var rayCount = isPortrait ? 40 : 95;
      for (var r = 0; r < rayCount; r++) {
        var rx = rand() * W;
        var ry = py + 4 + rand() * (plankH - 8);
        var rw = 5 + rand() * 16;
        bgCtx.fillStyle = pal.ray;
        bgCtx.fillRect(rx, ry, rw, 1.4 + rand() * 1.2);
      }

      /* Occasional warm knot */
      if (rand() > 0.62) {
        var kx = 60 + rand() * (W - 120);
        var ky = py + 18 + rand() * (plankH - 36);
        var kr = 5 + rand() * 7;
        for (var k = 3; k >= 1; k--) {
          bgCtx.beginPath();
          bgCtx.ellipse(kx, ky, kr * k * 0.78, kr * k * 0.36, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
          bgCtx.strokeStyle = pal.grain;
          bgCtx.lineWidth = 1.1;
          bgCtx.stroke();
        }
      }
      bgCtx.restore();

      /* Plank seam bevel */
      bgCtx.fillStyle = pal.seam;
      bgCtx.fillRect(0, py + plankH - 1.5, W, 1.5);
      bgCtx.fillStyle = isDark() ? "rgba(255,225,180,0.04)" : "rgba(255,248,230,0.28)";
      bgCtx.fillRect(0, py, W, 1);
    }

    /* Recessed bench dog-holes */
    var holeRows = isPortrait
      ? [H * 0.085, H * 0.91]
      : [H * 0.09, H * 0.89];
    var holeCols = isPortrait ? 4 : 7;
    var holeR = isPortrait ? 7.5 : 10;
    holeRows.forEach(function (hy) {
      for (var c = 0; c < holeCols; c++) {
        var hx = W * (0.11 + (c / (holeCols - 1)) * 0.74);
        /* Chamfer rim */
        bgCtx.beginPath();
        bgCtx.arc(hx, hy, holeR + 2.5, 0, Math.PI * 2);
        bgCtx.fillStyle = isDark() ? "rgba(0,0,0,0.35)" : "rgba(102,68,36,0.34)";
        bgCtx.fill();

        /* Dark bore */
        var hg = bgCtx.createRadialGradient(hx + 2, hy + 2, 1, hx, hy, holeR);
        hg.addColorStop(0, isDark() ? "#090604" : "#3a2515");
        hg.addColorStop(0.75, isDark() ? "#140e09" : "#563820");
        hg.addColorStop(1, isDark() ? "#291e14" : "#78502e");
        bgCtx.beginPath();
        bgCtx.arc(hx, hy, holeR, 0, Math.PI * 2);
        bgCtx.fillStyle = hg;
        bgCtx.fill();
      }
    });

    /* Side workshop daylight wash (upper-left window) */
    var lightGrad = bgCtx.createRadialGradient(
      W * 0.14, H * 0.06, W * 0.02,
      W * 0.28, H * 0.28, Math.max(W, H) * 0.85
    );
    lightGrad.addColorStop(0, pal.lightColor);
    lightGrad.addColorStop(0.55, "rgba(255,240,210,0)");
    lightGrad.addColorStop(1, pal.vignette);
    bgCtx.fillStyle = lightGrad;
    bgCtx.fillRect(0, 0, W, H);
  }

  /* ========================================================================
     2. Build Responsive Interactive Object Layout (Desktop & 390×844 Mobile)
     ======================================================================== */
  function buildItems() {
    items = [];
    var jointTypes = ["dovetail", "mortise", "boxjoint", "bridle", "drawing", "halfblind", "drawing", "dovetail"];

    var maxPosts = isPortrait ? Math.min(posts.length, 4) : Math.min(posts.length, 6);
    var postSlots;
    if (isPortrait) {
      postSlots = [
        { x: W * 0.27, y: H * 0.20, w: W * 0.40, h: 92, rot: -0.04 },
        { x: W * 0.72, y: H * 0.21, w: W * 0.40, h: 92, rot: 0.04 },
        { x: W * 0.27, y: H * 0.36, w: W * 0.40, h: 92, rot: 0.025 },
        { x: W * 0.72, y: H * 0.37, w: W * 0.40, h: 92, rot: -0.03 }
      ];
    } else {
      postSlots = [
        { x: W * 0.17, y: H * 0.26, w: 158, h: 108, rot: -0.055 },
        { x: W * 0.36, y: H * 0.22, w: 162, h: 106, rot: 0.035 },
        { x: W * 0.56, y: H * 0.24, w: 154, h: 108, rot: -0.028 },
        { x: W * 0.18, y: H * 0.50, w: 168, h: 112, rot: 0.03 },
        { x: W * 0.40, y: H * 0.48, w: 160, h: 110, rot: -0.04 },
        { x: W * 0.62, y: H * 0.48, w: 156, h: 106, rot: 0.045 }
      ];
    }

    for (var i = 0; i < maxPosts; i++) {
      var p = posts[i];
      var sl = postSlots[i];
      var code = "J-" + (i + 1 < 10 ? "0" : "") + (i + 1);
      items.push({
        id: "post-" + i,
        kind: "post",
        joint: jointTypes[i % jointTypes.length],
        code: code,
        title: p.title || ("木作笔记 " + code),
        href: p.link || (document.documentElement.dataset.postList || "/post/"),
        x: sl.x,
        y: sl.y,
        w: sl.w,
        h: sl.h,
        rot: sl.rot
      });
    }

    /* Fallback single sample block if zero posts */
    if (maxPosts === 0) {
      items.push({
        id: "post-empty",
        kind: "post",
        joint: "dovetail",
        code: "J-01",
        title: "工单索引",
        href: (document.documentElement.dataset.postList || "/post/"),
        x: isPortrait ? W * 0.5 : W * 0.32,
        y: isPortrait ? H * 0.26 : H * 0.36,
        w: 160,
        h: 108,
        rot: -0.04
      });
    }

    if (isPortrait) {
      /* Stacked timber end-grain annual-ring discs -> /archives/ */
      items.push({
        id: "archives",
        kind: "rings",
        code: "年轮",
        title: "按年份归档",
        href: "/archives/",
        x: W * 0.24,
        y: H * 0.54,
        w: 96,
        h: 96,
        rot: 0
      });
      /* Curled pencil-marked cut-list scraps -> /memos/ */
      items.push({
        id: "memos",
        kind: "scraps",
        code: "随记",
        title: "下料便签与随记",
        href: "/memos/",
        x: W * 0.72,
        y: H * 0.54,
        w: 132,
        h: 82,
        rot: 0.05
      });
      /* Wood-stain swatch blocks -> /categories/ & /tags/ */
      items.push({
        id: "swatches-cat",
        kind: "swatches",
        sub: "cat",
        code: "分类",
        title: "胡桃 · 樱桃 分类",
        href: "/categories/",
        x: W * 0.28,
        y: H * 0.69,
        w: 124,
        h: 74,
        rot: -0.02
      });
      items.push({
        id: "swatches-tag",
        kind: "swatches",
        sub: "tag",
        code: "标签",
        title: "枫木 · 橡木 标签",
        href: "/tags/",
        x: W * 0.72,
        y: H * 0.69,
        w: 124,
        h: 74,
        rot: 0.025
      });
      /* Brand-iron stamp tags -> /links/ */
      items.push({
        id: "links",
        kind: "brandtags",
        code: "友链",
        title: "邻坊烙印挂签",
        href: "/links/",
        x: W * 0.23,
        y: H * 0.825,
        w: 112,
        h: 66,
        rot: -0.06
      });
      /* Engraved brass plane plate -> /about/ */
      items.push({
        id: "about",
        kind: "brassplate",
        code: "关于",
        title: benchTitle + " · 关于工坊",
        href: "/about/",
        x: W * 0.52,
        y: H * 0.825,
        w: 108,
        h: 66,
        rot: 0.01
      });
      /* Open oiled-leather build log -> /guestbook/ */
      items.push({
        id: "guestbook",
        kind: "ledger",
        code: "留言",
        title: "工坊日志留言板",
        href: "/guestbook/",
        x: W * 0.81,
        y: H * 0.825,
        w: 112,
        h: 72,
        rot: -0.03
      });
    } else {
      /* Desktop spacious workbench composition */
      items.push({
        id: "rings",
        kind: "rings",
        code: "年轮",
        title: "年轮归档 (" + (archiveYears[0] || "2026") + ")",
        href: "/archives/",
        x: W * 0.79,
        y: H * 0.24,
        w: 118,
        h: 118,
        rot: 0
      });
      items.push({
        id: "memos",
        kind: "scraps",
        code: "随记",
        title: "下料便签与随记",
        href: "/memos/",
        x: W * 0.78,
        y: H * 0.46,
        w: 150,
        h: 92,
        rot: 0.06
      });
      items.push({
        id: "swatches-cat",
        kind: "swatches",
        sub: "cat",
        code: "分类",
        title: "木种分类 · 胡桃 / 樱桃",
        href: "/categories/",
        x: W * 0.16,
        y: H * 0.76,
        w: 150,
        h: 82,
        rot: -0.03
      });
      items.push({
        id: "swatches-tag",
        kind: "swatches",
        sub: "tag",
        code: "标签",
        title: "木种标签 · 枫木 / 橡木",
        href: "/tags/",
        x: W * 0.31,
        y: H * 0.77,
        w: 150,
        h: 82,
        rot: 0.025
      });
      items.push({
        id: "links",
        kind: "brandtags",
        code: "友链",
        title: "邻坊烙印挂签",
        href: "/links/",
        x: W * 0.47,
        y: H * 0.76,
        w: 132,
        h: 78,
        rot: -0.04
      });
      items.push({
        id: "about",
        kind: "brassplate",
        code: "关于",
        title: benchTitle + " · 黄铜铭牌",
        href: "/about/",
        x: W * 0.63,
        y: H * 0.77,
        w: 146,
        h: 74,
        rot: 0.015
      });
      items.push({
        id: "guestbook",
        kind: "ledger",
        code: "留言",
        title: "油蜡皮面工坊日志",
        href: "/guestbook/",
        x: W * 0.81,
        y: H * 0.73,
        w: 176,
        h: 118,
        rot: -0.035
      });
    }
  }

  /* ========================================================================
     3. Draw Ambient Non-Interactive Storytelling Props
     ======================================================================== */
  function drawAmbientProps() {
    /* Japanese pull-saw blade edge on far right (Desktop) */
    if (!isPortrait) {
      ctx.save();
      ctx.translate(W * 0.945, H * 0.48);
      ctx.rotate(-0.08);
      ctx.shadowColor = "rgba(25, 16, 8, 0.32)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = -5;
      ctx.shadowOffsetY = 8;

      var bw = 56;
      var bh = H * 0.62;
      var sg = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
      sg.addColorStop(0, "#cfd4d8");
      sg.addColorStop(0.55, "#9ea5aa");
      sg.addColorStop(1, "#6f777c");
      ctx.fillStyle = sg;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);

      /* Sharp saw teeth along left edge */
      ctx.beginPath();
      ctx.fillStyle = "#dce0e4";
      for (var ty = -bh / 2; ty < bh / 2 - 8; ty += 9) {
        ctx.moveTo(-bw / 2, ty);
        ctx.lineTo(-bw / 2 - 7, ty + 4);
        ctx.lineTo(-bw / 2, ty + 8);
      }
      ctx.fill();

      /* Dark spine fold */
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#3f464a";
      ctx.fillRect(bw / 2 - 8, -bh / 2, 8, bh);

      /* Rattan tang neck at bottom */
      ctx.fillStyle = "#b58b52";
      ctx.fillRect(-10, bh / 2 - 4, 20, 44);
      ctx.strokeStyle = "#6e4b22";
      ctx.lineWidth = 1.5;
      for (var ry = bh / 2 + 2; ry < bh / 2 + 38; ry += 6) {
        ctx.beginPath();
        ctx.moveTo(-10, ry);
        ctx.lineTo(10, ry);
        ctx.stroke();
      }
      ctx.restore();

      /* Brushed brass marking gauge (upper center-right) */
      ctx.save();
      ctx.translate(W * 0.68, H * 0.11);
      ctx.rotate(0.22);
      ctx.shadowColor = "rgba(25, 15, 6, 0.28)";
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 5;
      /* Hardwood beam */
      roundedRectPath(ctx, -78, -6, 156, 12, 3);
      ctx.fillStyle = "#7a4c2d";
      ctx.fill();
      /* Brass wear strips */
      ctx.fillStyle = "#c9a150";
      ctx.fillRect(-72, -2, 136, 4);
      /* Fence block */
      roundedRectPath(ctx, -20, -24, 34, 48, 5);
      ctx.fillStyle = "#5c3920";
      ctx.fill();
      ctx.strokeStyle = "#c9a150";
      ctx.lineWidth = 2;
      ctx.stroke();
      /* Brass locking thumbscrew */
      ctx.beginPath();
      ctx.arc(-3, -12, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = "#e2c070";
      ctx.fill();
      ctx.strokeStyle = "#8a6620";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      /* Scriber pin */
      ctx.beginPath();
      ctx.arc(62, 0, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#d8dde0";
      ctx.fill();
      ctx.restore();
    }

    /* Sharpened carpenter's pencil */
    ctx.save();
    ctx.translate(isPortrait ? W * 0.5 : W * 0.49, isPortrait ? H * 0.455 : H * 0.635);
    ctx.rotate(isPortrait ? -0.14 : -0.32);
    ctx.shadowColor = "rgba(24, 15, 6, 0.28)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    var pl = isPortrait ? 118 : 148;
    ctx.fillStyle = "#d8a43b";
    ctx.fillRect(-pl / 2, -5.5, pl - 18, 11);
    ctx.fillStyle = "#c18f2b";
    ctx.fillRect(-pl / 2, 1.5, pl - 18, 4);
    ctx.fillStyle = "#eed2a6";
    ctx.beginPath();
    ctx.moveTo(pl / 2 - 18, -5.5);
    ctx.lineTo(pl / 2, 0);
    ctx.lineTo(pl / 2 - 18, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#2d2926";
    ctx.beginPath();
    ctx.moveTo(pl / 2 - 6, -1.9);
    ctx.lineTo(pl / 2, 0);
    ctx.lineTo(pl / 2 - 6, 1.9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* Curled translucent wood shavings */
    if (showShavings) {
      var curls = isPortrait
        ? [
            { x: W * 0.14, y: H * 0.45, s: 0.72, r: 0.4 },
            { x: W * 0.85, y: H * 0.44, s: 0.66, r: -0.9 }
          ]
        : [
            { x: W * 0.08, y: H * 0.38, s: 1.0, r: 0.5 },
            { x: W * 0.27, y: H * 0.61, s: 0.88, r: -0.8 },
            { x: W * 0.51, y: H * 0.36, s: 0.78, r: 1.2 },
            { x: W * 0.72, y: H * 0.61, s: 0.85, r: 0.2 },
            { x: W * 0.88, y: H * 0.16, s: 0.76, r: -0.4 }
          ];
      curls.forEach(function (cl) {
        ctx.save();
        ctx.translate(cl.x, cl.y);
        ctx.rotate(cl.r);
        ctx.scale(cl.s, cl.s);
        ctx.strokeStyle = isDark() ? "rgba(218, 184, 132, 0.38)" : "rgba(248, 232, 198, 0.88)";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.shadowColor = "rgba(38, 22, 10, 0.24)";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 3;
        ctx.beginPath();
        for (var a = 0; a < Math.PI * 3.1; a += 0.16) {
          var rad = 4 + a * 3.1;
          var px = Math.cos(a) * rad;
          var py = Math.sin(a) * rad * 0.78;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.strokeStyle = isDark() ? "rgba(120, 86, 48, 0.32)" : "rgba(176, 132, 82, 0.38)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });
    }
  }

  /* ========================================================================
     4. Draw Each Interactive Workbench Object
     ======================================================================== */
  function drawPostObject(item, lift) {
    var w = item.w;
    var h = item.h;

    if (item.joint === "drawing") {
      /* Pinned kraft drafting blueprint scrap */
      roundedRectPath(ctx, -w / 2, -h / 2, w, h, 2);
      ctx.fillStyle = isDark() ? "#2e2822" : "#f4ebd7";
      ctx.fill();
      ctx.strokeStyle = isDark() ? "rgba(226,198,140,0.4)" : "rgba(86,62,38,0.34)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      /* Mini technical joinery wireframe */
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = isDark() ? "rgba(207,165,84,0.55)" : "rgba(74,56,42,0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2 + 12, -h / 2 + 22, w * 0.42, h * 0.42);
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 12, -h / 2 + 22);
      ctx.lineTo(-w / 2 + 24, -h / 2 + 12);
      ctx.lineTo(-w / 2 + 24 + w * 0.42, -h / 2 + 12);
      ctx.lineTo(-w / 2 + 12 + w * 0.42, -h / 2 + 22);
      ctx.stroke();

      /* Brass thumbtack */
      ctx.beginPath();
      ctx.arc(0, -h / 2 + 9, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#c9a150";
      ctx.fill();
      ctx.strokeStyle = "#7a5b1e";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      /* Hardwood sample block with contrasting joinery teeth */
      var tg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      tg.addColorStop(0, isDark() ? "#84603e" : "#cba06d");
      tg.addColorStop(1, isDark() ? "#5e4128" : "#ab7d4c");
      roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
      ctx.fillStyle = tg;
      ctx.fill();

      /* Contrasting walnut joint teeth along side/top */
      ctx.shadowColor = "transparent";
      ctx.fillStyle = isDark() ? "#2e1d12" : "#5e3d24";
      if (item.joint === "dovetail" || item.joint === "halfblind") {
        var teeth = 3;
        var span = w / teeth;
        for (var i = 0; i < teeth; i++) {
          var sx = -w / 2 + i * span;
          ctx.beginPath();
          ctx.moveTo(sx + span * 0.22, -h / 2);
          ctx.lineTo(sx + span * 0.78, -h / 2);
          ctx.lineTo(sx + span * 0.64, -h / 2 + 18);
          ctx.lineTo(sx + span * 0.36, -h / 2 + 18);
          ctx.closePath();
          ctx.fill();
        }
      } else if (item.joint === "mortise") {
        roundedRectPath(ctx, -18, -10, 36, 20, 2);
        ctx.fill();
        /* Wooden dowel peg */
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#e6cfa2";
        ctx.fill();
      } else if (item.joint === "boxjoint") {
        for (var b = 0; b < 3; b++) {
          ctx.fillRect(w / 2 - 16, -h / 2 + 10 + b * 21, 16, 11);
        }
      } else {
        ctx.fillRect(-w / 2 + 14, -h / 2, w - 28, 12);
      }

      /* Bevel rim highlight */
      roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
      ctx.strokeStyle = lift > 0.05 ? "#e5c170" : "rgba(255,244,220,0.34)";
      ctx.lineWidth = lift > 0.05 ? 1.8 : 1;
      ctx.stroke();
    }

    /* Joint Code Stamp + concise title */
    ctx.shadowColor = "transparent";
    var isDrawing = item.joint === "drawing";
    ctx.fillStyle = isDrawing ? (isDark() ? "#e5c170" : "#8a4628") : (isDark() ? "#f3e2be" : "#3a2412");
    ctx.font = "600 11px 'Noto Sans Mono CJK SC', monospace";
    ctx.textAlign = "left";
    ctx.fillText(item.code, -w / 2 + 12, h / 2 - 26);

    ctx.fillStyle = isDrawing ? (isDark() ? "#f2e7d5" : "#2b2018") : (isDark() ? "#f8efe2" : "#24160a");
    ctx.font = "600 " + (isPortrait ? "12.5px" : "13px") + " 'Noto Serif CJK SC', serif";
    var shortTitle = item.title.length > 9 ? item.title.slice(0, 9) + "…" : item.title;
    ctx.fillText(shortTitle, -w / 2 + 12, h / 2 - 10);
  }

  function drawRingsObject(item, lift) {
    var r = item.w * 0.44;
    /* Lower stacked discs */
    for (var s = 2; s >= 0; s--) {
      var oy = s * -5;
      var ox = s * -3;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fillStyle = s === 0 ? "#d9b787" : s === 1 ? "#c29963" : "#a87e4b";
      ctx.fill();
      ctx.strokeStyle = lift > 0.05 && s === 0 ? "#e5c170" : "#5a3b20";
      ctx.lineWidth = s === 0 ? 4 : 2.5;
      ctx.stroke();
    }
    ctx.shadowColor = "transparent";
    /* Concentric growth rings on top disc */
    var topX = -6, topY = -10;
    for (var ring = 0.22; ring <= 0.85; ring += 0.16) {
      ctx.beginPath();
      ctx.arc(topX, topY, r * ring, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(92, 58, 28, 0.34)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.fillStyle = "#35200e";
    ctx.font = "700 13px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("年轮", topX, topY + 2);
    ctx.font = "600 10px 'Noto Sans Mono CJK SC', monospace";
    ctx.fillText(archiveYears[0] || "2026", topX, topY + 16);
  }

  function drawScrapsObject(item, lift) {
    var w = item.w, h = item.h;
    ctx.save();
    ctx.rotate(-0.08);
    roundedRectPath(ctx, -w / 2 + 8, -h / 2 - 4, w - 12, h - 8, 2);
    ctx.fillStyle = isDark() ? "#3d332a" : "#efe5cf";
    ctx.fill();
    ctx.restore();

    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 2);
    ctx.fillStyle = isDark() ? "#463a2f" : "#fbf4e3";
    ctx.fill();
    ctx.strokeStyle = lift > 0.05 ? "#e5c170" : "rgba(90,68,46,0.3)";
    ctx.lineWidth = lift > 0.05 ? 1.6 : 1;
    ctx.stroke();

    ctx.shadowColor = "transparent";
    ctx.strokeStyle = isDark() ? "rgba(220,200,170,0.22)" : "rgba(90,74,58,0.22)";
    for (var l = 0; l < 3; l++) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 14, -h / 2 + 22 + l * 14);
      ctx.lineTo(w / 2 - 14, -h / 2 + 22 + l * 14);
      ctx.stroke();
    }
    ctx.fillStyle = isDark() ? "#f1e3cb" : "#3a2b1e";
    ctx.font = "600 12.5px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "left";
    ctx.fillText("随记 · 下料单", -w / 2 + 14, h / 2 - 14);
  }

  function drawSwatchesObject(item, lift) {
    var w = item.w, h = item.h;
    var pair = item.sub === "cat"
      ? [
          { name: "胡桃", fill: "#5a3b24", text: "#f2e4ce" },
          { name: "樱桃", fill: "#94462c", text: "#f7e9d8" }
        ]
      : [
          { name: "枫木", fill: "#e0c292", text: "#382513" },
          { name: "橡木", fill: "#a47c4c", text: "#faf0de" }
        ];
    var pw = (w - 10) / 2;
    pair.forEach(function (sw, idx) {
      var px = -w / 2 + idx * (pw + 10);
      roundedRectPath(ctx, px, -h / 2, pw, h, 3);
      ctx.fillStyle = sw.fill;
      ctx.fill();
      ctx.strokeStyle = lift > 0.05 ? "#e5c170" : "rgba(0,0,0,0.18)";
      ctx.lineWidth = lift > 0.05 ? 1.5 : 1;
      ctx.stroke();

      /* Brass eyelet */
      ctx.shadowColor = "transparent";
      ctx.beginPath();
      ctx.arc(px + pw / 2, -h / 2 + 11, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = "#d9b563";
      ctx.fill();

      ctx.fillStyle = sw.text;
      ctx.font = "600 13px 'Noto Serif CJK SC', serif";
      ctx.textAlign = "center";
      ctx.fillText(sw.name, px + pw / 2, 12);
    });
  }

  function drawBrandTagsObject(item, lift) {
    var w = item.w, h = item.h;
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.fillStyle = isDark() ? "#3d2d22" : "#b98e62";
    ctx.fill();
    ctx.strokeStyle = lift > 0.05 ? "#e5c170" : "#5e3e24";
    ctx.lineWidth = lift > 0.05 ? 1.8 : 1.3;
    ctx.stroke();

    ctx.shadowColor = "transparent";
    /* Brand-iron circular stamp */
    ctx.beginPath();
    ctx.arc(0, -4, 16, 0, Math.PI * 2);
    ctx.strokeStyle = isDark() ? "rgba(230,196,130,0.6)" : "rgba(52,28,12,0.7)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = isDark() ? "#f1e0c2" : "#321c0c";
    ctx.font = "700 11.5px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("邻坊", 0, 0);
    ctx.font = "500 10.5px 'Noto Sans Mono CJK SC', monospace";
    ctx.fillText("友链", 0, h / 2 - 9);
  }

  function drawBrassPlateObject(item, lift) {
    var w = item.w, h = item.h;
    var bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    bg.addColorStop(0, lift > 0.05 ? "#ebd08b" : "#dec078");
    bg.addColorStop(0.5, "#b78e3b");
    bg.addColorStop(1, "#8f6b24");
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = "#6e4f16";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.shadowColor = "transparent";
    /* Inner hairline engraving border */
    ctx.strokeStyle = "rgba(62,40,8,0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14);

    /* 4 slotted corner screws */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pt) {
      var sx = pt[0] * (w / 2 - 11);
      var sy = pt[1] * (h / 2 - 11);
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#6b4c14";
      ctx.fill();
    });

    ctx.fillStyle = "#2f1e06";
    ctx.font = "700 13.5px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.fillText(benchTitle.slice(0, 4), 0, 2);
    ctx.font = "600 10px 'Noto Sans Mono CJK SC', monospace";
    ctx.fillText("关于", 0, 17);
  }

  function drawLedgerObject(item, lift) {
    var w = item.w, h = item.h;
    /* Oiled-leather outer cover */
    roundedRectPath(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.fillStyle = "#4d2e1b";
    ctx.fill();
    ctx.strokeStyle = lift > 0.05 ? "#e5c170" : "#2f1b0e";
    ctx.lineWidth = lift > 0.05 ? 1.8 : 1.4;
    ctx.stroke();

    ctx.shadowColor = "transparent";
    /* Open cream pages */
    var pad = 7;
    ctx.fillStyle = "#f7efdf";
    ctx.fillRect(-w / 2 + pad, -h / 2 + pad, w / 2 - pad - 1, h - pad * 2);
    ctx.fillRect(1, -h / 2 + pad, w / 2 - pad - 1, h - pad * 2);

    /* Spine crease */
    ctx.fillStyle = "rgba(56, 34, 18, 0.25)";
    ctx.fillRect(-2, -h / 2 + pad, 4, h - pad * 2);

    /* Reddish-brown ribbon bookmark */
    ctx.fillStyle = "#94462c";
    ctx.fillRect(2, -h / 2 + pad, 4, h - pad + 4);

    /* Subtle ruled lines */
    ctx.strokeStyle = "rgba(92, 70, 50, 0.22)";
    ctx.lineWidth = 0.8;
    for (var y = -h / 2 + 20; y < h / 2 - 14; y += 11) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + pad + 6, y);
      ctx.lineTo(-8, y);
      ctx.moveTo(10, y);
      ctx.lineTo(w / 2 - pad - 6, y);
      ctx.stroke();
    }

    ctx.fillStyle = "#3f2818";
    ctx.font = "600 12px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("工坊", -w / 4 + 2, -h / 2 + 28);
    ctx.fillText("留言", w / 4 - 2, -h / 2 + 28);
  }

  /* ========================================================================
     5. Render Loop & Hit Testing
     ======================================================================== */
  function renderFrame() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    drawAmbientProps();

    var needsMoreFrames = false;
    items.forEach(function (item) {
      var target = item.id === hoveredId ? 1 : 0;
      var cur = hoverAnim[item.id] || 0;
      var next = cur + (target - cur) * 0.22;
      if (Math.abs(next - target) > 0.01) {
        needsMoreFrames = true;
      } else {
        next = target;
      }
      hoverAnim[item.id] = next;

      ctx.save();
      ctx.translate(item.x, item.y - next * 5);
      ctx.rotate(item.rot);
      var scale = 1 + next * 0.032;
      ctx.scale(scale, scale);

      ctx.shadowColor = isDark()
        ? "rgba(0, 0, 0, " + (0.44 + next * 0.2) + ")"
        : "rgba(38, 22, 8, " + (0.24 + next * 0.14) + ")";
      ctx.shadowBlur = 10 + next * 14;
      ctx.shadowOffsetX = 3 + next * 2;
      ctx.shadowOffsetY = 6 + next * 8;

      if (item.kind === "post") drawPostObject(item, next);
      else if (item.kind === "rings") drawRingsObject(item, next);
      else if (item.kind === "scraps") drawScrapsObject(item, next);
      else if (item.kind === "swatches") drawSwatchesObject(item, next);
      else if (item.kind === "brandtags") drawBrandTagsObject(item, next);
      else if (item.kind === "brassplate") drawBrassPlateObject(item, next);
      else if (item.kind === "ledger") drawLedgerObject(item, next);

      ctx.restore();
    });

    if (needsMoreFrames) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      rafId = null;
    }
  }

  function scheduleRender() {
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  }

  function hitTest(px, py) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      var dx = px - it.x;
      var dy = py - it.y;
      var cos = Math.cos(-it.rot);
      var sin = Math.sin(-it.rot);
      var lx = dx * cos - dy * sin;
      var ly = dx * sin + dy * cos;
      var pad = isPortrait ? 6 : 2;
      if (Math.abs(lx) <= it.w / 2 + pad && Math.abs(ly) <= it.h / 2 + pad) {
        return it;
      }
    }
    return null;
  }

  function updateTooltip(hit) {
    if (!tooltip) return;
    if (!hit) {
      tooltip.classList.remove("is-visible");
      return;
    }
    var codeEl = tooltip.querySelector(".bench-tooltip-code");
    var titleEl = tooltip.querySelector(".bench-tooltip-title");
    if (codeEl) codeEl.textContent = hit.code;
    if (titleEl) titleEl.textContent = hit.title;
    tooltip.style.left = Math.min(Math.max(hit.x, 96), W - 96) + "px";
    tooltip.style.top = Math.max(hit.y - hit.h / 2, 56) + "px";
    tooltip.classList.add("is-visible");
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    isPortrait = W < 768 || W < H * 0.92;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    renderStaticBench();
    buildItems();
    scheduleRender();
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
    var hit = hitTest(mouseX, mouseY);
    var nextId = hit ? hit.id : null;
    if (nextId !== hoveredId) {
      hoveredId = nextId;
      canvas.style.cursor = hit ? "pointer" : "default";
      updateTooltip(hit);
      scheduleRender();
    }
  });

  canvas.addEventListener("pointerleave", function () {
    hoveredId = null;
    canvas.style.cursor = "default";
    updateTooltip(null);
    scheduleRender();
  });

  canvas.addEventListener("click", function (e) {
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.href) {
      window.location.href = hit.href;
    }
  });

  window.addEventListener("resize", resize);
  window.addEventListener("joinery-theme-change", function () {
    renderStaticBench();
    scheduleRender();
  });

  resize();
})();
