/* ============================================================================
   Herbarium — 100vw × 100vh Overhead Pressed-Botanical Table Canvas 2D Engine
   Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
   Renders fibrous cotton rag paper, diagonal skylight shadow, glassine veils,
   linen mounting tape, watercolor botanical specimens, and archive fixtures.
   ============================================================================ */
(function (global) {
  'use strict';

  const HS = global.HerbariumSpecimens;

  const PALETTES = {
    light: {
      bgBase: '#f2ece1',
      bgEdge: '#e4dac9',
      paperSheet: '#fcf9f3',
      paperSheetEdge: '#ddd3c2',
      paperShadow: 'rgba(46, 38, 30, 0.16)',
      paperShadowDeep: 'rgba(42, 34, 26, 0.24)',
      fiberLight: 'rgba(255, 253, 248, 0.48)',
      fiberDark: 'rgba(130, 114, 94, 0.14)',
      foxing: 'rgba(138, 108, 76, 0.14)',
      ink: '#2c2824',
      inkSoft: '#5f574f',
      inkMuted: '#8c8378',
      accent: '#7a6652',
      vein: '#4b3f33',
      veinLink: 'rgba(122, 102, 82, 0.42)',
      stem: '#5c4b3c',
      bark: '#4e3c2f',
      blotch: '#85603e',
      specimenShadow: 'rgba(52, 42, 32, 0.12)',
      ginkgoBase: '#d6ba78',
      ginkgoMid: '#b99f61',
      ginkgoEdge: '#8b7346',
      sageLight: '#97a386',
      sageMid: '#748165',
      sageDark: '#525f46',
      oliveEdge: '#474f3b',
      eucLight: '#a6b1a0',
      mapleBase: '#c67d5b',
      mapleMid: '#a15b40',
      mapleEdge: '#6e3f2d',
      blossomCore: '#f2e8da',
      blossomPetal: '#e7d7c5',
      blossomEdge: '#b79782',
      tape: 'rgba(232, 222, 200, 0.78)',
      tapeBorder: 'rgba(168, 152, 128, 0.36)',
      tapeFiber: 'rgba(138, 122, 98, 0.14)',
      tapeShadow: 'rgba(56, 46, 36, 0.12)',
      glassine: 'rgba(255, 253, 248, 0.40)',
      glassineSheen: 'rgba(255, 255, 255, 0.34)',
      glassineSheenSoft: 'rgba(255, 253, 246, 0.18)',
      glassineEdge: 'rgba(186, 174, 156, 0.42)',
      woodBase: '#7c624b',
      woodDark: '#5c4736',
      woodGrain: 'rgba(42, 30, 20, 0.18)',
      brass: '#b39458',
      brassDark: '#7a6134',
      brassHighlight: '#e8d7ad',
      waxBase: '#91493b',
      waxRim: '#713529',
      waxHighlight: 'rgba(238, 194, 176, 0.34)',
      packetBase: '#e3d5be',
      packetFold: '#d3c3a9',
      twine: '#9e8669',
      windowLight: 'rgba(255, 247, 228, 0.28)',
      windowShade: 'rgba(72, 58, 44, 0.135)',
      stampPaper: '#f7f2e8',
      ledgerRule: 'rgba(122, 102, 82, 0.22)'
    },
    dark: {
      bgBase: '#191714',
      bgEdge: '#110f0d',
      paperSheet: '#24201c',
      paperSheetEdge: '#3e3730',
      paperShadow: 'rgba(0, 0, 0, 0.42)',
      paperShadowDeep: 'rgba(0, 0, 0, 0.62)',
      fiberLight: 'rgba(220, 206, 188, 0.06)',
      fiberDark: 'rgba(0, 0, 0, 0.18)',
      foxing: 'rgba(164, 134, 98, 0.08)',
      ink: '#eae3da',
      inkSoft: '#bdb3a7',
      inkMuted: '#8e857a',
      accent: '#c4aa8f',
      vein: '#d2bfa6',
      veinLink: 'rgba(196, 170, 143, 0.48)',
      stem: '#9e8870',
      bark: '#8b735c',
      blotch: '#6b4d32',
      specimenShadow: 'rgba(0, 0, 0, 0.36)',
      ginkgoBase: '#b89c62',
      ginkgoMid: '#947c4b',
      ginkgoEdge: '#665432',
      sageLight: '#889678',
      sageMid: '#68765b',
      sageDark: '#4a553f',
      oliveEdge: '#394230',
      eucLight: '#919e8b',
      mapleBase: '#b57254',
      mapleMid: '#8f5239',
      mapleEdge: '#5e3525',
      blossomCore: '#d9ccb9',
      blossomPetal: '#c2b29f',
      blossomEdge: '#8a6f5e',
      tape: 'rgba(196, 174, 144, 0.28)',
      tapeBorder: 'rgba(218, 198, 170, 0.24)',
      tapeFiber: 'rgba(240, 224, 198, 0.09)',
      tapeShadow: 'rgba(0, 0, 0, 0.28)',
      glassine: 'rgba(46, 42, 37, 0.42)',
      glassineSheen: 'rgba(240, 228, 210, 0.11)',
      glassineSheenSoft: 'rgba(220, 206, 188, 0.06)',
      glassineEdge: 'rgba(196, 176, 150, 0.22)',
      woodBase: '#544233',
      woodDark: '#3b2d22',
      woodGrain: 'rgba(0, 0, 0, 0.28)',
      brass: '#c4a46b',
      brassDark: '#7a6239',
      brassHighlight: '#eadab2',
      waxBase: '#a85a4a',
      waxRim: '#6c3429',
      waxHighlight: 'rgba(242, 198, 182, 0.26)',
      packetBase: '#332c25',
      packetFold: '#2a241e',
      twine: '#b69c7c',
      windowLight: 'rgba(216, 196, 162, 0.08)',
      windowShade: 'rgba(0, 0, 0, 0.24)',
      stampPaper: '#2b2621',
      ledgerRule: 'rgba(196, 170, 143, 0.18)'
    }
  };

  const SPECIMEN_KINDS = ['ginkgo', 'plum', 'willow', 'maple', 'fern', 'camellia'];

  /* Harmonious overhead table slots (normalized coordinates) */
  const SPECIMEN_SLOTS = [
    { nx: 0.305, ny: 0.295, rot: -0.042, kind: 'ginkgo', scale: 1.0 },
    { nx: 0.525, ny: 0.275, rot: 0.032, kind: 'plum', scale: 1.02 },
    { nx: 0.740, ny: 0.295, rot: -0.028, kind: 'willow', scale: 0.96 },
    { nx: 0.285, ny: 0.605, rot: 0.028, kind: 'maple', scale: 0.98 },
    { nx: 0.505, ny: 0.585, rot: -0.035, kind: 'fern', scale: 1.02 },
    { nx: 0.715, ny: 0.600, rot: 0.040, kind: 'camellia', scale: 0.96 }
  ];

  function HerbariumTable(canvas, data) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.data = data || { posts: [], siteName: '知予札记', curatorName: '陈知予 · Chloe', archiveYear: '2026', urls: {} };
    this.theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    this.hoverItem = null;
    this.hoverLift = {};
    this.hitZones = [];
    this.paperCache = null;
    this.paperCacheKey = '';
    this.rafId = null;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);

    this.tooltipEl = document.getElementById('herb-tooltip');
    this.bindEvents();
    this.resize();
    this.startLoop();
  }

  HerbariumTable.prototype.getPalette = function () {
    return PALETTES[this.theme] || PALETTES.light;
  };

  HerbariumTable.prototype.setTheme = function (theme) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this.paperCache = null;
    this.render();
  };

  HerbariumTable.prototype.setHover = function (id) {
    this.hoverItem = id;
    this.render();
  };

  HerbariumTable.prototype.resize = function () {
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(420, window.innerHeight);
    this.dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
    this.paperCache = null;
    this.buildLayout();
    this.render();
  };

  HerbariumTable.prototype.buildLayout = function () {
    const w = this.width;
    const h = this.height;
    const minDim = Math.min(w, h);
    const posts = (this.data.posts || []).slice(0, 6);
    const zones = [];

    /* Specimen folio sheets (= posts) */
    const folioW = Math.max(132, Math.min(208, w * 0.168));
    const folioH = Math.max(158, Math.min(242, h * 0.295));

    posts.forEach((post, i) => {
      const slot = SPECIMEN_SLOTS[i % SPECIMEN_SLOTS.length];
      const cx = slot.nx * w;
      const cy = slot.ny * h;
      const kind = SPECIMEN_KINDS[i % SPECIMEN_KINDS.length];
      zones.push({
        id: 'post-' + i,
        type: 'post',
        index: i,
        cx,
        cy,
        w: folioW,
        h: folioH,
        rot: slot.rot,
        kind,
        scale: slot.scale,
        post,
        url: post.url || '/post/',
        label: 'SPEC. ' + String(i + 1).padStart(3, '0') + ' · ' + (post.title || ''),
        sublabel: post.date || ''
      });
    });

    /* Top edge wooden cabinet drawer tabs -> categories */
    zones.push({
      id: 'categories',
      type: 'categories',
      cx: w * 0.56,
      cy: Math.max(20, h * 0.032),
      w: Math.min(460, w * 0.42),
      h: 44,
      url: (this.data.urls && this.data.urls.categories) || '/categories/',
      label: '木质标本抽屉 · 分类',
      sublabel: '木本 / 草本 / 蕨类 / 种子'
    });

    /* Upper left curator museum cotton label -> about */
    zones.push({
      id: 'about',
      type: 'about',
      cx: Math.max(96, w * 0.105),
      cy: Math.max(90, h * 0.135),
      w: Math.max(136, Math.min(182, w * 0.15)),
      h: Math.max(88, Math.min(118, h * 0.145)),
      rot: -0.025,
      url: (this.data.urls && this.data.urls.about) || '/about/',
      label: this.data.siteName || '知予札记',
      sublabel: '馆长签条 · 关于'
    });

    /* Mid-left row of pressed postal-stamp flower sheets -> links */
    zones.push({
      id: 'links',
      type: 'links',
      cx: Math.max(86, w * 0.095),
      cy: h * 0.455,
      w: Math.max(118, Math.min(156, w * 0.128)),
      h: Math.max(122, Math.min(168, h * 0.21)),
      rot: -0.03,
      url: (this.data.urls && this.data.urls.links) || '/links/',
      label: '压花邮票贴片 · 友链',
      sublabel: '标本交换名录'
    });

    /* Lower-left linen-tied seed packet -> memos */
    zones.push({
      id: 'memos',
      type: 'memos',
      cx: Math.max(88, w * 0.102),
      cy: h * 0.805,
      w: Math.max(124, Math.min(168, w * 0.136)),
      h: Math.max(128, Math.min(176, h * 0.215)),
      rot: 0.048,
      url: (this.data.urls && this.data.urls.memos) || '/memos/',
      label: '亚麻种子袋 · 碎念',
      sublabel: '日常零碎记录'
    });

    /* Bottom center-left open field-press ledger sheet -> guestbook */
    zones.push({
      id: 'guestbook',
      type: 'guestbook',
      cx: w * 0.42,
      cy: h * 0.875,
      w: Math.max(190, Math.min(276, w * 0.23)),
      h: Math.max(96, Math.min(126, h * 0.155)),
      rot: -0.018,
      url: (this.data.urls && this.data.urls.guestbook) || '/guestbook/',
      label: '野外采集登记簿 · 留言',
      sublabel: '留下日期与问候'
    });

    /* Mid-right brass magnifying glass over pressed fern card -> tags */
    zones.push({
      id: 'tags',
      type: 'tags',
      cx: Math.min(w - 86, w * 0.905),
      cy: h * 0.44,
      w: Math.max(120, Math.min(164, minDim * 0.21)),
      h: Math.max(168, Math.min(230, minDim * 0.29)),
      rot: 0.036,
      url: (this.data.urls && this.data.urls.tags) || '/tags/',
      label: '黄铜放大镜 · 标签脉络',
      sublabel: '检索共享标签'
    });

    /* Lower-right dried flower wax-embossed year seal -> archives */
    zones.push({
      id: 'archives',
      type: 'archives',
      cx: Math.min(w - 92, w * 0.885),
      cy: h * 0.825,
      w: Math.max(96, Math.min(130, minDim * 0.155)),
      h: Math.max(96, Math.min(130, minDim * 0.155)),
      rot: -0.06,
      url: (this.data.urls && this.data.urls.archives) || '/archives/',
      label: '干花火漆年印 · 归档',
      sublabel: (this.data.archiveYear || '2026') + ' 年档案总账'
    });

    this.hitZones = zones;
  };

  /* Build heavy unbleached cotton rag archival paper cache */
  HerbariumTable.prototype.ensurePaperCache = function () {
    const key = this.theme + ':' + this.width + 'x' + this.height + '@' + this.dpr;
    if (this.paperCache && this.paperCacheKey === key) return;

    const c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const ctx = c.getContext('2d');
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;
    const pal = this.getPalette();
    const rng = HS.createRng(42026);

    /* Base cotton rag gradient */
    const bg = ctx.createRadialGradient(w * 0.38, h * 0.3, Math.min(w, h) * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.82);
    bg.addColorStop(0, pal.bgBase);
    bg.addColorStop(1, pal.bgEdge);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Subtle cloudy pulp variation washes */
    for (let i = 0; i < 28; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const pr = 90 + rng() * 240;
      const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
      g.addColorStop(0, i % 2 === 0 ? pal.fiberLight : pal.fiberDark);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* Real fibrous cotton noise: thousands of curved microscopic fibers */
    ctx.lineCap = 'round';
    const fiberCount = Math.min(3400, Math.round((w * h) / 290));
    for (let i = 0; i < fiberCount; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 5 + rng() * 22;
      const ang = rng() * Math.PI * 2;
      const bend = (rng() - 0.5) * 8;
      const x2 = x + Math.cos(ang) * len;
      const y2 = y + Math.sin(ang) * len;
      const cx = (x + x2) / 2 - Math.sin(ang) * bend;
      const cy = (y + y2) / 2 + Math.cos(ang) * bend;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.strokeStyle = rng() > 0.45 ? pal.fiberDark : pal.fiberLight;
      ctx.lineWidth = 0.4 + rng() * 0.65;
      ctx.globalAlpha = 0.28 + rng() * 0.48;
      ctx.stroke();
    }

    /* Fine grain stipple & delicate foxing specks */
    const speckCount = Math.min(900, Math.round((w * h) / 1100));
    for (let i = 0; i < speckCount; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const isFox = rng() > 0.88;
      const r = isFox ? 0.9 + rng() * 2.1 : 0.4 + rng() * 0.7;
      ctx.fillStyle = isFox ? pal.foxing : pal.fiberDark;
      ctx.globalAlpha = isFox ? 0.25 + rng() * 0.35 : 0.14 + rng() * 0.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Faint embossed archival table border frame */
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = pal.paperSheetEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.globalAlpha = 0.14;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.globalAlpha = 1;

    this.paperCache = c;
    this.paperCacheKey = key;
  };

  /* Diagonal mullioned skylight window shadow over the table */
  HerbariumTable.prototype.drawWindowLight = function (ctx, w, h, pal) {
    ctx.save();
    ctx.translate(w * 0.48, h * 0.44);
    ctx.rotate(-0.48);

    /* Subtle ambient shadow bands */
    ctx.fillStyle = pal.windowShade;
    ctx.fillRect(-w * 1.1, -h * 1.1, w * 2.2, h * 0.42);
    ctx.fillRect(-w * 1.1, h * 0.56, w * 2.2, h * 0.8);

    /* Diagonal mullions */
    ctx.fillRect(-w * 0.04, -h * 1.1, w * 0.048, h * 2.2);
    ctx.fillRect(-w * 1.1, -h * 0.02, w * 2.2, h * 0.048);

    /* Soft sunlit window panes */
    ctx.fillStyle = pal.windowLight;
    const panes = [
      [-w * 0.68, -h * 0.62, w * 0.6, h * 0.56],
      [w * 0.045, -h * 0.62, w * 0.6, h * 0.56],
      [-w * 0.68, h * 0.055, w * 0.6, h * 0.48],
      [w * 0.045, h * 0.055, w * 0.6, h * 0.48]
    ];
    panes.forEach((p) => {
      ctx.fillRect(p[0], p[1], p[2], p[3]);
    });
    ctx.restore();
  };

  /* Draw wooden cabinet drawer tabs along top edge (-> /categories/) */
  HerbariumTable.prototype.drawCabinetTabs = function (ctx, zone, pal, lift) {
    const labels = ['木本', '草本', '蕨类', '种子'];
    const tabW = Math.max(76, Math.min(106, zone.w / 4 - 8));
    const tabH = 32;
    const gap = 8;
    const totalW = labels.length * tabW + (labels.length - 1) * gap;
    const startX = zone.cx - totalW / 2;

    ctx.save();
    labels.forEach((lbl, idx) => {
      const tx = startX + idx * (tabW + gap);
      const ty = -4 - lift * 2;
      ctx.save();
      ctx.shadowColor = pal.paperShadowDeep;
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const wg = ctx.createLinearGradient(tx, ty, tx, ty + tabH);
      wg.addColorStop(0, pal.woodBase);
      wg.addColorStop(1, pal.woodDark);
      ctx.fillStyle = wg;
      roundRect(ctx, tx, ty, tabW, tabH, 3);
      ctx.fill();
      ctx.restore();

      /* Subtle wood grain lines */
      ctx.save();
      ctx.strokeStyle = pal.woodGrain;
      ctx.lineWidth = 0.7;
      for (let gy = 5; gy < tabH - 2; gy += 4.5) {
        ctx.beginPath();
        ctx.moveTo(tx + 3, ty + gy);
        ctx.lineTo(tx + tabW - 3, ty + gy + (idx % 2 === 0 ? 1 : -1));
        ctx.stroke();
      }
      ctx.restore();

      /* Brass label plate */
      const px = tx + 11;
      const py = ty + 8;
      const pw = tabW - 22;
      const ph = 18;
      const bg = ctx.createLinearGradient(px, py, px, py + ph);
      bg.addColorStop(0, pal.brassHighlight);
      bg.addColorStop(0.55, pal.brass);
      bg.addColorStop(1, pal.brassDark);
      ctx.fillStyle = bg;
      ctx.fillRect(px, py, pw, ph);

      ctx.fillStyle = '#2a2016';
      ctx.font = '600 10.5px "Noto Serif CJK SC", "Songti SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, px + pw / 2, py + ph / 2 + 0.5);

      /* Two tiny brass rivets */
      ctx.fillStyle = pal.brassDark;
      ctx.beginPath();
      ctx.arc(tx + 6, ty + 17, 1.5, 0, Math.PI * 2);
      ctx.arc(tx + tabW - 6, ty + 17, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };

  /* Curator cotton label plate (upper left -> /about/) */
  HerbariumTable.prototype.drawCuratorPlate = function (ctx, zone, pal, lift) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 3);
    ctx.rotate(zone.rot);

    ctx.save();
    ctx.shadowColor = pal.paperShadow;
    ctx.shadowBlur = 14 + lift * 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = pal.paperSheet;
    ctx.fillRect(-zone.w / 2, -zone.h / 2, zone.w, zone.h);
    ctx.restore();

    ctx.strokeStyle = pal.inkMuted;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.strokeRect(-zone.w / 2 + 6, -zone.h / 2 + 6, zone.w - 12, zone.h - 12);
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-zone.w / 2 + 9, -zone.h / 2 + 9, zone.w - 18, zone.h - 18);
    ctx.globalAlpha = 1;

    ctx.fillStyle = pal.ink;
    ctx.font = '600 18px "Noto Serif CJK SC", "Songti SC", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.data.siteName || '知予札记', 0, -8);

    ctx.fillStyle = pal.inkMuted;
    ctx.font = 'italic 9.5px Georgia, serif';
    ctx.fillText('HERBARIUM · CHLOE', 0, 14);

    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-26, 26);
    ctx.lineTo(26, 26);
    ctx.stroke();

    ctx.fillStyle = pal.inkSoft;
    ctx.globalAlpha = 0.85;
    ctx.font = '9px Georgia, serif';
    ctx.fillText('EST. 2025', 0, 36);

    /* Tiny linen corner pin tape */
    HS.drawLinenTape(ctx, 0, -zone.h / 2, 42, 11, -0.05, pal);
    ctx.restore();
  };

  /* Pressed postal-stamp flower sheets (mid-left -> /links/) */
  HerbariumTable.prototype.drawStampSheet = function (ctx, zone, pal, lift) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 4);
    ctx.rotate(zone.rot);

    /* Backing strip */
    ctx.save();
    ctx.shadowColor = pal.paperShadow;
    ctx.shadowBlur = 12 + lift * 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = pal.paperSheet;
    ctx.fillRect(-zone.w / 2, -zone.h / 2, zone.w, zone.h);
    ctx.restore();

    const kinds = ['ginkgo', 'maple', 'camellia'];
    const rng = HS.createRng(9911);
    const step = (zone.h - 24) / 3;

    kinds.forEach((k, i) => {
      const sy = -zone.h / 2 + 12 + step * i + step / 2;
      const sw = zone.w - 28;
      const sh = step - 10;

      /* Perforated stamp rectangle */
      ctx.save();
      ctx.translate(0, sy);
      ctx.fillStyle = pal.stampPaper;
      ctx.strokeStyle = pal.paperSheetEdge;
      ctx.lineWidth = 1;
      ctx.setLineDash([2.5, 2.5]);
      ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
      ctx.setLineDash([]);

      /* Mini botanical specimen inside stamp */
      ctx.save();
      ctx.translate(-sw * 0.16, 0);
      HS.drawSpecimen(ctx, k, Math.min(sw, sh) * 0.44, pal, 500 + i * 37);
      ctx.restore();

      /* Faint postal cancellation ring */
      ctx.strokeStyle = pal.inkMuted;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(sw * 0.22, -sh * 0.06, Math.min(sw, sh) * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sw * 0.02, -sh * 0.12);
      ctx.lineTo(sw * 0.42, -sh * 0.12);
      ctx.moveTo(sw * 0.04, 0);
      ctx.lineTo(sw * 0.4, 0);
      ctx.stroke();
      ctx.restore();
    });

    void rng;
    HS.drawLinenTape(ctx, -zone.w * 0.34, -zone.h / 2, 34, 10, -0.35, pal);
    ctx.restore();
  };

  /* Small linen-tied seed packet (lower-left -> /memos/) */
  HerbariumTable.prototype.drawSeedPacket = function (ctx, zone, pal, lift) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 4);
    ctx.rotate(zone.rot);

    const w = zone.w;
    const h = zone.h;
    ctx.save();
    ctx.shadowColor = pal.paperShadowDeep;
    ctx.shadowBlur = 16 + lift * 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 7;
    ctx.fillStyle = pal.packetBase;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    /* Folded top envelope flap */
    ctx.fillStyle = pal.packetFold;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(0, -h * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.paperSheetEdge;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    /* Linen twine tie across center */
    ctx.strokeStyle = pal.twine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 2, h * 0.08);
    ctx.lineTo(w / 2 + 2, h * 0.08);
    ctx.stroke();

    /* Small twine bow loop */
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-10, h * 0.04, 10, 6, -0.45, 0, Math.PI * 2);
    ctx.ellipse(10, h * 0.04, 10, 6, 0.45, 0, Math.PI * 2);
    ctx.stroke();

    /* Delicate botanical ink mark */
    ctx.save();
    ctx.translate(0, h * 0.28);
    ctx.scale(0.32, 0.32);
    ctx.globalAlpha = 0.65;
    HS.drawSpecimen(ctx, 'willow', 64, pal, 707);
    ctx.restore();

    ctx.fillStyle = pal.inkMuted;
    ctx.font = 'italic 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SEMINA', 0, -h * 0.29);

    ctx.restore();
  };

  /* Open linen field-press ledger sheet (bottom center-left -> /guestbook/) */
  HerbariumTable.prototype.drawFieldLedger = function (ctx, zone, pal, lift) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 4);
    ctx.rotate(zone.rot);

    const w = zone.w;
    const h = zone.h;
    ctx.save();
    ctx.shadowColor = pal.paperShadowDeep;
    ctx.shadowBlur = 16 + lift * 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = pal.paperSheet;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    /* Faint ruled lines */
    ctx.strokeStyle = pal.ledgerRule;
    ctx.lineWidth = 0.7;
    for (let y = -h / 2 + 22; y < h / 2 - 10; y += 16) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 18, y);
      ctx.lineTo(w / 2 - 18, y);
      ctx.stroke();
    }

    /* Margin red/wax vertical rule */
    ctx.strokeStyle = pal.waxBase;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 34, -h / 2 + 10);
    ctx.lineTo(-w / 2 + 34, h / 2 - 10);
    ctx.stroke();
    ctx.globalAlpha = 1;

    /* Brass paper clip at top-left */
    ctx.save();
    ctx.translate(-w * 0.34, -h / 2 + 4);
    ctx.rotate(-0.18);
    ctx.strokeStyle = pal.brass;
    ctx.lineWidth = 2.4;
    roundRect(ctx, -7, -12, 14, 30, 7);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = pal.inkMuted;
    ctx.font = 'italic 9.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('FIELD PRESS REGISTRY', -w / 2 + 64, -h / 2 + 18);

    ctx.restore();
  };

  /* Brass magnifying glass resting over a pressed fern card (mid-right -> /tags/) */
  HerbariumTable.prototype.drawMagnifierCard = function (ctx, zone, pal, lift) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 4);
    ctx.rotate(zone.rot);

    const w = zone.w;
    const h = zone.h;

    /* Pressed fern specimen card */
    ctx.save();
    ctx.shadowColor = pal.paperShadow;
    ctx.shadowBlur = 14 + lift * 8;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = pal.paperSheet;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    /* Fern inside card */
    ctx.save();
    ctx.translate(0, 6);
    HS.drawFern(ctx, Math.min(w, h) * 0.64, pal, HS.createRng(3303), 1.0);
    ctx.restore();

    HS.drawLinenTape(ctx, 0, -h / 2 + 18, 38, 10, 0.08, pal);

    /* Magnifying glass resting over lower half */
    const lr = Math.min(w, h) * 0.31;
    ctx.save();
    ctx.translate(-8, 14 - lift * 3);

    /* Walnut handle */
    ctx.save();
    ctx.rotate(0.76);
    ctx.shadowColor = pal.paperShadowDeep;
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const hg = ctx.createLinearGradient(0, lr, 0, lr + 56);
    hg.addColorStop(0, pal.woodBase);
    hg.addColorStop(1, pal.woodDark);
    ctx.fillStyle = hg;
    roundRect(ctx, -6, lr + 4, 12, 54, 5);
    ctx.fill();
    ctx.restore();

    /* Glass shadow */
    ctx.save();
    ctx.shadowColor = pal.paperShadowDeep;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.arc(0, 0, lr, 0, Math.PI * 2);
    ctx.fillStyle = pal.glassine;
    ctx.fill();
    ctx.restore();

    /* Specular glass curved sheen */
    const sg = ctx.createLinearGradient(-lr, -lr, lr, lr);
    sg.addColorStop(0, pal.glassineSheen);
    sg.addColorStop(0.5, 'rgba(255,255,255,0)');
    sg.addColorStop(1, pal.glassineSheenSoft);
    ctx.beginPath();
    ctx.arc(0, 0, lr - 4, 0, Math.PI * 2);
    ctx.fillStyle = sg;
    ctx.fill();

    /* Brushed brass bezel rim */
    const br = ctx.createLinearGradient(-lr, -lr, lr, lr);
    br.addColorStop(0, pal.brassHighlight);
    br.addColorStop(0.45, pal.brass);
    br.addColorStop(1, pal.brassDark);
    ctx.beginPath();
    ctx.arc(0, 0, lr, 0, Math.PI * 2);
    ctx.strokeStyle = br;
    ctx.lineWidth = 6.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, lr - 3.2, 0, Math.PI * 2);
    ctx.strokeStyle = pal.brassDark;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  };

  /* Dried flower wax-embossed year seal (lower-right -> /archives/) */
  HerbariumTable.prototype.drawWaxSeal = function (ctx, zone, pal, lift) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 4);
    ctx.rotate(zone.rot);

    const r = Math.min(zone.w, zone.h) * 0.44;
    const rng = HS.createRng(2026);

    /* Organic melted wax puddle silhouette */
    ctx.save();
    ctx.shadowColor = pal.paperShadowDeep;
    ctx.shadowBlur = 16 + lift * 8;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;

    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 5) * 0.065 + Math.cos(a * 3 + 1.2) * 0.045 + (rng() - 0.5) * 0.02;
      const px = Math.cos(a) * r * wobble;
      const py = Math.sin(a) * r * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const wg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.15);
    wg.addColorStop(0, pal.waxHighlight);
    wg.addColorStop(0.28, pal.waxBase);
    wg.addColorStop(1, pal.waxRim);
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.restore();

    /* Embossed concentric ring */
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
    ctx.strokeStyle = pal.waxRim;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = pal.waxHighlight;
    ctx.lineWidth = 1;
    ctx.stroke();

    /* Tiny pressed sprig motif above year */
    ctx.fillStyle = '#f5ebe0';
    ctx.globalAlpha = 0.72;
    ctx.font = 'italic 8.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ARCHIVA', 0, -r * 0.30);

    /* Embossed year numeral */
    ctx.fillStyle = '#f5ebe0';
    ctx.globalAlpha = 0.88;
    ctx.font = '600 ' + Math.round(r * 0.44) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.data.archiveYear || '2026', 0, r * 0.12);
    ctx.globalAlpha = 1;

    ctx.restore();
  };

  /* Mounted botanical specimen folio sheet (= post) */
  HerbariumTable.prototype.drawSpecimenFolio = function (ctx, zone, pal, lift, isDimmed) {
    ctx.save();
    ctx.translate(zone.cx, zone.cy - lift * 6);
    ctx.rotate(zone.rot + lift * 0.012);
    ctx.globalAlpha = isDimmed ? 0.76 : 1;

    const w = zone.w;
    const h = zone.h;

    /* Heavy cotton specimen mount sheet */
    ctx.save();
    ctx.shadowColor = pal.paperShadow;
    ctx.shadowBlur = 16 + lift * 14;
    ctx.shadowOffsetX = 2 + lift * 2;
    ctx.shadowOffsetY = 5 + lift * 5;
    ctx.fillStyle = pal.paperSheet;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    ctx.strokeStyle = pal.paperSheetEdge;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    /* Fine inner frame rule */
    ctx.strokeStyle = pal.paperSheetEdge;
    ctx.globalAlpha = isDimmed ? 0.35 : 0.55;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
    ctx.globalAlpha = isDimmed ? 0.76 : 1;

    /* Catalog number stamp in upper-right */
    ctx.fillStyle = pal.inkMuted;
    ctx.font = 'italic 9px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('SPEC. ' + String(zone.index + 1).padStart(3, '0'), w / 2 - 14, -h / 2 + 20);

    /* Pressed watercolor botanical specimen */
    ctx.save();
    ctx.translate(0, -6);
    const spSize = Math.min(w, h) * 0.56 * zone.scale;
    HS.drawSpecimen(ctx, zone.kind, spSize, pal, HS.hashString(zone.post.title || String(zone.index)));
    ctx.restore();

    /* Two delicate linen mounting tape strips */
    HS.drawLinenTape(ctx, -w * 0.24, h * 0.16, 36, 9, -0.52, pal);
    HS.drawLinenTape(ctx, w * 0.22, -h * 0.18, 32, 9, 0.48, pal);

    /* Crisp translucent glassine overlay sheet (`硫酸护纸`) lifted softly on hover */
    const glassLift = lift;
    HS.drawGlassineOverlay(ctx, 0, -2, w * 0.96, h * 0.94, 0.015, glassLift * 1.4, pal);

    /* Faint bottom cotton label strip on sheet — sharpens on hover */
    ctx.save();
    ctx.globalAlpha = isDimmed ? 0.22 : (0.58 + lift * 0.42);
    ctx.fillStyle = pal.ink;
    ctx.font = '500 11px "Noto Serif CJK SC", "Songti SC", Georgia, serif';
    ctx.textAlign = 'center';
    const shortTitle = (zone.post.title || '').slice(0, 12) + ((zone.post.title || '').length > 12 ? '…' : '');
    ctx.fillText(shortTitle, 0, h / 2 - 19);
    ctx.restore();

    ctx.restore();
  };

  /* Delicate curved ink-vein lines linking specimens sharing a tag */
  HerbariumTable.prototype.drawTagVeinLinks = function (ctx, hoveredZone, pal) {
    if (!hoveredZone || hoveredZone.type !== 'post') return;
    const hTags = hoveredZone.post.tags || [];
    if (!hTags.length) return;

    this.hitZones.forEach((other) => {
      if (other.type !== 'post' || other.id === hoveredZone.id) return;
      const oTags = other.post.tags || [];
      const shared = hTags.filter((t) => oTags.indexOf(t) !== -1);
      if (!shared.length) return;

      const mx = (hoveredZone.cx + other.cx) / 2;
      const my = (hoveredZone.cy + other.cy) / 2 - 42;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(hoveredZone.cx, hoveredZone.cy);
      ctx.quadraticCurveTo(mx, my, other.cx, other.cy);
      ctx.strokeStyle = pal.veinLink;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Tiny botanical node dot at endpoints */
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(hoveredZone.cx, hoveredZone.cy, 3.2, 0, Math.PI * 2);
      ctx.arc(other.cx, other.cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  HerbariumTable.prototype.render = function () {
    this.ensurePaperCache();
    const ctx = this.ctx;
    const pal = this.getPalette();
    const w = this.width;
    const h = this.height;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.paperCache) {
      ctx.drawImage(this.paperCache, 0, 0);
    }
    ctx.scale(this.dpr, this.dpr);

    /* Diagonal skylight window shadow */
    this.drawWindowLight(ctx, w, h, pal);

    /* Determine hovered post for shared-tag vein highlight */
    const hoveredZone = this.hitZones.find((z) => z.id === this.hoverItem) || null;
    if (hoveredZone && hoveredZone.type === 'post') {
      this.drawTagVeinLinks(ctx, hoveredZone, pal);
    }

    /* Draw specimen folio mounts first */
    this.hitZones.forEach((z) => {
      if (z.type !== 'post') return;
      const lift = this.hoverLift[z.id] || 0;
      const sharesTag = hoveredZone && hoveredZone.type === 'post' && z.id !== hoveredZone.id &&
        (hoveredZone.post.tags || []).some((t) => (z.post.tags || []).indexOf(t) !== -1);
      const isDimmed = hoveredZone && hoveredZone.type === 'post' && z.id !== hoveredZone.id && !sharesTag;
      this.drawSpecimenFolio(ctx, z, pal, lift, isDimmed);
    });

    /* Draw archive table fixtures on top edge / corners */
    this.hitZones.forEach((z) => {
      const lift = this.hoverLift[z.id] || 0;
      switch (z.type) {
        case 'categories': this.drawCabinetTabs(ctx, z, pal, lift); break;
        case 'about': this.drawCuratorPlate(ctx, z, pal, lift); break;
        case 'links': this.drawStampSheet(ctx, z, pal, lift); break;
        case 'memos': this.drawSeedPacket(ctx, z, pal, lift); break;
        case 'guestbook': this.drawFieldLedger(ctx, z, pal, lift); break;
        case 'tags': this.drawMagnifierCard(ctx, z, pal, lift); break;
        case 'archives': this.drawWaxSeal(ctx, z, pal, lift); break;
      }
    });

    ctx.restore();
  };

  HerbariumTable.prototype.startLoop = function () {
    const self = this;
    function tick() {
      let dirty = false;
      self.hitZones.forEach((z) => {
        const target = self.hoverItem === z.id ? 1 : 0;
        const curr = self.hoverLift[z.id] || 0;
        const next = curr + (target - curr) * 0.16;
        if (Math.abs(next - target) > 0.004) {
          self.hoverLift[z.id] = next;
          dirty = true;
        } else if (curr !== target) {
          self.hoverLift[z.id] = target;
          dirty = true;
        }
      });
      if (dirty) self.render();
      self.rafId = requestAnimationFrame(tick);
    }
    this.rafId = requestAnimationFrame(tick);
  };

  HerbariumTable.prototype.hitTest = function (x, y) {
    for (let i = this.hitZones.length - 1; i >= 0; i--) {
      const z = this.hitZones[i];
      if (x >= z.cx - z.w / 2 && x <= z.cx + z.w / 2 && y >= z.cy - z.h / 2 && y <= z.cy + z.h / 2) {
        return z;
      }
    }
    return null;
  };

  HerbariumTable.prototype.updateTooltip = function (zone, x, y) {
    if (!this.tooltipEl) return;
    if (!zone) {
      this.tooltipEl.classList.remove('is-visible');
      return;
    }
    this.tooltipEl.querySelector('.herb-tooltip-title').textContent = zone.label || '';
    this.tooltipEl.querySelector('.herb-tooltip-sub').textContent = zone.sublabel || '';
    const tx = Math.min(this.width - 240, Math.max(18, x + 16));
    const ty = Math.min(this.height - 76, Math.max(18, y + 18));
    this.tooltipEl.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
    this.tooltipEl.classList.add('is-visible');
  };

  HerbariumTable.prototype.bindEvents = function () {
    const self = this;
    window.addEventListener('resize', () => self.resize());

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = self.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = self.hitTest(x, y);
      self.hoverItem = hit ? hit.id : null;
      self.canvas.style.cursor = hit ? 'pointer' : 'default';
      self.updateTooltip(hit, x, y);
    });

    this.canvas.addEventListener('mouseleave', () => {
      self.hoverItem = null;
      self.updateTooltip(null, 0, 0);
    });

    this.canvas.addEventListener('click', (e) => {
      const rect = self.canvas.getBoundingClientRect();
      const hit = self.hitTest(e.clientX - rect.left, e.clientY - rect.top);
      if (hit && hit.url) {
        window.location.href = hit.url;
      }
    });
  };

  global.HerbariumTable = HerbariumTable;
})(window);
