/* ============================================================================
   contour-map.js — Procedural Canvas 2D Topographic Relief Map Engine
   Zero external CDN · Marching-squares DEM · PBR-style Tyvek / Olive Table
   Compass with pivoting needle · Brass drafting pencil · Route hot-spots
   ============================================================================ */

(function () {
  "use strict";

  const canvas = document.getElementById("contour-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const pill = document.getElementById("map-pill");
  const pillMeta = document.getElementById("map-pill-meta");
  const pillTitle = document.getElementById("map-pill-title");

  // Parse site data injected from Pongo2
  let DATA = { posts: [], title: "等高图", scale: "1:25,000", coords: "27°06′N · 100°11′E", datum: "WGS-84" };
  try {
    const raw = document.getElementById("contour-data");
    if (raw && raw.textContent.trim()) {
      DATA = Object.assign(DATA, JSON.parse(raw.textContent));
    }
  } catch (e) {
    // Keep defaults if empty
  }

  let W = 0, H = 0, DPR = 1;
  let isPortrait = false;
  let mapLayer = null; // Offscreen static terrain + paper + creases canvas
  let hotspots = [];
  let hovered = null;
  let pointer = { x: -999, y: -999, active: false };
  let compassAngle = -0.22;
  let targetCompassAngle = -0.22;
  let needleVel = 0;
  let lastTime = performance.now();

  // Sheet geometry (computed on resize)
  let sheet = { x: 0, y: 0, w: 0, h: 0 };
  let compassPos = { x: 0, y: 0, r: 58, w: 120, h: 196, angle: -0.28 };
  let pencilPos = { x: 0, y: 0, len: 240, angle: 0.42 };

  // Deterministic pseudo-random generator for reproducible grain & labels
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Multi-peak alpine Digital Elevation Model (returns meters 2450..4180)
  function elevationAt(u, v) {
    // u, v in [0, 1] inside the topographic sheet
    let h = 2480;
    // Main granite massif
    h += 1480 * Math.exp(-((u - 0.34) * (u - 0.34) / 0.042 + (v - 0.36) * (v - 0.36) / 0.055));
    // Secondary east horn
    h += 1180 * Math.exp(-((u - 0.64) * (u - 0.64) / 0.036 + (v - 0.28) * (v - 0.28) / 0.048));
    // South-central ridge shoulder
    h += 860 * Math.exp(-((u - 0.50) * (u - 0.50) / 0.052 + (v - 0.58) * (v - 0.58) / 0.042));
    // West sub-peak
    h += 640 * Math.exp(-((u - 0.16) * (u - 0.16) / 0.025 + (v - 0.64) * (v - 0.64) / 0.032));
    // High col saddle depression
    h -= 240 * Math.exp(-((u - 0.49) * (u - 0.49) / 0.012 + (v - 0.33) * (v - 0.33) / 0.016));
    // North-south valley incision for creek
    h -= 190 * Math.exp(-Math.pow((u - (0.48 + 0.09 * Math.sin(v * 5.2))), 2) / 0.008);
    // Gentle harmonic ridge texture
    h += 46 * Math.sin(u * 13.5 + v * 7.2) * Math.cos(v * 9.8 - u * 4.1);
    h += 24 * Math.sin(u * 23.0 - v * 15.0);
    return h;
  }

  // Normalized ridge route coordinates (peaks & bivouacs along the crest)
  const RIDGE_PATH = [
    { u: 0.11, v: 0.72, name: "西谷口", elev: 2840 },
    { u: 0.18, v: 0.62, name: "云杉营", elev: 3120 },
    { u: 0.26, v: 0.48, name: "红岩梁", elev: 3490 },
    { u: 0.34, v: 0.36, name: "主峰", elev: 4045 },
    { u: 0.42, v: 0.32, name: "北垭口", elev: 3760 },
    { u: 0.50, v: 0.36, name: "风口哨", elev: 3690 },
    { u: 0.58, v: 0.30, name: "雪线台", elev: 3820 },
    { u: 0.64, v: 0.28, name: "东角峰", elev: 3910 },
    { u: 0.70, v: 0.42, name: "冰碛坡", elev: 3560 },
    { u: 0.61, v: 0.54, name: "石海营", elev: 3340 },
    { u: 0.50, v: 0.59, name: "南脊顶", elev: 3410 },
    { u: 0.39, v: 0.66, name: "松林坡", elev: 3090 }
  ];

  function toSheetXY(u, v) {
    return { x: sheet.x + u * sheet.w, y: sheet.y + v * sheet.h };
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  // Marching squares single-level segment extractor
  function traceIsoline(g, cols, rows, grid, level, sx, sy, sw, sh) {
    const cw = sw / (cols - 1);
    const ch = sh / (rows - 1);
    g.beginPath();
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const v0 = grid[r * cols + c];
        const v1 = grid[r * cols + c + 1];
        const v2 = grid[(r + 1) * cols + c + 1];
        const v3 = grid[(r + 1) * cols + c];
        let idx = 0;
        if (v0 >= level) idx |= 8;
        if (v1 >= level) idx |= 4;
        if (v2 >= level) idx |= 2;
        if (v3 >= level) idx |= 1;
        if (idx === 0 || idx === 15) continue;

        const x0 = sx + c * cw;
        const y0 = sy + r * ch;
        const interp = (a, b) => {
          const d = b - a;
          if (Math.abs(d) < 1e-5) return 0.5;
          return Math.max(0, Math.min(1, (level - a) / d));
        };

        const T = [x0 + interp(v0, v1) * cw, y0];
        const R = [x0 + cw, y0 + interp(v1, v2) * ch];
        const B = [x0 + interp(v3, v2) * cw, y0 + ch];
        const L = [x0, y0 + interp(v0, v3) * ch];

        const seg = (p, q) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
        switch (idx) {
          case 1: seg(L, B); break;
          case 2: seg(B, R); break;
          case 3: seg(L, R); break;
          case 4: seg(T, R); break;
          case 5: seg(L, T); seg(B, R); break;
          case 6: seg(T, B); break;
          case 7: seg(L, T); break;
          case 8: seg(L, T); break;
          case 9: seg(T, B); break;
          case 10: seg(L, B); seg(T, R); break;
          case 11: seg(T, R); break;
          case 12: seg(L, R); break;
          case 13: seg(B, R); break;
          case 14: seg(L, B); break;
        }
      }
    }
    g.stroke();
  }

  function buildStaticMapLayer() {
    const off = document.createElement("canvas");
    off.width = Math.round(W * DPR);
    off.height = Math.round(H * DPR);
    const g = off.getContext("2d");
    g.scale(DPR, DPR);

    const dark = isDark();
    const rand = mulberry32(20261231);

    // 1. Matte olive trail-table background
    const bgGrad = g.createRadialGradient(W * 0.25, H * 0.18, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.9);
    if (dark) {
      bgGrad.addColorStop(0, "#232a22");
      bgGrad.addColorStop(0.55, "#191e18");
      bgGrad.addColorStop(1, "#101410");
    } else {
      bgGrad.addColorStop(0, "#505c4a");
      bgGrad.addColorStop(0.55, "#3b4537");
      bgGrad.addColorStop(1, "#2a3127");
    }
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

    // Subtle matte table fiber grain
    g.save();
    g.fillStyle = dark ? "rgba(255,255,255,0.018)" : "rgba(255,248,225,0.025)";
    for (let i = 0; i < 900; i++) {
      const gx = rand() * W;
      const gy = rand() * H;
      g.fillRect(gx, gy, rand() * 3 + 0.5, 1);
    }
    g.restore();

    // 2. Folded Tyvek topographic sheet drop shadow
    g.save();
    g.shadowColor = dark ? "rgba(0,0,0,0.65)" : "rgba(15,20,14,0.48)";
    g.shadowBlur = 34;
    g.shadowOffsetX = 6;
    g.shadowOffsetY = 14;
    g.fillStyle = dark ? "#242b23" : "#f2ede0";
    g.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);
    g.restore();

    // Clip to sheet bounds for terrain & markings
    g.save();
    g.beginPath();
    g.rect(sheet.x, sheet.y, sheet.w, sheet.h);
    g.clip();

    // Base Tyvek paper gradient (cream to soft sage)
    const pGrad = g.createLinearGradient(sheet.x, sheet.y, sheet.x + sheet.w, sheet.y + sheet.h);
    if (dark) {
      pGrad.addColorStop(0, "#283027");
      pGrad.addColorStop(0.5, "#232a22");
      pGrad.addColorStop(1, "#1f251e");
    } else {
      pGrad.addColorStop(0, "#f5f1e5");
      pGrad.addColorStop(0.55, "#edeade");
      pGrad.addColorStop(1, "#e2e6da");
    }
    g.fillStyle = pGrad;
    g.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);

    // 3. DEM Grid for hypsometric tinting & marching squares
    const cols = isPortrait ? 64 : 108;
    const rows = isPortrait ? 86 : 74;
    const grid = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        grid[r * cols + c] = elevationAt(c / (cols - 1), r / (rows - 1));
      }
    }

    // Subtle elevation band tint cells
    const cw = sheet.w / (cols - 1);
    const ch = sheet.h / (rows - 1);
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const v = grid[r * cols + c];
        if (v > 3600) {
          g.fillStyle = dark ? "rgba(224,123,85,0.065)" : "rgba(182,118,78,0.09)";
          g.fillRect(sheet.x + c * cw, sheet.y + r * ch, cw + 0.6, ch + 0.6);
        } else if (v > 3200) {
          g.fillStyle = dark ? "rgba(202,168,110,0.035)" : "rgba(186,162,112,0.065)";
          g.fillRect(sheet.x + c * cw, sheet.y + r * ch, cw + 0.6, ch + 0.6);
        } else if (v < 2760) {
          g.fillStyle = dark ? "rgba(115,170,199,0.045)" : "rgba(114,142,112,0.095)";
          g.fillRect(sheet.x + c * cw, sheet.y + r * ch, cw + 0.6, ch + 0.6);
        }
      }
    }

    // 4. Fine UTM coordinate grid inside neatline
    const pad = isPortrait ? 14 : 20;
    const gx0 = sheet.x + pad;
    const gy0 = sheet.y + pad;
    const gw = sheet.w - pad * 2;
    const gh = sheet.h - pad * 2;
    g.strokeStyle = dark ? "rgba(115,170,199,0.11)" : "rgba(63,111,138,0.13)";
    g.lineWidth = 0.65;
    const vSteps = isPortrait ? 5 : 8;
    const hSteps = isPortrait ? 7 : 6;
    g.beginPath();
    for (let i = 1; i < vSteps; i++) {
      const lx = gx0 + (gw / vSteps) * i;
      g.moveTo(lx, gy0);
      g.lineTo(lx, gy0 + gh);
    }
    for (let j = 1; j < hSteps; j++) {
      const ly = gy0 + (gh / hSteps) * j;
      g.moveTo(gx0, ly);
      g.lineTo(gx0 + gw, ly);
    }
    g.stroke();

    // 5. Marching squares contour lines
    for (let elev = 2500; elev <= 4150; elev += 50) {
      const isIndex = elev % 200 === 0;
      g.strokeStyle = isIndex
        ? (dark ? "rgba(224,123,85,0.62)" : "rgba(154,67,38,0.68)")
        : (dark ? "rgba(214,145,108,0.24)" : "rgba(176,112,74,0.34)");
      g.lineWidth = isIndex ? 1.35 : 0.72;
      traceIsoline(g, cols, rows, grid, elev, sheet.x, sheet.y, sheet.w, sheet.h);
    }

    // 6. Numeric elevation stamps along index contours
    g.font = `${isPortrait ? 9 : 10}px "SFMono-Regular", Menlo, Consolas, monospace`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const stamps = [
      { u: 0.25, v: 0.28, txt: "3400", rot: -0.35 },
      { u: 0.36, v: 0.23, txt: "3200", rot: 0.14 },
      { u: 0.44, v: 0.44, txt: "3000", rot: 0.52 },
      { u: 0.61, v: 0.18, txt: "3000", rot: -0.18 },
      { u: 0.72, v: 0.34, txt: "3200", rot: 0.68 },
      { u: 0.54, v: 0.70, txt: "2800", rot: -0.25 },
      { u: 0.23, v: 0.74, txt: "2800", rot: 0.31 }
    ];
    stamps.forEach(s => {
      const p = toSheetXY(s.u, s.v);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(s.rot);
      g.fillStyle = dark ? "#242b23" : "#f0ebe0";
      g.fillRect(-15, -6, 30, 12);
      g.fillStyle = dark ? "rgba(224,123,85,0.88)" : "rgba(154,67,38,0.88)";
      g.fillText(s.txt, 0, 0.5);
      g.restore();
    });

    // 7. Steel-blue alpine watershed creeks
    const drawCreek = (pts, width) => {
      g.save();
      g.strokeStyle = dark ? "rgba(115,170,199,0.72)" : "rgba(58,112,140,0.78)";
      g.lineWidth = width;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach((pt, idx) => {
        const p = toSheetXY(pt[0], pt[1]);
        if (idx === 0) g.moveTo(p.x, p.y);
        else g.lineTo(p.x, p.y);
      });
      g.stroke();
      g.restore();
    };
    drawCreek([
      [0.47, 0.08], [0.49, 0.16], [0.51, 0.24], [0.48, 0.34],
      [0.45, 0.44], [0.41, 0.56], [0.43, 0.68], [0.46, 0.80], [0.49, 0.94]
    ], 1.7);
    drawCreek([
      [0.24, 0.14], [0.27, 0.23], [0.34, 0.30], [0.45, 0.44]
    ], 1.1);
    drawCreek([
      [0.82, 0.22], [0.76, 0.31], [0.69, 0.42], [0.62, 0.58], [0.57, 0.75], [0.52, 0.92]
    ], 1.15);

    // 8. Tyvek micro-grain & subtle speckles
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = rand() > 0.5
        ? (dark ? "rgba(255,255,255,0.02)" : "rgba(120,108,88,0.032)")
        : (dark ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.05)");
      g.fillRect(sheet.x + rand() * sheet.w, sheet.y + rand() * sheet.h, 1.5, 1.5);
    }

    // 9. Realistic map fold creases (vertical thirds + horizontal midline)
    const vFolds = [1 / 3, 2 / 3];
    const hFolds = [0.5];
    vFolds.forEach(f => {
      const fx = sheet.x + sheet.w * f;
      const cg = g.createLinearGradient(fx - 12, 0, fx + 12, 0);
      cg.addColorStop(0, "rgba(0,0,0,0)");
      cg.addColorStop(0.46, dark ? "rgba(0,0,0,0.22)" : "rgba(65,58,42,0.11)");
      cg.addColorStop(0.51, dark ? "rgba(255,255,255,0.07)" : "rgba(255,252,244,0.52)");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = cg;
      g.fillRect(fx - 12, sheet.y, 24, sheet.h);
    });
    hFolds.forEach(f => {
      const fy = sheet.y + sheet.h * f;
      const cg = g.createLinearGradient(0, fy - 12, 0, fy + 12);
      cg.addColorStop(0, "rgba(0,0,0,0)");
      cg.addColorStop(0.46, dark ? "rgba(0,0,0,0.24)" : "rgba(65,58,42,0.12)");
      cg.addColorStop(0.52, dark ? "rgba(255,255,255,0.07)" : "rgba(255,252,244,0.48)");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = cg;
      g.fillRect(sheet.x, fy - 12, sheet.w, 24);
    });

    // 10. Neatline frame & subtle corner survey ticks
    g.strokeStyle = dark ? "rgba(235,231,218,0.34)" : "rgba(42,48,38,0.45)";
    g.lineWidth = 1.1;
    g.strokeRect(gx0, gy0, gw, gh);
    g.lineWidth = 0.6;
    g.strokeRect(gx0 - 4, gy0 - 4, gw + 8, gh + 8);

    // Subtle map margin title stamp (top-left inside neatline)
    g.font = `600 ${isPortrait ? 12 : 14}px "Songti SC", "Noto Serif SC", Georgia, serif`;
    g.fillStyle = dark ? "rgba(235,231,218,0.72)" : "rgba(38,43,35,0.72)";
    g.textAlign = "left";
    g.fillText(DATA.title || "等高图", gx0 + 12, gy0 + 20);
    g.font = `9px "SFMono-Regular", Menlo, Consolas, monospace`;
    g.fillStyle = dark ? "rgba(182,188,174,0.6)" : "rgba(85,92,80,0.65)";
    g.fillText(`${DATA.scale || "1:25,000"}  ·  ${DATA.coords || "27°06′N 100°11′E"}`, gx0 + 12, gy0 + 35);

    // High-altitude morning sunlight soft wash from top-left
    const sun = g.createLinearGradient(sheet.x, sheet.y, sheet.x + sheet.w, sheet.y + sheet.h);
    sun.addColorStop(0, dark ? "rgba(255,214,170,0.04)" : "rgba(255,248,220,0.22)");
    sun.addColorStop(0.55, "rgba(255,255,255,0)");
    sun.addColorStop(1, dark ? "rgba(0,0,0,0.18)" : "rgba(42,50,38,0.09)");
    g.fillStyle = sun;
    g.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);

    g.restore(); // end sheet clip

    mapLayer = off;
  }

  function buildHotspots() {
    hotspots = [];
    const posts = Array.isArray(DATA.posts) ? DATA.posts.slice(0, RIDGE_PATH.length) : [];

    // 1. Ridge peak triangles & bivouac camp pins -> posts
    posts.forEach((post, i) => {
      const node = RIDGE_PATH[i % RIDGE_PATH.length];
      const p = toSheetXY(node.u, node.v);
      hotspots.push({
        kind: i % 3 === 0 ? "peak" : "pin",
        id: `post-${i}`,
        x: p.x,
        y: p.y,
        r: isPortrait ? 24 : 20,
        url: post.url,
        kicker: `${node.elev}m · ${node.name}`,
        label: post.title,
        elev: node.elev,
        date: post.date || "",
        nodeIdx: i
      });
    });

    // If no posts exist yet, keep 4 scenic ridge markers linked to /blog/
    if (posts.length === 0) {
      [0, 3, 7, 10].forEach((idx, k) => {
        const node = RIDGE_PATH[idx];
        const p = toSheetXY(node.u, node.v);
        hotspots.push({
          kind: k % 2 === 0 ? "peak" : "pin",
          id: `empty-peak-${k}`,
          x: p.x,
          y: p.y,
          r: isPortrait ? 24 : 20,
          url: (document.documentElement.dataset.postList || "/post/"),
          kicker: `${node.elev}m · ${node.name}`,
          label: "全部日志",
          elev: node.elev,
          nodeIdx: idx
        });
      });
    }

    // 2. Physical map-object routes (positioned cleanly for desktop vs portrait mobile)
    if (isPortrait) {
      hotspots.push(
        { kind: "archive-tag", id: "archives", x: sheet.x + sheet.w * 0.20, y: sheet.y + sheet.h * 0.14, w: 96, h: 44, r: 30, url: "/archives/", kicker: "ARCHIVES", label: "归档年份" },
        { kind: "memo-tag", id: "memos", x: sheet.x + sheet.w * 0.78, y: sheet.y + sheet.h * 0.15, w: 94, h: 44, r: 30, url: "/memos/", kicker: "MEMOS", label: "山径随记" },
        { kind: "legend-key", id: "tags", x: sheet.x + sheet.w * 0.28, y: sheet.y + sheet.h * 0.88, w: 112, h: 44, r: 34, url: "/tags/", kicker: "TAGS", label: "谷地 · 顶峰" },
        { kind: "legend-key", id: "categories", x: sheet.x + sheet.w * 0.72, y: sheet.y + sheet.h * 0.88, w: 112, h: 44, r: 34, url: "/categories/", kicker: "BANDS", label: "林线 · 垭口" },
        { kind: "hut-stamp", id: "links", x: sheet.x + sheet.w * 0.82, y: sheet.y + sheet.h * 0.50, w: 72, h: 52, r: 32, url: "/links/", kicker: "HUTS", label: "友链山屋" },
        { kind: "trig-plaque", id: "about", x: sheet.x + sheet.w * 0.18, y: sheet.y + sheet.h * 0.49, w: 72, h: 52, r: 32, url: "/about/", kicker: "TRIG", label: "关于" },
        { kind: "logbook", id: "guestbook", x: sheet.x + sheet.w * 0.76, y: sheet.y + sheet.h * 0.74, w: 92, h: 52, r: 34, url: "/guestbook/", kicker: "LOG", label: "登顶留言" }
      );
    } else {
      hotspots.push(
        { kind: "archive-tag", id: "archives", x: sheet.x + sheet.w * 0.11, y: sheet.y + sheet.h * 0.22, w: 108, h: 42, r: 36, url: "/archives/", kicker: "卷折年份", label: "归档" },
        { kind: "memo-tag", id: "memos", x: sheet.x + sheet.w * 0.86, y: sheet.y + sheet.h * 0.20, w: 112, h: 48, r: 38, url: "/memos/", kicker: "防水便签", label: "随记" },
        { kind: "legend-key", id: "tags", x: sheet.x + sheet.w * 0.13, y: sheet.y + sheet.h * 0.84, w: 132, h: 50, r: 42, url: "/tags/", kicker: "海拔图例", label: "标签 · 谷地/顶峰" },
        { kind: "legend-key", id: "categories", x: sheet.x + sheet.w * 0.30, y: sheet.y + sheet.h * 0.84, w: 132, h: 50, r: 42, url: "/categories/", kicker: "海拔带", label: "分类 · 林线/垭口" },
        { kind: "hut-stamp", id: "links", x: sheet.x + sheet.w * 0.87, y: sheet.y + sheet.h * 0.48, w: 106, h: 58, r: 38, url: "/links/", kicker: "邻近山屋", label: "友链" },
        { kind: "trig-plaque", id: "about", x: sheet.x + sheet.w * 0.85, y: sheet.y + sheet.h * 0.72, w: 108, h: 54, r: 38, url: "/about/", kicker: "三角点铭牌", label: "关于" },
        { kind: "logbook", id: "guestbook", x: sheet.x + sheet.w * 0.67, y: sheet.y + sheet.h * 0.82, w: 128, h: 66, r: 44, url: "/guestbook/", kicker: "登顶登记簿", label: "留言板" }
      );
    }
  }

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    isPortrait = W < H || W <= 768;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    if (isPortrait) {
      const mx = Math.max(12, W * 0.04);
      const my = Math.max(16, H * 0.035);
      sheet = { x: mx, y: my, w: W - mx * 2, h: H - my * 2 };
      compassPos = { x: sheet.x + 54, y: sheet.y + sheet.h * 0.67, r: 30, w: 62, h: 98, angle: -0.22 };
      pencilPos = { x: sheet.x + sheet.w - 30, y: sheet.y + sheet.h * 0.32, len: 128, angle: 1.51 };
    } else {
      const mx = Math.max(36, W * 0.06);
      const my = Math.max(28, H * 0.055);
      sheet = { x: mx, y: my, w: W - mx * 2, h: H - my * 2 };
      compassPos = { x: sheet.x + sheet.w * 0.14, y: sheet.y + sheet.h * 0.44, r: 44, w: 96, h: 158, angle: -0.32 };
      pencilPos = { x: sheet.x + sheet.w * 0.78, y: sheet.y + sheet.h * 0.34, len: Math.min(250, sheet.w * 0.22), angle: 0.44 };
    }

    buildStaticMapLayer();
    buildHotspots();
  }

  // Draw dotted ridge route & highlight hovered segment
  function drawRidgeRoute(g) {
    const dark = isDark();
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    g.setLineDash([5, 6]);
    g.strokeStyle = dark ? "rgba(235,142,102,0.58)" : "rgba(122,52,28,0.68)";
    g.lineWidth = 1.9;
    g.beginPath();
    RIDGE_PATH.forEach((n, i) => {
      const p = toSheetXY(n.u, n.v);
      if (i === 0) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    });
    g.stroke();

    // Highlight active segment around hovered post pin
    if (hovered && typeof hovered.nodeIdx === "number") {
      const idx = hovered.nodeIdx;
      const start = Math.max(0, idx - 1);
      const end = Math.min(RIDGE_PATH.length - 1, idx + 1);
      g.setLineDash([6, 4]);
      g.strokeStyle = "#d95d39";
      g.lineWidth = 3.2;
      g.beginPath();
      for (let i = start; i <= end; i++) {
        const p = toSheetXY(RIDGE_PATH[i].u, RIDGE_PATH[i].v);
        if (i === start) g.moveTo(p.x, p.y);
        else g.lineTo(p.x, p.y);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawHotspotObjects(g) {
    const dark = isDark();
    hotspots.forEach(h => {
      const isHov = hovered && hovered.id === h.id;
      g.save();

      if (h.kind === "peak") {
        // Marked alpine peak triangle
        g.translate(h.x, h.y);
        const s = isHov ? 11.5 : 8.5;
        g.shadowColor = "rgba(0,0,0,0.28)";
        g.shadowBlur = isHov ? 10 : 4;
        g.shadowOffsetY = 2;
        g.fillStyle = isHov ? "#d95d39" : (dark ? "#e07b55" : "#9e472a");
        g.beginPath();
        g.moveTo(0, -s);
        g.lineTo(s * 0.92, s * 0.7);
        g.lineTo(-s * 0.92, s * 0.7);
        g.closePath();
        g.fill();
        g.strokeStyle = dark ? "#1a1f19" : "#faf7ef";
        g.lineWidth = 1.6;
        g.stroke();
        // Tiny summit dot
        g.fillStyle = "#faf7ef";
        g.beginPath();
        g.arc(0, s * 0.16, 1.7, 0, Math.PI * 2);
        g.fill();
      } else if (h.kind === "pin") {
        // Bivouac camp pin along ridge
        g.translate(h.x, h.y);
        const r = isHov ? 7.8 : 5.8;
        g.shadowColor = "rgba(0,0,0,0.28)";
        g.shadowBlur = isHov ? 10 : 4;
        g.shadowOffsetY = 2;
        g.fillStyle = isHov ? "#d95d39" : (dark ? "#e8e3d5" : "#f8f4e8");
        g.beginPath();
        g.arc(0, 0, r, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = isHov ? "#faf7ef" : (dark ? "#e07b55" : "#9e472a");
        g.lineWidth = isHov ? 2.4 : 2;
        g.stroke();
      } else if (h.kind === "archive-tag") {
        // Rolled map-fold year tag
        g.translate(h.x, h.y);
        g.rotate(-0.07);
        g.shadowColor = "rgba(0,0,0,0.24)";
        g.shadowBlur = 10;
        g.shadowOffsetY = 4;
        g.fillStyle = isHov ? (dark ? "#364034" : "#fffaf0") : (dark ? "#2c342b" : "#ede4cf");
        g.strokeStyle = isHov ? "#d95d39" : (dark ? "#6d7668" : "#9c8f73");
        g.lineWidth = 1.2;
        g.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
        g.strokeRect(-h.w / 2, -h.h / 2, h.w, h.h);
        // Brass eyelet hole
        g.fillStyle = "#a88743";
        g.beginPath();
        g.arc(-h.w / 2 + 12, 0, 3.2, 0, Math.PI * 2);
        g.fill();
        g.font = `600 12px "Songti SC", "Noto Serif SC", serif`;
        g.fillStyle = dark ? "#ebe7da" : "#222620";
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillText(h.label, -h.w / 2 + 24, -4);
        g.font = `9px "SFMono-Regular", Menlo, monospace`;
        g.fillStyle = dark ? "#b6bcae" : "#6c6756";
        g.fillText("2024–2026", -h.w / 2 + 24, 10);
      } else if (h.kind === "memo-tag") {
        // Waterproof trailhead memo tag
        g.translate(h.x, h.y);
        g.rotate(0.06);
        g.shadowColor = "rgba(0,0,0,0.24)";
        g.shadowBlur = 10;
        g.shadowOffsetY = 4;
        g.fillStyle = isHov ? "#e5704a" : "#d95d39";
        g.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
        g.strokeStyle = "rgba(255,250,240,0.45)";
        g.lineWidth = 1;
        g.strokeRect(-h.w / 2 + 4, -h.h / 2 + 4, h.w - 8, h.h - 8);
        g.fillStyle = "#faf7ef";
        g.font = `600 12px "Songti SC", "Noto Serif SC", serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(h.label, 0, -5);
        g.font = `9px "SFMono-Regular", Menlo, monospace`;
        g.fillText("MEMOS", 0, 10);
      } else if (h.kind === "legend-key") {
        // Elevation band legend key box
        g.translate(h.x, h.y);
        g.shadowColor = "rgba(0,0,0,0.18)";
        g.shadowBlur = 8;
        g.shadowOffsetY = 3;
        g.fillStyle = dark ? "rgba(38,46,37,0.94)" : "rgba(250,247,239,0.94)";
        g.strokeStyle = isHov ? "#d95d39" : (dark ? "rgba(235,231,218,0.28)" : "rgba(42,48,38,0.34)");
        g.lineWidth = 1.1;
        g.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
        g.strokeRect(-h.w / 2, -h.h / 2, h.w, h.h);
        // Color band swatches
        const colors = ["#6e8569", "#a88743", "#c47d54", "#9e472a"];
        colors.forEach((col, i) => {
          g.fillStyle = col;
          g.fillRect(-h.w / 2 + 10 + i * 11, -h.h / 2 + 9, 9, 6);
        });
        g.fillStyle = dark ? "#ebe7da" : "#222620";
        g.font = `600 ${isPortrait ? 10.5 : 11.5}px "PingFang SC", "Noto Sans SC", sans-serif`;
        g.textAlign = "left";
        g.textBaseline = "middle";
        g.fillText(h.label, -h.w / 2 + 10, 7);
      } else if (h.kind === "hut-stamp") {
        // Circular trail-club / neighboring hut stamp
        g.translate(h.x, h.y);
        g.rotate(-0.14);
        const rad = isPortrait ? 27 : 31;
        g.strokeStyle = isHov ? "#d95d39" : (dark ? "rgba(115,170,199,0.82)" : "rgba(63,111,138,0.78)");
        g.lineWidth = 2;
        g.beginPath();
        g.arc(0, 0, rad, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = 0.9;
        g.beginPath();
        g.arc(0, 0, rad - 4, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = isHov ? "#d95d39" : (dark ? "#8fc3de" : "#32607a");
        g.font = `600 11px "Songti SC", "Noto Serif SC", serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(h.label, 0, -4);
        g.font = `8px "SFMono-Regular", Menlo, monospace`;
        g.fillText("LINKS", 0, 9);
      } else if (h.kind === "trig-plaque") {
        // Engraved aluminum benchmark trig-point plaque
        g.translate(h.x, h.y);
        g.rotate(0.03);
        g.shadowColor = "rgba(0,0,0,0.28)";
        g.shadowBlur = 12;
        g.shadowOffsetY = 4;
        const metal = g.createLinearGradient(-h.w / 2, -h.h / 2, h.w / 2, h.h / 2);
        if (dark) {
          metal.addColorStop(0, "#5c645b");
          metal.addColorStop(0.5, "#747d73");
          metal.addColorStop(1, "#4a5149");
        } else {
          metal.addColorStop(0, "#d8dbd5");
          metal.addColorStop(0.5, "#eff1ec");
          metal.addColorStop(1, "#bfc4bc");
        }
        g.fillStyle = metal;
        g.strokeStyle = isHov ? "#d95d39" : "rgba(42,48,38,0.45)";
        g.lineWidth = 1.4;
        g.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
        g.strokeRect(-h.w / 2, -h.h / 2, h.w, h.h);
        // Corner rivets
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([rx, ry]) => {
          g.fillStyle = "#5a6158";
          g.beginPath();
          g.arc(rx * (h.w / 2 - 7), ry * (h.h / 2 - 7), 2, 0, Math.PI * 2);
          g.fill();
        });
        g.fillStyle = dark ? "#f4f1e6" : "#222620";
        g.font = `600 12px "Songti SC", "Noto Serif SC", serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(h.label, 0, -5);
        g.font = `8.5px "SFMono-Regular", Menlo, monospace`;
        g.fillStyle = dark ? "#d9dcd5" : "#4b5248";
        g.fillText("BM 4045", 0, 10);
      } else if (h.kind === "logbook") {
        // Open mountain-hut summit register logbook
        g.translate(h.x, h.y);
        g.rotate(-0.04);
        g.shadowColor = "rgba(0,0,0,0.3)";
        g.shadowBlur = 14;
        g.shadowOffsetY = 5;
        // Cover
        g.fillStyle = isHov ? "#b54b2c" : "#6c5742";
        g.fillRect(-h.w / 2 - 4, -h.h / 2 - 4, h.w + 8, h.h + 8);
        // Left/right pages
        g.fillStyle = dark ? "#ebe6d8" : "#faf7ef";
        g.fillRect(-h.w / 2, -h.h / 2, h.w / 2 - 1, h.h);
        g.fillRect(1, -h.h / 2, h.w / 2 - 1, h.h);
        // Spine shadow
        g.fillStyle = "rgba(0,0,0,0.16)";
        g.fillRect(-1.5, -h.h / 2, 3, h.h);
        // Faint ruled lines
        g.strokeStyle = "rgba(92,110,88,0.28)";
        g.lineWidth = 0.8;
        for (let ly = -h.h / 2 + 12; ly < h.h / 2 - 8; ly += 8) {
          g.beginPath();
          g.moveTo(-h.w / 2 + 7, ly);
          g.lineTo(-6, ly);
          g.moveTo(6, ly);
          g.lineTo(h.w / 2 - 7, ly);
          g.stroke();
        }
        g.fillStyle = "#222620";
        g.font = `600 11px "Songti SC", "Noto Serif SC", serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(h.label, 0, 0);
      }

      g.restore();
    });
  }

  // Draw transparent acrylic baseplate compass with pivoting magnetic needle
  function drawCompass(g) {
    const c = compassPos;
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.angle);

    // Shadow
    g.save();
    g.shadowColor = "rgba(0,0,0,0.28)";
    g.shadowBlur = 18;
    g.shadowOffsetX = 4;
    g.shadowOffsetY = 9;
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath();
    g.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, 8);
    g.fill();
    g.restore();

    // Acrylic baseplate body
    g.fillStyle = "rgba(246,249,244,0.24)";
    g.strokeStyle = "rgba(255,255,255,0.58)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, 8);
    g.fill();
    g.stroke();

    // Orange ruler edge markings along left side
    g.strokeStyle = "rgba(217,93,57,0.85)";
    g.lineWidth = 1;
    for (let y = -c.h / 2 + 12; y < c.h / 2 - 12; y += 7) {
      const len = ((y + 200) % 21 === 0) ? 9 : 5;
      g.beginPath();
      g.moveTo(-c.w / 2, y);
      g.lineTo(-c.w / 2 + len, y);
      g.stroke();
    }

    // Direction-of-travel arrow at top
    g.strokeStyle = "#d95d39";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -c.h / 2 + 32);
    g.lineTo(0, -c.h / 2 + 10);
    g.lineTo(-5, -c.h / 2 + 18);
    g.moveTo(0, -c.h / 2 + 10);
    g.lineTo(5, -c.h / 2 + 18);
    g.stroke();

    // Bezel ring
    const by = 18;
    g.fillStyle = "rgba(255,255,255,0.34)";
    g.strokeStyle = "rgba(38,43,35,0.72)";
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(0, by, c.r, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Degree ticks
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      const major = i % 9 === 0;
      g.strokeStyle = major ? "#d95d39" : "rgba(34,38,32,0.55)";
      g.lineWidth = major ? 1.5 : 0.8;
      g.beginPath();
      g.moveTo(Math.cos(a) * (c.r - 3), by + Math.sin(a) * (c.r - 3));
      g.lineTo(Math.cos(a) * (c.r - (major ? 10 : 6)), by + Math.sin(a) * (c.r - (major ? 10 : 6)));
      g.stroke();
    }

    // N / E / S / W
    g.fillStyle = "#222620";
    g.font = `700 9px "SFMono-Regular", Menlo, monospace`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#d95d39";
    g.fillText("N", 0, by - c.r + 15);
    g.fillStyle = "rgba(34,38,32,0.75)";
    g.fillText("S", 0, by + c.r - 15);
    g.fillText("E", c.r - 15, by);
    g.fillText("W", -c.r + 15, by);

    // Pivoting magnetic needle
    g.save();
    g.translate(0, by);
    g.rotate(compassAngle - c.angle);
    const nLen = c.r - 14;
    // Red north half
    g.fillStyle = "#d94a2b";
    g.beginPath();
    g.moveTo(0, -nLen);
    g.lineTo(5, 0);
    g.lineTo(-5, 0);
    g.closePath();
    g.fill();
    // White south half
    g.fillStyle = "#faf7ef";
    g.strokeStyle = "#333";
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(0, nLen);
    g.lineTo(5, 0);
    g.lineTo(-5, 0);
    g.closePath();
    g.fill();
    g.stroke();
    // Center brass pivot pin
    g.fillStyle = "#a88743";
    g.beginPath();
    g.arc(0, 0, 3.4, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.restore();
  }

  // Draw brass & matte olive mechanical drafting pencil
  function drawPencil(g) {
    const p = pencilPos;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.angle);

    g.shadowColor = "rgba(0,0,0,0.32)";
    g.shadowBlur = 12;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 7;

    const r = 4.2;
    // Barrel
    const barGrad = g.createLinearGradient(0, -r, 0, r);
    barGrad.addColorStop(0, "#4c5447");
    barGrad.addColorStop(0.5, "#2d332a");
    barGrad.addColorStop(1, "#1e221c");
    g.fillStyle = barGrad;
    g.fillRect(-p.len / 2, -r, p.len - 22, r * 2);

    // Brass knurled grip
    const brGrad = g.createLinearGradient(0, -r, 0, r);
    brGrad.addColorStop(0, "#d8bb74");
    brGrad.addColorStop(0.5, "#a88743");
    brGrad.addColorStop(1, "#705725");
    g.fillStyle = brGrad;
    g.fillRect(p.len / 2 - 46, -r - 0.3, 24, r * 2 + 0.6);

    // Tapered tip
    g.fillStyle = "#c8b071";
    g.beginPath();
    g.moveTo(p.len / 2 - 22, -r);
    g.lineTo(p.len / 2, 0);
    g.lineTo(p.len / 2 - 22, r);
    g.closePath();
    g.fill();
    // Graphite lead
    g.fillStyle = "#181a17";
    g.beginPath();
    g.moveTo(p.len / 2 - 5, -1.1);
    g.lineTo(p.len / 2 + 2, 0);
    g.lineTo(p.len / 2 - 5, 1.1);
    g.closePath();
    g.fill();

    // End cap
    g.fillStyle = brGrad;
    g.fillRect(-p.len / 2 - 12, -r, 12, r * 2);

    g.restore();
  }

  function renderFrame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Spring physics for magnetic compass needle
    if (pointer.active) {
      const dx = pointer.x - compassPos.x;
      const dy = pointer.y - (compassPos.y + 18);
      if (Math.hypot(dx, dy) > 12) {
        targetCompassAngle = Math.atan2(dy, dx) + Math.PI / 2;
      }
    } else {
      targetCompassAngle = -0.22 + Math.sin(now * 0.0005) * 0.03;
    }
    let diff = targetCompassAngle - compassAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    needleVel = (needleVel + diff * 18 * dt) * Math.pow(0.08, dt);
    compassAngle += needleVel * dt;

    ctx.save();
    ctx.scale(DPR, DPR);
    if (mapLayer) ctx.drawImage(mapLayer, 0, 0, W, H);
    drawRidgeRoute(ctx);
    drawHotspotObjects(ctx);
    drawCompass(ctx);
    drawPencil(ctx);
    ctx.restore();

    requestAnimationFrame(renderFrame);
  }

  function hitTest(x, y) {
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (h.w && h.h) {
        if (Math.abs(x - h.x) <= Math.max(h.w / 2, 22) && Math.abs(y - h.y) <= Math.max(h.h / 2, 22)) {
          return h;
        }
      } else {
        if (Math.hypot(x - h.x, y - h.y) <= h.r) {
          return h;
        }
      }
    }
    return null;
  }

  function updatePill(h) {
    if (!pill) return;
    if (!h) {
      pill.classList.remove("is-visible");
      canvas.style.cursor = "default";
      return;
    }
    canvas.style.cursor = "pointer";
    pillMeta.textContent = h.kicker || "";
    pillTitle.textContent = h.label || "";
    const px = Math.max(110, Math.min(W - 110, h.x));
    const py = Math.max(66, h.y - 12);
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
    const hit = hitTest(pointer.x, pointer.y);
    hovered = hit;
    updatePill(hit);
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
    hovered = null;
    updatePill(null);
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = hitTest(x, y);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  // React to light/dark theme change
  const obs = new MutationObserver(() => {
    buildStaticMapLayer();
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  window.addEventListener("resize", () => {
    layout();
  });

  layout();
  requestAnimationFrame(renderFrame);
})();
