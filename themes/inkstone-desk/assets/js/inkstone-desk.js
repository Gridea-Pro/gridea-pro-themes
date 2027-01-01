/* inkstone-desk.js — Procedural Canvas 2D PBR-style overhead scholar's desk engine
 * Zero external CDN dependencies. Responsive landscape (desktop) & portrait (mobile).
 */
(function () {
  "use strict";

  var canvas = document.getElementById("inkstone-desk");
  if (!canvas) return;
  var ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  var hitLayer = document.getElementById("desk-hit-layer");
  var hoverPill = document.getElementById("desk-hover-pill");
  var dataEl = document.getElementById("inkstone-desk-data");

  var deskData = { posts: [], archiveYears: [], memoCount: 0, siteName: "砚台" };
  if (dataEl) {
    try {
      deskData = JSON.parse(dataEl.textContent || "{}");
    } catch (e) {}
  }

  var opts = {
    bambooShadow: canvas.getAttribute("data-shadow") !== "false",
    inkRipple: canvas.getAttribute("data-ripple") !== "false"
  };

  // Deterministic PRNG for procedural textures
  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var W = 1200;
  var H = 800;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var isPortrait = false;
  var hoveredId = null;
  var activeObjects = [];
  var staticCanvas = document.createElement("canvas");
  var staticCtx = staticCanvas.getContext("2d");
  var inkPoolCenter = { x: 0.25, y: 0.3, rx: 0.06, ry: 0.085 };
  var animFrame = 0;
  var startTime = performance.now();

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  // Define normalized layout coordinates for desktop vs mobile portrait
  function computeLayout(w, h) {
    isPortrait = w < 720 || h / w > 1.15;
    var posts = Array.isArray(deskData.posts) ? deskData.posts.slice(0, isPortrait ? 4 : 6) : [];
    var objs = [];

    if (!isPortrait) {
      // Main Xuan paper sheet
      var px = 0.27, py = 0.11, pw = 0.56, ph = 0.78;
      // Archive rolled scrolls rack on left
      objs.push({
        id: "archives",
        type: "scrolls",
        label: "编年卷轴 · 归档",
        sub: (deskData.archiveYears && deskData.archiveYears.length ? deskData.archiveYears.length + " 卷" : "历年篇章"),
        href: "/archives/",
        x: 0.035, y: 0.08, w: 0.18, h: 0.31
      });
      // Folded poem memos lower-left
      objs.push({
        id: "memos",
        type: "memos",
        label: "折笺草稿 · 随记",
        sub: (deskData.memoCount ? deskData.memoCount + " 则" : "片羽碎墨"),
        href: "/memos/",
        x: 0.04, y: 0.61, w: 0.175, h: 0.26
      });
      // Cinnabar stone seals (楷 / 行 / 草 / 印)
      objs.push({
        id: "tags",
        type: "seals-tags",
        label: "朱砂印文 · 标签",
        sub: "楷 · 行 · 草",
        href: "/tags/",
        x: 0.305, y: 0.745, w: 0.165, h: 0.11
      });
      objs.push({
        id: "categories",
        type: "seal-cat",
        label: "石印门类 · 分类",
        sub: "印",
        href: "/categories/",
        x: 0.495, y: 0.75, w: 0.075, h: 0.10
      });
      // Brass studio plaque / About
      objs.push({
        id: "about",
        type: "plaque",
        label: "砚铭铜牌 · 关于",
        sub: deskData.siteName || "砚台",
        href: "/about/",
        x: 0.855, y: 0.07, w: 0.11, h: 0.22
      });
      // Side scholar-exchange seal impressions / Links
      objs.push({
        id: "links",
        type: "links-strip",
        label: "翰墨印痕 · 友链",
        sub: "同道 exchange",
        href: "/links/",
        x: 0.86, y: 0.33, w: 0.105, h: 0.29
      });
      // Open stitched thread-bound guest album / Guestbook
      objs.push({
        id: "guestbook",
        type: "album",
        label: "题跋册 · 留言",
        sub: "展卷留墨",
        href: "/guestbook/",
        x: 0.79, y: 0.67, w: 0.165, h: 0.23
      });

      // Calligraphic Xuan paper slips for recent posts cleanly arranged in 3x2 grid on the main sheet
      var slipPositions = [
        { x: 0.305, y: 0.145, w: 0.21, h: 0.17, rot: -0.016 },
        { x: 0.545, y: 0.148, w: 0.21, h: 0.17, rot: 0.015 },
        { x: 0.315, y: 0.345, w: 0.21, h: 0.17, rot: 0.014 },
        { x: 0.555, y: 0.350, w: 0.21, h: 0.17, rot: -0.015 },
        { x: 0.305, y: 0.548, w: 0.21, h: 0.16, rot: -0.012 },
        { x: 0.545, y: 0.552, w: 0.21, h: 0.16, rot: 0.016 }
      ];
      for (var i = 0; i < posts.length; i++) {
        var sp = slipPositions[i];
        objs.push({
          id: "post-" + i,
          type: "post-slip",
          label: posts[i].title || "无题墨稿",
          sub: posts[i].date || "",
          seal: posts[i].tag || "墨",
          href: posts[i].link || (document.documentElement.dataset.postList || "/post/"),
          x: sp.x, y: sp.y, w: sp.w, h: sp.h, rot: sp.rot,
          excerpt: posts[i].excerpt || ""
        });
      }
      // If fewer than 4 posts, link directly to blog
      if (posts.length === 0) {
        objs.push({
          id: "blog-main",
          type: "post-slip",
          label: "墨迹 · 全部文章",
          sub: "展纸落墨",
          seal: "文",
          href: (document.documentElement.dataset.postList || "/post/"),
          x: 0.38, y: 0.26, w: 0.28, h: 0.30, rot: -0.015,
          excerpt: "案头暂未铺纸，轻点进入全部文章"
        });
      }

      // Inkstone pool position (decorative PBR anchor)
      inkPoolCenter = { x: 0.145, y: 0.485, rx: 0.056, ry: 0.072 };
      return { paper: { x: px, y: py, w: pw, h: ph }, objs: objs };
    } else {
      // Portrait 390x844 mobile layout — generous >=44px touch targets
      var mpx = 0.06, mpy = 0.14, mpw = 0.88, mph = 0.62;
      objs.push({
        id: "archives",
        type: "scrolls",
        label: "编年卷轴 · 归档",
        sub: "归档",
        href: "/archives/",
        x: 0.06, y: 0.03, w: 0.42, h: 0.095
      });
      objs.push({
        id: "about",
        type: "plaque",
        label: "砚铭铜牌 · 关于",
        sub: "关于",
        href: "/about/",
        x: 0.54, y: 0.03, w: 0.40, h: 0.095
      });
      var mSlips = [
        { x: 0.10, y: 0.175, w: 0.37, h: 0.19, rot: -0.02 },
        { x: 0.52, y: 0.18, w: 0.37, h: 0.19, rot: 0.022 },
        { x: 0.11, y: 0.39, w: 0.37, h: 0.19, rot: 0.018 },
        { x: 0.52, y: 0.395, w: 0.37, h: 0.19, rot: -0.02 }
      ];
      for (var j = 0; j < posts.length; j++) {
        var ms = mSlips[j];
        objs.push({
          id: "post-" + j,
          type: "post-slip",
          label: posts[j].title || "无题墨稿",
          sub: posts[j].date || "",
          seal: posts[j].tag || "墨",
          href: posts[j].link || (document.documentElement.dataset.postList || "/post/"),
          x: ms.x, y: ms.y, w: ms.w, h: ms.h, rot: ms.rot
        });
      }
      if (posts.length === 0) {
        objs.push({
          id: "blog-main",
          type: "post-slip",
          label: "墨迹 · 全部文章",
          sub: "展纸落墨",
          seal: "文",
          href: (document.documentElement.dataset.postList || "/post/"),
          x: 0.16, y: 0.24, w: 0.68, h: 0.24, rot: -0.01
        });
      }
      objs.push({
        id: "tags",
        type: "seals-tags",
        label: "标签",
        sub: "楷行草",
        href: "/tags/",
        x: 0.09, y: 0.615, w: 0.38, h: 0.11
      });
      objs.push({
        id: "categories",
        type: "seal-cat",
        label: "分类",
        sub: "印",
        href: "/categories/",
        x: 0.52, y: 0.615, w: 0.18, h: 0.11
      });
      objs.push({
        id: "memos",
        type: "memos",
        label: "随记",
        sub: "便笺",
        href: "/memos/",
        x: 0.06, y: 0.785, w: 0.26, h: 0.11
      });
      objs.push({
        id: "links",
        type: "links-strip",
        label: "友链",
        sub: "印痕",
        href: "/links/",
        x: 0.36, y: 0.785, w: 0.26, h: 0.11
      });
      objs.push({
        id: "guestbook",
        type: "album",
        label: "题跋册",
        sub: "留言",
        href: "/guestbook/",
        x: 0.66, y: 0.785, w: 0.27, h: 0.11
      });
      inkPoolCenter = { x: 0.80, y: 0.67, rx: 0.09, ry: 0.05 };
      return { paper: { x: mpx, y: mpy, w: mpw, h: mph }, objs: objs };
    }
  }

  function roundedRectPath(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Draw woven wool felt desk surface
  function drawFeltMat(c, w, h, dark) {
    var grad = c.createRadialGradient(w * 0.42, h * 0.44, Math.min(w, h) * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.76);
    if (dark) {
      grad.addColorStop(0, "#1c1b18");
      grad.addColorStop(0.65, "#151412");
      grad.addColorStop(1, "#0d0c0b");
    } else {
      grad.addColorStop(0, "#2f2c27");
      grad.addColorStop(0.6, "#24221e");
      grad.addColorStop(1, "#181714");
    }
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);

    var rand = mulberry32(23001);
    c.save();
    // Subtle woven cross-hatch
    c.strokeStyle = dark ? "rgba(255,248,235,0.018)" : "rgba(255,245,228,0.025)";
    c.lineWidth = 1;
    var step = isPortrait ? 6 : 7;
    for (var x = 0; x < w; x += step) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + (rand() - 0.5) * 3, h);
      c.stroke();
    }
    // Fine wool fiber flecks
    var fibers = isPortrait ? 900 : 2200;
    for (var i = 0; i < fibers; i++) {
      var fx = rand() * w;
      var fy = rand() * h;
      var fl = 2 + rand() * 7;
      var ang = rand() * Math.PI;
      c.strokeStyle = rand() > 0.5
        ? "rgba(215,205,186," + (0.02 + rand() * 0.045) + ")"
        : "rgba(10,9,8," + (0.05 + rand() * 0.08) + ")";
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(fx + Math.cos(ang) * fl, fy + Math.sin(ang) * fl);
      c.stroke();
    }
    c.restore();
  }

  // Draw warm raw Xuan paper sheet with feathered cotton fiber flecks
  function drawXuanPaper(c, x, y, w, h, dark, rot, seed, isMain) {
    c.save();
    c.translate(x + w / 2, y + h / 2);
    if (rot) c.rotate(rot);

    // Soft cast shadow on felt / sheet
    c.shadowColor = "rgba(0,0,0," + (dark ? 0.58 : 0.42) + ")";
    c.shadowBlur = isMain ? 28 : 14;
    c.shadowOffsetX = isMain ? 4 : 2;
    c.shadowOffsetY = isMain ? 8 : 5;

    var pg = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    if (dark) {
      pg.addColorStop(0, isMain ? "#2d2a25" : "#35312b");
      pg.addColorStop(0.55, isMain ? "#282520" : "#302c26");
      pg.addColorStop(1, isMain ? "#221f1b" : "#292620");
    } else {
      pg.addColorStop(0, isMain ? "#f7f2e8" : "#fbf7ee");
      pg.addColorStop(0.5, isMain ? "#f2ebdc" : "#f5eedf");
      pg.addColorStop(1, isMain ? "#e9dfd0" : "#ece2d1");
    }
    c.fillStyle = pg;

    // Slight hand-deckled organic edge
    var rand = mulberry32(seed || 101);
    c.beginPath();
    c.moveTo(-w / 2, -h / 2);
    var segs = isMain ? 22 : 10;
    for (var i = 1; i <= segs; i++) {
      c.lineTo(-w / 2 + (w * i) / segs, -h / 2 + (rand() - 0.5) * 2.2);
    }
    for (var j = 1; j <= segs; j++) {
      c.lineTo(w / 2 + (rand() - 0.5) * 2.2, -h / 2 + (h * j) / segs);
    }
    for (var k = segs - 1; k >= 0; k--) {
      c.lineTo(-w / 2 + (w * k) / segs, h / 2 + (rand() - 0.5) * 2.2);
    }
    for (var m = segs - 1; m >= 0; m--) {
      c.lineTo(-w / 2 + (rand() - 0.5) * 2.2, -h / 2 + (h * m) / segs);
    }
    c.closePath();
    c.fill();
    c.shadowColor = "transparent";

    // Inner deckle edge highlight
    c.strokeStyle = dark ? "rgba(232,220,198,0.08)" : "rgba(180,158,125,0.28)";
    c.lineWidth = 1;
    c.stroke();

    // Subtle bark/cotton fiber flecks
    var fCount = isMain ? (isPortrait ? 180 : 420) : 55;
    for (var f = 0; f < fCount; f++) {
      var fx = (rand() - 0.5) * (w - 8);
      var fy = (rand() - 0.5) * (h - 8);
      var fl = 3 + rand() * 14;
      var fa = rand() * Math.PI;
      c.strokeStyle = dark
        ? "rgba(220,206,182," + (0.025 + rand() * 0.04) + ")"
        : "rgba(162,140,112," + (0.05 + rand() * 0.09) + ")";
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(fx, fy);
      c.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
      c.stroke();
    }

    // Subtle warm ink-wash watermark corner on main sheet
    if (isMain) {
      var wg = c.createRadialGradient(-w * 0.34, h * 0.28, 10, -w * 0.34, h * 0.28, w * 0.32);
      wg.addColorStop(0, dark ? "rgba(16,15,14,0.22)" : "rgba(85,82,74,0.05)");
      wg.addColorStop(1, "rgba(85,82,74,0)");
      c.fillStyle = wg;
      c.fillRect(-w / 2, -h / 2, w, h);

      // Subtle ruled writing lines (乌丝栏)
      c.strokeStyle = dark ? "rgba(218,204,178,0.055)" : "rgba(148,128,100,0.12)";
      c.lineWidth = 0.8;
      var pad = Math.min(w, h) * 0.055;
      c.strokeRect(-w / 2 + pad, -h / 2 + pad, w - pad * 2, h - pad * 2);
      c.strokeRect(-w / 2 + pad + 4, -h / 2 + pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2);
    }

    c.restore();
  }

  // Draw carved She/Duan slate inkstone with glossy wet ink pool
  function drawInkstone(c, cx, cy, rx, ry, dark) {
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.08);
    var w = rx * 2.5;
    var h = ry * 2.65;

    c.shadowColor = "rgba(0,0,0,0.58)";
    c.shadowBlur = 22;
    c.shadowOffsetX = 5;
    c.shadowOffsetY = 9;

    // Outer stone body
    var sg = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    sg.addColorStop(0, "#3b3d40");
    sg.addColorStop(0.45, "#26282b");
    sg.addColorStop(1, "#18191b");
    c.fillStyle = sg;
    roundedRectPath(c, -w / 2, -h / 2, w, h, w * 0.16);
    c.fill();
    c.shadowColor = "transparent";

    // Mineral grain & subtle She gold flecks (金星)
    var rand = mulberry32(4409);
    for (var i = 0; i < 65; i++) {
      var gx = (rand() - 0.5) * (w - 8);
      var gy = (rand() - 0.5) * (h - 8);
      c.fillStyle = rand() > 0.85
        ? "rgba(212,182,118," + (0.16 + rand() * 0.2) + ")"
        : "rgba(255,255,255," + (0.02 + rand() * 0.04) + ")";
      c.fillRect(gx, gy, 1.5, 1.2);
    }

    // Carved inner rim bevel
    c.strokeStyle = "rgba(180,185,190,0.22)";
    c.lineWidth = 1.6;
    roundedRectPath(c, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, w * 0.13);
    c.stroke();

    // Recessed grinding surface (砚堂)
    var yg = c.createRadialGradient(0, h * 0.12, 4, 0, h * 0.12, w * 0.55);
    yg.addColorStop(0, "#1c1d1f");
    yg.addColorStop(1, "#111214");
    c.fillStyle = yg;
    roundedRectPath(c, -w * 0.39, -h * 0.38, w * 0.78, h * 0.78, w * 0.11);
    c.fill();

    // Deep ink pool (砚池) at top half
    var poolY = -h * 0.14;
    var ipg = c.createRadialGradient(-w * 0.08, poolY - h * 0.05, 2, 0, poolY, rx * 0.85);
    ipg.addColorStop(0, "#1d2024");
    ipg.addColorStop(0.55, "#0b0c0d");
    ipg.addColorStop(1, "#050607");
    c.fillStyle = ipg;
    c.beginPath();
    c.ellipse(0, poolY, rx * 0.72, ry * 0.48, 0, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  // Draw pine-soot inkstick (松烟墨锭)
  function drawInkstick(c, x, y, len, thick, dark) {
    c.save();
    c.translate(x, y);
    c.rotate(0.46);
    c.shadowColor = "rgba(0,0,0,0.48)";
    c.shadowBlur = 12;
    c.shadowOffsetX = 3;
    c.shadowOffsetY = 5;

    var g = c.createLinearGradient(0, -thick / 2, 0, thick / 2);
    g.addColorStop(0, "#312f2d");
    g.addColorStop(0.35, "#1d1c1a");
    g.addColorStop(1, "#11100f");
    c.fillStyle = g;
    roundedRectPath(c, -len / 2, -thick / 2, len, thick, 3);
    c.fill();
    c.shadowColor = "transparent";

    // Antique gold border & inscription
    c.strokeStyle = "rgba(197,162,93,0.45)";
    c.lineWidth = 0.8;
    c.strokeRect(-len / 2 + 5, -thick / 2 + 3.5, len - 10, thick - 7);

    c.fillStyle = "rgba(212,178,108,0.82)";
    c.font = Math.max(9, Math.round(thick * 0.46)) + "px 'Noto Serif CJK SC', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("松烟", 0, 0.5);
    c.restore();
  }

  // Draw pale celadon water dropper (青瓷水滴)
  function drawCeladonDropper(c, cx, cy, r, dark) {
    c.save();
    c.translate(cx, cy);
    c.shadowColor = "rgba(0,0,0,0.42)";
    c.shadowBlur = 14;
    c.shadowOffsetX = 3;
    c.shadowOffsetY = 6;

    // Tiny spout
    c.fillStyle = dark ? "#6e8878" : "#9db5a5";
    c.beginPath();
    c.moveTo(r * 0.55, -r * 0.25);
    c.lineTo(r * 1.15, -r * 0.05);
    c.lineTo(r * 0.58, r * 0.18);
    c.closePath();
    c.fill();

    var cg = c.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
    if (dark) {
      cg.addColorStop(0, "#a8c1b1");
      cg.addColorStop(0.55, "#6c8777");
      cg.addColorStop(1, "#45594d");
    } else {
      cg.addColorStop(0, "#e2ede6");
      cg.addColorStop(0.42, "#b5caba");
      cg.addColorStop(0.85, "#839d8c");
      cg.addColorStop(1, "#5c7465");
    }
    c.fillStyle = cg;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = "transparent";

    // Glaze aperture
    c.fillStyle = "rgba(38,48,42,0.75)";
    c.beginPath();
    c.arc(-r * 0.08, 0, r * 0.22, 0, Math.PI * 2);
    c.fill();

    // Specular glaze arc
    c.strokeStyle = "rgba(255,255,255,0.48)";
    c.lineWidth = Math.max(1.5, r * 0.09);
    c.beginPath();
    c.arc(0, 0, r * 0.68, -Math.PI * 0.85, -Math.PI * 0.45);
    c.stroke();
    c.restore();
  }

  // Draw bamboo brush on porcelain rest
  function drawBrushAndRest(c, x, y, len, dark) {
    c.save();
    // Porcelain rest
    c.save();
    c.translate(x + len * 0.22, y - 6);
    c.rotate(-0.14);
    c.shadowColor = "rgba(0,0,0,0.35)";
    c.shadowBlur = 10;
    c.shadowOffsetY = 4;
    var rGrad = c.createLinearGradient(-22, 0, 22, 0);
    rGrad.addColorStop(0, "#c8d4cf");
    rGrad.addColorStop(0.5, "#edf2ef");
    rGrad.addColorStop(1, "#a7b8b1");
    c.fillStyle = rGrad;
    roundedRectPath(c, -26, -7, 52, 14, 7);
    c.fill();
    c.restore();

    // Bamboo shaft
    c.translate(x, y);
    c.rotate(0.72);
    c.shadowColor = "rgba(0,0,0,0.42)";
    c.shadowBlur = 10;
    c.shadowOffsetY = 5;
    var bGrad = c.createLinearGradient(0, -4.5, 0, 4.5);
    bGrad.addColorStop(0, "#d1b785");
    bGrad.addColorStop(0.45, "#a98c59");
    bGrad.addColorStop(1, "#6f5936");
    c.fillStyle = bGrad;
    roundedRectPath(c, -len * 0.68, -4.2, len * 0.92, 8.4, 3);
    c.fill();
    c.shadowColor = "transparent";

    // Bamboo nodes
    c.strokeStyle = "rgba(75,56,30,0.55)";
    c.lineWidth = 1.4;
    for (var n = -0.5; n <= 0.1; n += 0.28) {
      c.beginPath();
      c.moveTo(len * n, -4.5);
      c.lineTo(len * n, 4.5);
      c.stroke();
    }

    // Ivory/horn ferrule
    c.fillStyle = "#e8e0cf";
    c.fillRect(len * 0.22, -4.8, 12, 9.6);

    // Inked brush bristle tip
    var tipG = c.createLinearGradient(len * 0.22 + 12, 0, len * 0.22 + 44, 0);
    tipG.addColorStop(0, "#2f2c28");
    tipG.addColorStop(0.45, "#151412");
    tipG.addColorStop(1, "#090908");
    c.fillStyle = tipG;
    c.beginPath();
    c.moveTo(len * 0.22 + 12, -5.2);
    c.quadraticCurveTo(len * 0.22 + 28, -5.8, len * 0.22 + 46, 0);
    c.quadraticCurveTo(len * 0.22 + 28, 5.8, len * 0.22 + 12, 5.2);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Draw vermilion seal paste box (印泥)
  function drawVermilionBox(c, cx, cy, r, dark) {
    c.save();
    c.translate(cx, cy);
    c.shadowColor = "rgba(0,0,0,0.45)";
    c.shadowBlur = 14;
    c.shadowOffsetY = 5;

    // Ceramic rim
    c.fillStyle = dark ? "#cfd3ce" : "#eef0eb";
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = "transparent";

    // Inner cinnabar paste
    var pg = c.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r * 0.8);
    pg.addColorStop(0, "#cb4031");
    pg.addColorStop(0.65, "#9e291e");
    pg.addColorStop(1, "#701912");
    c.fillStyle = pg;
    c.beginPath();
    c.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    c.fill();

    // Blue-white porcelain rim accent
    c.strokeStyle = "rgba(74,104,122,0.5)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Draw rolled archive scrolls
  function drawScrollRack(c, obj, w, h, dark, hover) {
    var x = obj.x * w, y = obj.y * h, ow = obj.w * w, oh = obj.h * h;
    c.save();
    var years = (deskData.archiveYears && deskData.archiveYears.length)
      ? deskData.archiveYears.slice(0, isPortrait ? 3 : 4)
      : ["2026", "2025", "2024"];

    if (isPortrait) {
      // Compact horizontal rolled scrolls for mobile header slot
      var sh = Math.max(14, (oh - 12) / years.length);
      for (var i = 0; i < years.length; i++) {
        var sy = y + 4 + i * sh;
        var g = c.createLinearGradient(x, sy, x, sy + sh - 4);
        g.addColorStop(0, "#f2eadb");
        g.addColorStop(0.55, "#dfd2bc");
        g.addColorStop(1, "#b8a68a");
        c.fillStyle = g;
        roundedRectPath(c, x, sy, ow, sh - 4, 4);
        c.fill();
        c.fillStyle = "#a83226";
        c.fillRect(x + ow * 0.22, sy, 4, sh - 4);
      }
      c.fillStyle = dark ? "#2d2a25" : "#faf6ee";
      c.strokeStyle = dark ? "rgba(232,223,208,0.22)" : "rgba(130,110,82,0.45)";
      c.lineWidth = 1;
      roundedRectPath(c, x + ow - 68, y + oh / 2 - 12, 62, 24, 2);
      c.fill();
      c.stroke();
      c.fillStyle = dark ? "#e8dfd0" : "#2b2520";
      c.font = "600 11.5px 'Noto Serif CJK SC', serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("卷轴归档", x + ow - 37, y + oh / 2);
    } else {
      // Vertical silk-tied rolled scroll tubes stacked horizontally
      var count = years.length;
      var gap = 8;
      var tubeH = Math.min(28, (oh - gap * (count - 1)) / count);
      for (var j = 0; j < count; j++) {
        var ty = y + j * (tubeH + gap) + (hover ? -2 : 0);
        c.shadowColor = "rgba(0,0,0,0.45)";
        c.shadowBlur = hover ? 16 : 10;
        c.shadowOffsetY = 4;
        var tg = c.createLinearGradient(x, ty, x, ty + tubeH);
        tg.addColorStop(0, "#f5ede0");
        tg.addColorStop(0.4, "#dfd1b9");
        tg.addColorStop(1, "#ad997a");
        c.fillStyle = tg;
        roundedRectPath(c, x + 6, ty, ow - 12, tubeH, tubeH * 0.42);
        c.fill();
        c.shadowColor = "transparent";

        // Rosewood scroll caps
        c.fillStyle = "#4d3524";
        c.fillRect(x, ty + 2, 8, tubeH - 4);
        c.fillRect(x + ow - 8, ty + 2, 8, tubeH - 4);

        // Vermilion silk tie
        c.fillStyle = hover ? "#c63e2f" : "#9c3024";
        c.fillRect(x + ow * 0.32, ty, 6, tubeH);

        // Paper year tag
        c.fillStyle = "#f9f5ec";
        c.fillRect(x + ow * 0.56, ty + 3, 44, tubeH - 6);
        c.fillStyle = "#2b2520";
        c.font = "11px 'Noto Serif CJK SC', serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(years[j]), x + ow * 0.56 + 22, ty + tubeH / 2 + 0.5);
      }
    }
    c.restore();
  }

  // Draw folded poem memos
  function drawMemos(c, obj, w, h, dark, hover) {
    var x = obj.x * w, y = obj.y * h, ow = obj.w * w, oh = obj.h * h;
    drawXuanPaper(c, x + 4, y + 6, ow - 8, oh - 10, dark, -0.06, 701, false);
    drawXuanPaper(c, x + 10, y + 10, ow - 16, oh - 16, dark, 0.04, 702, false);
    c.save();
    c.translate(x + ow / 2, y + oh / 2);
    c.rotate(0.04);
    // Crease line & tiny label
    c.strokeStyle = dark ? "rgba(220,206,182,0.12)" : "rgba(130,112,86,0.22)";
    c.beginPath();
    c.moveTo(-ow * 0.32, 0);
    c.lineTo(ow * 0.32, 0);
    c.stroke();
    c.fillStyle = dark ? "rgba(232,223,208,0.8)" : "rgba(54,44,34,0.82)";
    c.font = (isPortrait ? 12 : 13) + "px 'Noto Serif CJK SC', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(isPortrait ? "随记便笺" : "诗笺 · 随记", 0, hover ? -4 : 0);
    c.restore();
  }

  // Draw carved cinnabar stone seals (楷 / 行 / 草 / 印)
  function drawSealStamp(c, x, y, size, ch, dark, hover, shape) {
    c.save();
    c.translate(x, y);
    var s = hover ? size * 1.06 : size;
    c.fillStyle = hover ? "#b83628" : "#9f2c20";
    c.strokeStyle = hover ? "#d95645" : "#872319";
    c.lineWidth = 1.6;
    if (shape === "round") {
      c.beginPath();
      c.arc(0, 0, s / 2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      roundedRectPath(c, -s / 2, -s / 2, s, s, 3);
      c.fill();
      c.stroke();
      c.strokeStyle = "rgba(255,242,228,0.35)";
      c.lineWidth = 1;
      roundedRectPath(c, -s / 2 + 3, -s / 2 + 3, s - 6, s - 6, 1.5);
      c.stroke();
    }
    c.fillStyle = "#faf3e8";
    c.font = "bold " + Math.round(s * 0.54) + "px 'Noto Serif CJK SC', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(ch, 0, 1);
    c.restore();
  }

  // Draw engraved brass studio plaque (about)
  function drawBrassPlaque(c, obj, w, h, dark, hover) {
    var x = obj.x * w, y = obj.y * h, ow = obj.w * w, oh = obj.h * h;
    c.save();
    c.shadowColor = "rgba(0,0,0,0.48)";
    c.shadowBlur = hover ? 18 : 12;
    c.shadowOffsetY = 5;
    var bg = c.createLinearGradient(x, y, x + ow, y + oh);
    bg.addColorStop(0, hover ? "#d2b476" : "#b8995d");
    bg.addColorStop(0.5, "#8f7340");
    bg.addColorStop(1, "#69522a");
    c.fillStyle = bg;
    roundedRectPath(c, x, y, ow, oh, 5);
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = "rgba(255,240,200,0.4)";
    c.lineWidth = 1.2;
    roundedRectPath(c, x + 5, y + 5, ow - 10, oh - 10, 3);
    c.stroke();

    c.fillStyle = "#2b2112";
    c.font = "600 " + (isPortrait ? 13 : 16) + "px 'Noto Serif CJK SC', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (isPortrait) {
      c.fillText("砚铭 · 关于", x + ow / 2, y + oh / 2);
    } else {
      c.fillText("砚", x + ow / 2, y + oh * 0.34);
      c.fillText("铭", x + ow / 2, y + oh * 0.56);
      c.font = "11px 'Noto Serif CJK SC', serif";
      c.fillText("关于", x + ow / 2, y + oh * 0.78);
    }
    c.restore();
  }

  // Draw side scholar-exchange seal impressions (links)
  function drawLinksStrip(c, obj, w, h, dark, hover) {
    var x = obj.x * w, y = obj.y * h, ow = obj.w * w, oh = obj.h * h;
    drawXuanPaper(c, x, y, ow, oh, dark, 0.015, 909, false);
    c.save();
    if (isPortrait) {
      drawSealStamp(c, x + ow * 0.25, y + oh / 2, 24, "友", dark, hover, "square");
      c.fillStyle = dark ? "#e8dfd0" : "#382f25";
      c.font = "13px 'Noto Serif CJK SC', serif";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText("翰墨友链", x + ow * 0.45, y + oh / 2);
    } else {
      var chars = ["友", "墨", "斋"];
      for (var i = 0; i < chars.length; i++) {
        drawSealStamp(c, x + ow / 2, y + oh * (0.24 + i * 0.26), Math.min(34, ow * 0.36), chars[i], dark, hover, i === 1 ? "round" : "square");
      }
    }
    c.restore();
  }

  // Draw open stitched thread-bound guest album (题跋册)
  function drawGuestAlbum(c, obj, w, h, dark, hover) {
    var x = obj.x * w, y = obj.y * h, ow = obj.w * w, oh = obj.h * h;
    c.save();
    c.shadowColor = "rgba(0,0,0,0.45)";
    c.shadowBlur = hover ? 18 : 12;
    c.shadowOffsetY = 5;
    c.fillStyle = dark ? "#2a353d" : "#2e4152";
    roundedRectPath(c, x, y, ow, oh, 4);
    c.fill();
    c.shadowColor = "transparent";

    // Inner open cream pages
    var pad = isPortrait ? 5 : 8;
    c.fillStyle = dark ? "#332e27" : "#f5ede0";
    c.fillRect(x + pad, y + pad, ow - pad * 2, oh - pad * 2);

    // Center fold & thread stitching
    c.strokeStyle = dark ? "rgba(218,204,178,0.2)" : "rgba(120,100,76,0.28)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x + ow / 2, y + pad);
    c.lineTo(x + ow / 2, y + oh - pad);
    c.stroke();

    // Vertical white title strip (题签)
    c.fillStyle = dark ? "#e8dfd0" : "#2e261f";
    c.font = (isPortrait ? 12 : 14) + "px 'Noto Serif CJK SC', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (isPortrait) {
      c.fillText("题跋册", x + ow / 2, y + oh / 2);
    } else {
      c.fillText("题", x + ow * 0.75, y + oh * 0.28);
      c.fillText("跋", x + ow * 0.75, y + oh * 0.50);
      c.fillText("册", x + ow * 0.75, y + oh * 0.72);
      // Faint calligraphy mock strokes on left page
      c.strokeStyle = dark ? "rgba(220,210,192,0.35)" : "rgba(42,38,34,0.35)";
      c.lineWidth = 1.4;
      for (var l = 0; l < 3; l++) {
        var lx = x + ow * (0.20 + l * 0.09);
        c.beginPath();
        c.moveTo(lx, y + oh * 0.2);
        c.lineTo(lx, y + oh * (0.58 + (l % 2) * 0.14));
        c.stroke();
      }
    }
    c.restore();
  }

  // Draw calligraphic Xuan paper slip representing a blog post
  function drawPostSlip(c, obj, w, h, dark, hover, idx) {
    var x = obj.x * w, y = obj.y * h, ow = obj.w * w, oh = obj.h * h;
    drawXuanPaper(c, x, y + (hover ? -3 : 0), ow, oh, dark, obj.rot || 0, 1200 + idx * 31, false);

    c.save();
    c.translate(x + ow / 2, y + oh / 2 + (hover ? -3 : 0));
    if (obj.rot) c.rotate(obj.rot);

    // Subtle warm ink-wash bloom on hover
    if (hover) {
      var hg = c.createRadialGradient(0, 0, 4, 0, 0, Math.max(ow, oh) * 0.55);
      hg.addColorStop(0, "rgba(168,50,38,0.08)");
      hg.addColorStop(1, "rgba(168,50,38,0)");
      c.fillStyle = hg;
      c.fillRect(-ow / 2, -oh / 2, ow, oh);
    }

    // Subtle brush-ink title rendered on the slip
    c.fillStyle = dark ? "rgba(235,227,214,0.9)" : "rgba(38,34,29,0.88)";
    var titleSize = isPortrait ? 12.5 : Math.max(12, Math.min(15, Math.round(ow * 0.058)));
    c.font = "600 " + titleSize + "px 'Noto Serif CJK SC', serif";
    c.textAlign = "right";
    c.textBaseline = "top";

    // Wrap short Chinese title neatly without single-character orphans
    var title = String(obj.label || "无题");
    var maxChars = isPortrait ? 10 : 14;
    var lines = [];
    for (var i = 0; i < title.length && lines.length < 3; i += maxChars) {
      lines.push(title.slice(i, i + maxChars));
    }
    var tx = ow / 2 - (isPortrait ? 10 : 14);
    var ty = -oh / 2 + (isPortrait ? 12 : 16);
    for (var ln = 0; ln < lines.length; ln++) {
      c.fillText(lines[ln], tx, ty + ln * (titleSize * 1.48));
    }

    // Delicate faint ink strokes simulating calligraphy lines
    c.strokeStyle = dark ? "rgba(220,210,192,0.18)" : "rgba(52,46,38,0.14)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-ow / 2 + 12, oh / 2 - 28);
    c.lineTo(ow / 2 - 12, oh / 2 - 28);
    c.stroke();

    // Small cinnabar seal stamp bottom-left of slip
    drawSealStamp(c, -ow / 2 + 20, oh / 2 - 18, 18, (obj.seal || "墨").slice(0, 1), dark, hover, "square");

    // Date in muted ink bottom-right
    if (obj.sub) {
      c.fillStyle = dark ? "rgba(195,184,165,0.68)" : "rgba(110,98,82,0.72)";
      c.font = "10px 'Noto Sans CJK SC', sans-serif";
      c.textAlign = "right";
      c.textBaseline = "middle";
      c.fillText(obj.sub, ow / 2 - 12, oh / 2 - 18);
    }

    c.restore();
  }

  function renderStaticLayer() {
    var dark = isDark();
    staticCanvas.width = Math.round(W * DPR);
    staticCanvas.height = Math.round(H * DPR);
    staticCtx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var layout = computeLayout(W, H);
    activeObjects = layout.objs;

    // 1. Dark woven wool desk felt
    drawFeltMat(staticCtx, W, H, dark);

    // 2. Main raw Xuan paper sheet
    var p = layout.paper;
    drawXuanPaper(staticCtx, p.x * W, p.y * H, p.w * W, p.h * H, dark, 0, 303, true);

    // 3. Static scholar's studio tools (inkstone, inkstick, celadon dropper, brush, vermilion box)
    var icx = inkPoolCenter.x * W;
    var icy = inkPoolCenter.y * H;
    var irx = inkPoolCenter.rx * W;
    var iry = inkPoolCenter.ry * H;
    drawInkstone(staticCtx, icx, icy, irx, iry, dark);

    if (!isPortrait) {
      drawInkstick(staticCtx, W * 0.145, H * 0.37, W * 0.11, 22, dark);
      drawCeladonDropper(staticCtx, W * 0.24, H * 0.20, Math.min(34, W * 0.028), dark);
      drawBrushAndRest(staticCtx, W * 0.78, H * 0.24, Math.min(220, W * 0.18), dark);
      drawVermilionBox(staticCtx, W * 0.225, H * 0.76, Math.min(34, W * 0.028), dark);
    } else {
      drawCeladonDropper(staticCtx, W * 0.85, H * 0.16, 18, dark);
      drawVermilionBox(staticCtx, W * 0.905, H * 0.675, 14, dark);
    }

    // 4. Interactive objects
    for (var i = 0; i < activeObjects.length; i++) {
      var o = activeObjects[i];
      var hv = hoveredId === o.id;
      if (o.type === "scrolls") drawScrollRack(staticCtx, o, W, H, dark, hv);
      else if (o.type === "memos") drawMemos(staticCtx, o, W, H, dark, hv);
      else if (o.type === "seals-tags") {
        var scx = (o.x + o.w * 0.5) * W;
        var scy = (o.y + o.h * 0.5) * H;
        var sz = isPortrait ? 32 : Math.min(40, o.h * H * 0.48);
        var gap = sz * 1.18;
        drawSealStamp(staticCtx, scx - gap, scy, sz, "楷", dark, hv, "square");
        drawSealStamp(staticCtx, scx, scy - (isPortrait ? 0 : 4), sz, "行", dark, hv, "square");
        drawSealStamp(staticCtx, scx + gap, scy, sz, "草", dark, hv, "square");
      } else if (o.type === "seal-cat") {
        drawSealStamp(staticCtx, (o.x + o.w * 0.5) * W, (o.y + o.h * 0.5) * H, isPortrait ? 36 : Math.min(46, o.h * H * 0.56), "印", dark, hv, "round");
      } else if (o.type === "plaque") drawBrassPlaque(staticCtx, o, W, H, dark, hv);
      else if (o.type === "links-strip") drawLinksStrip(staticCtx, o, W, H, dark, hv);
      else if (o.type === "album") drawGuestAlbum(staticCtx, o, W, H, dark, hv);
      else if (o.type === "post-slip") drawPostSlip(staticCtx, o, W, H, dark, hv, i);
    }

    buildHitLayer();
  }

  function buildHitLayer() {
    if (!hitLayer) return;
    hitLayer.innerHTML = "";
    for (var i = 0; i < activeObjects.length; i++) {
      (function (o) {
        var a = document.createElement("a");
        a.href = o.href;
        a.className = "desk-hotspot";
        a.setAttribute("aria-label", o.label + (o.sub ? "（" + o.sub + "）" : ""));
        var left = o.x * 100, top = o.y * 100, width = o.w * 100, height = o.h * 100;
        a.style.left = left + "%";
        a.style.top = top + "%";
        a.style.width = width + "%";
        a.style.height = height + "%";
        a.style.minWidth = "44px";
        a.style.minHeight = "44px";

        a.addEventListener("mouseenter", function () {
          hoveredId = o.id;
          renderStaticLayer();
          showPill(o);
        });
        a.addEventListener("focus", function () {
          hoveredId = o.id;
          renderStaticLayer();
          showPill(o);
        });
        a.addEventListener("mouseleave", function () {
          hoveredId = null;
          renderStaticLayer();
          hidePill();
        });
        a.addEventListener("blur", function () {
          hoveredId = null;
          renderStaticLayer();
          hidePill();
        });
        hitLayer.appendChild(a);
      })(activeObjects[i]);
    }
  }

  function showPill(o) {
    if (!hoverPill) return;
    hoverPill.innerHTML = "";
    var seal = document.createElement("span");
    seal.className = "pill-seal";
    seal.textContent = (o.seal || (o.type === "scrolls" ? "档" : o.type === "memos" ? "记" : o.type === "album" ? "跋" : "印")).slice(0, 1);
    var txt = document.createElement("span");
    txt.className = "pill-text";
    txt.textContent = o.label;
    hoverPill.appendChild(seal);
    hoverPill.appendChild(txt);
    if (o.sub) {
      var sub = document.createElement("span");
      sub.className = "pill-sub";
      sub.textContent = o.sub;
      hoverPill.appendChild(sub);
    }
    var px = Math.max(16, Math.min(W - 220, (o.x + o.w * 0.5) * W - 90));
    var py = Math.max(16, o.y * H - 46);
    hoverPill.style.left = px + "px";
    hoverPill.style.top = py + "px";
    hoverPill.classList.add("is-visible");
  }

  function hidePill() {
    if (hoverPill) hoverPill.classList.remove("is-visible");
  }

  // Animated overlays: gentle ink pool specular ripple + drifting window bamboo shadow
  function drawDynamicFrame(now) {
    var t = (now - startTime) * 0.001;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(staticCanvas, 0, 0, W, H);

    // 1. Inkstone pool specular ripple
    if (opts.inkRipple) {
      var cx = inkPoolCenter.x * W;
      var cy = inkPoolCenter.y * H - inkPoolCenter.ry * H * 0.36;
      var rx = inkPoolCenter.rx * W * 0.56;
      var ry = inkPoolCenter.ry * H * 0.38;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.08);
      var wave = (t * 0.35) % 1;
      ctx.strokeStyle = "rgba(215,222,226," + (0.24 * (1 - wave)) + ")";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * (0.25 + wave * 0.72), ry * (0.25 + wave * 0.72), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle glossy skylight crescent
      ctx.fillStyle = "rgba(225,230,235,0.12)";
      ctx.beginPath();
      ctx.ellipse(-rx * 0.32, -ry * 0.25, rx * 0.32, ry * 0.16, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Soft window bamboo-shadow drift
    if (opts.bambooShadow) {
      var driftX = Math.sin(t * 0.28) * 18;
      var driftY = Math.cos(t * 0.22) * 8;
      var dark = isDark();
      ctx.save();
      ctx.translate(W * 0.12 + driftX, H * 0.08 + driftY);
      ctx.rotate(0.42 + Math.sin(t * 0.22) * 0.015);
      ctx.fillStyle = dark ? "rgba(0,0,0,0.16)" : "rgba(42,38,30,0.065)";
      for (var b = 0; b < 5; b++) {
        ctx.save();
        ctx.translate(b * 95, (b % 2) * 36);
        ctx.rotate((b - 2) * 0.14);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(95, -18, 195, 4);
        ctx.quadraticCurveTo(95, 22, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    animFrame = window.requestAnimationFrame(drawDynamicFrame);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    renderStaticLayer();
  }

  window.addEventListener("resize", resize);
  var observer = new MutationObserver(function () {
    renderStaticLayer();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  resize();
  animFrame = window.requestAnimationFrame(drawDynamicFrame);
})();
