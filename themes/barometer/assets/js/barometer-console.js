/* =========================================================================
   barometer-console.js
   Procedural Canvas 2D PBR-style Vintage Meteorological & Aneroid Console
   Zero external dependencies · 100% local · DPR-aware crisp rendering
   ========================================================================= */
(function () {
  "use strict";

  var canvas = document.getElementById("barometer-console");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var DATA = window.__BAROMETER_DATA__ || {
    siteName: "知予札记",
    stationCode: "ZY-1013",
    elevation: "1420 m",
    coordinates: "30.67° N · 104.06° E",
    posts: [],
    memosCount: 0,
    tagsCount: 0,
    linksCount: 0,
    archivesUrl: "/archives/",
    memosUrl: "/memos/",
    tagsUrl: "/tags/",
    linksUrl: "/links/",
    aboutUrl: "/about/",
    guestbookUrl: "/guestbook/",
    blogUrl: "/post/"
  };

  /* -------------------- Theme Palette -------------------- */
  function getTheme() {
    return document.documentElement.getAttribute("data-theme") === "light"
      ? "light"
      : "dark";
  }

  function palette() {
    if (getTheme() === "light") {
      return {
        isLight: true,
        panelTop: "#d7d0c2",
        panelBottom: "#c4bba8",
        panelGrid: "rgba(92,76,56,0.06)",
        bezelDark: "#6e5530",
        bezelMid: "#b59155",
        bezelLight: "#e5cb94",
        bezelShadow: "rgba(40,30,18,0.42)",
        dialFaceTop: "#fbf7ee",
        dialFaceBot: "#eae0cb",
        dialInk: "#2b241c",
        dialMuted: "#6c5f4e",
        dialAccent: "#8c3b2b",
        radarBgA: "#223435",
        radarBgB: "#152224",
        radarRing: "rgba(218,195,140,0.22)",
        radarIso: "rgba(212,180,108,0.46)",
        radarSweep: "rgba(222,188,108,",
        radarBlip: "#f5d78e",
        radarBlipHot: "#fff3c8",
        paperTop: "#f9f3e4",
        paperBot: "#e5dac0",
        paperGrid: "rgba(138,104,68,0.22)",
        paperInk: "#7a2c22",
        mercuryA: "#d8cbb2",
        mercuryB: "#8f3b2e",
        mercuryGlow: "rgba(180,82,62,0.5)",
        screwSlot: "#3d2f1a"
      };
    }
    return {
      isLight: false,
      panelTop: "#1c2224",
      panelBottom: "#101416",
      panelGrid: "rgba(196,166,112,0.045)",
      bezelDark: "#4a381d",
      bezelMid: "#9c7b43",
      bezelLight: "#e2c588",
      bezelShadow: "rgba(0,0,0,0.68)",
      dialFaceTop: "#f4ecdc",
      dialFaceBot: "#d9ccb1",
      dialInk: "#241d15",
      dialMuted: "#645746",
      dialAccent: "#8f2f24",
      radarBgA: "#0f2021",
      radarBgB: "#071011",
      radarRing: "rgba(148,198,178,0.18)",
      radarIso: "rgba(218,184,110,0.42)",
      radarSweep: "rgba(136,214,182,",
      radarBlip: "#f0c975",
      radarBlipHot: "#fff4d0",
      paperTop: "#efe6d2",
      paperBot: "#cfbfa1",
      paperGrid: "rgba(128,92,58,0.26)",
      paperInk: "#7e261f",
      mercuryA: "#f2d294",
      mercuryB: "#b57a3c",
      mercuryGlow: "rgba(235,186,98,0.55)",
      screwSlot: "#21190e"
    };
  }

  /* -------------------- Procedural Textures -------------------- */
  var noiseCanvas = document.createElement("canvas");
  noiseCanvas.width = 256;
  noiseCanvas.height = 256;
  (function buildNoise() {
    var nctx = noiseCanvas.getContext("2d");
    var img = nctx.createImageData(256, 256);
    var d = img.data;
    var seed = 1337;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.floor(110 + (rnd() - 0.5) * 60);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 22;
    }
    nctx.putImageData(img, 0, 0);
  })();

  var brassTex = document.createElement("canvas");
  brassTex.width = 256;
  brassTex.height = 256;
  (function buildBrass() {
    var bctx = brassTex.getContext("2d");
    bctx.fillStyle = "rgba(160,128,74,0.0)";
    bctx.fillRect(0, 0, 256, 256);
    var s = 4242;
    function r() {
      s = (s * 48271) % 2147483647;
      return s / 2147483647;
    }
    for (var y = 0; y < 256; y++) {
      var a = 0.03 + r() * 0.09;
      bctx.fillStyle = r() > 0.45 ? "rgba(255,232,175," + a + ")" : "rgba(42,28,12," + a + ")";
      bctx.fillRect(0, y, 256, 1);
    }
  })();

  /* -------------------- Deterministic Helpers -------------------- */
  function hashStr(str) {
    var h = 2166136261;
    var s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  /* -------------------- Map Posts to Radar Blips -------------------- */
  var blips = [];
  function buildBlips() {
    var posts = Array.isArray(DATA.posts) ? DATA.posts : [];
    var maxWords = 1;
    for (var i = 0; i < posts.length; i++) {
      var w = Number(posts[i].words || 0) || 400;
      if (w > maxWords) maxWords = w;
    }
    blips = posts.map(function (p, idx) {
      var w = Number(p.words || 0) || 400;
      var ratio = Math.min(1, w / Math.max(maxWords, 600));
      // Lower pressure (closer to center) = longer essay
      var pressure = 994 + (1 - ratio) * 30;
      var rNorm = 0.24 + (1 - ratio) * 0.60;
      // Spread slightly with deterministic jitter so blips never stack
      var primaryTag = p.primaryTag || p.title || ("post-" + idx);
      var tagHash = hashStr(primaryTag);
      var baseAngle = ((idx / Math.max(posts.length, 1)) * Math.PI * 2) + (tagHash - 0.5) * 0.55;
      var angle = (baseAngle + Math.PI * 2) % (Math.PI * 2);
      return {
        index: idx,
        title: p.title || "无题观测稿",
        url: p.link || DATA.blogUrl,
        date: p.dateFormat || "",
        words: w,
        tag: primaryTag,
        pressure: pressure.toFixed(1),
        bearing: Math.round((angle * 180) / Math.PI) % 360,
        rNorm: rNorm,
        angle: angle,
        glow: 0.45 + 0.35 * ((idx % 3) / 2),
        x: 0,
        y: 0
      };
    });
  }
  buildBlips();

  /* -------------------- Interactive Zones -------------------- */
  var W = 1200;
  var H = 800;
  var DPR = 1;
  var regions = [];
  var hoverRegion = null;
  var hoverBlip = null;
  var mouse = { x: -999, y: -999, active: false };
  var sweepAngle = 0.85; // radians (0 = +x, clockwise)
  var t0 = performance.now();

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    computeLayout();
  }

  var layout = {};
  function computeLayout() {
    var padX = Math.max(22, W * 0.032);
    var padY = Math.max(20, H * 0.036);
    var innerW = W - padX * 2;
    var innerH = H - padY * 2;

    // Right vertical rain-gauge strip
    var gaugeW = Math.max(66, Math.min(104, innerW * 0.076));
    var mainW = innerW - gaugeW - Math.max(16, innerW * 0.02);

    // Left column (barometer + barograph drum)
    var leftW = Math.min(Math.max(250, mainW * 0.365), mainW * 0.42);
    var rightX = padX + leftW + Math.max(18, mainW * 0.024);
    var rightW = mainW - leftW - Math.max(18, mainW * 0.024);

    // Barometer top-left
    var baroH = innerH * 0.59;
    var baroR = Math.min(leftW, baroH) * 0.445;
    var baroCx = padX + leftW * 0.5;
    var baroCy = padY + baroH * 0.49;

    // Barograph drum bottom-left
    var drumY = padY + baroH + Math.max(12, innerH * 0.018);
    var drumH = padY + innerH - drumY;

    // Synoptic radar top-right
    var radarZoneH = innerH * 0.695;
    var radarR = Math.min(rightW, radarZoneH) * 0.46;
    var radarCx = rightX + rightW * 0.5;
    var radarCy = padY + radarZoneH * 0.495;

    // Bottom sub-instrument bay under radar
    var subY = padY + radarZoneH + Math.max(10, innerH * 0.018);
    var subH = padY + innerH - subY;
    var gap = Math.min(Math.max(12, rightW * 0.022), rightW * 0.065);
    var col1W = rightW * 0.32; // wind-rose
    var col2W = rightW * 0.33; // hygrometer + signal flags
    var col3W = rightW - col1W - col2W - gap * 2; // telegraph

    layout = {
      padX: padX,
      padY: padY,
      innerW: innerW,
      innerH: innerH,
      baro: { cx: baroCx, cy: baroCy, r: baroR },
      drum: { x: padX + 6, y: drumY, w: leftW - 12, h: drumH },
      radar: { cx: radarCx, cy: radarCy, r: radarR },
      gauge: { x: padX + innerW - gaugeW, y: padY + 6, w: gaugeW, h: innerH - 12 },
      compass: {
        cx: rightX + col1W * 0.5,
        cy: subY + subH * 0.5,
        r: Math.min(col1W, subH) * 0.46
      },
      hygro: {
        cx: rightX + col1W + gap + col2W * 0.5,
        cy: subY + subH * 0.30,
        r: Math.min(col2W * 0.40, subH * 0.27)
      },
      flags: {
        x: rightX + col1W + gap + 6,
        y: subY + subH * 0.60,
        w: col2W - 12,
        h: subH * 0.36
      },
      telegraph: {
        x: rightX + col1W + col2W + gap * 2,
        y: subY + 4,
        w: col3W,
        h: subH - 8
      },
      calib: { x: padX + 18, y: H - padY - 14, r: 12 }
    };

    // Update blip pixel coordinates
    for (var i = 0; i < blips.length; i++) {
      var b = blips[i];
      var rad = b.rNorm * (radarR * 0.86);
      b.x = radarCx + Math.cos(b.angle) * rad;
      b.y = radarCy + Math.sin(b.angle) * rad;
    }

    regions = [
      { id: "baro", label: "无液气压计 ·  dispatch", url: DATA.blogUrl, shape: "circle", cx: baroCx, cy: baroCy, r: baroR * 1.04 },
      { id: "drum", label: "自记气压纸鼓 · 随记", url: DATA.memosUrl, shape: "rect", x: layout.drum.x, y: layout.drum.y, w: layout.drum.w, h: layout.drum.h },
      { id: "gauge", label: "玻璃雨量计 · 归档", url: DATA.archivesUrl, shape: "rect", x: layout.gauge.x, y: layout.gauge.y, w: layout.gauge.w, h: layout.gauge.h },
      { id: "compass", label: "风玫瑰罗盘 · 标签", url: DATA.tagsUrl, shape: "circle", cx: layout.compass.cx, cy: layout.compass.cy, r: layout.compass.r * 1.08 },
      { id: "hygro", label: "湿度表圈 · 关于台站", url: DATA.aboutUrl, shape: "circle", cx: layout.hygro.cx, cy: layout.hygro.cy, r: layout.hygro.r * 1.25 },
      { id: "flags", label: "信号旗站架 · 邻站友链", url: DATA.linksUrl, shape: "rect", x: layout.flags.x, y: layout.flags.y, w: layout.flags.w, h: layout.flags.h },
      { id: "telegraph", label: "电报纸带槽 · 留言簿", url: DATA.guestbookUrl, shape: "rect", x: layout.telegraph.x, y: layout.telegraph.y, w: layout.telegraph.w, h: layout.telegraph.h },
      { id: "calib", label: "观测台图例", action: "legend", shape: "circle", cx: layout.calib.x, cy: layout.calib.y, r: 18 }
    ];
  }

  /* -------------------- Drawing Primitives -------------------- */
  function roundRectPath(x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBrassScrew(cx, cy, r, angle, p) {
    ctx.save();
    // Recessed shadow well
    var well = ctx.createRadialGradient(cx, cy + 1, r * 0.4, cx, cy, r * 1.55);
    well.addColorStop(0, "rgba(0,0,0,0.65)");
    well.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = well;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Screw head
    var grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, p.bezelLight);
    grad.addColorStop(0.5, p.bezelMid);
    grad.addColorStop(1, p.bezelDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Slotted groove
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = p.screwSlot;
    ctx.lineWidth = Math.max(1.4, r * 0.28);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, 0);
    ctx.lineTo(r * 0.72, 0);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,235,190,0.28)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.2);
    ctx.lineTo(r * 0.65, -r * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBrassRing(cx, cy, outerR, innerR, p, knurled) {
    ctx.save();
    // Outer drop shadow
    ctx.shadowColor = p.bezelShadow;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 9;
    var outerGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
    outerGrad.addColorStop(0, p.bezelLight);
    outerGrad.addColorStop(0.24, p.bezelMid);
    outerGrad.addColorStop(0.52, p.bezelDark);
    outerGrad.addColorStop(0.78, p.bezelMid);
    outerGrad.addColorStop(1, p.bezelLight);

    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    ctx.restore();

    // Knurled rim notches
    if (knurled) {
      ctx.save();
      var count = 96;
      for (var i = 0; i < count; i++) {
        var a = (i / count) * Math.PI * 2;
        var x1 = cx + Math.cos(a) * (outerR - 3.5);
        var y1 = cy + Math.sin(a) * (outerR - 3.5);
        var x2 = cx + Math.cos(a) * (outerR - 0.5);
        var y2 = cy + Math.sin(a) * (outerR - 0.5);
        ctx.strokeStyle = i % 2 === 0 ? "rgba(255,236,192,0.22)" : "rgba(28,18,8,0.34)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Inner chamfer highlight
    ctx.save();
    var step = outerR - innerR;
    ctx.strokeStyle = "rgba(255,238,196,0.38)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR + step * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(18,12,6,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR + 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlassSheen(cx, cy, r, alphaScale) {
    var a = alphaScale || 1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Soft curved top-left specular crescent
    var g1 = ctx.createRadialGradient(
      cx - r * 0.34,
      cy - r * 0.38,
      r * 0.04,
      cx - r * 0.18,
      cy - r * 0.22,
      r * 0.92
    );
    g1.addColorStop(0, "rgba(255,252,240," + (0.28 * a) + ")");
    g1.addColorStop(0.35, "rgba(255,248,225," + (0.09 * a) + ")");
    g1.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Subtle diagonal glass pane reflection ribbon
    ctx.translate(cx, cy);
    ctx.rotate(-0.62);
    var g2 = ctx.createLinearGradient(0, -r * 0.55, 0, -r * 0.1);
    g2.addColorStop(0, "rgba(255,255,255,0)");
    g2.addColorStop(0.5, "rgba(255,252,242," + (0.11 * a) + ")");
    g2.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(-r, -r * 0.55, r * 2, r * 0.45);
    ctx.restore();
  }

  /* -------------------- Background Chassis -------------------- */
  function drawChassis(p) {
    // Deep slate-enamel background gradient
    var bg = ctx.createLinearGradient(0, 0, W * 0.2, H);
    bg.addColorStop(0, p.panelTop);
    bg.addColorStop(1, p.panelBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle brushed metal + enamel grain
    ctx.save();
    var noisePat = ctx.createPattern(noiseCanvas, "repeat");
    ctx.fillStyle = noisePat;
    ctx.fillRect(0, 0, W, H);

    var bPat = ctx.createPattern(brassTex, "repeat");
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = bPat;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Faint engraved panel grid lines
    ctx.save();
    ctx.strokeStyle = p.panelGrid;
    ctx.lineWidth = 1;
    var step = 48;
    for (var gx = step; gx < W; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (var gy = step; gy < H; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    ctx.restore();

    // Vignette
    var vig = ctx.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, p.isLight ? "rgba(42,32,20,0.22)" : "rgba(0,0,0,0.48)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Outer stepped brushed brass frame
    var fm = 10;
    ctx.save();
    var frameGrad = ctx.createLinearGradient(0, 0, W, H);
    frameGrad.addColorStop(0, p.bezelLight);
    frameGrad.addColorStop(0.28, p.bezelMid);
    frameGrad.addColorStop(0.55, p.bezelDark);
    frameGrad.addColorStop(0.82, p.bezelMid);
    frameGrad.addColorStop(1, p.bezelLight);
    ctx.strokeStyle = frameGrad;
    ctx.lineWidth = fm;
    ctx.strokeRect(fm / 2, fm / 2, W - fm, H - fm);

    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fm + 1, fm + 1, W - fm * 2 - 2, H - fm * 2 - 2);

    ctx.strokeStyle = "rgba(255,232,182,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(fm + 4, fm + 4, W - fm * 2 - 8, H - fm * 2 - 8);
    ctx.restore();

    // Subtle brass divider rule between left instruments & right radar bay
    var divX = layout.drum.x + layout.drum.w + Math.max(11, (layout.radar.cx - layout.radar.r - (layout.drum.x + layout.drum.w)) * 0.52);
    if (divX > layout.drum.x + layout.drum.w && divX < layout.radar.cx) {
      ctx.save();
      ctx.strokeStyle = p.isLight ? "rgba(70,52,32,0.22)" : "rgba(202,168,104,0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(divX, 24);
      ctx.lineTo(divX, H - 24);
      ctx.stroke();
      ctx.restore();
    }

    // 4 Slotted corner screws
    var sc = 22;
    drawBrassScrew(sc, sc, 7, 0.5, p);
    drawBrassScrew(W - sc, sc, 7, 2.1, p);
    drawBrassScrew(sc, H - sc, 7, 1.3, p);
    drawBrassScrew(W - sc, H - sc, 7, -0.4, p);

    // Subtle etched nameplate on top-left corner below bezel
    ctx.save();
    ctx.font = '600 10px "Noto Sans Mono CJK SC", monospace';
    ctx.fillStyle = p.isLight ? "rgba(58,44,28,0.68)" : "rgba(218,192,138,0.52)";
    ctx.textAlign = "left";
    ctx.fillText(DATA.stationCode + " · " + DATA.elevation + " · " + DATA.coordinates, 38, 26);
    ctx.restore();
  }

  /* -------------------- 1. Aneroid Barometer Dial -------------------- */
  function drawBarometerDial(t, p) {
    var cx = layout.baro.cx;
    var cy = layout.baro.cy;
    var r = layout.baro.r;
    var innerR = r * 0.875;
    var isHover = hoverRegion && hoverRegion.id === "baro";

    drawBrassRing(cx, cy, r, innerR, p, true);

    // Recessed ivory enamel face
    ctx.save();
    var face = ctx.createRadialGradient(cx - innerR * 0.2, cy - innerR * 0.25, innerR * 0.08, cx, cy, innerR);
    face.addColorStop(0, p.dialFaceTop);
    face.addColorStop(0.84, p.dialFaceBot);
    face.addColorStop(1, "#b8a787");
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fill();

    // Inner depth shadow from brass rim
    var rimSh = ctx.createRadialGradient(cx, cy, innerR * 0.82, cx, cy, innerR);
    rimSh.addColorStop(0, "rgba(0,0,0,0)");
    rimSh.addColorStop(1, "rgba(28,18,8,0.44)");
    ctx.fillStyle = rimSh;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fill();

    // Decorative concentric engraved rings
    ctx.strokeStyle = "rgba(42,32,20,0.42)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(42,32,20,0.22)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // Etched hPa scale (960 to 1060, spanning 270 deg from 135° to 405°)
    var startA = (135 * Math.PI) / 180;
    var spanA = (270 * Math.PI) / 180;
    for (var h = 960; h <= 1060; h++) {
      var frac = (h - 960) / 100;
      var ang = startA + frac * spanA;
      var isMaj = h % 10 === 0;
      var isMid = h % 5 === 0;
      var len = isMaj ? innerR * 0.105 : isMid ? innerR * 0.068 : innerR * 0.038;
      var rOut = innerR * 0.84;
      var rIn = rOut - len;
      ctx.strokeStyle = h <= 985 ? p.dialAccent : p.dialInk;
      ctx.lineWidth = isMaj ? 2 : isMid ? 1.2 : 0.75;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
      ctx.stroke();

      if (isMaj) {
        var rTxt = innerR * 0.645;
        ctx.font = "600 " + Math.max(9, Math.round(innerR * 0.082)) + 'px Georgia, "Noto Serif CJK SC", serif';
        ctx.fillStyle = h <= 985 ? p.dialAccent : p.dialInk;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(h), cx + Math.cos(ang) * rTxt, cy + Math.sin(ang) * rTxt);
      }
    }

    // Weather sector labels in Chinese
    var sectors = [
      { v: 974, txt: "暴风" },
      { v: 992, txt: "风雨" },
      { v: 1013, txt: "变幻" },
      { v: 1033, txt: "晴朗" },
      { v: 1049, txt: "极干" }
    ];
    ctx.font = "500 " + Math.max(8, Math.round(innerR * 0.068)) + 'px "Noto Serif CJK SC", serif';
    ctx.fillStyle = p.dialMuted;
    for (var s = 0; s < sectors.length; s++) {
      var sf = (sectors[s].v - 960) / 100;
      var sa = startA + sf * spanA;
      var sr = innerR * 0.45;
      ctx.fillText(sectors[s].txt, cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr);
    }

    // Center Maker / Station inscription
    ctx.textAlign = "center";
    ctx.fillStyle = p.dialInk;
    ctx.font = "600 " + Math.max(9, Math.round(innerR * 0.085)) + 'px "Noto Serif CJK SC", Georgia, serif';
    ctx.fillText("无液气压计", cx, cy - innerR * 0.21);

    ctx.fillStyle = p.dialMuted;
    ctx.font = "500 " + Math.max(7, Math.round(innerR * 0.056)) + 'px Georgia, monospace';
    ctx.fillText("hPa · ANEROID", cx, cy + innerR * 0.30);

    // Numeric digital micro-readout etched in bottom arc
    var liveHpa = 1013.4 + Math.sin(t * 0.0005) * 1.8 + Math.cos(t * 0.0013) * 0.45;
    ctx.fillStyle = p.dialAccent;
    ctx.font = "700 " + Math.max(10, Math.round(innerR * 0.095)) + 'px "Noto Sans Mono CJK SC", monospace';
    ctx.fillText(liveHpa.toFixed(1) + " hPa", cx, cy + innerR * 0.56);

    // Reference set-pointer (gilt brass)
    var refAng = startA + ((1016 - 960) / 100) * spanA;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(refAng);
    ctx.strokeStyle = "#b08434";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-innerR * 0.22, 0);
    ctx.lineTo(innerR * 0.72, 0);
    ctx.stroke();
    ctx.fillStyle = "#b08434";
    ctx.beginPath();
    ctx.moveTo(innerR * 0.72, 0);
    ctx.lineTo(innerR * 0.62, -4.5);
    ctx.lineTo(innerR * 0.62, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Main jeweled blued-steel needle with real offset shadow
    var needleAng = startA + ((liveHpa - 960) / 100) * spanA;
    ctx.save();
    ctx.translate(cx + 3, cy + 5);
    ctx.rotate(needleAng);
    ctx.fillStyle = "rgba(0,0,0,0.26)";
    ctx.beginPath();
    ctx.moveTo(-innerR * 0.28, -3);
    ctx.lineTo(innerR * 0.79, 0);
    ctx.lineTo(-innerR * 0.28, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleAng);
    // Needle body
    ctx.fillStyle = "#18222d";
    ctx.beginPath();
    ctx.moveTo(-innerR * 0.27, -2.8);
    ctx.lineTo(innerR * 0.78, 0);
    ctx.lineTo(-innerR * 0.27, 2.8);
    ctx.closePath();
    ctx.fill();

    // Counterweight ring
    ctx.strokeStyle = "#18222d";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-innerR * 0.19, 0, Math.max(5, innerR * 0.055), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Raised brass & ruby jewel center cap
    var capGrad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, Math.max(7, innerR * 0.075));
    capGrad.addColorStop(0, p.bezelLight);
    capGrad.addColorStop(0.65, p.bezelMid);
    capGrad.addColorStop(1, p.bezelDark);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(7, innerR * 0.075), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8c2420";
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.6, innerR * 0.025), 0, Math.PI * 2);
    ctx.fill();

    // Curved radial specular glass sheen
    drawGlassSheen(cx, cy, innerR, 1.0);

    if (isHover) {
      ctx.strokeStyle = "rgba(242,210,130,0.68)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------- 2. Synoptic Isobar Radar Scope -------------------- */
  function drawRadarScope(t, p) {
    var cx = layout.radar.cx;
    var cy = layout.radar.cy;
    var r = layout.radar.r;
    var innerR = r * 0.905;

    drawBrassRing(cx, cy, r, innerR, p, false);

    // Perimeter bezel mounting screws
    for (var m = 0; m < 8; m++) {
      var ma = (m / 8) * Math.PI * 2 + Math.PI / 8;
      var mr = r - (r - innerR) * 0.5;
      drawBrassScrew(cx + Math.cos(ma) * mr, cy + Math.sin(ma) * mr, 3.6, ma + 0.5, p);
    }

    // Clip to recessed optical glass screen
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.clip();

    var bg = ctx.createRadialGradient(cx, cy, innerR * 0.08, cx, cy, innerR);
    bg.addColorStop(0, p.radarBgA);
    bg.addColorStop(1, p.radarBgB);
    ctx.fillStyle = bg;
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

    // Concentric range rings
    ctx.strokeStyle = p.radarRing;
    ctx.lineWidth = 1;
    var rings = [0.25, 0.50, 0.75, 0.93];
    for (var i = 0; i < rings.length; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, innerR * rings[i], 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs & radial spokes
    for (var s = 0; s < 12; s++) {
      var sa = (s / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sa) * innerR, cy + Math.sin(sa) * innerR);
      ctx.stroke();
    }

    // Bearing ticks along outer rim
    for (var d = 0; d < 72; d++) {
      var da = (d / 72) * Math.PI * 2;
      var tl = d % 6 === 0 ? 11 : d % 2 === 0 ? 6 : 3.5;
      ctx.strokeStyle = d % 6 === 0 ? "rgba(226,198,136,0.52)" : "rgba(180,210,196,0.22)";
      ctx.lineWidth = d % 6 === 0 ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(da) * (innerR - tl), cy + Math.sin(da) * (innerR - tl));
      ctx.lineTo(cx + Math.cos(da) * (innerR - 2), cy + Math.sin(da) * (innerR - 2));
      ctx.stroke();
    }

    // Organic glowing isobar contour loops
    var isobarSpecs = [
      { ox: -0.10, oy: -0.06, rx: 0.28, ry: 0.20, rot: -0.35, lbl: "996" },
      { ox: -0.05, oy: -0.03, rx: 0.48, ry: 0.36, rot: -0.22, lbl: "1004" },
      { ox: 0.04, oy: 0.02, rx: 0.70, ry: 0.56, rot: -0.12, lbl: "1012" },
      { ox: 0.06, oy: 0.05, rx: 0.92, ry: 0.78, rot: 0.08, lbl: "1020" }
    ];
    for (var k = 0; k < isobarSpecs.length; k++) {
      var ib = isobarSpecs[k];
      ctx.save();
      ctx.beginPath();
      var steps = 72;
      for (var j = 0; j <= steps; j++) {
        var ang = (j / steps) * Math.PI * 2;
        var wobble =
          1 +
          0.08 * Math.sin(ang * 3 + k * 1.4 + t * 0.00015) +
          0.04 * Math.cos(ang * 2 - k * 0.9);
        var lx = Math.cos(ang) * innerR * ib.rx * wobble;
        var ly = Math.sin(ang) * innerR * ib.ry * wobble;
        var px = cx + ib.ox * innerR + lx * Math.cos(ib.rot) - ly * Math.sin(ib.rot);
        var py = cy + ib.oy * innerR + lx * Math.sin(ib.rot) + ly * Math.cos(ib.rot);
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = p.radarIso;
      ctx.lineWidth = 1.25;
      ctx.setLineDash(k % 2 === 0 ? [] : [5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Isobar pressure numeral
      var labelX = cx + ib.ox * innerR + Math.cos(ib.rot + 0.65) * innerR * ib.rx;
      var labelY = cy + ib.oy * innerR + Math.sin(ib.rot + 0.65) * innerR * ib.ry;
      ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
      ctx.fillStyle = "rgba(232,202,138,0.62)";
      ctx.textAlign = "center";
      ctx.fillText(ib.lbl, labelX, labelY - 4);
      ctx.restore();
    }

    // Phosphor sweep trailing wedge (exponential slices)
    var trailSpan = 0.92;
    var slices = 24;
    for (var sl = 0; sl < slices; sl++) {
      var a1 = sweepAngle - ((sl + 1) / slices) * trailSpan;
      var a2 = sweepAngle - (sl / slices) * trailSpan;
      var alpha = Math.pow(1 - sl / slices, 2.2) * 0.28;
      ctx.fillStyle = p.radarSweep + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, innerR, a1, a2);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp leading sweep beam
    ctx.save();
    ctx.strokeStyle = p.radarSweep + "0.95)";
    ctx.lineWidth = 2;
    ctx.shadowColor = p.radarSweep + "0.9)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepAngle) * innerR, cy + Math.sin(sweepAngle) * innerR);
    ctx.stroke();
    ctx.restore();

    // Cardinal labels inside scope
    ctx.font = '600 11px Georgia, "Noto Serif CJK SC", serif';
    ctx.fillStyle = "rgba(230,204,142,0.75)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N · 北", cx, cy - innerR + 22);
    ctx.fillText("S · 南", cx, cy + innerR - 22);
    ctx.fillText("W", cx - innerR + 19, cy);
    ctx.fillText("E", cx + innerR - 19, cy);

    // Article echo blips
    for (var b = 0; b < blips.length; b++) {
      var bl = blips[b];
      var diff = (sweepAngle - bl.angle + Math.PI * 4) % (Math.PI * 2);
      var flash = diff < 1.1 ? 1 - diff / 1.1 : 0;
      var isSel = hoverBlip && hoverBlip.index === bl.index;
      var intensity = Math.max(0.32, Math.pow(flash, 1.4));
      if (isSel) intensity = 1;

      // Phosphor echo halo
      var haloR = isSel ? 24 : 11 + flash * 12;
      var hg = ctx.createRadialGradient(bl.x, bl.y, 1, bl.x, bl.y, haloR);
      hg.addColorStop(0, "rgba(248,214,126," + (0.65 * intensity) + ")");
      hg.addColorStop(1, "rgba(248,214,126,0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Core blip dot
      ctx.fillStyle = isSel || flash > 0.6 ? p.radarBlipHot : p.radarBlip;
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, isSel ? 5.2 : 3.2 + flash * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Subtle pressure tag next to glowing blip
      if (flash > 0.48 || isSel) {
        ctx.font = '500 9.5px "Noto Sans Mono CJK SC", monospace';
        ctx.fillStyle = "rgba(245,232,190," + (0.45 + 0.55 * intensity) + ")";
        ctx.textAlign = "left";
        ctx.fillText(bl.pressure, bl.x + 8, bl.y - 6);
      }

      // Hover target-lock crosshair reticle
      if (isSel) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,232,164,0.86)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, 11, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(255,232,164,0.4)";
        ctx.beginPath();
        ctx.moveTo(cx - innerR, bl.y);
        ctx.lineTo(cx + innerR, bl.y);
        ctx.moveTo(bl.x, cy - innerR);
        ctx.lineTo(bl.x, cy + innerR);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Optical glass curvature highlight
    drawGlassSheen(cx, cy, innerR, 0.72);
    ctx.restore();

    // Hover micro-readout plaque (drawn unclipped so it stays sharp)
    if (hoverBlip) {
      drawBlipReadout(hoverBlip, p);
    }
  }

  function drawBlipReadout(bl, p) {
    ctx.save();
    var line1 = bl.title.length > 18 ? bl.title.slice(0, 17) + "…" : bl.title;
    var line2 = bl.pressure + " hPa  ·  " + bl.bearing + "°  ·  " + bl.words + " 字";
    ctx.font = '600 12px "Noto Serif CJK SC", serif';
    var w1 = ctx.measureText(line1).width;
    ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
    var w2 = ctx.measureText(line2).width;
    var bw = Math.max(w1, w2) + 26;
    var bh = 48;
    var bx = bl.x + 18;
    var by = bl.y - bh - 12;
    if (bx + bw > W - 24) bx = bl.x - bw - 18;
    if (by < 24) by = bl.y + 16;

    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 14;
    roundRectPath(bx, by, bw, bh, 4);
    ctx.fillStyle = p.isLight ? "rgba(252,248,238,0.96)" : "rgba(18,24,25,0.94)";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = p.bezelLight;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = p.isLight ? "#241d15" : "#f4e7c8";
    ctx.font = '600 12px "Noto Serif CJK SC", serif';
    ctx.fillText(line1, bx + 13, by + 9);

    ctx.fillStyle = p.isLight ? "#7a5b32" : "#c8b07b";
    ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
    ctx.fillText(line2, bx + 13, by + 28);
    ctx.restore();
  }

  /* -------------------- 3. Paper Barograph Drum Roll -------------------- */
  function drawBarographDrum(t, p) {
    var d = layout.drum;
    var isHover = hoverRegion && hoverRegion.id === "drum";

    // Recessed dark chassis housing
    ctx.save();
    roundRectPath(d.x, d.y, d.w, d.h, 8);
    ctx.fillStyle = p.isLight ? "#4d453a" : "#0e1213";
    ctx.fill();
    ctx.strokeStyle = isHover ? p.bezelLight : p.bezelMid;
    ctx.lineWidth = isHover ? 2.4 : 2;
    ctx.stroke();

    // Inner brass frame trim
    roundRectPath(d.x + 5, d.y + 5, d.w - 10, d.h - 10, 5);
    ctx.strokeStyle = "rgba(226,197,136,0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cylindrical paper chart drum
    var drumX = d.x + 18;
    var drumY = d.y + 22;
    var drumW = d.w - 36;
    var drumH = d.h - 46;

    // Brass spindle end-caps
    var capGrad = ctx.createLinearGradient(0, drumY, 0, drumY + drumH);
    capGrad.addColorStop(0, p.bezelDark);
    capGrad.addColorStop(0.32, p.bezelLight);
    capGrad.addColorStop(0.7, p.bezelMid);
    capGrad.addColorStop(1, p.bezelDark);
    ctx.fillStyle = capGrad;
    roundRectPath(drumX - 6, drumY - 2, 10, drumH + 4, 3);
    ctx.fill();
    roundRectPath(drumX + drumW - 4, drumY - 2, 10, drumH + 4, 3);
    ctx.fill();

    // Cream cylindrical chart paper
    var pg = ctx.createLinearGradient(0, drumY, 0, drumY + drumH);
    pg.addColorStop(0, p.paperBot);
    pg.addColorStop(0.28, p.paperTop);
    pg.addColorStop(0.72, p.paperTop);
    pg.addColorStop(1, p.paperBot);
    ctx.fillStyle = pg;
    ctx.fillRect(drumX, drumY, drumW, drumH);

    // Millimeter chart grid (scrolling gently)
    ctx.save();
    ctx.beginPath();
    ctx.rect(drumX, drumY, drumW, drumH);
    ctx.clip();

    var shift = (t * 0.012) % 24;
    ctx.strokeStyle = p.paperGrid;
    ctx.lineWidth = 0.8;
    for (var gx = drumX - shift; gx < drumX + drumW + 24; gx += 24) {
      ctx.beginPath();
      ctx.moveTo(gx, drumY);
      ctx.lineTo(gx, drumY + drumH);
      ctx.stroke();
    }
    var rows = 5;
    for (var r = 1; r < rows; r++) {
      var ry = drumY + (r / rows) * drumH;
      ctx.beginPath();
      ctx.moveTo(drumX, ry);
      ctx.lineTo(drumX + drumW, ry);
      ctx.stroke();
    }

    // Continuous inked wavy barograph trace
    ctx.strokeStyle = p.paperInk;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    var stylusX = drumX + drumW * 0.78;
    var stylusY = drumY + drumH * 0.5;
    for (var px = drumX; px <= stylusX; px += 3) {
      var nx = (px - drumX) * 0.045 + t * 0.00055;
      var py =
        drumY +
        drumH * 0.5 +
        Math.sin(nx) * drumH * 0.16 +
        Math.cos(nx * 2.3 + 0.7) * drumH * 0.08 +
        Math.sin(nx * 5.1) * drumH * 0.03;
      if (px === drumX) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      if (Math.abs(px - stylusX) < 3.5) stylusY = py;
    }
    ctx.stroke();

    // Brass stylus arm & ruby nib
    ctx.strokeStyle = p.bezelLight;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(drumX + drumW + 4, drumY + drumH * 0.86);
    ctx.lineTo(stylusX, stylusY);
    ctx.stroke();

    ctx.fillStyle = p.paperInk;
    ctx.beginPath();
    ctx.arc(stylusX, stylusY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle glass top highlight over drum window
    var dg = ctx.createLinearGradient(0, drumY, 0, drumY + drumH);
    dg.addColorStop(0, "rgba(255,252,240,0.22)");
    dg.addColorStop(0.3, "rgba(255,255,255,0)");
    dg.addColorStop(1, "rgba(0,0,0,0.12)");
    ctx.fillStyle = dg;
    ctx.fillRect(drumX, drumY, drumW, drumH);

    // Subtle etched plate label
    ctx.font = '600 9.5px "Noto Serif CJK SC", monospace';
    ctx.fillStyle = "rgba(226,197,136,0.78)";
    ctx.textAlign = "left";
    ctx.fillText("BAROGRAPH · 自记纸鼓", d.x + 14, d.y + 15);
    ctx.textAlign = "right";
    ctx.fillText(String(DATA.memosCount || 0) + " 条", d.x + d.w - 14, d.y + 15);
    ctx.restore();
  }

  /* -------------------- 4. Vertical Glass Rain-Gauge Column -------------------- */
  function drawRainGauge(t, p) {
    var g = layout.gauge;
    var isHover = hoverRegion && hoverRegion.id === "gauge";

    ctx.save();
    roundRectPath(g.x, g.y, g.w, g.h, 10);
    ctx.fillStyle = p.isLight ? "#50483d" : "#0e1314";
    ctx.fill();
    ctx.strokeStyle = isHover ? p.bezelLight : p.bezelMid;
    ctx.lineWidth = isHover ? 2.4 : 2;
    ctx.stroke();

    var tubeW = Math.max(24, g.w * 0.40);
    var tubeX = g.x + (g.w - tubeW) / 2;
    var tubeY = g.y + 42;
    var tubeH = g.h - 84;

    // Brass top & bottom end caps
    var capG = ctx.createLinearGradient(tubeX - 8, 0, tubeX + tubeW + 8, 0);
    capG.addColorStop(0, p.bezelDark);
    capG.addColorStop(0.35, p.bezelLight);
    capG.addColorStop(0.7, p.bezelMid);
    capG.addColorStop(1, p.bezelDark);
    ctx.fillStyle = capG;
    roundRectPath(tubeX - 8, tubeY - 16, tubeW + 16, 18, 4);
    ctx.fill();
    roundRectPath(tubeX - 8, tubeY + tubeH - 2, tubeW + 16, 20, 4);
    ctx.fill();

    // Borosilicate glass background
    var bgG = ctx.createLinearGradient(tubeX, 0, tubeX + tubeW, 0);
    bgG.addColorStop(0, "rgba(255,255,255,0.22)");
    bgG.addColorStop(0.3, "rgba(24,38,40,0.45)");
    bgG.addColorStop(0.7, "rgba(18,28,30,0.58)");
    bgG.addColorStop(1, "rgba(255,255,255,0.16)");
    ctx.fillStyle = bgG;
    ctx.fillRect(tubeX, tubeY, tubeW, tubeH);

    // Liquid mercury/amber rain level based on post count
    var postFactor = Math.min(0.84, 0.36 + (blips.length / 18) * 0.48);
    var level = postFactor + Math.sin(t * 0.0012) * 0.012;
    var liqH = tubeH * level;
    var liqY = tubeY + tubeH - liqH;

    // Meniscus glow
    var glow = ctx.createRadialGradient(tubeX + tubeW / 2, liqY, 2, tubeX + tubeW / 2, liqY, tubeW * 1.4);
    glow.addColorStop(0, p.mercuryGlow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tubeX + tubeW / 2, liqY, tubeW * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Liquid column fill
    var lG = ctx.createLinearGradient(tubeX, 0, tubeX + tubeW, 0);
    lG.addColorStop(0, p.mercuryB);
    lG.addColorStop(0.35, p.mercuryA);
    lG.addColorStop(0.72, p.mercuryB);
    lG.addColorStop(1, "#5c391a");
    ctx.fillStyle = lG;
    ctx.fillRect(tubeX + 2, liqY, tubeW - 4, liqH);

    // Curved meniscus dome highlight
    ctx.strokeStyle = "#fff3cf";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(tubeX + 2, liqY);
    ctx.quadraticCurveTo(tubeX + tubeW / 2, liqY + 7, tubeX + tubeW - 2, liqY);
    ctx.stroke();

    // Glass cylindrical specular streak
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(tubeX + 4, tubeY + 2, Math.max(2, tubeW * 0.14), tubeH - 4);

    // Etched millimeter ticks
    for (var i = 0; i <= 20; i++) {
      var ty = tubeY + (i / 20) * tubeH;
      var maj = i % 5 === 0;
      ctx.strokeStyle = "rgba(236,210,148,0.68)";
      ctx.lineWidth = maj ? 1.3 : 0.75;
      ctx.beginPath();
      ctx.moveTo(tubeX - (maj ? 8 : 4), ty);
      ctx.lineTo(tubeX + (maj ? 7 : 3), ty);
      ctx.stroke();
      if (maj) {
        ctx.font = '500 8.5px "Noto Sans Mono CJK SC", monospace';
        ctx.fillStyle = "rgba(236,210,148,0.68)";
        ctx.textAlign = "left";
        ctx.fillText(String((20 - i) * 10), tubeX + tubeW + 4, ty + 3);
      }
    }

    // Top/bottom label
    ctx.textAlign = "center";
    ctx.font = '600 9.5px "Noto Serif CJK SC", monospace';
    ctx.fillStyle = "rgba(226,197,136,0.8)";
    ctx.fillText("雨量", g.x + g.w / 2, g.y + 18);
    ctx.fillText("mm", g.x + g.w / 2, g.y + g.h - 14);
    ctx.restore();
  }

  /* -------------------- 5. Compass Wind-Rose Dial -------------------- */
  function drawWindRose(t, p) {
    var c = layout.compass;
    var r = c.r;
    var innerR = r * 0.85;
    var isHover = hoverRegion && hoverRegion.id === "compass";

    drawBrassRing(c.cx, c.cy, r, innerR, p, true);

    ctx.save();
    var fg = ctx.createRadialGradient(c.cx, c.cy, innerR * 0.1, c.cx, c.cy, innerR);
    fg.addColorStop(0, p.dialFaceTop);
    fg.addColorStop(1, p.dialFaceBot);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, innerR, 0, Math.PI * 2);
    ctx.fill();

    // 16-point star rose
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      var len = i % 4 === 0 ? innerR * 0.80 : i % 2 === 0 ? innerR * 0.56 : innerR * 0.36;
      ctx.fillStyle = i % 2 === 0 ? (i === 0 ? p.dialAccent : "#243036") : "#b59660";
      ctx.beginPath();
      ctx.moveTo(c.cx, c.cy);
      ctx.lineTo(c.cx + Math.cos(a - 0.14) * innerR * 0.18, c.cy + Math.sin(a - 0.14) * innerR * 0.18);
      ctx.lineTo(c.cx + Math.cos(a) * len, c.cy + Math.sin(a) * len);
      ctx.closePath();
      ctx.fill();
    }

    // Oscillating brass wind-vane pointer
    var windA = -0.68 + Math.sin(t * 0.0014) * 0.24 + Math.cos(t * 0.0031) * 0.08;
    ctx.save();
    ctx.translate(c.cx, c.cy);
    ctx.rotate(windA);
    ctx.strokeStyle = "#18222a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-innerR * 0.56, 0);
    ctx.lineTo(innerR * 0.72, 0);
    ctx.stroke();
    ctx.fillStyle = p.dialAccent;
    ctx.beginPath();
    ctx.moveTo(innerR * 0.76, 0);
    ctx.lineTo(innerR * 0.48, -5);
    ctx.lineTo(innerR * 0.48, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = p.bezelLight;
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, 4.2, 0, Math.PI * 2);
    ctx.fill();

    drawGlassSheen(c.cx, c.cy, innerR, 0.9);
    if (isHover) {
      ctx.strokeStyle = p.bezelLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------- 6. Hygrometer + Signal-Flag Rack -------------------- */
  function drawHygroAndFlags(t, p) {
    // Hygrometer bezel -> About
    var h = layout.hygro;
    var hr = h.r;
    var hInner = hr * 0.82;
    var isHygro = hoverRegion && hoverRegion.id === "hygro";
    drawBrassRing(h.cx, h.cy, hr, hInner, p, false);

    ctx.save();
    ctx.fillStyle = p.dialFaceTop;
    ctx.beginPath();
    ctx.arc(h.cx, h.cy, hInner, 0, Math.PI * 2);
    ctx.fill();

    var rh = 58 + Math.sin(t * 0.0007) * 2.5;
    var na = (-130 + (rh / 100) * 260) * (Math.PI / 180) - Math.PI / 2;
    ctx.font = '600 9px "Noto Sans Mono CJK SC", monospace';
    ctx.fillStyle = p.dialMuted;
    ctx.textAlign = "center";
    ctx.fillText("% RH", h.cx, h.cy + hInner * 0.48);

    ctx.save();
    ctx.translate(h.cx, h.cy);
    ctx.rotate(na);
    ctx.strokeStyle = "#1d262b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(hInner * 0.72, 0);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = p.bezelMid;
    ctx.beginPath();
    ctx.arc(h.cx, h.cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    drawGlassSheen(h.cx, h.cy, hInner, 0.85);
    if (isHygro) {
      ctx.strokeStyle = p.bezelLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.cx, h.cy, hr + 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Signal-flag station rack -> Links
    var f = layout.flags;
    var isFlags = hoverRegion && hoverRegion.id === "flags";
    ctx.save();
    roundRectPath(f.x, f.y, f.w, f.h, 6);
    ctx.fillStyle = p.isLight ? "rgba(76,66,52,0.88)" : "rgba(12,16,18,0.88)";
    ctx.fill();
    ctx.strokeStyle = isFlags ? p.bezelLight : "rgba(202,168,104,0.45)";
    ctx.lineWidth = isFlags ? 2 : 1.2;
    ctx.stroke();

    // Horizontal brass cross-rod
    var rodY = f.y + 12;
    ctx.strokeStyle = p.bezelLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x + 8, rodY);
    ctx.lineTo(f.x + f.w - 8, rodY);
    ctx.stroke();

    // 5 Maritime signal pennants
    var colors = ["#b84233", "#e2b24e", "#2d6f72", "#e8dfcb", "#364f6b"];
    var fw = (f.w - 28) / 5;
    for (var i = 0; i < 5; i++) {
      var fx = f.x + 14 + i * fw + fw * 0.1;
      var pw = fw * 0.78;
      var ph = f.h - 22;
      var sway = Math.sin(t * 0.0022 + i * 0.9) * 2.2;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(fx, rodY + 1);
      ctx.lineTo(fx + pw, rodY + 1);
      ctx.lineTo(fx + pw + sway, rodY + ph);
      ctx.lineTo(fx + pw * 0.5 + sway, rodY + ph * 0.78);
      ctx.lineTo(fx + sway, rodY + ph);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------- 7. Telegraph Weather-Report Ticker Bay -------------------- */
  function drawTelegraphBay(t, p) {
    var tg = layout.telegraph;
    var isHover = hoverRegion && hoverRegion.id === "telegraph";

    ctx.save();
    roundRectPath(tg.x, tg.y, tg.w, tg.h, 8);
    ctx.fillStyle = p.isLight ? "#4b4338" : "#111517";
    ctx.fill();
    ctx.strokeStyle = isHover ? p.bezelLight : p.bezelMid;
    ctx.lineWidth = isHover ? 2.4 : 1.8;
    ctx.stroke();

    // Pilot lamp
    var blink = 0.55 + 0.45 * Math.sin(t * 0.004);
    var lx = tg.x + 18;
    var ly = tg.y + 20;
    var lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 11);
    lg.addColorStop(0, "rgba(255,204,98," + blink + ")");
    lg.addColorStop(1, "rgba(255,156,52,0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffcf70";
    ctx.beginPath();
    ctx.arc(lx, ly, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.font = '600 9.5px "Noto Serif CJK SC", monospace';
    ctx.fillStyle = "rgba(226,197,136,0.82)";
    ctx.textAlign = "left";
    ctx.fillText("电报留言槽", lx + 12, ly + 3);

    // Perforated brass speaker grille lines
    for (var row = 0; row < 4; row++) {
      var gy = tg.y + 42 + row * 9;
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tg.x + 14, gy);
      ctx.lineTo(tg.x + tg.w - 14, gy);
      ctx.stroke();
      ctx.strokeStyle = "rgba(226,197,136,0.16)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(tg.x + 14, gy - 1.5);
      ctx.lineTo(tg.x + tg.w - 14, gy - 1.5);
      ctx.stroke();
    }

    // Emerging cream telegraph paper tape
    var tapeInset = Math.min(12, tg.w * 0.20);
    var tapeX = tg.x + tapeInset;
    var tapeW = tg.w - tapeInset * 2;
    var tapeY = tg.y + tg.h - 46;
    var tapeH = 28;
    ctx.fillStyle = p.paperTop;
    roundRectPath(tapeX, tapeY, tapeW, tapeH, 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(62,48,32,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Morse code dots/dashes scrolling softly
    ctx.save();
    ctx.beginPath();
    ctx.rect(tapeX + 4, tapeY, tapeW - 8, tapeH);
    ctx.clip();
    var morse = [1, 3, 1, 1, 3, 3, 1, 2, 1, 3, 1, 1, 3, 1, 3];
    var mx = tapeX + 10 - ((t * 0.018) % 120);
    ctx.fillStyle = "#5c2f24";
    for (var rep = 0; rep < 4; rep++) {
      for (var j = 0; j < morse.length; j++) {
        var mw = morse[j] === 3 ? 11 : 4;
        ctx.fillRect(mx, tapeY + 12, mw, 4);
        mx += mw + 5;
      }
      mx += 10;
    }
    ctx.restore();
    ctx.restore();
  }

  /* -------------------- 8. Discreet Calibration Screw -------------------- */
  function drawCalibrationDot(p) {
    var cb = layout.calib;
    var isHover = hoverRegion && hoverRegion.id === "calib";
    ctx.save();
    drawBrassScrew(cb.x, cb.y, isHover ? 7.5 : 6, 0.78, p);
    if (isHover) {
      ctx.strokeStyle = p.bezelLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cb.x, cb.y, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------- Main Render Frame -------------------- */
  function renderFrame(now) {
    var t = now - t0;
    var p = palette();
    sweepAngle = (t * 0.00055) % (Math.PI * 2);

    ctx.save();
    ctx.scale(DPR, DPR);
    drawChassis(p);
    drawBarometerDial(t, p);
    drawRadarScope(t, p);
    drawBarographDrum(t, p);
    drawRainGauge(t, p);
    drawWindRose(t, p);
    drawHygroAndFlags(t, p);
    drawTelegraphBay(t, p);
    drawCalibrationDot(p);
    ctx.restore();

    requestAnimationFrame(renderFrame);
  }

  /* -------------------- Hit Testing -------------------- */
  function hitTest(x, y) {
    hoverBlip = null;
    hoverRegion = null;

    // 1. Check radar blips first
    var bestD = 19;
    for (var i = 0; i < blips.length; i++) {
      var b = blips[i];
      var dist = Math.hypot(x - b.x, y - b.y);
      if (dist < bestD) {
        bestD = dist;
        hoverBlip = b;
      }
    }
    if (hoverBlip) {
      canvas.style.cursor = "pointer";
      return;
    }

    // 2. Check instrument regions
    for (var r = regions.length - 1; r >= 0; r--) {
      var rg = regions[r];
      var hit = false;
      if (rg.shape === "circle") {
        hit = Math.hypot(x - rg.cx, y - rg.cy) <= rg.r;
      } else {
        hit = x >= rg.x && x <= rg.x + rg.w && y >= rg.y && y <= rg.y + rg.h;
      }
      if (hit) {
        hoverRegion = rg;
        canvas.style.cursor = "pointer";
        return;
      }
    }
    canvas.style.cursor = "default";
  }

  canvas.addEventListener("mousemove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
    hitTest(mouse.x, mouse.y);
  });

  canvas.addEventListener("mouseleave", function () {
    hoverBlip = null;
    hoverRegion = null;
    canvas.style.cursor = "default";
  });

  /* -------------------- Synoptic Legend Overlay -------------------- */
  var legendEl = document.getElementById("synoptic-legend");
  function setLegend(open) {
    if (!legendEl) return;
    if (open) legendEl.classList.add("is-open");
    else legendEl.classList.remove("is-open");
  }
  function toggleLegend() {
    if (!legendEl) return;
    legendEl.classList.toggle("is-open");
  }

  canvas.addEventListener("click", function (e) {
    var rect = canvas.getBoundingClientRect();
    hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hoverBlip) {
      window.location.href = hoverBlip.url;
      return;
    }
    if (hoverRegion) {
      if (hoverRegion.action === "legend") {
        toggleLegend();
        return;
      }
      if (hoverRegion.url) {
        window.location.href = hoverRegion.url;
      }
    }
  });

  // Close legend button / backdrop
  if (legendEl) {
    legendEl.addEventListener("click", function (e) {
      if (e.target === legendEl || e.target.closest("[data-close-legend]")) {
        setLegend(false);
      }
    });
  }

  // Calibration dot button fallback
  var dotBtn = document.getElementById("calib-trigger");
  if (dotBtn) {
    dotBtn.addEventListener("click", toggleLegend);
  }

  // Press & hold Space / H reveals legend
  var keyHeld = false;
  window.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") {
      setLegend(false);
      return;
    }
    if ((e.code === "Space" || e.key === "h" || e.key === "H") && !keyHeld) {
      if (e.code === "Space") e.preventDefault();
      keyHeld = true;
      setLegend(true);
    }
  });
  window.addEventListener("keyup", function (e) {
    if (e.code === "Space" || e.key === "h" || e.key === "H") {
      keyHeld = false;
      setLegend(false);
    }
  });

  window.addEventListener("resize", resize);
  resize();

  // Synchronous render helper for headless screenshot captures
  window.__BAROMETER_RENDER_NOW__ = function () {
    renderFrame(performance.now());
  };

  requestAnimationFrame(renderFrame);
})();
