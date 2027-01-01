/* ==========================================================================
   海图室 · Chartroom — Procedural Canvas 2D PBR Nautical Chart Engine
   Zero external CDN · Pure deterministic procedural rendering + smooth physics
   Author: 陈知予 (Chloe) https://chloe-card.vercel.app/
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("chartroom-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var pill = document.getElementById("chart-pill");
  var pillCoord = pill ? pill.querySelector(".chart-pill__coord") : null;
  var pillTitle = pill ? pill.querySelector(".chart-pill__title") : null;

  var DATA = window.__CHARTROOM_DATA__ || {};
  var posts = Array.isArray(DATA.posts) ? DATA.posts : [];
  var archiveYears = Array.isArray(DATA.archiveYears) ? DATA.archiveYears : [];
  var links = Array.isArray(DATA.links) ? DATA.links : [];
  var categories = Array.isArray(DATA.categories) ? DATA.categories : [];
  var enableDrift = DATA.enableCompassDrift !== false;

  // Deterministic PRNG for consistent cartography across resizes
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Color palettes for lamp (day) and night-watch modes
  function getPalette() {
    var isNight = document.documentElement.getAttribute("data-watch") === "night";
    if (isNight) {
      return {
        night: true,
        teakA: "#0b0e11", teakB: "#151d23", teakGrain: "rgba(255,215,150,0.03)",
        paperLit: "#1d2c36", paperMid: "#15222b", paperEdge: "#0d161d",
        borderInk: "#c9b584", borderSub: "rgba(201,181,132,0.42)",
        bath: ["#283c48", "#20323d", "#182832", "#111f28"],
        landFill: "#2a2820", landEdge: "#d4c398", landStipple: "rgba(212,195,152,0.34)",
        rhumb: "rgba(212,195,152,0.12)", rhumbRed: "rgba(210,98,73,0.22)",
        ink: "#dfd2b2", inkMuted: "#8ba0ad", vermilion: "#d4644b",
        brassHi: "#ebd08b", brassMid: "#b2873a", brassLo: "#4d3616",
        steel: "#9db0b8", slip: "#1d2b35", slipInk: "#dfd2b2",
        creaseLight: "rgba(255,235,190,0.05)", creaseDark: "rgba(0,0,0,0.26)"
      };
    }
    return {
      night: false,
      teakA: "#1b120b", teakB: "#2d1f14", teakGrain: "rgba(18,10,4,0.26)",
      paperLit: "#f2e8ce", paperMid: "#e3d5b2", paperEdge: "#bfa97b",
      borderInk: "#3b2e20", borderSub: "rgba(63,49,34,0.45)",
      bath: ["#c8d4d4", "#a7bac0", "#7c96a2", "#516e7d"],
      landFill: "#d7c79d", landEdge: "#3e2f20", landStipple: "rgba(66,49,31,0.38)",
      rhumb: "rgba(74,56,36,0.16)", rhumbRed: "rgba(155,53,39,0.22)",
      ink: "#261c13", inkMuted: "#604e39", vermilion: "#9b3527",
      brassHi: "#f3dc98", brassMid: "#b98e3e", brassLo: "#5a3f18",
      steel: "#7a8286", slip: "#f6eed9", slipInk: "#2a2016",
      creaseLight: "rgba(255,248,225,0.36)", creaseDark: "rgba(66,46,24,0.16)"
    };
  }

  // Organic waypoint coordinates spanning the sea basin
  var BASE_WP = [
    { x: 0.25, y: 0.67, lat: "30°42′N", lon: "122°26′E", depth: "18" },
    { x: 0.32, y: 0.57, lat: "31°08′N", lon: "122°48′E", depth: "34" },
    { x: 0.39, y: 0.46, lat: "31°36′N", lon: "123°14′E", depth: "62" },
    { x: 0.47, y: 0.37, lat: "32°04′N", lon: "123°42′E", depth: "118" },
    { x: 0.55, y: 0.32, lat: "32°29′N", lon: "124°15′E", depth: "280" },
    { x: 0.64, y: 0.39, lat: "32°52′N", lon: "124°58′E", depth: "740" },
    { x: 0.69, y: 0.52, lat: "32°18′N", lon: "125°22′E", depth: "1120" },
    { x: 0.60, y: 0.63, lat: "31°45′N", lon: "124°36′E", depth: "410" },
    { x: 0.49, y: 0.66, lat: "31°19′N", lon: "123°51′E", depth: "78" },
    { x: 0.38, y: 0.72, lat: "30°55′N", lon: "123°09′E", depth: "24" }
  ];

  var BASE_WP_PORTRAIT = [
    { x: 0.24, y: 0.56, lat: "30°42′N", lon: "122°26′E", depth: "18" },
    { x: 0.38, y: 0.49, lat: "31°08′N", lon: "122°48′E", depth: "34" },
    { x: 0.54, y: 0.42, lat: "31°36′N", lon: "123°14′E", depth: "62" },
    { x: 0.42, y: 0.35, lat: "32°04′N", lon: "123°42′E", depth: "118" },
    { x: 0.62, y: 0.34, lat: "32°29′N", lon: "124°15′E", depth: "280" },
    { x: 0.71, y: 0.44, lat: "32°52′N", lon: "124°58′E", depth: "740" },
    { x: 0.60, y: 0.52, lat: "32°18′N", lon: "125°22′E", depth: "1120" },
    { x: 0.47, y: 0.58, lat: "31°45′N", lon: "124°36′E", depth: "410" },
    { x: 0.31, y: 0.61, lat: "31°19′N", lon: "123°51′E", depth: "78" },
    { x: 0.68, y: 0.60, lat: "30°55′N", lon: "123°09′E", depth: "24" }
  ];

  function isPortraitLayout() {
    return H > W * 1.05 || W <= 768;
  }

  // Offscreen static chart cache (rebuilt on resize or watch toggle)
  var bgCanvas = document.createElement("canvas");
  var bgCtx = bgCanvas.getContext("2d");
  var W = 1200, H = 800, DPR = 1;
  var chartRect = { x: 48, y: 36, w: 1104, h: 728 };
  var hitTargets = [];
  var hovered = null;

  // Dynamic magnetic compass needle state
  var pointer = { x: 0.5, y: 0.5, active: false };
  var needleAngle = -0.32;
  var needleVel = 0;
  var targetAngle = -0.32;
  var timeSec = 0;
  var lastTs = 0;
  var roseCenter = { x: 0, y: 0, r: 0 };

  function buildOrganicBlob(cx, cy, rx, ry, seed, lobes) {
    var rnd = mulberry32(seed);
    var pts = [];
    var n = 44;
    var ph1 = rnd() * Math.PI * 2;
    var ph2 = rnd() * Math.PI * 2;
    var ph3 = rnd() * Math.PI * 2;
    var l = lobes || 3;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var mod = 1
        + 0.16 * Math.sin(a * l + ph1)
        + 0.10 * Math.cos(a * (l + 2) + ph2)
        + 0.05 * Math.sin(a * 7 + ph3);
      pts.push({
        x: cx + Math.cos(a) * rx * mod,
        y: cy + Math.sin(a) * ry * mod
      });
    }
    return pts;
  }

  function traceSmoothClosed(c, pts) {
    if (pts.length < 3) return;
    c.beginPath();
    var last = pts[pts.length - 1];
    var first = pts[0];
    c.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
    for (var i = 0; i < pts.length; i++) {
      var curr = pts[i];
      var next = pts[(i + 1) % pts.length];
      c.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
    }
    c.closePath();
  }

  function buildHitTargets() {
    hitTargets = [];
    var cx = chartRect.x, cy = chartRect.y, cw = chartRect.w, ch = chartRect.h;
    var portrait = isPortraitLayout();
    var wpTable = portrait ? BASE_WP_PORTRAIT : BASE_WP;

    // 1. Waypoints (posts -> /post/<slug>/) with >=44px touch hit diameter on mobile
    var wpCount = Math.min(posts.length || 8, wpTable.length);
    for (var i = 0; i < wpCount; i++) {
      var b = wpTable[i];
      var p = posts[i];
      hitTargets.push({
        kind: "waypoint",
        index: i,
        x: cx + cw * b.x,
        y: cy + ch * b.y,
        r: portrait ? 24 : Math.max(16, cw * 0.017),
        coord: b.lat + " · " + b.lon + " · " + b.depth + "m",
        title: p ? p.title : ("航点 WP-" + (i + 1)),
        url: p ? p.url : (document.documentElement.dataset.postList || "/post/")
      });
    }

    // 2. Rolled chart-tube archive tags by year -> /archives/
    var years = archiveYears.length ? archiveYears.slice(0, portrait ? 3 : 4) : ["2026", "2025", "2024"];
    for (var y = 0; y < years.length; y++) {
      hitTargets.push({
        kind: "archive",
        x: portrait ? (cx + cw * 0.80) : (cx + cw * (0.76 + y * 0.062)),
        y: portrait ? (cy + ch * (0.14 + y * 0.058)) : (cy + ch * 0.11),
        w: portrait ? 68 : Math.max(46, cw * 0.052),
        h: portrait ? 30 : Math.max(24, ch * 0.036),
        r: 28,
        label: String(years[y]),
        coord: "卷筒海图 · " + years[y],
        title: "归档航志（" + years[y] + "）",
        url: "/archives/"
      });
    }

    // 3. Brass-weighted deck log slips -> /memos/
    hitTargets.push({
      kind: "memos",
      x: portrait ? (cx + cw * 0.25) : (cx + cw * 0.125),
      y: portrait ? (cy + ch * 0.80) : (cy + ch * 0.77),
      w: portrait ? 124 : Math.max(96, cw * 0.11),
      h: portrait ? 70 : Math.max(66, ch * 0.105),
      r: 58,
      coord: "DECK LOG · 甲板",
      title: "甲板随记与短笺",
      url: "/memos/"
    });

    // 4. Depth zone legend bars -> /categories/
    hitTargets.push({
      kind: "categories",
      x: portrait ? (cx + cw * 0.73) : (cx + cw * 0.855),
      y: portrait ? (cy + ch * 0.79) : (cy + ch * 0.78),
      w: portrait ? 140 : Math.max(122, cw * 0.15),
      h: portrait ? 92 : Math.max(88, ch * 0.145),
      r: 72,
      coord: "BATHYMETRY · 水深",
      title: "浅滩 / 陆架 / 深槽 / 海渊",
      url: "/categories/"
    });

    // 5. Compass rose cardinal bearing -> /tags/
    roseCenter.x = portrait ? (cx + cw * 0.30) : (cx + cw * 0.195);
    roseCenter.y = portrait ? (cy + ch * 0.215) : (cy + ch * 0.305);
    roseCenter.r = portrait ? Math.min(cw * 0.22, ch * 0.11) : Math.min(cw, ch) * 0.135;
    var bearings = [
      { label: "N", ang: -Math.PI / 2, name: "北向 · 标签航向标" },
      { label: "E", ang: 0, name: "东向 · 标签航向标" },
      { label: "S", ang: Math.PI / 2, name: "南向 · 标签航向标" },
      { label: "W", ang: Math.PI, name: "西向 · 标签航向标" }
    ];
    for (var bi = 0; bi < bearings.length; bi++) {
      var br = bearings[bi];
      hitTargets.push({
        kind: "bearing",
        x: roseCenter.x + Math.cos(br.ang) * (roseCenter.r * 0.84),
        y: roseCenter.y + Math.sin(br.ang) * (roseCenter.r * 0.84),
        r: portrait ? 24 : Math.max(18, roseCenter.r * 0.22),
        coord: "BEARING · " + br.label,
        title: br.name,
        url: "/tags/"
      });
    }

    // 6. Sister ports / lighthouse beacons -> /links/
    var portCoords = portrait
      ? [
          { x: 0.16, y: 0.42, fallback: "东海灯塔" },
          { x: 0.84, y: 0.39, fallback: "北洋邻港" },
          { x: 0.84, y: 0.56, fallback: "远航信标" }
        ]
      : [
          { x: 0.16, y: 0.56, fallback: "东海灯塔" },
          { x: 0.82, y: 0.30, fallback: "北洋邻港" },
          { x: 0.86, y: 0.52, fallback: "远航信标" }
        ];
    for (var pi = 0; pi < portCoords.length; pi++) {
      var pc = portCoords[pi];
      var lk = links[pi];
      hitTargets.push({
        kind: "port",
        x: cx + cw * pc.x,
        y: cy + ch * pc.y,
        r: portrait ? 24 : 20,
        coord: "LIGHTHOUSE · 邻港",
        title: lk ? ("邻港 · " + lk.name) : pc.fallback,
        url: "/links/"
      });
    }

    // 7. Brass meridian plaque (on lower-left teak rail) -> /about/
    hitTargets.push({
      kind: "about",
      x: portrait ? (cx + cw * 0.28) : (cx + cw * 0.11),
      y: portrait ? (cy + ch - 26) : (H - Math.max(20, cy * 0.52)),
      w: portrait ? 168 : 156,
      h: portrait ? 30 : 28,
      r: 44,
      coord: "31°14′N · 121°28′E",
      title: "黄铜经纬铭牌 · 关于航者",
      url: "/about/"
    });

    // 8. Captain's harbor registry log stamp -> /guestbook/
    hitTargets.push({
      kind: "guestbook",
      x: portrait ? (cx + cw * 0.78) : (cx + cw * 0.875),
      y: portrait ? (cy + ch * 0.325) : (cy + ch * 0.215),
      w: portrait ? 96 : Math.max(82, cw * 0.095),
      h: portrait ? 48 : Math.max(46, ch * 0.072),
      r: 48,
      coord: "HARBOR LOG · 港簿",
      title: "船长港簿 · 留言登记",
      url: "/guestbook/"
    });
  }

  function renderStaticChart() {
    bgCanvas.width = Math.round(W * DPR);
    bgCanvas.height = Math.round(H * DPR);
    bgCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var c = bgCtx;
    var pal = getPalette();
    var rnd = mulberry32(202605);

    // 1. Dark oiled teak chart-table background
    var tg = c.createLinearGradient(0, 0, W, H);
    tg.addColorStop(0, pal.teakA);
    tg.addColorStop(0.5, pal.teakB);
    tg.addColorStop(1, pal.teakA);
    c.fillStyle = tg;
    c.fillRect(0, 0, W, H);

    // Teak wood grain streaks
    c.save();
    for (var gy = 0; gy < H; gy += 4) {
      c.strokeStyle = pal.teakGrain;
      c.lineWidth = 1 + rnd() * 1.4;
      c.beginPath();
      c.moveTo(0, gy);
      c.bezierCurveTo(W * 0.3, gy + (rnd() - 0.5) * 6, W * 0.7, gy + (rnd() - 0.5) * 6, W, gy);
      c.stroke();
    }
    // Plank seams
    c.strokeStyle = "rgba(0,0,0,0.34)";
    c.lineWidth = 1.5;
    for (var py = H * 0.25; py < H; py += H * 0.25) {
      c.beginPath(); c.moveTo(0, py); c.lineTo(W, py); c.stroke();
    }
    c.restore();

    // 2. Parchment sheet cast shadow
    var rx = chartRect.x, ry = chartRect.y, rw = chartRect.w, rh = chartRect.h;
    c.save();
    c.shadowColor = "rgba(0,0,0,0.62)";
    c.shadowBlur = 32;
    c.shadowOffsetX = 0;
    c.shadowOffsetY = 12;
    c.fillStyle = pal.paperMid;
    c.fillRect(rx, ry, rw, rh);
    c.restore();

    // 3. Aged vellum base gradient
    c.save();
    c.beginPath();
    c.rect(rx, ry, rw, rh);
    c.clip();

    var pg = c.createRadialGradient(rx + rw * 0.36, ry + rh * 0.30, rw * 0.04, rx + rw * 0.5, ry + rh * 0.5, rw * 0.72);
    pg.addColorStop(0, pal.paperLit);
    pg.addColorStop(0.58, pal.paperMid);
    pg.addColorStop(1, pal.paperEdge);
    c.fillStyle = pg;
    c.fillRect(rx, ry, rw, rh);

    // Subtle paper fiber grain & tea-stain blooms
    for (var si = 0; si < 7; si++) {
      var sx = rx + rnd() * rw;
      var sy = ry + rnd() * rh;
      var sr = rw * (0.08 + rnd() * 0.14);
      var sg = c.createRadialGradient(sx, sy, 2, sx, sy, sr);
      sg.addColorStop(0, pal.night ? "rgba(212,168,87,0.035)" : "rgba(130,96,54,0.08)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sg;
      c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = pal.night ? "rgba(255,245,220,0.022)" : "rgba(70,50,28,0.038)";
    for (var ni = 0; ni < 1800; ni++) {
      c.fillRect(rx + rnd() * rw, ry + rnd() * rh, 1 + rnd() * 1.4, 1);
    }

    // 4. Bathymetric slate-blue depth basins (outer shallow -> deep abyss)
    var basinCx = rx + rw * 0.52;
    var basinCy = ry + rh * 0.51;
    var depths = [
      { rx: rw * 0.44, ry: rh * 0.43, seed: 101, color: pal.bath[0], alpha: 0.55 },
      { rx: rw * 0.34, ry: rh * 0.33, seed: 202, color: pal.bath[1], alpha: 0.58 },
      { rx: rw * 0.24, ry: rh * 0.23, seed: 303, color: pal.bath[2], alpha: 0.62 },
      { rx: rw * 0.13, ry: rh * 0.125, seed: 404, color: pal.bath[3], alpha: 0.68 }
    ];
    for (var di = 0; di < depths.length; di++) {
      var d = depths[di];
      var pts = buildOrganicBlob(basinCx + (di - 1) * rw * 0.028, basinCy + (di % 2 === 0 ? -1 : 1) * rh * 0.014, d.rx, d.ry, d.seed, 4);
      traceSmoothClosed(c, pts);
      c.save();
      c.globalAlpha = d.alpha;
      c.fillStyle = d.color;
      c.fill();
      c.globalAlpha = pal.night ? 0.26 : 0.34;
      c.strokeStyle = pal.borderInk;
      c.lineWidth = 0.85;
      c.setLineDash(di % 2 === 0 ? [] : [4, 4]);
      c.stroke();
      c.restore();
    }

    // Engraved continental islands & coastal stippling
    var islands = isPortraitLayout()
      ? [
          { x: 0.13, y: 0.46, rx: 0.10, ry: 0.075, seed: 505, label: "西岸" },
          { x: 0.85, y: 0.45, rx: 0.10, ry: 0.068, seed: 606, label: "北洋" },
          { x: 0.80, y: 0.60, rx: 0.085, ry: 0.036, seed: 707, label: "东礁" },
          { x: 0.19, y: 0.62, rx: 0.085, ry: 0.032, seed: 808, label: "南屿" }
        ]
      : [
          { x: 0.11, y: 0.49, rx: 0.095, ry: 0.145, seed: 505, label: "西岸岬角" },
          { x: 0.86, y: 0.37, rx: 0.088, ry: 0.11, seed: 606, label: "北洋群岛" },
          { x: 0.78, y: 0.66, rx: 0.055, ry: 0.048, seed: 707, label: "东礁" },
          { x: 0.21, y: 0.76, rx: 0.048, ry: 0.036, seed: 808, label: "南屿" }
        ];
    for (var ii = 0; ii < islands.length; ii++) {
      var isl = islands[ii];
      var ip = buildOrganicBlob(rx + rw * isl.x, ry + rh * isl.y, rw * isl.rx, rh * isl.ry, isl.seed, 3);
      // Outer coastal stipple halo
      c.save();
      for (var k = 0; k < ip.length; k++) {
        var sp = ip[k];
        var nx = sp.x - (rx + rw * isl.x);
        var ny = sp.y - (ry + rh * isl.y);
        var nl = Math.hypot(nx, ny) || 1;
        c.fillStyle = pal.landStipple;
        c.beginPath();
        c.arc(sp.x + (nx / nl) * 6, sp.y + (ny / nl) * 6, 1.0, 0, Math.PI * 2);
        c.arc(sp.x + (nx / nl) * 12, sp.y + (ny / nl) * 12, 0.75, 0, Math.PI * 2);
        c.fill();
      }
      traceSmoothClosed(c, ip);
      c.fillStyle = pal.landFill;
      c.fill();
      c.strokeStyle = pal.landEdge;
      c.lineWidth = 1.4;
      c.stroke();

      // Subtle inner land contour
      var ip2 = buildOrganicBlob(rx + rw * isl.x, ry + rh * isl.y, rw * isl.rx * 0.62, rh * isl.ry * 0.62, isl.seed + 13, 3);
      traceSmoothClosed(c, ip2);
      c.strokeStyle = pal.borderSub;
      c.lineWidth = 0.7;
      c.stroke();

      // Tiny serif island name
      c.fillStyle = pal.inkMuted;
      c.font = "italic 600 " + Math.max(10, Math.round(rw * 0.0095)) + "px \"Noto Serif CJK SC\", serif";
      c.textAlign = "center";
      c.fillText(isl.label, rx + rw * isl.x, ry + rh * isl.y + 4);
      c.restore();
    }

    // Fine depth sounding numerals scattered across the sea
    var soundings = [
      [0.36, 0.24, 18], [0.46, 0.21, 24], [0.58, 0.22, 31], [0.68, 0.24, 19],
      [0.33, 0.36, 48], [0.42, 0.30, 64], [0.53, 0.44, 280], [0.59, 0.49, 410],
      [0.48, 0.53, 340], [0.41, 0.60, 118], [0.27, 0.53, 28], [0.55, 0.72, 92],
      [0.64, 0.71, 62], [0.34, 0.66, 36], [0.44, 0.75, 22], [0.65, 0.58, 740],
      [0.74, 0.25, 14], [0.26, 0.76, 16], [0.52, 0.26, 52], [0.38, 0.49, 88]
    ];
    c.save();
    c.font = Math.max(9, Math.round(rw * 0.0082)) + "px \"Noto Sans Mono CJK SC\", monospace";
    c.fillStyle = pal.inkMuted;
    c.globalAlpha = 0.56;
    c.textAlign = "center";
    for (var sdi = 0; sdi < soundings.length; sdi++) {
      var sx2 = rx + rw * soundings[sdi][0];
      var sy2 = ry + rh * soundings[sdi][1];
      c.fillText(String(soundings[sdi][2]), sx2, sy2);
    }
    c.restore();

    // 5. Radiating rhumb lines from compass rose + secondary rose
    var roseOrigins = [
      { x: roseCenter.x, y: roseCenter.y, count: 16 },
      { x: rx + rw * 0.74, y: ry + rh * 0.62, count: 8 }
    ];
    c.save();
    for (var ro = 0; ro < roseOrigins.length; ro++) {
      var o = roseOrigins[ro];
      for (var ri = 0; ri < o.count; ri++) {
        var ang = (ri / o.count) * Math.PI * 2;
        c.beginPath();
        c.moveTo(o.x, o.y);
        c.lineTo(o.x + Math.cos(ang) * rw * 1.4, o.y + Math.sin(ang) * rw * 1.4);
        c.strokeStyle = ri % 4 === 0 ? pal.rhumbRed : pal.rhumb;
        c.lineWidth = ri % 4 === 0 ? 0.9 : 0.6;
        c.stroke();
      }
    }
    c.restore();

    // 6. Subtle latitude / longitude grid & fold creases (4x3 antique chart folds)
    c.save();
    c.strokeStyle = pal.rhumb;
    c.lineWidth = 0.65;
    for (var gx = 1; gx < 8; gx++) {
      var lx = rx + (rw / 8) * gx;
      c.beginPath(); c.moveTo(lx, ry); c.lineTo(lx, ry + rh); c.stroke();
    }
    for (var gy2 = 1; gy2 < 6; gy2++) {
      var ly = ry + (rh / 6) * gy2;
      c.beginPath(); c.moveTo(rx, ly); c.lineTo(rx + rw, ly); c.stroke();
    }
    // Fold creases
    var foldsX = [rx + rw * 0.25, rx + rw * 0.5, rx + rw * 0.75];
    var foldsY = [ry + rh * 0.34, ry + rh * 0.67];
    for (var fx = 0; fx < foldsX.length; fx++) {
      c.strokeStyle = pal.creaseDark; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(foldsX[fx], ry); c.lineTo(foldsX[fx], ry + rh); c.stroke();
      c.strokeStyle = pal.creaseLight; c.lineWidth = 1.0;
      c.beginPath(); c.moveTo(foldsX[fx] + 1.6, ry); c.lineTo(foldsX[fx] + 1.6, ry + rh); c.stroke();
    }
    for (var fy = 0; fy < foldsY.length; fy++) {
      c.strokeStyle = pal.creaseDark; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(rx, foldsY[fy]); c.lineTo(rx + rw, foldsY[fy]); c.stroke();
      c.strokeStyle = pal.creaseLight; c.lineWidth = 1.0;
      c.beginPath(); c.moveTo(rx, foldsY[fy] + 1.6); c.lineTo(rx + rw, foldsY[fy] + 1.6); c.stroke();
    }
    c.restore();

    // 7. Faint antique cartouche title (top-center subtle engraved plate)
    c.save();
    c.textAlign = "center";
    c.fillStyle = pal.inkMuted;
    c.globalAlpha = 0.72;
    c.font = "600 " + Math.max(10, Math.round(rw * 0.0085)) + "px \"Noto Sans Mono CJK SC\", monospace";
    var cTitleY = isPortraitLayout() ? ry + rh * 0.068 : ry + rh * 0.088;
    var cSubY = isPortraitLayout() ? ry + rh * 0.095 : ry + rh * 0.122;
    c.fillText("ADMIRALTY CHART · NO. 05 · MERCATOR", rx + rw * 0.5, cTitleY);
    c.fillStyle = pal.ink;
    c.globalAlpha = 0.80;
    c.font = "700 " + (isPortraitLayout() ? 14 : Math.max(15, Math.round(rw * 0.0145))) + "px \"Noto Serif CJK SC\", serif";
    c.fillText(DATA.chartTitle || "东海水深测绘总图", rx + rw * 0.5, cSubY);
    c.restore();

    // 8. Classic graduated latitude/longitude border scale
    drawGraduatedBorder(c, rx, ry, rw, rh, pal);

    // 9. Static physical objects on chart
    drawArchiveTubes(c, pal);
    drawDeckLogSlip(c, pal);
    drawDepthLegend(c, pal);
    drawHarborRegistryStamp(c, pal);
    if (isPortraitLayout()) {
      drawBrassParallelRuler(c, rx + rw * 0.14, ry + rh * 0.675, -0.05, rw * 0.68, pal);
      drawBrassDividers(c, rx + rw * 0.78, ry + rh * 0.48, -0.28, rw * 0.20, pal);
    } else {
      drawBrassParallelRuler(c, rx + rw * 0.27, ry + rh * 0.83, -0.09, rw * 0.34, pal);
      drawBrassDividers(c, rx + rw * 0.77, ry + rh * 0.49, -0.35, Math.min(rw, rh) * 0.17, pal);
    }

    c.restore(); // end chart clip

    // 10. Brass corner brackets & meridian plaque on teak table
    drawTeakBracketsAndPlaque(c, rx, ry, rw, rh, pal);
  }

  function drawGraduatedBorder(c, rx, ry, rw, rh, pal) {
    var b = 12;
    c.save();
    c.strokeStyle = pal.borderInk;
    c.lineWidth = 1.6;
    c.strokeRect(rx + 2, ry + 2, rw - 4, rh - 4);
    c.lineWidth = 0.9;
    c.strokeRect(rx + b, ry + b, rw - b * 2, rh - b * 2);

    var segsX = 8, segsY = 6;
    for (var i = 0; i < segsX; i++) {
      var x0 = rx + b + ((rw - b * 2) / segsX) * i;
      var sw = (rw - b * 2) / segsX;
      if (i % 2 === 0) {
        c.fillStyle = pal.borderInk;
        c.fillRect(x0, ry + 4, sw, b - 6);
        c.fillRect(x0, ry + rh - b + 2, sw, b - 6);
      }
      c.fillStyle = pal.inkMuted;
      c.font = "9px \"Noto Sans Mono CJK SC\", monospace";
      c.textAlign = "center";
      c.fillText((118 + i) + "°E", x0 + sw / 2, ry + b + 11);
    }
    for (var j = 0; j < segsY; j++) {
      var y0 = ry + b + ((rh - b * 2) / segsY) * j;
      var sh = (rh - b * 2) / segsY;
      if (j % 2 === 0) {
        c.fillStyle = pal.borderInk;
        c.fillRect(rx + 4, y0, b - 6, sh);
        c.fillRect(rx + rw - b + 2, y0, b - 6, sh);
      }
      c.fillStyle = pal.inkMuted;
      c.font = "9px \"Noto Sans Mono CJK SC\", monospace";
      c.textAlign = "left";
      c.fillText((36 - j) + "°N", rx + b + 5, y0 + sh / 2 + 3);
    }
    c.restore();
  }

  function drawArchiveTubes(c, pal) {
    for (var i = 0; i < hitTargets.length; i++) {
      var t = hitTargets[i];
      if (t.kind !== "archive") continue;
      c.save();
      c.translate(t.x, t.y);
      c.rotate((i % 2 === 0 ? -0.05 : 0.04));
      c.shadowColor = "rgba(0,0,0,0.28)";
      c.shadowBlur = 8;
      c.shadowOffsetY = 3;
      var g = c.createLinearGradient(0, -t.h / 2, 0, t.h / 2);
      g.addColorStop(0, pal.brassHi);
      g.addColorStop(0.55, pal.brassMid);
      g.addColorStop(1, pal.brassLo);
      c.fillStyle = g;
      c.fillRect(-t.w / 2, -t.h / 2, t.w, t.h);
      c.strokeStyle = pal.brassLo;
      c.lineWidth = 0.9;
      c.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h);
      c.shadowColor = "transparent";
      c.fillStyle = "#22160a";
      c.font = "700 10.5px \"Noto Sans Mono CJK SC\", monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(t.label, 0, 0.5);
      c.restore();
    }
  }

  function drawDeckLogSlip(c, pal) {
    var t = hitTargets.find(function (h) { return h.kind === "memos"; });
    if (!t) return;
    c.save();
    c.translate(t.x, t.y);
    c.rotate(-0.045);
    c.shadowColor = "rgba(0,0,0,0.34)";
    c.shadowBlur = 12;
    c.shadowOffsetX = 3;
    c.shadowOffsetY = 5;
    c.fillStyle = pal.slip;
    c.fillRect(-t.w / 2, -t.h / 2, t.w, t.h);
    c.shadowColor = "transparent";
    c.strokeStyle = pal.borderSub;
    c.lineWidth = 0.9;
    c.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h);

    // Ruled slip lines
    c.strokeStyle = pal.rhumb;
    for (var ly = -t.h / 2 + 18; ly < t.h / 2 - 8; ly += 12) {
      c.beginPath(); c.moveTo(-t.w / 2 + 9, ly); c.lineTo(t.w / 2 - 9, ly); c.stroke();
    }
    c.fillStyle = pal.vermilion;
    c.font = "700 9px \"Noto Sans Mono CJK SC\", monospace";
    c.fillText("DECK LOG", -t.w / 2 + 9, -t.h / 2 + 12);
    c.fillStyle = pal.slipInk;
    c.font = "600 11px \"Noto Serif CJK SC\", serif";
    c.fillText("甲板随记", -t.w / 2 + 9, 4);

    // Tiny brass paperweight disc
    var bx = t.w / 2 - 14, by = -t.h / 2 + 13;
    var bg = c.createRadialGradient(bx - 2, by - 2, 1, bx, by, 8);
    bg.addColorStop(0, pal.brassHi);
    bg.addColorStop(0.6, pal.brassMid);
    bg.addColorStop(1, pal.brassLo);
    c.fillStyle = bg;
    c.beginPath(); c.arc(bx, by, 7.5, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawDepthLegend(c, pal) {
    var t = hitTargets.find(function (h) { return h.kind === "categories"; });
    if (!t) return;
    var zones = ["浅滩 · 0–25m", "陆架 · 25–100m", "深槽 · 100–500m", "海渊 · 500m+"];
    c.save();
    c.translate(t.x - t.w / 2, t.y - t.h / 2);
    c.fillStyle = pal.night ? "rgba(18,28,36,0.82)" : "rgba(245,236,214,0.82)";
    c.fillRect(0, 0, t.w, t.h);
    c.strokeStyle = pal.borderInk;
    c.lineWidth = 1;
    c.strokeRect(0, 0, t.w, t.h);
    c.fillStyle = pal.ink;
    c.font = "700 9.5px \"Noto Sans Mono CJK SC\", monospace";
    c.fillText("水深图例 · DEPTH", 8, 14);
    for (var i = 0; i < 4; i++) {
      var y = 22 + i * 16;
      c.fillStyle = pal.bath[i];
      c.fillRect(8, y, 16, 11);
      c.strokeStyle = pal.borderSub;
      c.strokeRect(8, y, 16, 11);
      c.fillStyle = pal.inkMuted;
      c.font = "10px \"Noto Serif CJK SC\", serif";
      c.fillText(zones[i], 30, y + 9.5);
    }
    c.restore();
  }

  function drawHarborRegistryStamp(c, pal) {
    var t = hitTargets.find(function (h) { return h.kind === "guestbook"; });
    if (!t) return;
    c.save();
    c.translate(t.x, t.y);
    c.rotate(0.06);
    c.strokeStyle = pal.vermilion;
    c.globalAlpha = 0.78;
    c.lineWidth = 1.6;
    c.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h);
    c.lineWidth = 0.8;
    c.strokeRect(-t.w / 2 + 3, -t.h / 2 + 3, t.w - 6, t.h - 6);
    c.fillStyle = pal.vermilion;
    c.textAlign = "center";
    c.font = "700 10px \"Noto Serif CJK SC\", serif";
    c.fillText("港簿登记", 0, -2);
    c.font = "600 8px \"Noto Sans Mono CJK SC\", monospace";
    c.fillText("HARBOR LOG", 0, 11);
    c.restore();
  }

  function drawBrassParallelRuler(c, x, y, angle, len, pal) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    var bladeH = 19, gap = 22;
    // Drop shadow
    c.shadowColor = "rgba(0,0,0,0.44)";
    c.shadowBlur = 14;
    c.shadowOffsetX = 4;
    c.shadowOffsetY = 8;

    function blade(by) {
      var g = c.createLinearGradient(0, by, 0, by + bladeH);
      g.addColorStop(0, pal.brassHi);
      g.addColorStop(0.28, pal.brassMid);
      g.addColorStop(0.76, pal.brassLo);
      g.addColorStop(1, pal.brassMid);
      c.fillStyle = g;
      c.fillRect(0, by, len, bladeH);
      c.shadowColor = "transparent";
      c.strokeStyle = pal.brassLo;
      c.lineWidth = 0.9;
      c.strokeRect(0, by, len, bladeH);
      // Etched ruler ticks
      c.strokeStyle = "rgba(32,20,8,0.58)";
      for (var tx = 14; tx < len - 10; tx += 10) {
        var th = tx % 50 === 0 ? 7 : 4;
        c.beginPath(); c.moveTo(tx, by); c.lineTo(tx, by + th); c.stroke();
      }
    }
    blade(0);
    blade(bladeH + gap);

    // Hinged brass linking bars
    var linksX = [len * 0.24, len * 0.72];
    for (var li = 0; li < linksX.length; li++) {
      var lx = linksX[li];
      c.strokeStyle = pal.brassLo;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(lx, bladeH * 0.5);
      c.lineTo(lx + 16, bladeH + gap + bladeH * 0.5);
      c.stroke();
      c.strokeStyle = pal.brassHi;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(lx, bladeH * 0.5);
      c.lineTo(lx + 16, bladeH + gap + bladeH * 0.5);
      c.stroke();
      // Pivot rivets
      c.fillStyle = pal.brassHi;
      c.beginPath(); c.arc(lx, bladeH * 0.5, 4.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(lx + 16, bladeH + gap + bladeH * 0.5, 4.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = pal.brassLo; c.lineWidth = 1;
      c.beginPath(); c.arc(lx, bladeH * 0.5, 4.2, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(lx + 16, bladeH + gap + bladeH * 0.5, 4.2, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  function drawBrassDividers(c, x, y, angle, size, pal) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.shadowColor = "rgba(0,0,0,0.42)";
    c.shadowBlur = 12;
    c.shadowOffsetX = 4;
    c.shadowOffsetY = 7;
    var spread = size * 0.34;
    // Steel needle tips
    c.strokeStyle = pal.steel;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-spread * 0.62, size * 0.62);
    c.lineTo(-spread, size);
    c.moveTo(spread * 0.62, size * 0.62);
    c.lineTo(spread, size);
    c.stroke();
    // Brass legs
    var lg = c.createLinearGradient(-spread, 0, spread, size * 0.7);
    lg.addColorStop(0, pal.brassHi);
    lg.addColorStop(0.5, pal.brassMid);
    lg.addColorStop(1, pal.brassLo);
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(-5, 0); c.lineTo(5, 0);
    c.lineTo(-spread * 0.58 + 2.5, size * 0.66);
    c.lineTo(-spread * 0.66 - 2.5, size * 0.66);
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(-5, 0); c.lineTo(5, 0);
    c.lineTo(spread * 0.66 + 2.5, size * 0.66);
    c.lineTo(spread * 0.58 - 2.5, size * 0.66);
    c.closePath(); c.fill();
    // Knurled hinge cap
    var hg = c.createRadialGradient(-2, -3, 1, 0, 0, 12);
    hg.addColorStop(0, pal.brassHi);
    hg.addColorStop(0.6, pal.brassMid);
    hg.addColorStop(1, pal.brassLo);
    c.fillStyle = hg;
    c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = pal.brassLo; c.lineWidth = 1; c.stroke();
    c.restore();
  }

  function drawTeakBracketsAndPlaque(c, rx, ry, rw, rh, pal) {
    // Subtle brass corner brackets on teak frame
    var corners = [
      [rx - 8, ry - 8, 1, 1],
      [rx + rw + 8, ry - 8, -1, 1],
      [rx - 8, ry + rh + 8, 1, -1],
      [rx + rw + 8, ry + rh + 8, -1, -1]
    ];
    c.save();
    for (var i = 0; i < corners.length; i++) {
      var cr = corners[i];
      c.strokeStyle = pal.brassMid;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(cr[0], cr[1] + cr[3] * 18);
      c.lineTo(cr[0], cr[1]);
      c.lineTo(cr[0] + cr[2] * 18, cr[1]);
      c.stroke();
    }
    // Engraved brass meridian plaque on lower-left teak rail
    var pt = hitTargets.find(function (h) { return h.kind === "about"; });
    if (pt) {
      var g = c.createLinearGradient(pt.x - pt.w / 2, pt.y - pt.h / 2, pt.x + pt.w / 2, pt.y + pt.h / 2);
      g.addColorStop(0, pal.brassLo);
      g.addColorStop(0.35, pal.brassHi);
      g.addColorStop(0.7, pal.brassMid);
      g.addColorStop(1, pal.brassLo);
      c.fillStyle = g;
      c.fillRect(pt.x - pt.w / 2, pt.y - pt.h / 2, pt.w, pt.h);
      c.strokeStyle = pal.brassLo; c.lineWidth = 1;
      c.strokeRect(pt.x - pt.w / 2, pt.y - pt.h / 2, pt.w, pt.h);
      c.fillStyle = "#20150a";
      c.font = "700 10px \"Noto Sans Mono CJK SC\", monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(DATA.homeMeridian || "31°14′N · 121°28′E", pt.x, pt.y + 0.5);
    }
    c.restore();
  }

  function drawDynamicCompassRose(c, pal) {
    var x = roseCenter.x, y = roseCenter.y, r = roseCenter.r;
    if (r <= 0) return;

    c.save();
    c.translate(x, y);

    // Outer glass-domed brass bezel ring
    c.shadowColor = "rgba(0,0,0,0.28)";
    c.shadowBlur = 14;
    c.shadowOffsetY = 5;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = pal.night ? "rgba(18,30,38,0.68)" : "rgba(244,235,212,0.52)";
    c.fill();
    c.shadowColor = "transparent";
    c.lineWidth = 4;
    c.strokeStyle = pal.brassMid;
    c.stroke();
    c.lineWidth = 1;
    c.strokeStyle = pal.brassLo;
    c.beginPath();
    c.arc(0, 0, r - 4, 0, Math.PI * 2);
    c.stroke();

    // Degree ticks around bezel
    for (var d = 0; d < 72; d++) {
      var a = (d / 72) * Math.PI * 2;
      var len = d % 9 === 0 ? 11 : (d % 3 === 0 ? 7 : 4);
      c.beginPath();
      c.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
      c.lineTo(Math.cos(a) * (r - 6 - len), Math.sin(a) * (r - 6 - len));
      c.strokeStyle = d % 18 === 0 ? pal.vermilion : pal.borderInk;
      c.lineWidth = d % 9 === 0 ? 1.4 : 0.7;
      c.stroke();
    }

    // 8-point antique star rose
    for (var s = 0; s < 8; s++) {
      var ang = (s / 8) * Math.PI * 2 - Math.PI / 2;
      var len2 = s % 2 === 0 ? r * 0.68 : r * 0.46;
      c.save();
      c.rotate(ang);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(len2, 0); c.lineTo(0, -len2 * 0.17); c.closePath();
      c.fillStyle = s % 2 === 0 ? pal.ink : pal.brassMid;
      c.fill();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(len2, 0); c.lineTo(0, len2 * 0.17); c.closePath();
      c.fillStyle = s % 2 === 0 ? pal.paperLit : pal.brassLo;
      c.fill();
      c.restore();
    }

    // Cardinal marks (clickable -> /tags/)
    var cardinals = [["N", -Math.PI / 2], ["E", 0], ["S", Math.PI / 2], ["W", Math.PI]];
    c.font = "700 " + Math.max(11, Math.round(r * 0.16)) + "px \"Noto Serif CJK SC\", serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (var ci = 0; ci < cardinals.length; ci++) {
      var ch = cardinals[ci][0];
      var ca = cardinals[ci][1];
      c.fillStyle = ch === "N" ? pal.vermilion : pal.ink;
      c.fillText(ch, Math.cos(ca) * (r * 0.80), Math.sin(ca) * (r * 0.80));
    }

    // Drifting magnetic needle
    c.save();
    c.rotate(needleAngle);
    c.beginPath(); c.moveTo(0, -5); c.lineTo(r * 0.62, 0); c.lineTo(0, 5); c.closePath();
    c.fillStyle = pal.vermilion;
    c.fill();
    c.beginPath(); c.moveTo(0, -5); c.lineTo(-r * 0.56, 0); c.lineTo(0, 5); c.closePath();
    c.fillStyle = pal.ink;
    c.fill();
    c.restore();

    // Central brass pivot jewel
    var pg = c.createRadialGradient(-2, -2, 1, 0, 0, 7);
    pg.addColorStop(0, pal.brassHi);
    pg.addColorStop(0.6, pal.brassMid);
    pg.addColorStop(1, pal.brassLo);
    c.fillStyle = pg;
    c.beginPath(); c.arc(0, 0, 6.5, 0, Math.PI * 2); c.fill();

    // Glass dome specular highlight
    var gg = c.createRadialGradient(-r * 0.3, -r * 0.32, r * 0.04, 0, 0, r);
    gg.addColorStop(0, "rgba(255,250,235,0.22)");
    gg.addColorStop(0.45, "rgba(255,250,235,0.03)");
    gg.addColorStop(1, "rgba(0,0,0,0.08)");
    c.fillStyle = gg;
    c.beginPath(); c.arc(0, 0, r - 4, 0, Math.PI * 2); c.fill();

    c.restore();
  }

  function drawCourseAndWaypoints(c, pal) {
    var wps = hitTargets.filter(function (h) { return h.kind === "waypoint"; });
    if (wps.length) {
      // Course legs
      for (var i = 0; i < wps.length - 1; i++) {
        var a = wps[i], b = wps[i + 1];
        var active = hovered && hovered.kind === "waypoint" && (hovered.index === i || hovered.index === i + 1);
        c.save();
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.strokeStyle = active ? pal.vermilion : (pal.night ? "rgba(212,168,87,0.52)" : "rgba(155,53,39,0.58)");
        c.lineWidth = active ? 2.4 : 1.4;
        c.setLineDash([6, 5]);
        c.stroke();
        c.restore();
      }
      // Waypoint sounding stars
      for (var j = 0; j < wps.length; j++) {
        var w = wps[j];
        var isHov = hovered === w;
        c.save();
        if (isHov) {
          c.beginPath();
          c.arc(w.x, w.y, 17 + Math.sin(timeSec * 4) * 2, 0, Math.PI * 2);
          c.strokeStyle = pal.vermilion;
          c.lineWidth = 1.4;
          c.stroke();
        }
        c.beginPath();
        c.arc(w.x, w.y, isHov ? 8.5 : (isPortraitLayout() ? 7.2 : 5.6), 0, Math.PI * 2);
        c.fillStyle = isHov ? pal.vermilion : pal.paperLit;
        c.fill();
        c.strokeStyle = isHov ? pal.brassHi : pal.vermilion;
        c.lineWidth = 2;
        c.stroke();
        // Tiny sounding ring dot
        c.beginPath();
        c.arc(w.x, w.y, 1.8, 0, Math.PI * 2);
        c.fillStyle = isHov ? pal.paperLit : pal.ink;
        c.fill();
        c.restore();
      }
    }

    // Lighthouse beacons (links)
    var ports = hitTargets.filter(function (h) { return h.kind === "port"; });
    for (var p = 0; p < ports.length; p++) {
      var pt = ports[p];
      var pHov = hovered === pt;
      c.save();
      var pulse = 0.25 + 0.22 * Math.sin(timeSec * 2.1 + p * 2.1);
      c.beginPath();
      c.arc(pt.x, pt.y, pHov ? 18 : 13, 0, Math.PI * 2);
      c.fillStyle = pal.night
        ? "rgba(235,190,105," + pulse.toFixed(2) + ")"
        : "rgba(155,53,39," + (pulse * 0.45).toFixed(2) + ")";
      c.fill();
      c.beginPath();
      c.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      c.fillStyle = pal.vermilion;
      c.fill();
      c.strokeStyle = pal.paperLit;
      c.lineWidth = 1.3;
      c.stroke();
      c.restore();
    }
  }

  function drawLampVignette(c, pal) {
    var gx = W * 0.38, gy = H * 0.28;
    var g = c.createRadialGradient(gx, gy, W * 0.06, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    if (pal.night) {
      g.addColorStop(0, "rgba(218,128,72,0.13)");
      g.addColorStop(0.45, "rgba(160,72,40,0.03)");
      g.addColorStop(1, "rgba(2,5,8,0.62)");
    } else {
      g.addColorStop(0, "rgba(255,232,182,0.22)");
      g.addColorStop(0.48, "rgba(255,216,148,0.05)");
      g.addColorStop(1, "rgba(20,12,6,0.48)");
    }
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  function findHit(mx, my) {
    for (var i = hitTargets.length - 1; i >= 0; i--) {
      var t = hitTargets[i];
      if (t.w && t.h) {
        if (mx >= t.x - t.w / 2 && mx <= t.x + t.w / 2 && my >= t.y - t.h / 2 && my <= t.y + t.h / 2) {
          return t;
        }
      } else {
        var d = Math.hypot(mx - t.x, my - t.y);
        if (d <= (t.r || 18)) return t;
      }
    }
    return null;
  }

  function updatePill(target) {
    if (!pill || !pillCoord || !pillTitle) return;
    if (!target) {
      pill.classList.remove("is-visible");
      return;
    }
    pillCoord.textContent = target.coord || "";
    pillTitle.textContent = target.title || "";
    var px = Math.min(Math.max(target.x, 120), W - 120);
    var py = Math.max(target.y - (target.h ? target.h / 2 : 12), 58);
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var padX = isPortraitLayout() ? Math.max(12, Math.round(W * 0.032)) : Math.max(24, Math.round(W * 0.038));
    var padY = isPortraitLayout() ? Math.max(16, Math.round(H * 0.025)) : Math.max(22, Math.round(H * 0.044));
    chartRect = { x: padX, y: padY, w: W - padX * 2, h: H - padY * 2 };
    buildHitTargets();
    renderStaticChart();
  }

  function frame(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    timeSec += dt;

    // Smooth damped magnetic needle physics
    if (enableDrift) {
      if (hovered) {
        targetAngle = Math.atan2(hovered.y - roseCenter.y, hovered.x - roseCenter.x);
      } else if (pointer.active) {
        targetAngle = Math.atan2(pointer.y - roseCenter.y, pointer.x - roseCenter.x);
      } else {
        targetAngle = -0.32 + Math.sin(timeSec * 0.42) * 0.14;
      }
      var diff = ((targetAngle - needleAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      needleVel += diff * 18 * dt;
      needleVel *= Math.pow(0.06, dt);
      needleAngle += needleVel * dt;
    }

    var pal = getPalette();
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    drawCourseAndWaypoints(ctx, pal);
    drawDynamicCompassRose(ctx, pal);
    drawLampVignette(ctx, pal);

    requestAnimationFrame(frame);
  }

  // Events
  canvas.addEventListener("mousemove", function (e) {
    var r = canvas.getBoundingClientRect();
    var mx = e.clientX - r.left;
    var my = e.clientY - r.top;
    pointer.x = mx; pointer.y = my; pointer.active = true;
    var hit = findHit(mx, my);
    if (hit !== hovered) {
      hovered = hit;
      canvas.style.cursor = hit ? "pointer" : "crosshair";
      updatePill(hit);
    }
  });
  canvas.addEventListener("mouseleave", function () {
    pointer.active = false;
    hovered = null;
    updatePill(null);
  });
  canvas.addEventListener("click", function (e) {
    var r = canvas.getBoundingClientRect();
    var hit = findHit(e.clientX - r.left, e.clientY - r.top);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  // Touch support: tap navigates directly; drag previews coordinate pill
  canvas.addEventListener("touchstart", function (e) {
    if (!e.touches || !e.touches.length) return;
    var r = canvas.getBoundingClientRect();
    var mx = e.touches[0].clientX - r.left;
    var my = e.touches[0].clientY - r.top;
    pointer.x = mx; pointer.y = my; pointer.active = true;
    var hit = findHit(mx, my);
    hovered = hit;
    updatePill(hit);
  }, { passive: true });
  canvas.addEventListener("touchmove", function (e) {
    if (!e.touches || !e.touches.length) return;
    var r = canvas.getBoundingClientRect();
    var mx = e.touches[0].clientX - r.left;
    var my = e.touches[0].clientY - r.top;
    pointer.x = mx; pointer.y = my; pointer.active = true;
    var hit = findHit(mx, my);
    hovered = hit;
    updatePill(hit);
  }, { passive: true });

  // Expose helper for watch-mode changes & screenshot QA
  window.__CHARTROOM_REDRAW__ = function () { renderStaticChart(); };
  window.__CHARTROOM_HOVER_DEMO__ = function (idx) {
    var wps = hitTargets.filter(function (h) { return h.kind === "waypoint"; });
    hovered = wps[idx] || null;
    updatePill(hovered);
  };

  window.addEventListener("resize", resize);
  var obs = new MutationObserver(function () { renderStaticChart(); });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-watch"] });

  resize();
  requestAnimationFrame(frame);
})();
