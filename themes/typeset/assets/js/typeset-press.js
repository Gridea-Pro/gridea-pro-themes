/* ============================================================================
 * Typeset (《活字盘》) — Procedural Canvas 2D PBR Composing Table & Proofing Press
 * Zero external dependencies. 100% local procedural textures, lighting & physics.
 * ============================================================================ */
(function () {
  'use strict';

  const canvas = document.getElementById('press-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const stage = document.getElementById('press-stage');
  const hotspotLayer = document.getElementById('press-hotspots');
  const dataEl = document.getElementById('press-data');
  let pressData = {
    siteName: '知予札记',
    subtitle: '铅字落盘，慢读慢印',
    posts: [],
    years: ['2026', '2025', '2024'],
    linksCount: 4,
    memosCount: 4,
    tagsCount: 8,
    catsCount: 4,
    urls: {
      blog: '/post/',
      archives: '/archives/',
      memos: '/memos/',
      tags: '/tags/',
      categories: '/categories/',
      links: '/links/',
      about: '/about/',
      guestbook: '/guestbook/'
    },
    showInkHint: true
  };
  if (dataEl) {
    try {
      pressData = Object.assign(pressData, JSON.parse(dataEl.textContent || '{}'));
    } catch (e) { /* keep defaults */ }
  }

  // ---- Deterministic PRNG (Mulberry32) ----
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // ---- Viewport & Theme State ----
  let W = 1200;
  let H = 800;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  let needsRedraw = true;
  let rafId = null;

  // Allow URL param or global override for clean automated screenshots
  const urlParams = new URLSearchParams(window.location.search);
  const initialInked = urlParams.get('inked') === '1';

  // ---- Procedural Texture Caches ----
  const tex = {};

  function buildWalnutPattern(w, h, baseHex, darkHex, highlightHex, seed) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const rand = mulberry32(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);

    // Subtle plank tonal variation
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,215,170,0.06)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.02)');
    grad.addColorStop(1, 'rgba(12,6,3,0.12)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Fine quarter-sawn wood grain fibers
    for (let y = 0; y < h; y += 1.5) {
      const waveAmp = 1.6 + Math.sin(y * 0.035 + seed) * 2.2;
      const freq = 0.008 + rand() * 0.005;
      const phase = rand() * Math.PI * 2;
      const alpha = 0.06 + rand() * 0.16;
      g.strokeStyle = rand() > 0.25 ? darkHex : highlightHex;
      g.globalAlpha = alpha;
      g.lineWidth = 0.8 + rand() * 1.4;
      g.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const dy = Math.sin(x * freq + phase) * waveAmp + Math.sin(x * 0.0021 + y * 0.02) * 3;
        if (x === 0) g.moveTo(x, y + dy);
        else g.lineTo(x, y + dy);
      }
      g.stroke();
    }

    // Subtle dark walnut pore flecks
    g.globalAlpha = 0.18;
    g.fillStyle = '#0e0704';
    for (let i = 0; i < Math.floor(w * h / 420); i++) {
      const px = rand() * w;
      const py = rand() * h;
      const pw = 2 + rand() * 9;
      g.fillRect(px, py, pw, 0.9);
    }

    // Occasional rich cathedral grain knot
    const kx = w * (0.2 + rand() * 0.6);
    const ky = h * (0.25 + rand() * 0.5);
    for (let r = 4; r < 52; r += 4.5) {
      g.globalAlpha = 0.045 * (1 - r / 55);
      g.strokeStyle = darkHex;
      g.lineWidth = 1.4;
      g.beginPath();
      g.ellipse(kx, ky, r * 2.2, r * 0.45, 0.06, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    return c;
  }

  function buildPaperPattern(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const rand = mulberry32(9021);
    g.fillStyle = '#f3ece0';
    g.fillRect(0, 0, w, h);

    // Warm cotton pulp speckle
    for (let i = 0; i < Math.floor(w * h / 140); i++) {
      const x = rand() * w;
      const y = rand() * h;
      const a = 0.018 + rand() * 0.032;
      g.fillStyle = rand() > 0.45 ? `rgba(120,96,68,${a})` : `rgba(255,252,245,${a + 0.02})`;
      g.fillRect(x, y, 1 + rand() * 1.6, 1 + rand() * 1.2);
    }
    // Delicate cotton fibers
    g.lineWidth = 0.6;
    for (let i = 0; i < 220; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 3 + rand() * 8;
      const ang = rand() * Math.PI * 2;
      g.strokeStyle = `rgba(145,120,90,${0.05 + rand() * 0.06})`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }
    return c;
  }

  function buildMetalPattern(w, h, baseHex, seed) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const rand = mulberry32(seed);
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);

    // Brushed horizontal micro-striations
    for (let y = 0; y < h; y += 1) {
      const bright = rand() > 0.5;
      g.fillStyle = bright
        ? `rgba(255,255,255,${0.015 + rand() * 0.035})`
        : `rgba(0,0,0,${0.02 + rand() * 0.045})`;
      g.fillRect(0, y, w, 1);
    }
    // Random tiny surface patina scratches
    for (let i = 0; i < 90; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 8 + rand() * 44;
      const ang = (rand() - 0.5) * 0.45;
      g.strokeStyle = rand() > 0.4 ? `rgba(255,255,255,${0.04 + rand() * 0.05})` : `rgba(12,12,16,${0.06 + rand() * 0.07})`;
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }
    return c;
  }

  function initTextures() {
    tex.walnutMain = buildWalnutPattern(512, 320, '#3a2518', '#180d07', '#6a472d', 101);
    tex.walnutWell = buildWalnutPattern(384, 256, '#26170f', '#100805', '#4a2f1d', 202);
    tex.cherryWood = buildWalnutPattern(256, 160, '#8d5d38', '#4d2e17', '#b88355', 303);
    tex.mapleWood = buildWalnutPattern(256, 160, '#a67b4d', '#634323', '#cf9f68', 404);
    tex.paper = buildPaperPattern(320, 320);
    tex.lead = buildMetalPattern(256, 256, '#62666b', 505);
    tex.steel = buildMetalPattern(256, 256, '#393d42', 606);
    tex.brass = buildMetalPattern(256, 128, '#be9244', 707);
    tex.inkSlab = buildMetalPattern(256, 160, '#181a1d', 808);
  }
  initTextures();

  // ---- Geometry Helpers ----
  function roundRectPath(g, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  function fillTexturedRect(g, x, y, w, h, r, patternImg, alpha) {
    g.save();
    roundRectPath(g, x, y, w, h, r);
    g.clip();
    g.globalAlpha = alpha === undefined ? 1 : alpha;
    const pat = g.createPattern(patternImg, 'repeat');
    g.fillStyle = pat;
    g.fillRect(x, y, w, h);
    g.restore();
  }

  // ---- Normalized Composing Table Layout ----
  // Returns pixel boxes for every compartment & object at current W×H
  function computeLayout() {
    const padX = Math.max(22, Math.round(W * 0.026));
    const padY = Math.max(22, Math.round(H * 0.032));
    const frameW = W - padX * 2;
    const frameH = H - padY * 2;
    const innerPad = Math.max(14, Math.round(Math.min(W, H) * 0.02));
    const divider = Math.max(10, Math.round(Math.min(W, H) * 0.015));

    const ix = padX + innerPad;
    const iy = padY + innerPad;
    const iw = frameW - innerPad * 2;
    const ih = frameH - innerPad * 2;

    // 3-column California job-case layout:
    // Left column (19%): Tags sort box (top) / Categories furniture (mid) / Memos proof slips (bottom)
    // Center column (50%): Galley Tray (top 68%) / Ink Slab & Brayer (bottom 32%)
    // Right column (31%): Brass Composing Stick (top 22%) / Proof Sheet (mid 52%) / Maker's Seal & Links rack
    const leftW = Math.round(iw * 0.205);
    const rightW = Math.round(iw * 0.305);
    const centerW = iw - leftW - rightW - divider * 2;

    const col1X = ix;
    const col2X = ix + leftW + divider;
    const col3X = col2X + centerW + divider;

    // Left compartments
    const tagsH = Math.round(ih * 0.31);
    const catsH = Math.round(ih * 0.31);
    const memosH = ih - tagsH - catsH - divider * 2;

    // Center compartments
    const galleyH = Math.round(ih * 0.675);
    const slabH = ih - galleyH - divider;

    // Right compartments
    const stickH = Math.round(ih * 0.215);
    const rightLowerH = ih - stickH - divider;
    const linksW = Math.round(rightW * 0.30);
    const proofW = rightW - linksW - divider;
    const proofH = Math.round(rightLowerH * 0.69);
    const sealH = rightLowerH - proofH - divider;

    return {
      frame: { x: padX, y: padY, w: frameW, h: frameH, border: innerPad },
      divider,
      tags: { x: col1X, y: iy, w: leftW, h: tagsH },
      categories: { x: col1X, y: iy + tagsH + divider, w: leftW, h: catsH },
      memos: { x: col1X, y: iy + tagsH + catsH + divider * 2, w: leftW, h: memosH },
      galley: { x: col2X, y: iy, w: centerW, h: galleyH },
      slab: { x: col2X, y: iy + galleyH + divider, w: centerW, h: slabH },
      stick: { x: col3X, y: iy, w: rightW, h: stickH },
      proof: { x: col3X, y: iy + stickH + divider, w: proofW, h: proofH },
      seal: { x: col3X, y: iy + stickH + divider + proofH + divider, w: proofW, h: sealH },
      links: { x: col3X + proofW + divider, y: iy + stickH + divider, w: linksW, h: rightLowerH }
    };
  }

  let layout = computeLayout();
  let blocks = [];
  let hoveredId = null;

  // Interactive Brayer Roller state
  const brayer = {
    x: 0.5, y: 0.84, // normalized within canvas when uninitialized
    targetX: 0.5, targetY: 0.84,
    dragging: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    rollAngle: 0,
    initialized: false,
    px: 0, py: 0, w: 180, h: 74
  };
  let inkTracks = []; // wet ink sheen swipes on the galley tray
  let activeProofPost = null;

  // ---- Build Movable-Type Lead Blocks inside the Central Galley Tray ----
  function buildGalleyBlocks() {
    const posts = (pressData.posts && pressData.posts.length > 0)
      ? pressData.posts.slice(0, 12)
      : [
          { title: '你好，我是青禾，这是我的阳台', date: '2026-12-18', url: '/post/', length: 1200 },
          { title: '辞掉书店工作那天，我把工牌夹进了《小王子》', date: '2026-12-10', url: '/post/', length: 1650 },
          { title: '给妈妈的手机做了一个「大字版」菜谱页', date: '2026-11-28', url: '/post/', length: 980 },
          { title: '年糕把我的键盘当成了床', date: '2026-11-15', url: '/post/', length: 760 },
          { title: '阳台番茄熟了，第一颗留给谁', date: '2026-10-26', url: '/post/', length: 1340 },
          { title: '在成都骑车去买花：一条慢下来的路线', date: '2026-10-09', url: '/post/', length: 1520 },
          { title: '雨天午后的慢读练习', date: '2026-09-21', url: '/post/', length: 890 },
          { title: '书桌与器物：米黄方格本和钢笔', date: '2026-09-02', url: '/post/', length: 1120 },
          { title: '把阅读节奏从算法手里拿回来', date: '2026-08-14', url: '/post/', length: 1480 },
          { title: '深夜馄饨摊与冬天的第一场小雨', date: '2026-07-28', url: '/post/', length: 940 }
        ];

    const gBox = layout.galley;
    const insetX = Math.max(16, Math.round(gBox.w * 0.038));
    const insetY = Math.max(20, Math.round(gBox.h * 0.055));
    const trayX = gBox.x + insetX;
    const trayY = gBox.y + insetY;
    const trayW = gBox.w - insetX * 2;
    const trayH = gBox.h - insetY * 2 - 22; // leave lip at bottom for brass galley tag

    const oldMap = {};
    blocks.forEach((b) => { oldMap[b.id] = b; });

    blocks = [];
    const colsGap = Math.max(7, Math.round(trayW * 0.015));
    const rowsGap = Math.max(10, Math.round(trayH * 0.025));

    // Distribute blocks across 4 crisp letterpress galley rows
    const rowCount = Math.min(4, Math.max(2, Math.ceil(posts.length / 3)));
    const rowH = (trayH - rowsGap * (rowCount - 1)) / rowCount;

    let idx = 0;
    for (let r = 0; r < rowCount; r++) {
      const remaining = posts.length - idx;
      const rowsLeft = rowCount - r;
      const countInRow = Math.ceil(remaining / rowsLeft);
      const rowSlice = posts.slice(idx, idx + countInRow);
      idx += countInRow;

      // Weight widths gently by essay length
      const weights = rowSlice.map((p) => {
        const len = Number(p.length || (p.title ? p.title.length * 70 : 900));
        return Math.max(0.75, Math.min(1.48, len / 1050));
      });
      const weightSum = weights.reduce((a, b) => a + b, 0);
      const availW = trayW - colsGap * (rowSlice.length - 1);

      let cursorX = trayX;
      rowSlice.forEach((p, c) => {
        const bw = (weights[c] / weightSum) * availW;
        const heightScale = 0.88 + Math.min(0.12, Math.max(0, (weights[c] - 0.75) * 0.16));
        const bh = rowH * heightScale;
        const by = trayY + r * (rowH + rowsGap) + (rowH - bh) * 0.5;
        const id = 'post-' + (r * 10 + c);
        const prev = oldMap[id];
        const inkInit = initialInked ? (r === 0 || (r === 1 && c === 0) ? 0.92 : 0.35) : (r === 0 && c === 0 ? 0.24 : 0.08);
        const glyph = extractLeadGlyph(p.title || '字');
        blocks.push({
          id,
          post: p,
          glyph,
          title: p.title || '无题',
          date: p.date || '',
          url: p.url || '/post/',
          x: cursorX,
          y: by,
          w: bw,
          h: bh,
          lift: prev ? prev.lift : 0,
          ink: prev ? prev.ink : inkInit,
          seed: hashStr((p.title || '') + id),
          row: r,
          col: c
        });
        cursorX += bw + colsGap;
      });
    }

    if (initialInked && blocks.length > 0) {
      activeProofPost = blocks[0];
    }
  }

  function extractLeadGlyph(title) {
    const clean = (title || '').replace(/[《》「」『』【】，。！？、：；·\s#—\-0-9a-zA-Z]/g, '');
    return clean.length > 0 ? clean[0] : '知';
  }

  // ---- Compartment Bevel & Shadow Primitive ----
  function drawWalnutCompartment(box, depthAlpha) {
    const r = 4;
    // Recessed cavity floor (dark aged walnut)
    fillTexturedRect(ctx, box.x, box.y, box.w, box.h, r, tex.walnutWell, 1);

    // Inner ambient occlusion shadow cast by top/left walnut divider walls
    ctx.save();
    roundRectPath(ctx, box.x, box.y, box.w, box.h, r);
    ctx.clip();

    const aoTop = ctx.createLinearGradient(box.x, box.y, box.x, box.y + 22);
    aoTop.addColorStop(0, `rgba(6,3,1,${depthAlpha || 0.72})`);
    aoTop.addColorStop(1, 'rgba(6,3,1,0)');
    ctx.fillStyle = aoTop;
    ctx.fillRect(box.x, box.y, box.w, 22);

    const aoLeft = ctx.createLinearGradient(box.x, box.y, box.x + 18, box.y);
    aoLeft.addColorStop(0, `rgba(6,3,1,${(depthAlpha || 0.72) * 0.85})`);
    aoLeft.addColorStop(1, 'rgba(6,3,1,0)');
    ctx.fillStyle = aoLeft;
    ctx.fillRect(box.x, box.y, 18, box.h);

    // Soft warm bounce light on bottom/right inner walls
    const rimBot = ctx.createLinearGradient(box.x, box.y + box.h - 10, box.x, box.y + box.h);
    rimBot.addColorStop(0, 'rgba(255,205,150,0)');
    rimBot.addColorStop(1, 'rgba(255,205,150,0.09)');
    ctx.fillStyle = rimBot;
    ctx.fillRect(box.x, box.y + box.h - 10, box.w, 10);

    const rimRight = ctx.createLinearGradient(box.x + box.w - 8, box.y, box.x + box.w, box.y);
    rimRight.addColorStop(0, 'rgba(255,205,150,0)');
    rimRight.addColorStop(1, 'rgba(255,205,150,0.07)');
    ctx.fillStyle = rimRight;
    ctx.fillRect(box.x + box.w - 8, box.y, 8, box.h);
    ctx.restore();

    // Crisp beveled rim stroke
    ctx.save();
    roundRectPath(ctx, box.x, box.y, box.w, box.h, r);
    ctx.strokeStyle = 'rgba(0,0,0,0.58)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    roundRectPath(ctx, box.x - 1, box.y - 1, box.w + 2, box.h + 2, r + 1);
    ctx.strokeStyle = 'rgba(180,130,84,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawBrassScrew(cx, cy, r, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#f2d896');
    grad.addColorStop(0.55, '#b6893b');
    grad.addColorStop(1, '#5a3f12');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.rotate(angle || 0.6);
    ctx.strokeStyle = 'rgba(32,20,8,0.85)';
    ctx.lineWidth = Math.max(1.2, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, 0);
    ctx.lineTo(r * 0.72, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,184,0.4)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.2);
    ctx.lineTo(r * 0.72, -r * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBrassCornerBrackets(f) {
    const arm = 36;
    const thick = 11;
    const corners = [
      { x: f.x, y: f.y, sx: 1, sy: 1 },
      { x: f.x + f.w, y: f.y, sx: -1, sy: 1 },
      { x: f.x, y: f.y + f.h, sx: 1, sy: -1 },
      { x: f.x + f.w, y: f.y + f.h, sx: -1, sy: -1 }
    ];
    corners.forEach((c, i) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.sx, c.sy);

      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetX = 1.5;
      ctx.shadowOffsetY = 2;

      const grad = ctx.createLinearGradient(0, 0, arm, arm);
      grad.addColorStop(0, '#e5c67e');
      grad.addColorStop(0.5, '#b6893b');
      grad.addColorStop(1, '#71511c');
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(arm, 0);
      ctx.lineTo(arm, thick);
      ctx.lineTo(thick, thick);
      ctx.lineTo(thick, arm);
      ctx.lineTo(0, arm);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,242,204,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      drawBrassScrew(arm - 8, thick / 2, 3.2, 0.4 + i * 0.7);
      drawBrassScrew(thick / 2, arm - 8, 3.2, 1.1 + i * 0.4);
      ctx.restore();
    });
  }

  // ---- Draw Outer Dark Walnut Job Case ----
  function drawJobCaseFrame() {
    // Tabletop dark surround
    ctx.fillStyle = theme === 'dark' ? '#0d0907' : '#1b120c';
    ctx.fillRect(0, 0, W, H);

    // Subtle tabletop ambient halo
    const tableGrad = ctx.createRadialGradient(W * 0.44, H * 0.42, W * 0.1, W * 0.5, H * 0.5, W * 0.85);
    if (theme === 'dark') {
      tableGrad.addColorStop(0, '#2a1d14');
      tableGrad.addColorStop(1, '#090604');
    } else {
      tableGrad.addColorStop(0, '#463020');
      tableGrad.addColorStop(1, '#140c08');
    }
    ctx.fillStyle = tableGrad;
    ctx.fillRect(0, 0, W, H);

    const f = layout.frame;
    // Outer frame heavy drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.78)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 12;
    fillTexturedRect(ctx, f.x, f.y, f.w, f.h, 6, tex.walnutMain, 1);
    ctx.restore();

    // Frame miter bevel top-left warm highlight & bottom-right shadow
    ctx.save();
    roundRectPath(ctx, f.x + 0.5, f.y + 0.5, f.w - 1, f.h - 1, 6);
    const bevelGrad = ctx.createLinearGradient(f.x, f.y, f.x + f.w, f.y + f.h);
    bevelGrad.addColorStop(0, 'rgba(220,175,120,0.34)');
    bevelGrad.addColorStop(0.5, 'rgba(120,82,48,0.08)');
    bevelGrad.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.strokeStyle = bevelGrad;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Draw all recessed wooden compartments
    drawWalnutCompartment(layout.tags, 0.72);
    drawWalnutCompartment(layout.categories, 0.70);
    drawWalnutCompartment(layout.memos, 0.68);
    drawWalnutCompartment(layout.galley, 0.80);
    drawWalnutCompartment(layout.slab, 0.72);
    drawWalnutCompartment(layout.stick, 0.68);
    drawWalnutCompartment(layout.proof, 0.64);
    drawWalnutCompartment(layout.seal, 0.70);
    drawWalnutCompartment(layout.links, 0.70);

    // Subtle brass corner brackets on the outer walnut case
    drawBrassCornerBrackets(f);
  }

  // ---- Draw Central Galley Tray & Movable-Type Lead Blocks ----
  function drawGalleyTray() {
    const g = layout.galley;
    const lip = 8;
    const tx = g.x + lip;
    const ty = g.y + lip;
    const tw = g.w - lip * 2;
    const th = g.h - lip * 2;

    // Heavy brushed steel/zinc galley bed
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 3;
    fillTexturedRect(ctx, tx, ty, tw, th, 3, tex.steel, 1);
    ctx.restore();

    // Subtle oily steel sheen across the galley bed
    const sheen = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    sheen.addColorStop(0, 'rgba(210,220,235,0.12)');
    sheen.addColorStop(0.5, 'rgba(20,22,26,0.08)');
    sheen.addColorStop(1, 'rgba(10,10,14,0.28)');
    ctx.fillStyle = sheen;
    ctx.fillRect(tx, ty, tw, th);

    // Raised zinc galley rails (left, top, right)
    const rail = 5;
    ctx.fillStyle = '#8b9097';
    ctx.fillRect(tx, ty, tw, rail);
    ctx.fillRect(tx, ty, rail, th);
    ctx.fillStyle = '#4f545b';
    ctx.fillRect(tx + tw - rail, ty, rail, th);
    ctx.fillRect(tx, ty + th - rail, tw, rail);

    // Subtle horizontal lead reglet divider lines inside tray
    const rows = [0, 1, 2, 3];
    rows.forEach((r) => {
      const sample = blocks.find((b) => b.row === r);
      if (sample) {
        ctx.fillStyle = 'rgba(155,120,62,0.28)';
        ctx.fillRect(tx + rail + 4, sample.y + sample.h + 4, tw - rail * 2 - 8, 2);
      }
    });

    // Subtle wet ink tracks left by dragging the brayer across the tray
    if (inkTracks.length > 0) {
      ctx.save();
      roundRectPath(ctx, tx + rail, ty + rail, tw - rail * 2, th - rail * 2, 2);
      ctx.clip();
      inkTracks.forEach((t) => {
        ctx.fillStyle = `rgba(10,11,13,${t.a})`;
        ctx.fillRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
      });
      ctx.restore();
    }

    // Draw brass lockup quoins along the bottom inside rim
    for (let i = 0; i < 2; i++) {
      const qx = tx + tw * (0.28 + i * 0.44) - 24;
      const qy = ty + th - 19;
      fillTexturedRect(ctx, qx, qy, 48, 12, 2, tex.brass, 1);
      ctx.strokeStyle = 'rgba(40,26,8,0.6)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(qx, qy, 48, 12);
      ctx.fillStyle = 'rgba(30,18,6,0.75)';
      ctx.beginPath();
      ctx.arc(qx + 12, qy + 6, 2.2, 0, Math.PI * 2);
      ctx.arc(qx + 36, qy + 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Engraved brass galley tag at bottom lip -> /post/
    const tagW = 92;
    const tagH = 18;
    const tagX = tx + tw / 2 - tagW / 2;
    const tagY = ty + th - tagH - 3;
    const tagHovered = hoveredId === 'nav-blog';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = tagHovered ? 9 : 4;
    ctx.shadowOffsetY = tagHovered ? 3 : 1;
    fillTexturedRect(ctx, tagX, tagY, tagW, tagH, 2, tex.brass, 1);
    ctx.restore();
    ctx.strokeStyle = tagHovered ? 'rgba(255,244,200,0.85)' : 'rgba(60,40,12,0.75)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tagX, tagY, tagW, tagH);
    ctx.fillStyle = '#241709';
    ctx.font = '600 10px "Noto Serif CJK SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('校样总目 · 目', tagX + tagW / 2, tagY + tagH / 2 + 0.5);

    // Draw every movable-type lead block (sorted so hovered lifts above neighbors)
    const ordered = blocks.slice().sort((a, b) => a.lift - b.lift);
    ordered.forEach(drawLeadBlock);
  }

  function drawLeadBlock(b) {
    const liftPx = b.lift * 5.5;
    const x = b.x - liftPx * 0.35;
    const y = b.y - liftPx;
    const w = b.w;
    const h = b.h;
    const bevel = 4.5;

    ctx.save();

    // Multi-layer directional cast shadow (ambient + key shadow from top-left lamp)
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 7 + liftPx * 2.2;
    ctx.shadowOffsetX = 3 + liftPx * 0.7;
    ctx.shadowOffsetY = 4 + liftPx * 1.1;
    fillTexturedRect(ctx, x, y, w, h, 3, tex.lead, 1);
    ctx.restore();

    // Dark side wall thickness (bottom & right extruded lead body)
    ctx.fillStyle = '#33363b';
    ctx.beginPath();
    ctx.moveTo(x + w - 2, y + 2);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - bevel, y + h - bevel);
    ctx.lineTo(x + w - bevel, y + bevel);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#26292e';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h - 2);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - bevel, y + h - bevel);
    ctx.lineTo(x + bevel, y + h - bevel);
    ctx.closePath();
    ctx.fill();

    // Chamfered top shoulder face
    const fx = x + bevel;
    const fy = y + bevel;
    const fw = w - bevel * 2;
    const fh = h - bevel * 2;

    const topGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    if (b.ink > 0.35) {
      // Wet oily black letterpress ink sheen across lead shoulder
      topGrad.addColorStop(0, `rgba(128,134,144,${1 - b.ink * 0.45})`);
      topGrad.addColorStop(0.5, `rgba(52,55,62,${0.85})`);
      topGrad.addColorStop(1, `rgba(18,19,22,${0.95})`);
    } else {
      topGrad.addColorStop(0, b.lift > 0.2 ? '#b6bbc2' : '#969ca4');
      topGrad.addColorStop(0.45, '#686d75');
      topGrad.addColorStop(1, '#44484f');
    }
    ctx.fillStyle = topGrad;
    roundRectPath(ctx, fx, fy, fw, fh, 2);
    ctx.fill();

    // Top-left specular metallic highlight rim
    ctx.strokeStyle = b.lift > 0.15 ? 'rgba(255,244,218,0.68)' : 'rgba(235,240,248,0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx + fw, fy + 0.5);
    ctx.lineTo(fx + 0.5, fy + 0.5);
    ctx.lineTo(fx + 0.5, fy + fh);
    ctx.stroke();

    // Subtle letterpress nick groove on the lead block bottom face
    ctx.fillStyle = 'rgba(15,16,20,0.65)';
    ctx.fillRect(x + w * 0.2, y + h - 3, w * 0.22, 2);

    // Raised embossed reversed lead character (characteristic movable-type silhouette!)
    ctx.save();
    const gSize = Math.min(fw * 0.52, fh * 0.62, 54);
    ctx.font = `700 ${Math.round(gSize)}px "Noto Serif CJK SC", "Songti SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Clip to inner face
    roundRectPath(ctx, fx + 2, fy + 2, fw - 4, fh - 4, 1.5);
    ctx.clip();

    const cx = fx + fw * 0.5;
    const cy = fy + fh * 0.44;

    // Mirror horizontally to feel like genuine reversed metal letterpress type!
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(-1, 1);

    // Cast embossed shadow beneath raised glyph
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.fillText(b.glyph, -1.2, 1.6);

    // Highlight bevel edge on raised glyph
    ctx.fillStyle = b.ink > 0.35 ? 'rgba(220,226,236,0.22)' : 'rgba(232,236,242,0.42)';
    ctx.fillText(b.glyph, 0.8, -0.9);

    // Inked or brushed lead face of the glyph
    ctx.fillStyle = b.ink > 0.35
      ? `rgba(12,13,16,${0.62 + b.ink * 0.36})`
      : (b.lift > 0.2 ? '#41454c' : '#2f3238');
    ctx.fillText(b.glyph, 0, 0);
    ctx.restore();

    // Subtle right-reading catalog number stamped on lead shoulder
    ctx.font = '600 9px "Noto Sans Mono CJK SC", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = b.ink > 0.45 ? 'rgba(238,228,208,0.68)' : 'rgba(235,238,244,0.44)';
    const num = String(b.row * 3 + b.col + 1).padStart(2, '0');
    ctx.fillText(num, fx + 5, fy + 10);

    // When inked by the brayer (or hovered gently), reveal subtle inked title slug
    const showSlug = Math.max(b.ink - 0.18, b.lift * 0.88);
    if (showSlug > 0.14) {
      ctx.globalAlpha = Math.min(1, showSlug);
      ctx.fillStyle = 'rgba(18,14,10,0.72)';
      ctx.fillRect(fx, fy + fh - 19, fw, 19);
      ctx.fillStyle = '#efe5d2';
      ctx.font = '500 10px "Noto Serif CJK SC", serif';
      ctx.textAlign = 'center';
      const maxChars = Math.max(4, Math.floor((fw - 10) / 10));
      const shortT = b.title.length > maxChars ? b.title.slice(0, maxChars - 1) + '…' : b.title;
      ctx.fillText(shortT, fx + fw / 2, fy + fh - 9.5);
    }

    // Wet specular glint if inked
    if (b.ink > 0.25) {
      const glint = ctx.createLinearGradient(fx, fy, fx + fw * 0.65, fy + fh * 0.55);
      glint.addColorStop(0, `rgba(255,250,240,${0.08 + b.ink * 0.14})`);
      glint.addColorStop(0.4, 'rgba(255,255,255,0)');
      glint.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glint;
      ctx.fillRect(fx, fy, fw, fh);
    }

    ctx.restore();
  }

  // ---- Draw Ink Slab & Interactive Cast-Iron Brayer Roller ----
  function drawInkSlab() {
    const s = layout.slab;
    const pad = 10;
    const ix = s.x + pad;
    const iy = s.y + pad;
    const iw = s.w - pad * 2;
    const ih = s.h - pad * 2;

    // Dark heavy steel/glass ink slab
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    fillTexturedRect(ctx, ix, iy, iw, ih, 4, tex.inkSlab, 1);
    ctx.restore();

    // Glossy rolled letterpress black ink pool on left half
    const poolGrad = ctx.createRadialGradient(ix + iw * 0.36, iy + ih * 0.5, 10, ix + iw * 0.36, iy + ih * 0.5, iw * 0.42);
    poolGrad.addColorStop(0, 'rgba(42,46,54,0.88)');
    poolGrad.addColorStop(0.55, 'rgba(14,15,18,0.92)');
    poolGrad.addColorStop(1, 'rgba(10,11,13,0.45)');
    ctx.fillStyle = poolGrad;
    roundRectPath(ctx, ix + 10, iy + 10, iw - 20, ih - 20, 6);
    ctx.fill();

    // Horizontal ink texture streak marks
    ctx.save();
    roundRectPath(ctx, ix + 10, iy + 10, iw - 20, ih - 20, 6);
    ctx.clip();
    for (let i = 0; i < 24; i++) {
      const sy = iy + 16 + (i / 24) * (ih - 32);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(ix + 18, sy);
      ctx.lineTo(ix + iw * 0.72, sy + Math.sin(i) * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Slab rim highlight
    ctx.strokeStyle = 'rgba(200,210,225,0.16)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, ix, iy, iw, ih, 4);
    ctx.stroke();

    // Resting wooden palette knife on right side of slab
    const kx = ix + iw - 54;
    const ky = iy + ih * 0.25;
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(0.28);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    fillTexturedRect(ctx, 0, 0, 12, 48, 4, tex.cherryWood, 1);
    ctx.fillStyle = '#b4b8bf';
    ctx.fillRect(2, 46, 8, 46);
    ctx.restore();
  }

  function updateBrayerPosition() {
    const s = layout.slab;
    if (!brayer.initialized) {
      brayer.x = (s.x + s.w * 0.44) / W;
      brayer.y = (s.y + s.h * 0.50) / H;
      brayer.targetX = brayer.x;
      brayer.targetY = brayer.y;
      brayer.initialized = true;
    }
    brayer.x += (brayer.targetX - brayer.x) * (brayer.dragging ? 0.55 : 0.16);
    brayer.y += (brayer.targetY - brayer.y) * (brayer.dragging ? 0.55 : 0.16);
    brayer.px = brayer.x * W;
    brayer.py = brayer.y * H;
    brayer.w = Math.max(128, Math.min(182, Math.round(s.w * 0.34)));
    brayer.h = Math.max(46, Math.round(brayer.w * 0.32));
  }

  function drawBrayerRoller() {
    updateBrayerPosition();
    const cx = brayer.px;
    const cy = brayer.py;
    const rw = brayer.w;
    const rh = brayer.h;
    const lift = brayer.dragging ? 8 : 0;

    ctx.save();
    ctx.translate(cx, cy - lift);

    // Wide cylindrical cast-iron & wet-black-ink rubber roller shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.82)';
    ctx.shadowBlur = brayer.dragging ? 24 : 13;
    ctx.shadowOffsetX = 4 + lift * 0.6;
    ctx.shadowOffsetY = 8 + lift * 0.9;
    roundRectPath(ctx, -rw / 2, -rh / 2, rw, rh, 12);
    ctx.fillStyle = '#0e0f11';
    ctx.fill();
    ctx.restore();

    // Rubber roller cylindrical shading gradient (rich oily black sheen)
    const rGrad = ctx.createLinearGradient(0, -rh / 2, 0, rh / 2);
    rGrad.addColorStop(0, '#0a0b0d');
    rGrad.addColorStop(0.24, '#3a3e46');
    rGrad.addColorStop(0.32, '#5a606c');
    rGrad.addColorStop(0.45, '#1d2025');
    rGrad.addColorStop(0.84, '#0c0d10');
    rGrad.addColorStop(1, '#262930');
    ctx.fillStyle = rGrad;
    roundRectPath(ctx, -rw / 2, -rh / 2, rw, rh, 10);
    ctx.fill();

    // Subtle rolling wet ink highlight ripple
    ctx.strokeStyle = 'rgba(230,235,245,0.16)';
    ctx.lineWidth = 1.5;
    const lineY = -rh * 0.19 + Math.sin(brayer.rollAngle) * 3;
    ctx.beginPath();
    ctx.moveTo(-rw / 2 + 12, lineY);
    ctx.lineTo(rw / 2 - 12, lineY);
    ctx.stroke();

    // Brass end axle caps
    [-rw / 2 - 5, rw / 2 - 1].forEach((ax) => {
      ctx.fillStyle = '#be9244';
      roundRectPath(ctx, ax, -7, 6, 14, 2);
      ctx.fill();
    });

    // Forged cast-iron yoke frame curving forward/downward into wooden handle
    ctx.save();
    ctx.strokeStyle = '#24272c';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.moveTo(-rw / 2 - 2, 0);
    ctx.lineTo(-rw / 2 - 2, rh * 0.52);
    ctx.quadraticCurveTo(0, rh * 0.78, rw / 2 + 2, rh * 0.52);
    ctx.lineTo(rw / 2 + 2, 0);
    ctx.stroke();

    // Metallic bevel highlight on iron yoke
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(200,208,218,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-rw / 2 - 3, 2);
    ctx.lineTo(-rw / 2 - 3, rh * 0.50);
    ctx.quadraticCurveTo(0, rh * 0.73, rw / 2 + 1, rh * 0.50);
    ctx.stroke();
    ctx.restore();

    // Brass ferrule collar joining yoke to turned walnut handle
    ctx.fillStyle = '#c89b4b';
    roundRectPath(ctx, -10, rh * 0.58, 20, 14, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(55,36,10,0.7)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Turned dark walnut ergonomic handle
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    const hGrad = ctx.createLinearGradient(-14, 0, 14, 0);
    hGrad.addColorStop(0, '#2a180d');
    hGrad.addColorStop(0.35, '#784f30');
    hGrad.addColorStop(0.65, '#4b2f1b');
    hGrad.addColorStop(1, '#1a0e07');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(-9, rh * 0.70);
    ctx.quadraticCurveTo(-17, rh * 1.15, -13, rh * 1.52);
    ctx.quadraticCurveTo(0, rh * 1.68, 13, rh * 1.52);
    ctx.quadraticCurveTo(17, rh * 1.15, 9, rh * 0.70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // ---- Draw Upper-Left Sorting Trays of Copper & Lead Punctuation Sorts (Tags) ----
  function drawTagsSortTray() {
    const box = layout.tags;
    const lift = hoveredId === 'nav-tags' ? 2.5 : 0;
    const cols = 4;
    const rows = 2;
    const pad = 9;
    const gap = 6;
    const cw = (box.w - pad * 2 - gap * (cols - 1)) / cols;
    const ch = (box.h - pad * 2 - gap * (rows - 1)) / rows;
    const glyphs = ['#', '§', '¶', '※', '—', '·', '「', '…'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = box.x + pad + c * (cw + gap);
        const cy = box.y + pad + r * (ch + gap);
        const idx = r * cols + c;
        const isCopper = (r + c) % 3 === 0;

        // Inner wood cubby shadow
        ctx.fillStyle = 'rgba(10,5,2,0.55)';
        roundRectPath(ctx, cx, cy, cw, ch, 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(155,112,68,0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Cluster of 2–3 tiny sorts resting inside the cell
        const sortW = Math.min(cw * 0.68, 28);
        const sortH = Math.min(ch * 0.68, 34);
        const sx = cx + (cw - sortW) / 2;
        const sy = cy + (ch - sortH) / 2 - lift;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 4 + lift;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2 + lift * 0.6;
        const sg = ctx.createLinearGradient(sx, sy, sx + sortW, sy + sortH);
        if (isCopper) {
          sg.addColorStop(0, '#d89566');
          sg.addColorStop(0.55, '#9d6038');
          sg.addColorStop(1, '#5d341c');
        } else {
          sg.addColorStop(0, '#a2a7af');
          sg.addColorStop(0.55, '#686d75');
          sg.addColorStop(1, '#3b3e44');
        }
        ctx.fillStyle = sg;
        roundRectPath(ctx, sx, sy, sortW, sortH, 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = isCopper ? '#2b1608' : '#1b1d20';
        ctx.font = `700 ${Math.round(Math.min(sortW, sortH) * 0.62)}px "Noto Serif CJK SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyphs[idx], sx + sortW / 2, sy + sortH / 2 + 1);
      }
    }
  }

  // ---- Draw Mid-Left Wooden Furniture Spacer Blocks (Categories) ----
  function drawCategoriesFurniture() {
    const box = layout.categories;
    const lift = hoveredId === 'nav-categories' ? 3 : 0;
    const pad = 12;
    const availW = box.w - pad * 2;
    const availH = box.h - pad * 2;
    const specs = [
      { label: '2 × 6', h: availH * 0.23, tex: tex.cherryWood },
      { label: '3 × 8', h: availH * 0.28, tex: tex.mapleWood },
      { label: '4 × 10', h: availH * 0.34, tex: tex.cherryWood }
    ];
    let cy = box.y + pad + 4;
    specs.forEach((sp, i) => {
      const bx = box.x + pad + i * 6;
      const bw = availW - i * 10;
      const by = cy - lift * (0.4 + i * 0.3);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.68)';
      ctx.shadowBlur = 7 + lift;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 3 + lift;
      fillTexturedRect(ctx, bx, by, bw, sp.h, 2, sp.tex, 1);
      ctx.restore();

      // End-grain chamfer highlight
      ctx.strokeStyle = 'rgba(255,224,180,0.34)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 1, by + 1, bw - 2, sp.h - 2);

      // Stamped pica/em dimensions
      ctx.fillStyle = 'rgba(32,18,8,0.78)';
      ctx.font = '700 11px "Noto Sans Mono CJK SC", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.label, bx + bw / 2, by + sp.h / 2);

      cy += sp.h + 10;
    });
  }

  // ---- Draw Bottom-Left Pile of Ink-Stamped Proof Slips (Memos) ----
  function drawMemosSlips() {
    const box = layout.memos;
    const lift = hoveredId === 'nav-memos' ? 4 : 0;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const sw = Math.min(box.w * 0.78, 175);
    const sh = Math.min(box.h * 0.76, 175);

    const slips = [
      { rot: -0.14, dx: -7, dy: 5 },
      { rot: 0.09, dx: 6, dy: 2 },
      { rot: -0.04, dx: 0, dy: -lift }
    ];
    slips.forEach((sl, i) => {
      ctx.save();
      ctx.translate(cx + sl.dx, cy + sl.dy);
      ctx.rotate(sl.rot);
      ctx.shadowColor = 'rgba(0,0,0,0.62)';
      ctx.shadowBlur = i === 2 ? 10 + lift : 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 4 + (i === 2 ? lift : 0);
      fillTexturedRect(ctx, -sw / 2, -sh / 2, sw, sh, 2, tex.paper, 1);
      ctx.restore();

      if (i === 2) {
        ctx.save();
        ctx.translate(cx + sl.dx, cy + sl.dy);
        ctx.rotate(sl.rot);
        // Subtle ruled ink lines
        ctx.strokeStyle = 'rgba(60,46,34,0.28)';
        ctx.lineWidth = 1;
        for (let line = 0; line < 4; line++) {
          const ly = -sh * 0.12 + line * 16;
          ctx.beginPath();
          ctx.moveTo(-sw * 0.36, ly);
          ctx.lineTo(sw * (line === 3 ? 0.12 : 0.36), ly);
          ctx.stroke();
        }
        // Vermilion circular chop stamp
        ctx.strokeStyle = 'rgba(166,46,36,0.78)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sw * 0.24, -sh * 0.26, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(166,46,36,0.82)';
        ctx.font = '700 9px "Noto Serif CJK SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('校', sw * 0.24, -sh * 0.26 + 0.5);

        // Brass paperweight clip at top center
        ctx.fillStyle = '#c49646';
        roundRectPath(ctx, -22, -sh / 2 - 5, 44, 12, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(55,36,10,0.65)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  // ---- Draw Upper-Right Brass Composing Stick with Year Lead Slugs (Archives) ----
  function drawBrassComposingStick() {
    const box = layout.stick;
    const lift = hoveredId === 'nav-archives' ? 3 : 0;
    const pad = 12;
    const sx = box.x + pad;
    const sy = box.y + pad + 10 - lift;
    const sw = box.w - pad * 2;
    const sh = Math.min(box.h - pad * 2 - 12, 92);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 10 + lift;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 5 + lift;
    fillTexturedRect(ctx, sx, sy, sw, sh, 3, tex.brass, 1);
    ctx.restore();

    // Recessed inner channel where lead year slugs sit
    const chX = sx + 8;
    const chY = sy + 10;
    const chW = sw - 38;
    const chH = sh - 20;
    ctx.fillStyle = '#2c251b';
    ctx.fillRect(chX, chY, chW, chH);

    // Year lead slugs inside composing stick
    const years = (pressData.years && pressData.years.length > 0 ? pressData.years : ['2026', '2025', '2024']).slice(0, 4);
    const gap = 5;
    const slugW = (chW - 10 - gap * (years.length - 1)) / years.length;
    years.forEach((yr, idx) => {
      const lx = chX + 5 + idx * (slugW + gap);
      const ly = chY + 5;
      const lh = chH - 10;
      fillTexturedRect(ctx, lx, ly, slugW, lh, 1.5, tex.lead, 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(lx, ly, slugW, lh);
      ctx.fillStyle = '#1f2226';
      ctx.font = '700 12px "Noto Sans Mono CJK SC", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(yr, lx + slugW / 2, ly + lh / 2 + 0.5);
    });

    // Brass adjustable knee clamp & knurled thumb screw
    drawBrassScrew(sx + sw - 15, sy + sh / 2, 8.5, 0.3);
    ctx.strokeStyle = 'rgba(255,238,195,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
  }

  // ---- Draw Right Vertical Rack of Neighboring Press Colophon Blocks (Links) ----
  function drawLinksRack() {
    const box = layout.links;
    const lift = hoveredId === 'nav-links' ? 2.5 : 0;
    const pad = 9;
    const count = 4;
    const gap = 10;
    const bh = (box.h - pad * 2 - gap * (count - 1)) / count;
    const bw = box.w - pad * 2;
    const marks = ['棠', '周', '满', '巷'];

    for (let i = 0; i < count; i++) {
      const bx = box.x + pad;
      const by = box.y + pad + i * (bh + gap) - lift * 0.6;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.68)';
      ctx.shadowBlur = 7 + lift;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 3 + lift;
      fillTexturedRect(ctx, bx, by, bw, bh, 3, i % 2 === 0 ? tex.cherryWood : tex.mapleWood, 1);
      ctx.restore();

      // Tiny recessed brass colophon pin plate
      const pw = Math.min(bw * 0.72, 44);
      const ph = Math.min(bh * 0.56, 44);
      const px = bx + (bw - pw) / 2;
      const py = by + (bh - ph) / 2;
      fillTexturedRect(ctx, px, py, pw, ph, 2, tex.lead, 0.9);
      ctx.strokeStyle = 'rgba(205,158,76,0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, pw, ph);

      ctx.fillStyle = '#1c1814';
      ctx.font = `700 ${Math.round(Math.min(pw, ph) * 0.54)}px "Noto Serif CJK SC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(marks[i], px + pw / 2, py + ph / 2 + 1);
    }
  }

  // ---- Draw Lower-Right Cast-Iron Maker's Seal & Vermilion Ink Pad (About) ----
  function drawMakersSeal() {
    const box = layout.seal;
    const lift = hoveredId === 'nav-about' ? 3 : 0;
    const cy = box.y + box.h / 2;

    // Tin vermilion cinnabar ink pad (left half)
    const padSize = Math.min(box.w * 0.42, box.h * 0.72, 82);
    const px = box.x + box.w * 0.28 - padSize / 2;
    const py = cy - padSize / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    fillTexturedRect(ctx, px, py, padSize, padSize, 8, tex.brass, 1);
    ctx.restore();

    const inset = 6;
    const redGrad = ctx.createRadialGradient(px + padSize * 0.42, py + padSize * 0.42, 4, px + padSize / 2, py + padSize / 2, padSize * 0.55);
    redGrad.addColorStop(0, '#c84234');
    redGrad.addColorStop(0.65, '#8e241b');
    redGrad.addColorStop(1, '#58130d');
    ctx.fillStyle = redGrad;
    roundRectPath(ctx, px + inset, py + inset, padSize - inset * 2, padSize - inset * 2, 5);
    ctx.fill();

    // Heavy cast-iron & wood-turned maker's seal (right half)
    const sx = box.x + box.w * 0.72;
    const sy = cy - lift;
    const sr = Math.min(box.w * 0.19, box.h * 0.34, 34);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.78)';
    ctx.shadowBlur = 10 + lift;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 5 + lift;
    const baseGrad = ctx.createRadialGradient(sx - sr * 0.25, sy - sr * 0.25, 2, sx, sy, sr);
    baseGrad.addColorStop(0, '#5a5f66');
    baseGrad.addColorStop(0.65, '#2b2e33');
    baseGrad.addColorStop(1, '#15171a');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Brass collar ring & carved top knob
    ctx.strokeStyle = 'rgba(202,158,76,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#a83428';
    ctx.font = `700 ${Math.round(sr * 0.65)}px "Noto Serif CJK SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('知', sx, sy + 1);
  }

  // ---- Draw Open Heavy Cotton Letterpress Proof Sheet (Guestbook + Live Impression) ----
  function drawProofSheet() {
    const box = layout.proof;
    const lift = hoveredId === 'nav-guestbook' ? 3 : 0;
    const pad = 12;
    const px = box.x + pad;
    const py = box.y + pad - lift;
    const pw = box.w - pad * 2;
    const ph = box.h - pad * 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = 12 + lift;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 5 + lift;
    fillTexturedRect(ctx, px, py, pw, ph, 2, tex.paper, 1);
    ctx.restore();

    // Soft deckle border edge & registration crop marks
    ctx.strokeStyle = 'rgba(60,46,34,0.22)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(px + 10, py + 10, pw - 20, ph - 20);

    // Registration crosshair marks at corners
    const mark = 6;
    ctx.strokeStyle = 'rgba(120,40,32,0.45)';
    ctx.lineWidth = 0.8;
    [
      [px + 10, py + 10],
      [px + pw - 10, py + 10],
      [px + 10, py + ph - 10],
      [px + pw - 10, py + ph - 10]
    ].forEach(([mx, my]) => {
      ctx.beginPath();
      ctx.moveTo(mx - mark, my);
      ctx.lineTo(mx + mark, my);
      ctx.moveTo(mx, my - mark);
      ctx.lineTo(mx, my + mark);
      ctx.stroke();
    });

    // Subtle debossed proof impression content
    ctx.save();
    ctx.fillStyle = '#201914';
    ctx.font = '700 13px "Noto Serif CJK SC", serif';
    ctx.textAlign = 'center';
    const title = activeProofPost ? activeProofPost.title : (pressData.siteName || '知予札记');
    const shortT = title.length > 12 ? title.slice(0, 11) + '…' : title;
    ctx.fillText(shortT, px + pw / 2, py + 38);

    // Thin brass rule impression
    ctx.strokeStyle = 'rgba(32,25,20,0.42)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(px + 28, py + 54);
    ctx.lineTo(px + pw - 28, py + 54);
    ctx.stroke();

    // Debossed specimen prose lines
    ctx.fillStyle = 'rgba(32,25,20,0.62)';
    ctx.font = '400 10px "Noto Sans Mono CJK SC", monospace';
    const dateTxt = activeProofPost && activeProofPost.date ? activeProofPost.date : 'PROOF · 2026';
    ctx.fillText(dateTxt, px + pw / 2, py + 70);

    for (let i = 0; i < 6; i++) {
      const ly = py + 94 + i * 16;
      if (ly > py + ph - 48) break;
      ctx.fillStyle = 'rgba(42,32,24,0.16)';
      ctx.fillRect(px + 24, ly, (pw - 48) * (i === 5 ? 0.62 : 0.94), 2.5);
    }

    // Tiny vermilion "校" proofreader seal at bottom right of proof sheet
    ctx.strokeStyle = 'rgba(164,46,36,0.78)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px + pw - 42, py + ph - 42, 22, 22);
    ctx.fillStyle = 'rgba(164,46,36,0.82)';
    ctx.font = '700 12px "Noto Serif CJK SC", serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('印', px + pw - 31, py + ph - 30.5);
    ctx.restore();
  }

  // ---- Overhead Studio Lamp Lighting Vignette ----
  function drawStudioLighting() {
    ctx.save();
    if (theme === 'dark') {
      // Moody late-night typesetting room: focused warm brass desk-lamp pool
      const lamp = ctx.createRadialGradient(W * 0.48, H * 0.44, W * 0.08, W * 0.5, H * 0.5, W * 0.72);
      lamp.addColorStop(0, 'rgba(255,210,145,0.08)');
      lamp.addColorStop(0.55, 'rgba(10,6,4,0.22)');
      lamp.addColorStop(1, 'rgba(4,2,1,0.68)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);
    } else {
      // Warm daylight + overhead tungsten rim
      const lamp = ctx.createRadialGradient(W * 0.34, H * 0.24, W * 0.06, W * 0.5, H * 0.5, W * 0.88);
      lamp.addColorStop(0, 'rgba(255,244,218,0.12)');
      lamp.addColorStop(0.6, 'rgba(255,244,218,0)');
      lamp.addColorStop(1, 'rgba(12,7,3,0.34)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  // ---- Main Render Loop ----
  function render() {
    let animating = false;
    blocks.forEach((b) => {
      const targetLift = hoveredId === b.id ? 1 : 0;
      const diff = targetLift - b.lift;
      if (Math.abs(diff) > 0.01) {
        b.lift += diff * 0.22;
        animating = true;
      } else {
        b.lift = targetLift;
      }
    });

    if (Math.abs(brayer.targetX - brayer.x) > 0.001 || Math.abs(brayer.targetY - brayer.y) > 0.001) {
      animating = true;
    }

    drawJobCaseFrame();
    drawTagsSortTray();
    drawCategoriesFurniture();
    drawMemosSlips();
    drawBrassComposingStick();
    drawLinksRack();
    drawMakersSeal();
    drawProofSheet();
    drawGalleyTray();
    drawInkSlab();
    drawBrayerRoller();
    drawStudioLighting();

    if (animating) {
      rafId = requestAnimationFrame(render);
    } else {
      rafId = null;
    }
  }

  function requestRender() {
    if (!rafId) {
      rafId = requestAnimationFrame(render);
    }
  }

  // ---- Transparent Accessible Hotspots synced to exact Canvas boxes ----
  function syncHotspots() {
    if (!hotspotLayer) return;
    hotspotLayer.innerHTML = '';

    function addLink(id, box, href, label) {
      const a = document.createElement('a');
      a.className = 'press-hotspot';
      a.href = href;
      a.setAttribute('aria-label', label);
      a.title = label;
      a.style.left = Math.round(box.x) + 'px';
      a.style.top = Math.round(box.y) + 'px';
      a.style.width = Math.round(box.w) + 'px';
      a.style.height = Math.round(box.h) + 'px';
      a.dataset.id = id;
      a.addEventListener('mouseenter', () => {
        hoveredId = id;
        const p = blocks.find((b) => b.id === id);
        if (p) activeProofPost = p;
        requestRender();
      });
      a.addEventListener('mouseleave', () => {
        if (hoveredId === id) hoveredId = null;
        requestRender();
      });
      a.addEventListener('focus', () => {
        hoveredId = id;
        const p = blocks.find((b) => b.id === id);
        if (p) activeProofPost = p;
        requestRender();
      });
      a.addEventListener('blur', () => {
        if (hoveredId === id) hoveredId = null;
        requestRender();
      });
      hotspotLayer.appendChild(a);
    }

    blocks.forEach((b) => {
      addLink(b.id, b, b.url, b.title);
    });

    const g = layout.galley;
    const tagW = 92;
    const tagH = 18;
    addLink('nav-blog', { x: g.x + g.w / 2 - tagW / 2, y: g.y + g.h - 29, w: tagW, h: tagH }, pressData.urls.blog, '校样总目（文章）');
    addLink('nav-archives', layout.stick, pressData.urls.archives, '黄铜排版尺（归档）');
    addLink('nav-memos', layout.memos, pressData.urls.memos, '盖章便笺（随记）');
    addLink('nav-tags', layout.tags, pressData.urls.tags, '标点字盒（标签）');
    addLink('nav-categories', layout.categories, pressData.urls.categories, '木质空铅（分类）');
    addLink('nav-links', layout.links, pressData.urls.links, '邻坊印记（友链）');
    addLink('nav-about', layout.seal, pressData.urls.about, '私印印泥（关于）');
    addLink('nav-guestbook', layout.proof, pressData.urls.guestbook, '棉纸校样（留言板）');
  }

  // ---- Interactive Brayer Dragging across the Galley Tray ----
  function hitBrayer(px, py) {
    return (
      px >= brayer.px - brayer.w / 2 - 14 &&
      px <= brayer.px + brayer.w / 2 + 14 &&
      py >= brayer.py - brayer.h / 2 - 14 &&
      py <= brayer.py + brayer.h * 1.55
    );
  }

  function applyBrayerInk(px, py) {
    const g = layout.galley;
    if (px > g.x && px < g.x + g.w && py > g.y && py < g.y + g.h) {
      inkTracks.push({ x: px, y: py, w: brayer.w * 0.76, h: 14, a: 0.055 });
      if (inkTracks.length > 56) inkTracks.shift();

      blocks.forEach((b) => {
        const overlapX = Math.max(0, Math.min(px + brayer.w / 2, b.x + b.w) - Math.max(px - brayer.w / 2, b.x));
        const overlapY = Math.max(0, Math.min(py + brayer.h / 2, b.y + b.h) - Math.max(py - brayer.h / 2, b.y));
        if (overlapX > 12 && overlapY > 6) {
          b.ink = Math.min(1, b.ink + 0.28);
          activeProofPost = b;
        }
      });
    }
  }

  window.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (hitBrayer(px, py)) {
      brayer.dragging = true;
      brayer.dragOffsetX = brayer.px - px;
      brayer.dragOffsetY = brayer.py - py;
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
      requestRender();
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!brayer.dragging) return;
    const rect = canvas.getBoundingClientRect();
    const px = Math.max(80, Math.min(W - 80, e.clientX - rect.left + brayer.dragOffsetX));
    const py = Math.max(60, Math.min(H - 60, e.clientY - rect.top + brayer.dragOffsetY));
    brayer.rollAngle += (py - brayer.py) * 0.14;
    brayer.targetX = px / W;
    brayer.targetY = py / H;
    applyBrayerInk(px, py);
    requestRender();
  });

  window.addEventListener('pointerup', () => {
    if (brayer.dragging) {
      brayer.dragging = false;
      canvas.style.cursor = 'default';
      requestRender();
    }
  });

  // ---- Resize & Theme Sync ----
  function resize() {
    W = window.innerWidth || 1200;
    H = window.innerHeight || 800;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    layout = computeLayout();
    buildGalleyBlocks();
    syncHotspots();
    requestRender();
  }

  const mo = new MutationObserver(() => {
    theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    requestRender();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('resize', resize);
  resize();

  // ---- Spacebar Hold -> Blueprint Overlay ----
  const blueprintDialog = document.getElementById('typeset-blueprint');
  if (blueprintDialog) {
    let spaceHeld = false;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) {
        e.preventDefault();
        spaceHeld = true;
        if (!blueprintDialog.open) blueprintDialog.showModal();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' && spaceHeld) {
        spaceHeld = false;
        if (blueprintDialog.open) blueprintDialog.close();
      }
    });
  }
})();
