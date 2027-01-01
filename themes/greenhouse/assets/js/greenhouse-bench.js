/*!
 * Greenhouse (温室) — Procedural Canvas 2D PBR-style Potting Bench Engine
 * Zero external CDN · High-DPI desktop (1200x800+) & portrait mobile (390x844)
 */
(function () {
  "use strict";

  var canvas = document.getElementById("gh-bench-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var dataEl = document.getElementById("gh-bench-data");
  var BENCH_DATA = {
    conservatoryNumber: "NO. 17",
    zones: ["蕨类", "多肉", "草本", "木本"],
    posts: [],
    archivesCount: 0,
    memosCount: 0,
    linksCount: 0,
    enableDappledLight: true
  };
  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || "{}");
      if (parsed && typeof parsed === "object") {
        BENCH_DATA.conservatoryNumber = parsed.conservatoryNumber || "NO. 17";
        if (Array.isArray(parsed.zones) && parsed.zones.length) {
          BENCH_DATA.zones = parsed.zones.slice(0, 4);
        }
        if (Array.isArray(parsed.posts)) BENCH_DATA.posts = parsed.posts;
        BENCH_DATA.archivesCount = parsed.archivesCount || 0;
        BENCH_DATA.memosCount = parsed.memosCount || 0;
        BENCH_DATA.linksCount = parsed.linksCount || 0;
        if (typeof parsed.enableDappledLight === "boolean") {
          BENCH_DATA.enableDappledLight = parsed.enableDappledLight;
        }
      }
    } catch (e) {
      // keep defaults
    }
  }

  var pill = document.getElementById("gh-hover-pill");
  var pillKind = pill ? pill.querySelector(".gh-hover-pill-kind") : null;
  var pillTitle = pill ? pill.querySelector(".gh-hover-pill-title") : null;

  var W = window.innerWidth;
  var H = window.innerHeight;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var isMobile = false;

  var woodCanvas = document.createElement("canvas");
  var mistCanvas = document.createElement("canvas");
  var items = [];
  var ambient = [];
  var pointer = { x: -999, y: -999, active: false };
  var hoveredId = null;
  var animTime = 0;
  var lastFrame = 0;
  var rafId = 0;

  // Deterministic PRNG for organic but stable material grain
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  // Build weathered slatted cedar wood bench texture
  function buildWoodTexture() {
    woodCanvas.width = Math.max(1, Math.floor(W * DPR));
    woodCanvas.height = Math.max(1, Math.floor(H * DPR));
    var wctx = woodCanvas.getContext("2d");
    wctx.save();
    wctx.scale(DPR, DPR);

    var dark = isDark();
    var rand = mulberry32(17031);
    var slatCount = isMobile ? 9 : 7;
    var slatH = H / slatCount;

    // Base plank gap shadow
    wctx.fillStyle = dark ? "#14110e" : "#433121";
    wctx.fillRect(0, 0, W, H);

    var baseLight = [
      [176, 141, 106],
      [168, 133, 98],
      [182, 147, 112],
      [163, 129, 94],
      [173, 139, 103]
    ];
    var baseDark = [
      [62, 52, 42],
      [56, 48, 39],
      [66, 56, 45],
      [53, 45, 36]
    ];

    for (var i = 0; i < slatCount; i++) {
      var y = i * slatH;
      var gap = isMobile ? 3 : 4;
      var ph = slatH - gap;
      var palette = dark ? baseDark : baseLight;
      var c = palette[Math.floor(rand() * palette.length)];
      var jitter = (rand() - 0.5) * 10;
      var r = Math.round(c[0] + jitter);
      var g = Math.round(c[1] + jitter * 0.9);
      var b = Math.round(c[2] + jitter * 0.8);

      // Plank base gradient for subtle rounded bevel
      var grad = wctx.createLinearGradient(0, y, 0, y + ph);
      grad.addColorStop(0, "rgb(" + (r + 14) + "," + (g + 12) + "," + (b + 10) + ")");
      grad.addColorStop(0.08, "rgb(" + r + "," + g + "," + b + ")");
      grad.addColorStop(0.86, "rgb(" + (r - 8) + "," + (g - 8) + "," + (b - 7) + ")");
      grad.addColorStop(1, "rgb(" + (r - 24) + "," + (g - 21) + "," + (b - 18) + ")");
      wctx.fillStyle = grad;
      wctx.fillRect(0, y + gap * 0.5, W, ph);

      // Fine wood grain fibers
      var fiberCount = isMobile ? 28 : 42;
      for (var f = 0; f < fiberCount; f++) {
        var fy = y + gap * 0.5 + rand() * ph;
        var amp = 1.5 + rand() * 4;
        var freq = 0.004 + rand() * 0.008;
        var phase = rand() * Math.PI * 2;
        wctx.beginPath();
        wctx.strokeStyle = rand() > 0.45
          ? (dark ? "rgba(255,235,210,0.035)" : "rgba(88,60,34,0.09)")
          : (dark ? "rgba(0,0,0,0.16)" : "rgba(250,234,210,0.11)");
        wctx.lineWidth = 0.7 + rand() * 1.4;
        for (var x = 0; x <= W; x += 28) {
          var yy = fy + Math.sin(x * freq + phase) * amp;
          if (x === 0) wctx.moveTo(x, yy);
          else wctx.lineTo(x, yy);
        }
        wctx.stroke();
      }

      // Occasional cedar knots
      if (rand() > 0.35) {
        var kx = W * (0.12 + rand() * 0.76);
        var ky = y + ph * (0.28 + rand() * 0.44);
        var kr = 6 + rand() * 10;
        var kg = wctx.createRadialGradient(kx, ky, 1, kx, ky, kr * 2.2);
        kg.addColorStop(0, dark ? "rgba(20,14,10,0.48)" : "rgba(92,62,34,0.34)");
        kg.addColorStop(0.45, dark ? "rgba(38,28,20,0.22)" : "rgba(116,82,48,0.16)");
        kg.addColorStop(1, "rgba(0,0,0,0)");
        wctx.fillStyle = kg;
        wctx.beginPath();
        wctx.ellipse(kx, ky, kr * 2.1, kr * 0.9, (rand() - 0.5) * 0.15, 0, Math.PI * 2);
        wctx.fill();
      }

      // Subtle weathered nail heads on left/right edges
      var nailX = [isMobile ? 22 : 44, W - (isMobile ? 22 : 44)];
      for (var n = 0; n < nailX.length; n++) {
        var ny1 = y + ph * 0.28;
        var ny2 = y + ph * 0.72;
        [ny1, ny2].forEach(function (ny) {
          wctx.fillStyle = dark ? "rgba(20,18,16,0.55)" : "rgba(74,60,46,0.38)";
          wctx.beginPath();
          wctx.arc(nailX[n], ny, 2.3, 0, Math.PI * 2);
          wctx.fill();
        });
      }
    }

    // Damp warm patina patches
    for (var p = 0; p < 5; p++) {
      var px = rand() * W;
      var py = rand() * H;
      var pr = Math.min(W, H) * (0.14 + rand() * 0.18);
      var pg = wctx.createRadialGradient(px, py, 0, px, py, pr);
      if (dark) {
        pg.addColorStop(0, "rgba(74,102,78,0.08)");
        pg.addColorStop(1, "rgba(0,0,0,0)");
      } else {
        pg.addColorStop(0, rand() > 0.5 ? "rgba(255,244,218,0.14)" : "rgba(86,74,54,0.08)");
        pg.addColorStop(1, "rgba(0,0,0,0)");
      }
      wctx.fillStyle = pg;
      wctx.fillRect(0, 0, W, H);
    }

    // Scattered potting soil crumbs
    var crumbs = isMobile ? 120 : 240;
    for (var s = 0; s < crumbs; s++) {
      var sx = rand() * W;
      var sy = rand() * H;
      var sr = 0.6 + rand() * 2.1;
      wctx.fillStyle = rand() > 0.35
        ? (dark ? "rgba(22,17,12,0.55)" : "rgba(66,46,30,0.42)")
        : (dark ? "rgba(92,76,56,0.28)" : "rgba(128,104,76,0.30)");
      wctx.beginPath();
      wctx.arc(sx, sy, sr, 0, Math.PI * 2);
      wctx.fill();
    }

    wctx.restore();
  }

  // Build misty conservatory condensation glass edge overlay
  function buildMistOverlay() {
    mistCanvas.width = Math.max(1, Math.floor(W * DPR));
    mistCanvas.height = Math.max(1, Math.floor(H * DPR));
    var mctx = mistCanvas.getContext("2d");
    mctx.save();
    mctx.scale(DPR, DPR);

    var dark = isDark();
    var rand = mulberry32(99412);
    var radius = Math.max(W, H) * 0.68;
    var vig = mctx.createRadialGradient(W * 0.5, H * 0.48, radius * 0.38, W * 0.5, H * 0.5, radius);
    vig.addColorStop(0, "rgba(255,255,255,0)");
    vig.addColorStop(0.75, dark ? "rgba(18,28,22,0.18)" : "rgba(244,248,242,0.18)");
    vig.addColorStop(1, dark ? "rgba(12,20,16,0.52)" : "rgba(232,240,232,0.46)");
    mctx.fillStyle = vig;
    mctx.fillRect(0, 0, W, H);

    // Subtle sunlit condensation droplets near corners
    var drops = isMobile ? 42 : 76;
    for (var i = 0; i < drops; i++) {
      var corner = Math.floor(rand() * 4);
      var dx = (corner % 2 === 0 ? rand() * W * 0.28 : W - rand() * W * 0.28);
      var dy = (corner < 2 ? rand() * H * 0.28 : H - rand() * H * 0.28);
      var dr = 1.1 + rand() * 2.8;
      mctx.fillStyle = dark ? "rgba(190,215,198,0.12)" : "rgba(255,255,255,0.34)";
      mctx.beginPath();
      mctx.arc(dx, dy, dr, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = dark ? "rgba(230,245,235,0.22)" : "rgba(255,255,255,0.68)";
      mctx.beginPath();
      mctx.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.32, 0, Math.PI * 2);
      mctx.fill();
    }

    mctx.restore();
  }

  // Compute responsive object layout (desktop overhead vs mobile portrait)
  function buildLayout() {
    items = [];
    ambient = [];
    var posts = BENCH_DATA.posts || [];
    var p = function (idx, fallbackTitle, fallbackSlug) {
      var item = posts[idx];
      if (item && item.title) {
        return { title: item.title, url: item.link || ("/post/" + (item.slug || fallbackSlug) + "/"), kind: "种子袋", botIdx: idx };
      }
      return { title: fallbackTitle, url: (document.documentElement.dataset.postList || "/post/"), kind: "标本", botIdx: idx };
    };

    if (isMobile) {
      // Portrait 390x844 clean vertical potting-bench layout (>=44px targets)
      var cx = W * 0.5;
      items = [
        // Brass conservatory number plate -> About
        { id: "about", type: "brass-plate", x: cx - W * 0.18, y: H * 0.13, w: 168, h: 62, rot: -0.03, label: "关于 · 温室铭牌", kind: "NO.17", url: "/about/", lift: 0 },
        // Pinned memo note -> Memos
        { id: "memos", type: "memo-tag", x: cx + W * 0.28, y: H * 0.14, w: 104, h: 70, rot: 0.06, label: "随记 · 浇水日程", kind: "MEMO", url: "/memos/", lift: 0 },
        // 3 Seed packets (posts)
        { id: "post-0", type: "seed-packet", x: cx - W * 0.23, y: H * 0.31, w: 122, h: 152, rot: -0.07, label: p(0, "温室春日笔记", "spring").title, kind: "SEED", url: p(0, "温室春日笔记", "spring").url, botIdx: 0, lift: 0 },
        { id: "post-1", type: "seed-packet", x: cx + W * 0.23, y: H * 0.33, w: 122, h: 152, rot: 0.05, label: p(1, "苔藓与散射光", "moss").title, kind: "SEED", url: p(1, "苔藓与散射光", "moss").url, botIdx: 1, lift: 0 },
        { id: "post-2", type: "seed-packet", x: cx - W * 0.22, y: H * 0.53, w: 120, h: 148, rot: 0.04, label: p(2, "陶盆分株手册", "repot").title, kind: "SEED", url: p(2, "陶盆分株手册", "repot").url, botIdx: 2, lift: 0 },
        // Stacked terracotta pots -> Archives
        { id: "archives", type: "pot-stack", x: cx + W * 0.24, y: H * 0.54, r: 44, rot: 0, label: "归档 · 年份陶盆", kind: "ARCHIVES", url: "/archives/", lift: 0 },
        // Botanical zone markers -> Tags & Categories
        { id: "tags", type: "zone-markers", x: cx - W * 0.22, y: H * 0.72, w: 138, h: 74, rot: -0.03, label: "标签与分区", kind: "ZONES", url: "/tags/", zones: BENCH_DATA.zones, lift: 0 },
        // Open bloom logbook -> Guestbook
        { id: "guestbook", type: "logbook", x: cx + W * 0.22, y: H * 0.74, w: 136, h: 98, rot: 0.05, label: "留言板 · 花期簿", kind: "LOG", url: "/guestbook/", lift: 0 },
        // Links stamps
        { id: "links", type: "stamps", x: cx - W * 0.21, y: H * 0.88, w: 126, h: 58, rot: -0.05, label: "友链 · 苗圃交换", kind: "LINKS", url: "/links/", lift: 0 },
        // Categories stake
        { id: "categories", type: "zinc-stake", x: cx + W * 0.14, y: H * 0.88, w: 112, h: 42, rot: 0.08, label: "分类 · 植物区", kind: "CAT", url: "/categories/", lift: 0 }
      ];

      ambient = [
        { type: "pot", x: W * 0.08, y: H * 0.44, r: 30, plant: "fern" },
        { type: "twine", x: W * 0.92, y: H * 0.45, r: 28 },
        { type: "mister", x: W * 0.86, y: H * 0.04, r: 26 }
      ];
    } else {
      // Desktop 1200x800+ airy overhead potting bench composition
      var scale = Math.min(W / 1200, H / 800, 1.18);
      var pw = 148 * scale;
      var ph = 188 * scale;

      items = [
        // Seed packets (5 featured posts)
        { id: "post-0", type: "seed-packet", x: W * 0.28, y: H * 0.34, w: pw, h: ph, rot: -0.09, label: p(0, "春日温室手记", "spring").title, kind: "种子袋", url: p(0, "春日温室手记", "spring").url, botIdx: 0, lift: 0 },
        { id: "post-1", type: "seed-packet", x: W * 0.44, y: H * 0.30, w: pw, h: ph, rot: 0.04, label: p(1, "散射光下的蕨类", "fern").title, kind: "种子袋", url: p(1, "散射光下的蕨类", "fern").url, botIdx: 1, lift: 0 },
        { id: "post-2", type: "seed-packet", x: W * 0.59, y: H * 0.37, w: pw, h: ph, rot: -0.05, label: p(2, "红陶盆与透气介质", "clay").title, kind: "种子袋", url: p(2, "红陶盆与透气介质", "clay").url, botIdx: 2, lift: 0 },
        { id: "post-3", type: "seed-packet", x: W * 0.36, y: H * 0.67, w: pw * 0.94, h: ph * 0.94, rot: 0.08, label: p(3, "霜降前的修剪记录", "prune").title, kind: "种子袋", url: p(3, "霜降前的修剪记录", "prune").url, botIdx: 3, lift: 0 },

        // Zinc plant-marker stake (post 5)
        { id: "post-4", type: "zinc-stake", x: W * 0.18, y: H * 0.56, w: 148 * scale, h: 46 * scale, rot: -0.08, label: p(4, "全部种子档案", "all").title, kind: "锌牌", url: p(4, "全部种子档案", "all").url, lift: 0 },

        // Stacked terracotta pot rims by year -> Archives
        { id: "archives", type: "pot-stack", x: W * 0.13, y: H * 0.25, r: 58 * scale, rot: 0, label: "年份陶盆 · 文章归档", kind: "归档", url: "/archives/", lift: 0 },

        // Pinned watering-schedule note tags -> Memos
        { id: "memos", type: "memo-tag", x: W * 0.74, y: H * 0.23, w: 136 * scale, h: 92 * scale, rot: 0.07, label: "浇水日程 · 随记", kind: "随记", url: "/memos/", lift: 0 },

        // Botanical zone markers -> Tags
        { id: "tags", type: "zone-markers", x: W * 0.18, y: H * 0.76, w: 186 * scale, h: 96 * scale, rot: -0.05, label: "蕨类 / 多肉 / 草本 / 木本", kind: "标签", url: "/tags/", zones: BENCH_DATA.zones, lift: 0 },

        // Category zinc stake
        { id: "categories", type: "zinc-stake", x: W * 0.53, y: H * 0.79, w: 132 * scale, h: 42 * scale, rot: -0.04, label: "温室分区 · 分类", kind: "分类", url: "/categories/", lift: 0 },

        // Nursery seed-exchange stamps -> Links
        { id: "links", type: "stamps", x: W * 0.85, y: H * 0.45, w: 148 * scale, h: 72 * scale, rot: -0.08, label: "苗圃种子交换 · 友链", kind: "友链", url: "/links/", lift: 0 },

        // Engraved brass conservatory number plate -> About
        { id: "about", type: "brass-plate", x: W * 0.52, y: H * 0.105, w: 238 * scale, h: 68 * scale, rot: 0.015, label: "温室铭牌 · 关于", kind: "关于", url: "/about/", lift: 0 },

        // Open damp-edged bloom logbook -> Guestbook
        { id: "guestbook", type: "logbook", x: W * 0.78, y: H * 0.72, w: 210 * scale, h: 146 * scale, rot: 0.06, label: "花期记录簿 · 留言板", kind: "留言", url: "/guestbook/", lift: 0 }
      ];

      ambient = [
        // Terracotta seedling pots with mossy soil & sprouts
        { type: "pot", x: W * 0.075, y: H * 0.46, r: 42 * scale, plant: "fern" },
        { type: "pot", x: W * 0.90, y: H * 0.19, r: 52 * scale, plant: "succulent" },
        { type: "pot", x: W * 0.65, y: H * 0.86, r: 36 * scale, plant: "sprout" },
        // Brushed brass watering-can rose / mister nozzle
        { type: "mister", x: W * 0.27, y: H * 0.11, r: 36 * scale },
        // Hand trowel
        { type: "trowel", x: W * 0.91, y: H * 0.66, scale: scale, rot: 0.58 },
        // Jute twine spool
        { type: "twine", x: W * 0.49, y: H * 0.63, r: 32 * scale }
      ];
    }
  }

  // ---- Drawing Helpers ----
  function drawShadow(x, y, rx, ry, blur, alpha) {
    ctx.save();
    ctx.shadowColor = "rgba(24, 15, 8, " + alpha + ")";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "rgba(0,0,0,0.01)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBotanicalLineArt(botIdx, w, h) {
    ctx.save();
    ctx.strokeStyle = "rgba(72, 100, 74, 0.72)";
    ctx.fillStyle = "rgba(72, 100, 74, 0.12)";
    ctx.lineWidth = 1.4;
    var variant = botIdx % 4;
    if (variant === 0) {
      // Fern frond
      ctx.beginPath();
      ctx.moveTo(0, h * 0.24);
      ctx.quadraticCurveTo(w * 0.04, 0, -w * 0.02, -h * 0.22);
      ctx.stroke();
      for (var i = 0; i < 6; i++) {
        var t = i / 5;
        var y = h * 0.18 - t * h * 0.34;
        var span = (1 - t * 0.58) * w * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(-span * 0.6, y - 6, -span, y - 2);
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(span * 0.6, y - 6, span, y - 2);
        ctx.stroke();
      }
    } else if (variant === 1) {
      // Succulent rosette
      for (var p = 0; p < 8; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI) / 4);
        ctx.beginPath();
        ctx.ellipse(0, -w * 0.13, w * 0.075, w * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.05, 0, Math.PI * 2);
      ctx.stroke();
    } else if (variant === 2) {
      // Olive / herb sprig
      ctx.beginPath();
      ctx.moveTo(-w * 0.06, h * 0.22);
      ctx.quadraticCurveTo(0, 0, w * 0.07, -h * 0.2);
      ctx.stroke();
      for (var j = 0; j < 4; j++) {
        var ly = h * 0.12 - j * h * 0.085;
        ctx.beginPath();
        ctx.ellipse(-w * 0.11, ly, w * 0.09, h * 0.03, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(w * 0.11, ly - 6, w * 0.09, h * 0.03, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Pressed poppy / bloom
      ctx.beginPath();
      ctx.moveTo(0, h * 0.22);
      ctx.quadraticCurveTo(-w * 0.05, h * 0.04, 0, -h * 0.06);
      ctx.stroke();
      for (var k = 0; k < 5; k++) {
        ctx.save();
        ctx.translate(0, -h * 0.08);
        ctx.rotate((k * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.arc(0, -w * 0.09, w * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawSeedPacket(it) {
    var lift = it.lift;
    var sc = 1 + lift * 0.055;
    var w = it.w;
    var h = it.h;
    ctx.save();
    ctx.translate(it.x, it.y - lift * 9);
    ctx.rotate(it.rot + lift * 0.015);
    ctx.scale(sc, sc);

    // Contact shadow
    ctx.save();
    ctx.fillStyle = "rgba(28, 18, 10, " + (0.28 + lift * 0.08) + ")";
    ctx.filter = "blur(" + (7 + lift * 10) + "px)";
    ctx.fillRect(-w / 2 + 5 + lift * 4, -h / 2 + 9 + lift * 7, w, h);
    ctx.restore();

    // Kraft paper base
    var grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, "#ede0c7");
    grad.addColorStop(0.55, "#e2d1b1");
    grad.addColorStop(1, "#d5bf98");
    ctx.fillStyle = grad;
    ctx.strokeStyle = lift > 0.1 ? "#b85d43" : "rgba(102, 80, 52, 0.35)";
    ctx.lineWidth = lift > 0.1 ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 4);
    ctx.fill();
    ctx.stroke();

    // Folded top flap seam
    ctx.fillStyle = "rgba(130, 102, 66, 0.16)";
    ctx.fillRect(-w / 2, -h / 2, w, h * 0.16);
    ctx.strokeStyle = "rgba(102, 80, 52, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + h * 0.16);
    ctx.lineTo(w / 2, -h / 2 + h * 0.16);
    ctx.stroke();

    // Subtle botanical illustration
    ctx.save();
    ctx.translate(0, h * 0.02);
    drawBotanicalLineArt(it.botIdx || 0, w * 0.78, h * 0.56);
    ctx.restore();

    // Tiny terracotta seal stamp
    ctx.fillStyle = "rgba(184, 93, 67, 0.76)";
    ctx.beginPath();
    ctx.arc(w * 0.28, -h * 0.34, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Printed tiny species/title caption (kept subtle & specimen-like)
    ctx.fillStyle = "#3a3226";
    ctx.font = "600 " + Math.max(10.5, Math.round(w * 0.088)) + 'px "Noto Serif CJK SC", Georgia, serif';
    ctx.textAlign = "center";
    var shortTitle = it.label.length > 8 ? it.label.slice(0, 7) + "…" : it.label;
    ctx.fillText(shortTitle, 0, h * 0.38);

    // Subtle soil dust flecks
    ctx.fillStyle = "rgba(74, 52, 32, 0.22)";
    ctx.beginPath(); ctx.arc(-w * 0.28, h * 0.28, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.32, h * 0.18, 1.3, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function drawPotTop(x, y, r, plant) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.save();
    ctx.fillStyle = "rgba(26, 16, 8, 0.34)";
    ctx.filter = "blur(9px)";
    ctx.beginPath();
    ctx.arc(6, 10, r * 1.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Terracotta outer rim
    var clay = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    clay.addColorStop(0, "#d27d5f");
    clay.addColorStop(0.68, "#b65c41");
    clay.addColorStop(1, "#7e3d29");
    ctx.fillStyle = clay;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner bevel
    ctx.strokeStyle = "rgba(255, 224, 200, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.89, 0, Math.PI * 2);
    ctx.stroke();

    // Soil basin
    var soil = ctx.createRadialGradient(-r * 0.18, -r * 0.18, 2, 0, 0, r * 0.8);
    soil.addColorStop(0, "#4b3828");
    soil.addColorStop(0.7, "#35261a");
    soil.addColorStop(1, "#221810");
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Moss patches
    ctx.fillStyle = "rgba(92, 128, 82, 0.55)";
    ctx.beginPath(); ctx.ellipse(-r * 0.26, r * 0.18, r * 0.22, r * 0.15, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.22, -r * 0.2, r * 0.18, r * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();

    // Plant top-down
    if (plant === "succulent") {
      for (var i = 0; i < 9; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 9);
        ctx.fillStyle = i % 2 === 0 ? "#7da381" : "#6a916e";
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.34, r * 0.16, r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (var j = 0; j < 6; j++) {
        ctx.save();
        ctx.rotate((j * Math.PI * 2) / 6 + 0.25);
        ctx.fillStyle = "#95b898";
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.18, r * 0.11, r * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (plant === "fern") {
      for (var f = 0; f < 7; f++) {
        ctx.save();
        ctx.rotate((f * Math.PI * 2) / 7 + Math.sin(animTime * 0.8 + f) * 0.03);
        ctx.fillStyle = f % 2 === 0 ? "#4f7a4e" : "#628e5c";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.16, -r * 0.38, 0, -r * 0.72);
        ctx.quadraticCurveTo(r * 0.16, -r * 0.38, 0, 0);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Twin cotyledon sprout
      ctx.fillStyle = "#76a868";
      ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.06, r * 0.22, r * 0.13, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.18, r * 0.05, r * 0.22, r * 0.13, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#4c7242";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-r * 0.32, -r * 0.13); ctx.lineTo(r * 0.3, r * 0.1); ctx.stroke();
    }

    ctx.restore();
  }

  function drawPotStack(it) {
    var lift = it.lift;
    var r = it.r * (1 + lift * 0.05);
    ctx.save();
    ctx.translate(it.x, it.y - lift * 6);

    var rings = [
      { ox: 12, oy: 10, scale: 1.0, year: "2024", c1: "#b45a3f", c2: "#7d3d29" },
      { ox: 4, oy: 3, scale: 0.88, year: "2025", c1: "#c66b4e", c2: "#8f4832" },
      { ox: -5, oy: -4, scale: 0.76, year: "2026", c1: "#d58062", c2: "#a2543c" }
    ];

    // Base shadow
    ctx.save();
    ctx.fillStyle = "rgba(26, 16, 8, 0.32)";
    ctx.filter = "blur(9px)";
    ctx.beginPath(); ctx.arc(10, 14, r * 1.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    rings.forEach(function (rg) {
      var rr = r * rg.scale;
      var grad = ctx.createRadialGradient(rg.ox - rr * 0.25, rg.oy - rr * 0.25, rr * 0.2, rg.ox, rg.oy, rr);
      grad.addColorStop(0, rg.c1);
      grad.addColorStop(1, rg.c2);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(rg.ox, rg.oy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lift > 0.1 ? "rgba(255,244,226,0.72)" : "rgba(255,224,200,0.28)";
      ctx.lineWidth = lift > 0.1 ? 2 : 1.3;
      ctx.stroke();

      ctx.fillStyle = "#3a2219";
      ctx.beginPath();
      ctx.arc(rg.ox, rg.oy, rr * 0.72, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#f2e7d5";
    ctx.font = "600 " + Math.max(11, Math.round(r * 0.24)) + 'px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("归档", -5, -4);

    ctx.restore();
  }

  function drawBrassPlate(it) {
    var lift = it.lift;
    var w = it.w;
    var h = it.h;
    ctx.save();
    ctx.translate(it.x, it.y - lift * 5);
    ctx.rotate(it.rot);
    ctx.scale(1 + lift * 0.04, 1 + lift * 0.04);

    ctx.save();
    ctx.fillStyle = "rgba(28, 18, 8, 0.30)";
    ctx.filter = "blur(8px)";
    ctx.fillRect(-w / 2 + 3, -h / 2 + 6, w, h);
    ctx.restore();

    var grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, "#d7b97c");
    grad.addColorStop(0.45, "#b7904e");
    grad.addColorStop(1, "#8d6a32");
    ctx.fillStyle = grad;
    ctx.strokeStyle = lift > 0.1 ? "#fff4d8" : "rgba(74, 52, 20, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Inner engraved border
    ctx.strokeStyle = "rgba(62, 42, 14, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 4);
    ctx.stroke();

    // Corner rivets
    [[-w/2+11, -h/2+11],[w/2-11,-h/2+11],[-w/2+11,h/2-11],[w/2-11,h/2-11]].forEach(function (pt) {
      ctx.fillStyle = "#5c431d";
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.2, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = "#2b1f0d";
    ctx.font = "700 " + Math.max(11, Math.round(h * 0.22)) + 'px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(BENCH_DATA.conservatoryNumber, 0, -6, w - 34);
    ctx.font = "500 " + Math.max(10, Math.round(h * 0.175)) + 'px "Noto Serif CJK SC", serif';
    ctx.fillText("温室 · 关于", 0, h * 0.22, w - 34);

    ctx.restore();
  }

  function drawMemoTag(it) {
    var lift = it.lift;
    var w = it.w;
    var h = it.h;
    ctx.save();
    ctx.translate(it.x, it.y - lift * 6);
    ctx.rotate(it.rot);
    ctx.scale(1 + lift * 0.05, 1 + lift * 0.05);

    ctx.save();
    ctx.fillStyle = "rgba(26, 16, 8, 0.25)";
    ctx.filter = "blur(7px)";
    ctx.fillRect(-w / 2 + 4, -h / 2 + 7, w, h);
    ctx.restore();

    ctx.fillStyle = "#f4ebd8";
    ctx.strokeStyle = lift > 0.1 ? "#b85d43" : "rgba(110, 92, 66, 0.35)";
    ctx.lineWidth = lift > 0.1 ? 1.6 : 1;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.stroke();

    // Ruling lines
    ctx.strokeStyle = "rgba(120, 146, 122, 0.30)";
    ctx.lineWidth = 1;
    for (var l = 0; l < 3; l++) {
      var ly = -h * 0.08 + l * (h * 0.22);
      ctx.beginPath(); ctx.moveTo(-w * 0.38, ly); ctx.lineTo(w * 0.38, ly); ctx.stroke();
    }

    // Brass thumbtack
    ctx.fillStyle = "#b58b45";
    ctx.beginPath(); ctx.arc(0, -h * 0.34, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,248,220,0.65)";
    ctx.beginPath(); ctx.arc(-1.8, -h * 0.36, 2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#486b4c";
    ctx.font = "600 " + Math.max(11, Math.round(w * 0.1)) + 'px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("浇水随记", 0, h * 0.1);

    ctx.restore();
  }

  function drawZincStake(it) {
    var lift = it.lift;
    var w = it.w;
    var h = it.h;
    ctx.save();
    ctx.translate(it.x, it.y - lift * 5);
    ctx.rotate(it.rot);
    ctx.scale(1 + lift * 0.05, 1 + lift * 0.05);

    ctx.save();
    ctx.fillStyle = "rgba(24, 16, 10, 0.28)";
    ctx.filter = "blur(6px)";
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -h / 2 + 6);
    ctx.lineTo(w / 2 - 14 + 4, -h / 2 + 6);
    ctx.lineTo(w / 2 + 4, 6);
    ctx.lineTo(w / 2 - 14 + 4, h / 2 + 6);
    ctx.lineTo(-w / 2 + 4, h / 2 + 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    var grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, "#cfd6d4");
    grad.addColorStop(0.5, "#b3bebb");
    grad.addColorStop(1, "#8d9996");
    ctx.fillStyle = grad;
    ctx.strokeStyle = lift > 0.1 ? "#b85d43" : "rgba(62, 72, 70, 0.45)";
    ctx.lineWidth = lift > 0.1 ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2 - 14, -h / 2);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 - 14, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hole
    ctx.fillStyle = "#483a2c";
    ctx.beginPath(); ctx.arc(-w / 2 + 12, 0, 3.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#2b3230";
    ctx.font = "600 " + Math.max(11, Math.round(h * 0.30)) + 'px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var shortLabel = it.label.length > 7 ? it.label.slice(0, 6) + "…" : it.label;
    ctx.fillText(shortLabel, 2, 1);

    ctx.restore();
  }

  function drawZoneMarkers(it) {
    var lift = it.lift;
    var w = it.w;
    var h = it.h;
    var zones = it.zones || ["蕨类", "多肉", "草本", "木本"];
    ctx.save();
    ctx.translate(it.x, it.y - lift * 5);
    ctx.rotate(it.rot);
    ctx.scale(1 + lift * 0.04, 1 + lift * 0.04);

    var cols = 2;
    var cw = (w - 10) / cols;
    var ch = (h - 10) / 2;
    zones.slice(0, 4).forEach(function (z, idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      var bx = -w / 2 + col * (cw + 10);
      var by = -h / 2 + row * (ch + 10);
      ctx.fillStyle = idx % 2 === 0 ? "#dde5d8" : "#e3e7e5";
      ctx.strokeStyle = lift > 0.1 ? "#b85d43" : "rgba(72, 107, 76, 0.4)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, cw, ch, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#354a37";
      ctx.font = "600 " + Math.max(11.5, Math.round(ch * 0.42)) + 'px "Noto Serif CJK SC", serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(z, bx + cw / 2, by + ch / 2 + 1);
    });

    ctx.restore();
  }

  function drawStamps(it) {
    var lift = it.lift;
    var w = it.w;
    var h = it.h;
    ctx.save();
    ctx.translate(it.x, it.y - lift * 5);
    ctx.rotate(it.rot);
    ctx.scale(1 + lift * 0.05, 1 + lift * 0.05);

    ctx.save();
    ctx.fillStyle = "rgba(24, 16, 8, 0.24)";
    ctx.filter = "blur(6px)";
    ctx.fillRect(-w / 2 + 3, -h / 2 + 6, w, h);
    ctx.restore();

    ctx.fillStyle = "#f9f3e6";
    ctx.strokeStyle = lift > 0.1 ? "#b85d43" : "#b85d43";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // Postmark circle
    ctx.strokeStyle = "rgba(184, 93, 67, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(w * 0.24, 0, h * 0.3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#5a4636";
    ctx.font = "600 " + Math.max(11, Math.round(h * 0.22)) + 'px "Noto Serif CJK SC", serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("苗圃友链", -w * 0.38, 0);

    ctx.restore();
  }

  function drawLogbook(it) {
    var lift = it.lift;
    var w = it.w;
    var h = it.h;
    ctx.save();
    ctx.translate(it.x, it.y - lift * 6);
    ctx.rotate(it.rot);
    ctx.scale(1 + lift * 0.04, 1 + lift * 0.04);

    ctx.save();
    ctx.fillStyle = "rgba(24, 15, 8, 0.32)";
    ctx.filter = "blur(10px)";
    ctx.fillRect(-w / 2 + 6, -h / 2 + 9, w, h);
    ctx.restore();

    // Cloth cover edge
    ctx.fillStyle = "#486b4c";
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 6);
    ctx.fill();

    // Open cream pages
    var pageGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    pageGrad.addColorStop(0, "#f5efe2");
    pageGrad.addColorStop(0.46, "#fbf7ef");
    pageGrad.addColorStop(0.5, "#d8cebc");
    pageGrad.addColorStop(0.54, "#fbf7ef");
    pageGrad.addColorStop(1, "#ede4d3");
    ctx.fillStyle = pageGrad;
    ctx.strokeStyle = lift > 0.1 ? "#b85d43" : "rgba(100, 86, 62, 0.28)";
    ctx.lineWidth = lift > 0.1 ? 1.6 : 1;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.stroke();

    // Horizontal ruled log lines
    ctx.strokeStyle = "rgba(110, 128, 108, 0.26)";
    ctx.lineWidth = 0.9;
    for (var l = 0; l < 5; l++) {
      var ly = -h * 0.26 + l * (h * 0.14);
      ctx.beginPath(); ctx.moveTo(-w * 0.42, ly); ctx.lineTo(-w * 0.08, ly); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.08, ly); ctx.lineTo(w * 0.42, ly); ctx.stroke();
    }

    // Terracotta ribbon bookmark
    ctx.fillStyle = "#b85d43";
    ctx.fillRect(-3, -h / 2 - 2, 6, h + 12);

    ctx.fillStyle = "#354a37";
    ctx.font = "600 " + Math.max(11, Math.round(w * 0.068)) + 'px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("花期簿", -w * 0.25, -h * 0.34);
    ctx.fillText("留言", w * 0.25, -h * 0.34);

    ctx.restore();
  }

  function drawMister(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    drawShadow(4, 7, a.r, a.r, 8, 0.26);

    var grad = ctx.createRadialGradient(-a.r * 0.25, -a.r * 0.25, 2, 0, 0, a.r);
    grad.addColorStop(0, "#ebd094");
    grad.addColorStop(0.55, "#b7904e");
    grad.addColorStop(1, "#6f5223");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, a.r, 0, Math.PI * 2);
    ctx.fill();

    // Perforated spray holes
    ctx.fillStyle = "rgba(44, 30, 12, 0.65)";
    for (var ring = 1; ring <= 2; ring++) {
      var cnt = ring === 1 ? 6 : 12;
      for (var i = 0; i < cnt; i++) {
        var ang = (i * Math.PI * 2) / cnt;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * a.r * (0.28 * ring), Math.sin(ang) * a.r * (0.28 * ring), 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTwine(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    drawShadow(5, 8, a.r, a.r, 8, 0.28);

    // Loose curling twine tail
    ctx.strokeStyle = "#b89b6e";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(a.r * 0.6, a.r * 0.5);
    ctx.bezierCurveTo(a.r * 1.4, a.r * 0.8, a.r * 1.1, a.r * 1.8, a.r * 0.2, a.r * 1.9);
    ctx.stroke();

    // Jute wound fiber body
    var grad = ctx.createRadialGradient(-a.r * 0.2, -a.r * 0.2, 4, 0, 0, a.r);
    grad.addColorStop(0, "#d2b688");
    grad.addColorStop(0.7, "#a6895b");
    grad.addColorStop(1, "#705937");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, a.r, 0, Math.PI * 2);
    ctx.fill();

    // Wooden bobbin core
    ctx.fillStyle = "#5c4128";
    ctx.beginPath();
    ctx.arc(0, 0, a.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTrowel(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    var s = a.scale || 1;
    ctx.scale(s, s);

    // Handle
    ctx.fillStyle = "#8c5c38";
    ctx.beginPath(); ctx.roundRect(-10, -82, 20, 62, 9); ctx.fill();
    // Brass ferrule
    ctx.fillStyle = "#c29d57";
    ctx.fillRect(-11, -24, 22, 12);
    // Steel scoop
    var steel = ctx.createLinearGradient(-22, -10, 22, 68);
    steel.addColorStop(0, "#aeb6b5");
    steel.addColorStop(0.5, "#87908f");
    steel.addColorStop(1, "#5c6463");
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.quadraticCurveTo(-28, 38, 0, 74);
    ctx.quadraticCurveTo(28, 38, 18, -8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Softly drifting sunlit glasshouse pane shadows & fern silhouettes
  function drawDappledShadows() {
    if (!BENCH_DATA.enableDappledLight) return;
    var dark = isDark();
    ctx.save();
    var driftX = Math.sin(animTime * 0.12) * 18;
    var driftY = Math.cos(animTime * 0.09) * 10;

    // Diagonal conservatory glass mullion shadows
    ctx.save();
    ctx.translate(driftX, driftY);
    ctx.rotate(-0.34);
    ctx.fillStyle = dark ? "rgba(0, 0, 0, 0.16)" : "rgba(62, 48, 28, 0.075)";
    for (var b = -2; b < 5; b++) {
      ctx.fillRect(b * (W * 0.34), -H, 16, H * 3);
    }
    ctx.fillRect(-W, H * 0.32, W * 3, 14);
    ctx.fillRect(-W, H * 0.78, W * 3, 14);
    ctx.restore();

    // Warm morning sunbeams
    if (!dark) {
      var sun = ctx.createLinearGradient(0, 0, W * 0.85, H * 0.85);
      sun.addColorStop(0, "rgba(255, 248, 214, 0.18)");
      sun.addColorStop(0.45, "rgba(255, 246, 206, 0.05)");
      sun.addColorStop(1, "rgba(255, 246, 206, 0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
    }

    // Swaying overhead fern leaf shadows
    ctx.save();
    ctx.translate(W * 0.18 + Math.sin(animTime * 0.35) * 12, H * 0.08 + Math.cos(animTime * 0.25) * 8);
    ctx.rotate(0.55 + Math.sin(animTime * 0.28) * 0.04);
    ctx.fillStyle = dark ? "rgba(0,0,0,0.2)" : "rgba(44, 52, 34, 0.07)";
    for (var f = 0; f < 5; f++) {
      ctx.beginPath();
      ctx.ellipse(-f * 26, f * 32, 68 - f * 6, 16, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(f * 24, f * 34, 62 - f * 6, 15, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  function hitTest(px, py) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      var dx = px - it.x;
      var dy = py - it.y;
      if (it.r) {
        var rr = Math.max(it.r, 24);
        if (dx * dx + dy * dy <= rr * rr) return it;
      } else {
        var hw = Math.max(it.w * 0.5, 22);
        var hh = Math.max(it.h * 0.5, 22);
        if (Math.abs(dx) <= hw && Math.abs(dy) <= hh) return it;
      }
    }
    return null;
  }

  function updatePill(it) {
    if (!pill || !pillKind || !pillTitle) return;
    if (!it) {
      pill.classList.remove("is-visible");
      return;
    }
    pillKind.textContent = it.kind || "标本";
    pillTitle.textContent = it.label || "";
    var px = Math.min(Math.max(it.x, 120), W - 120);
    var py = Math.max(it.y - (it.r ? it.r : it.h * 0.5), 54);
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  function render(ts) {
    if (!lastFrame) lastFrame = ts;
    var dt = Math.min((ts - lastFrame) / 1000, 0.05);
    lastFrame = ts;
    animTime += dt;

    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    // Draw cached wood bench
    ctx.drawImage(woodCanvas, 0, 0, W, H);

    // Ambient decorative props
    for (var a = 0; a < ambient.length; a++) {
      var amb = ambient[a];
      if (amb.type === "pot") drawPotTop(amb.x, amb.y, amb.r, amb.plant);
      else if (amb.type === "mister") drawMister(amb);
      else if (amb.type === "twine") drawTwine(amb);
      else if (amb.type === "trowel") drawTrowel(amb);
    }

    // Interactive props (sorted so hovered sits on top)
    var sorted = items.slice().sort(function (u, v) {
      return (u.id === hoveredId ? 1 : 0) - (v.id === hoveredId ? 1 : 0);
    });
    for (var i = 0; i < sorted.length; i++) {
      var it = sorted[i];
      var targetLift = it.id === hoveredId ? 1 : 0;
      it.lift += (targetLift - it.lift) * Math.min(dt * 12, 1);

      if (it.type === "seed-packet") drawSeedPacket(it);
      else if (it.type === "pot-stack") drawPotStack(it);
      else if (it.type === "brass-plate") drawBrassPlate(it);
      else if (it.type === "memo-tag") drawMemoTag(it);
      else if (it.type === "zinc-stake") drawZincStake(it);
      else if (it.type === "zone-markers") drawZoneMarkers(it);
      else if (it.type === "stamps") drawStamps(it);
      else if (it.type === "logbook") drawLogbook(it);
    }

    // Soft dappled glasshouse shadows
    drawDappledShadows();

    // Misty condensation edges
    ctx.drawImage(mistCanvas, 0, 0, W, H);

    ctx.restore();
    rafId = window.requestAnimationFrame(render);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    isMobile = W <= 768;
    canvas.width = Math.max(1, Math.floor(W * DPR));
    canvas.height = Math.max(1, Math.floor(H * DPR));
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    buildWoodTexture();
    buildMistOverlay();
    buildLayout();
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
    var hit = hitTest(pointer.x, pointer.y);
    hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? "pointer" : "default";
    updatePill(hit);
  });

  canvas.addEventListener("pointerleave", function () {
    hoveredId = null;
    canvas.style.cursor = "default";
    updatePill(null);
  });

  canvas.addEventListener("click", function (e) {
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  window.addEventListener("resize", resize);
  document.addEventListener("gh:theme-changed", function () {
    buildWoodTexture();
    buildMistOverlay();
  });

  resize();
  rafId = window.requestAnimationFrame(render);
})();
