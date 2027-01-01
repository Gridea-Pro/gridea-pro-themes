/* proscenium-stage.js
 * Procedural Canvas 2D PBR-style stage-lighting plotting desk &
 * dark-pine proscenium scale model box engine. Zero external CDN.
 */
(function () {
  'use strict';

  const canvas = document.getElementById('stage-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });

  const pillEl = document.getElementById('stage-pill');
  const pillMetaEl = document.getElementById('stage-pill-meta');
  const pillTitleEl = document.getElementById('stage-pill-title');
  const pillActionEl = document.getElementById('stage-pill-action');

  const rawData = window.__PROSCENIUM_DATA__ || {};
  const posts = Array.isArray(rawData.posts) ? rawData.posts.slice(0, 6) : [];
  const cuePrefix = (rawData.cuePrefix || 'Q').toString();
  const showYear = (rawData.showYear || '2026 SEASON').toString();
  const siteTitle = (rawData.siteTitle || '舞台').toString();
  const accentPref = (rawData.defaultAccent || 'amber').toString();

  const GEL_COLORS = {
    amber: { hex: '#e59a3c', rgb: '229,154,60', code: 'R21', name: '暖琥' },
    cyan: { hex: '#4ea5c7', rgb: '78,165,199', code: 'R65', name: '暮蓝' },
    magenta: { hex: '#c94d6d', rgb: '201,77,109', code: 'R46', name: '绯红' },
    lavender: { hex: '#9a7fd1', rgb: '154,127,209', code: 'R55', name: '冷月' }
  };

  const primaryGel = GEL_COLORS[accentPref] || GEL_COLORS.amber;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isMobile = false;

  // Pointer & smooth spotlight beam state
  const pointer = { x: 0.5, y: 0.42, active: false, downX: 0, downY: 0 };
  const spot = { x: 0.5, y: 0.42, rgb: primaryGel.rgb, intensity: 0.55, targetRgb: primaryGel.rgb };

  let hoveredId = null;
  let selectedMobileId = null;
  let objects = [];
  let frameTime = 0;
  let lastTs = 0;
  let rafId = null;

  // Offscreen procedural textures
  let obsidianPattern = null;
  let pinePattern = null;
  let paperPattern = null;
  let dustMotes = [];

  function rand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function buildTextures() {
    const r = rand(2026024);

    // 1. Matte obsidian plotting table grain
    const t1 = document.createElement('canvas');
    t1.width = 256;
    t1.height = 256;
    const c1 = t1.getContext('2d');
    c1.fillStyle = '#0f0e13';
    c1.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const y = r() * 256;
      const alpha = 0.015 + r() * 0.025;
      c1.strokeStyle = r() > 0.5 ? `rgba(255,244,224,${alpha})` : `rgba(0,0,0,${alpha * 2.2})`;
      c1.lineWidth = 0.6 + r() * 1.1;
      c1.beginPath();
      c1.moveTo(0, y);
      c1.bezierCurveTo(85, y + (r() - 0.5) * 3, 170, y + (r() - 0.5) * 3, 256, y + (r() - 0.5) * 2);
      c1.stroke();
    }
    for (let i = 0; i < 1600; i++) {
      const px = r() * 256;
      const py = r() * 256;
      c1.fillStyle = r() > 0.5 ? 'rgba(255,250,240,0.022)' : 'rgba(0,0,0,0.08)';
      c1.fillRect(px, py, 1, 1);
    }
    obsidianPattern = ctx.createPattern(t1, 'repeat');

    // 2. Dark-pine proscenium wood grain
    const t2 = document.createElement('canvas');
    t2.width = 192;
    t2.height = 192;
    const c2 = t2.getContext('2d');
    c2.fillStyle = '#1d1510';
    c2.fillRect(0, 0, 192, 192);
    for (let i = 0; i < 120; i++) {
      const y = (i / 120) * 192;
      c2.strokeStyle = i % 3 === 0 ? 'rgba(72,48,30,0.28)' : 'rgba(10,6,4,0.34)';
      c2.lineWidth = 0.9 + r() * 1.4;
      c2.beginPath();
      c2.moveTo(0, y);
      c2.bezierCurveTo(64, y + Math.sin(i * 0.4) * 3.5, 128, y - Math.cos(i * 0.3) * 3.5, 192, y);
      c2.stroke();
    }
    pinePattern = ctx.createPattern(t2, 'repeat');

    // 3. Cotton script paper texture
    const t3 = document.createElement('canvas');
    t3.width = 128;
    t3.height = 128;
    const c3 = t3.getContext('2d');
    c3.fillStyle = '#f2e9d6';
    c3.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) {
      c3.fillStyle = r() > 0.45 ? 'rgba(120,96,68,0.045)' : 'rgba(255,255,255,0.22)';
      c3.fillRect(r() * 128, r() * 128, 1 + r() * 1.5, 1);
    }
    paperPattern = ctx.createPattern(t3, 'repeat');

    // Atmospheric haze motes inside spotlight cones
    dustMotes = [];
    for (let i = 0; i < 56; i++) {
      dustMotes.push({
        x: r(),
        y: r(),
        vx: (r() - 0.5) * 0.008,
        vy: -0.003 - r() * 0.006,
        size: 0.7 + r() * 1.9,
        alpha: 0.14 + r() * 0.34,
        phase: r() * Math.PI * 2
      });
    }
  }

  function makeRoundedRect(x, y, w, h, rad) {
    const r = Math.min(rad, w / 2, h / 2);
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

  function buildLayout() {
    isMobile = width <= 768;
    objects = [];

    const fallbackPosts = [
      { title: '第一幕：冷光与幕间', slug: 'act-one', date: '2026-11-18', category: '导演手记' },
      { title: '镜框舞台的景深错觉', slug: 'stage-depth', date: '2026-10-09', category: '舞美设计' },
      { title: '暖琥色温与阴影比例', slug: 'warm-amber-plot', date: '2026-09-22', category: '灯光方案' },
      { title: '提词本上的呼吸记号', slug: 'prompt-book-marks', date: '2026-08-14', category: '排练笔记' },
      { title: '侧幕灯位与人物轮廓', slug: 'side-wing-lighting', date: '2026-07-03', category: '灯光方案' },
      { title: '散场后的空台留灯', slug: 'ghost-light', date: '2026-06-15', category: '剧场随笔' }
    ];
    const activePosts = posts.length > 0 ? posts : fallbackPosts;

    if (isMobile) {
      // Portrait 390x844 vertical plotting desk (every hit target >= 48px)
      const pad = 16;
      const boxW = width - pad * 2;
      const boxH = Math.min(height * 0.25, 224);
      const boxX = pad;
      const boxY = 20;

      // Keep stage box reference for rendering
      buildLayout.stageBox = { x: boxX, y: boxY, w: boxW, h: boxH };

      const colW = (width - pad * 2 - 14) / 2;
      const topRowY = boxY + boxH + 22;

      // Up to 4 cue sheets in compact organic staggered 2x2 grid on mobile
      const mPosts = activePosts.slice(0, 4);
      const mAngles = [-0.04, 0.035, 0.025, -0.035];
      mPosts.forEach((p, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const w = colW;
        const h = 92;
        const x = pad + col * (colW + 14) + w / 2;
        const y = topRowY + row * (h + 14) + h / 2;
        objects.push({
          id: 'post-' + i,
          kind: 'cue',
          url: p.url || ('/post/' + p.slug + '/'),
          meta: `${cuePrefix}${101 + i} · ${p.category || '剧目'}`,
          title: p.title,
          date: p.date || '',
          accent: i % 3 === 0 ? 'amber' : (i % 3 === 1 ? 'cyan' : 'magenta'),
          x, y, w, h,
          angle: mAngles[i] || 0,
          cueNum: `${cuePrefix}${101 + i}`
        });
      });

      const utilY1 = topRowY + 216;
      const utilH = 66;
      const half = (width - pad * 2 - 12) / 2;

      objects.push({
        id: 'archives',
        kind: 'playbill',
        url: '/archives/',
        meta: '年度季刊剧单',
        title: '归档 · 演出季编年',
        x: pad + half / 2,
        y: utilY1 + utilH / 2,
        w: half, h: utilH, angle: -0.02
      });
      objects.push({
        id: 'memos',
        kind: 'memo',
        url: '/memos/',
        meta: '舞台监督通告',
        title: '随记 · 排练纸条',
        x: pad + half + 12 + half / 2,
        y: utilY1 + utilH / 2,
        w: half, h: utilH, angle: 0.03
      });

      const utilY2 = utilY1 + utilH + 14;
      objects.push({
        id: 'tags',
        kind: 'gels',
        url: '/tags/',
        meta: 'Rosco 滤光色纸',
        title: '标签 · 暖琥 / 暮蓝 / 绯红 / 冷月',
        x: pad + half / 2,
        y: utilY2 + utilH / 2,
        w: half, h: utilH, angle: -0.015
      });
      objects.push({
        id: 'categories',
        kind: 'catframe',
        url: '/categories/',
        meta: '演出门类色片',
        title: '分类 · 部门与幕次',
        x: pad + half + 12 + half / 2,
        y: utilY2 + utilH / 2,
        w: half, h: utilH, angle: 0.02
      });

      const utilY3 = utilY2 + utilH + 14;
      const third = (width - pad * 2 - 20) / 3;
      const bottomH = 60;
      objects.push({
        id: 'links',
        kind: 'stubs',
        url: '/links/',
        meta: '友邻剧团票根',
        title: '友链 · 同行剧场',
        x: pad + third / 2,
        y: utilY3 + bottomH / 2,
        w: third, h: bottomH, angle: -0.03
      });
      objects.push({
        id: 'about',
        kind: 'plaque',
        url: '/about/',
        meta: '舞台门黄铜铭牌',
        title: '关于 · 导演与舞台',
        x: pad + third + 10 + third / 2,
        y: utilY3 + bottomH / 2,
        w: third, h: bottomH, angle: 0
      });
      objects.push({
        id: 'guestbook',
        kind: 'book',
        url: '/guestbook/',
        meta: '后台签名簿',
        title: '留言 · 演职员与观众',
        x: pad + (third + 10) * 2 + third / 2,
        y: utilY3 + bottomH / 2,
        w: third, h: bottomH, angle: 0.025
      });

      // Decorative brass ruler at very bottom edge above cue dot
      buildLayout.ruler = {
        x: width * 0.56,
        y: Math.min(height - 34, utilY3 + bottomH + 34),
        w: Math.min(200, width * 0.54),
        h: 22,
        angle: -0.015
      };
      return;
    }

    // Desktop overhead plotting desk (1200x800+ / 1440x900)
    const minDim = Math.min(width, height);
    const boxW = Math.min(Math.max(width * 0.42, 430), 620);
    const boxH = Math.min(Math.max(height * 0.44, 290), 420);
    const boxX = width * 0.5 - boxW * 0.5;
    const boxY = height * 0.41 - boxH * 0.5;
    buildLayout.stageBox = { x: boxX, y: boxY, w: boxW, h: boxH };

    // Left neighboring theater playbill stubs (Links)
    objects.push({
      id: 'links',
      kind: 'stubs',
      url: '/links/',
      meta: '友邻剧团票根',
      title: '友链 · 同行剧场与剧团',
      x: Math.max(82, boxX * 0.42),
      y: height * 0.31,
      w: Math.min(138, Math.max(108, boxX * 0.42)),
      h: 92,
      angle: -0.14
    });

    // Top-right bound season playbill programs (Archives)
    objects.push({
      id: 'archives',
      kind: 'playbill',
      url: '/archives/',
      meta: '年度季刊剧单',
      title: '归档 · 按年份编目',
      x: Math.min(width - 96, boxX + boxW + (width - (boxX + boxW)) * 0.56),
      y: height * 0.24,
      w: Math.min(156, Math.max(120, (width - (boxX + boxW)) * 0.56)),
      h: 112,
      angle: 0.08
    });

    // Right small gaffer-taped stage-manager call memo (Memos)
    objects.push({
      id: 'memos',
      kind: 'memo',
      url: '/memos/',
      meta: '舞台监督通告',
      title: '随记 · 排练与台口备忘',
      x: Math.min(width - 98, boxX + boxW + (width - (boxX + boxW)) * 0.52),
      y: height * 0.52,
      w: Math.min(144, Math.max(114, (width - (boxX + boxW)) * 0.5)),
      h: 100,
      angle: -0.07
    });

    // Left-lower translucent Rosco gel swatch deck (Tags)
    objects.push({
      id: 'tags',
      kind: 'gels',
      url: '/tags/',
      meta: 'Rosco 滤光色纸',
      title: '标签 · 暖琥 / 暮蓝 / 绯红 / 冷月',
      x: Math.max(96, boxX * 0.48),
      y: height * 0.62,
      w: Math.min(158, Math.max(126, boxX * 0.48)),
      h: 112,
      angle: -0.06
    });

    // Category color-frame strip tucked beneath left gel fan
    objects.push({
      id: 'categories',
      kind: 'catframe',
      url: '/categories/',
      meta: '演出门类色片',
      title: '分类 · 导演 / 舞美 / 灯光',
      x: Math.max(106, boxX * 0.56),
      y: height * 0.84,
      w: 132,
      h: 58,
      angle: 0.04
    });

    // Bottom-right open backstage cast & audience signature book (Guestbook)
    objects.push({
      id: 'guestbook',
      kind: 'book',
      url: '/guestbook/',
      meta: '后台签名簿',
      title: '留言板 · 演职员与观众签名',
      x: Math.min(width - 118, boxX + boxW + (width - (boxX + boxW)) * 0.48),
      y: height * 0.80,
      w: Math.min(184, Math.max(146, (width - (boxX + boxW)) * 0.62)),
      h: 116,
      angle: -0.045
    });

    // Engraved brass stage-door plaque (About) centered under model box left-of-center
    objects.push({
      id: 'about',
      kind: 'plaque',
      url: '/about/',
      meta: '舞台门黄铜铭牌',
      title: '关于 · 舞台与主创',
      x: width * 0.34,
      y: height * 0.85,
      w: 146,
      h: 56,
      angle: 0.015
    });

    // Cue script sheets arranged organically along stage apron & top margins (up to 6)
    const cueSlots = [
      { x: boxX + boxW * 0.21, y: boxY + boxH * 0.84, angle: -0.08, accent: 'amber' },
      { x: boxX + boxW * 0.50, y: boxY + boxH * 0.96, angle: 0.04, accent: 'cyan' },
      { x: boxX + boxW * 0.79, y: boxY + boxH * 0.85, angle: 0.09, accent: 'magenta' },
      { x: boxX + boxW * 0.14, y: boxY - 46, angle: -0.05, accent: 'lavender' },
      { x: boxX + boxW * 0.85, y: boxY - 44, angle: 0.05, accent: 'amber' },
      { x: boxX + boxW * 0.50, y: boxY + boxH * 0.45, angle: -0.03, accent: 'cyan' }
    ];

    const sheetW = Math.min(138, Math.max(114, minDim * 0.16));
    const sheetH = sheetW * 0.68;

    activePosts.forEach((p, idx) => {
      const slot = cueSlots[idx];
      if (!slot) return;
      objects.push({
        id: 'post-' + idx,
        kind: 'cue',
        url: p.url || ('/post/' + p.slug + '/'),
        meta: `${cuePrefix}${101 + idx} · ${p.category || '剧目手记'}`,
        title: p.title,
        date: p.date || '',
        accent: slot.accent,
        x: slot.x,
        y: slot.y,
        w: sheetW,
        h: sheetH,
        angle: slot.angle,
        cueNum: `${cuePrefix}${101 + idx}`
      });
    });

    // Brass lighting stencil ruler prop along lower center-right
    buildLayout.ruler = {
      x: width * 0.57,
      y: height * 0.85,
      w: Math.min(250, width * 0.22),
      h: 36,
      angle: -0.03
    };
  }

  function drawTableSurface() {
    ctx.fillStyle = obsidianPattern || '#0f0e13';
    ctx.fillRect(0, 0, width, height);

    // Subtle deep radial vignette
    const vig = ctx.createRadialGradient(
      width * 0.5, height * 0.44, Math.min(width, height) * 0.12,
      width * 0.5, height * 0.5, Math.max(width, height) * 0.78
    );
    vig.addColorStop(0, 'rgba(38, 28, 20, 0.16)');
    vig.addColorStop(0.55, 'rgba(10, 9, 14, 0.34)');
    vig.addColorStop(1, 'rgba(4, 4, 6, 0.82)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Gaffer-tape drafting grid & theatrical stage plotting lines
    const sb = buildLayout.stageBox;
    const cx = sb.x + sb.w * 0.5;
    const cy = sb.y + sb.h * 0.5;

    ctx.save();
    ctx.strokeStyle = 'rgba(242, 234, 217, 0.055)';
    ctx.lineWidth = 1;
    const step = isMobile ? 36 : 48;
    for (let x = cx % step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, height);
      ctx.stroke();
    }
    for (let y = cy % step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(width, Math.round(y) + 0.5);
      ctx.stroke();
    }

    // Center line (CL) dashed chalk mark
    ctx.strokeStyle = 'rgba(232, 168, 73, 0.22)';
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, height - 12);
    ctx.stroke();

    // Plaster line (PL)
    const plY = sb.y + sb.h * 0.78;
    ctx.strokeStyle = 'rgba(242, 234, 217, 0.16)';
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.moveTo(14, plY);
    ctx.lineTo(width - 14, plY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small spike-tape marks on desk
    const spikes = [
      { x: sb.x - 18, y: sb.y + 18, color: 'rgba(232,168,73,0.45)' },
      { x: sb.x + sb.w + 18, y: sb.y + 18, color: 'rgba(232,168,73,0.45)' },
      { x: sb.x - 18, y: sb.y + sb.h - 14, color: 'rgba(78,165,199,0.4)' },
      { x: sb.x + sb.w + 18, y: sb.y + sb.h - 14, color: 'rgba(201,77,109,0.4)' }
    ];
    spikes.forEach((sp) => {
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sp.x - 8, sp.y);
      ctx.lineTo(sp.x + 8, sp.y);
      ctx.moveTo(sp.x, sp.y - 8);
      ctx.lineTo(sp.x, sp.y + 8);
      ctx.stroke();
    });

    // Subtle diegetic scale labels along edge
    ctx.fillStyle = 'rgba(242, 234, 217, 0.24)';
    ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PL', 18, plY - 6);
    ctx.textAlign = 'center';
    ctx.fillText('CL', cx + 14, 22);
    if (!isMobile) {
      ctx.textAlign = 'left';
      ctx.fillText('SR · STAGE RIGHT', 24, 28);
      ctx.textAlign = 'right';
      ctx.fillText('SL · STAGE LEFT', width - 24, 28);
      ctx.textAlign = 'left';
      ctx.fillText('1:50 SCALE · ' + showYear, 24, height - 20);
    }
    ctx.restore();
  }

  function drawProsceniumModelBox() {
    const sb = buildLayout.stageBox;
    const frameThick = isMobile ? 12 : 18;

    ctx.save();
    // Outer grounded shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#0a0807';
    makeRoundedRect(sb.x, sb.y, sb.w, sb.h, 6);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Dark-pine outer wood frame
    ctx.fillStyle = pinePattern || '#211811';
    makeRoundedRect(sb.x, sb.y, sb.w, sb.h, 6);
    ctx.fill();

    // Specular edge bevel on top/left wood frame
    ctx.strokeStyle = 'rgba(232, 184, 114, 0.26)';
    ctx.lineWidth = 1.2;
    makeRoundedRect(sb.x + 1, sb.y + 1, sb.w - 2, sb.h - 2, 5);
    ctx.stroke();

    // Inner recessed stage cavity
    const ix = sb.x + frameThick;
    const iy = sb.y + frameThick;
    const iw = sb.w - frameThick * 2;
    const ih = sb.h - frameThick * 2;

    // Cyclorama backdrop sky wash (amber-to-twilight)
    const cyc = ctx.createLinearGradient(ix, iy, ix, iy + ih);
    cyc.addColorStop(0, '#1e162e');
    cyc.addColorStop(0.45, '#3b2434');
    cyc.addColorStop(0.75, '#7c482c');
    cyc.addColorStop(1, '#1a1310');
    ctx.fillStyle = cyc;
    ctx.fillRect(ix, iy, iw, ih);

    // Subtle atmospheric spotlight bloom on cyclorama
    const bloomX = ix + iw * (0.48 + (spot.x - 0.5) * 0.22);
    const bloomY = iy + ih * 0.42;
    const bloom = ctx.createRadialGradient(bloomX, bloomY, 6, bloomX, bloomY, iw * 0.46);
    bloom.addColorStop(0, `rgba(${spot.rgb}, 0.52)`);
    bloom.addColorStop(0.45, `rgba(229, 154, 60, 0.16)`);
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(ix, iy, iw, ih);

    // Perspective miniature wooden stage floor
    const floorTopY = iy + ih * 0.62;
    const floorGrad = ctx.createLinearGradient(0, floorTopY, 0, iy + ih);
    floorGrad.addColorStop(0, '#2a1d14');
    floorGrad.addColorStop(0.5, '#1d140e');
    floorGrad.addColorStop(1, '#120c09');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(ix, iy + ih);
    ctx.lineTo(ix + iw * 0.14, floorTopY);
    ctx.lineTo(ix + iw * 0.86, floorTopY);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.closePath();
    ctx.fill();

    // Floor plank seams
    ctx.strokeStyle = 'rgba(232, 180, 108, 0.09)';
    ctx.lineWidth = 0.8;
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      ctx.beginPath();
      ctx.moveTo(ix + iw * (0.14 + t * 0.72), floorTopY);
      ctx.lineTo(ix + iw * t, iy + ih);
      ctx.stroke();
    }

    // 3 nested layered miniature stage wing flats (depth illusion)
    const layers = [
      { inset: 0.24, top: 0.18, bot: 0.66, color: '#241a2b', edge: 'rgba(154,127,209,0.28)' },
      { inset: 0.16, top: 0.10, bot: 0.72, color: '#1b1520', edge: 'rgba(78,165,199,0.28)' },
      { inset: 0.08, top: 0.03, bot: 0.80, color: '#130f15', edge: 'rgba(232,168,73,0.34)' }
    ];
    layers.forEach((l) => {
      const wingW = iw * l.inset;
      const topY = iy + ih * l.top;
      const botY = iy + ih * l.bot;

      // Left wing flat
      ctx.fillStyle = l.color;
      ctx.fillRect(ix, topY, wingW, botY - topY);
      ctx.strokeStyle = l.edge;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ix + wingW, topY);
      ctx.lineTo(ix + wingW, botY);
      ctx.stroke();

      // Right wing flat
      ctx.fillStyle = l.color;
      ctx.fillRect(ix + iw - wingW, topY, wingW, botY - topY);
      ctx.strokeStyle = l.edge;
      ctx.beginPath();
      ctx.moveTo(ix + iw - wingW, topY);
      ctx.lineTo(ix + iw - wingW, botY);
      ctx.stroke();

      // Subtle top teaser valance
      ctx.fillStyle = l.color;
      ctx.fillRect(ix, iy, iw, ih * (0.04 + (0.24 - l.inset) * 0.18));
    });

    // Warm recessed stage-floor glow pool on center stage
    const stagePool = ctx.createRadialGradient(
      ix + iw * 0.5, floorTopY + ih * 0.18, 4,
      ix + iw * 0.5, floorTopY + ih * 0.22, iw * 0.34
    );
    stagePool.addColorStop(0, `rgba(${spot.rgb}, 0.42)`);
    stagePool.addColorStop(0.55, 'rgba(232, 168, 73, 0.12)');
    stagePool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = stagePool;
    ctx.fillRect(ix, floorTopY, iw, iy + ih - floorTopY);

    // Tiny miniature footlight strip along proscenium apron
    const footY = iy + ih - 5;
    const footCount = isMobile ? 7 : 11;
    for (let i = 0; i < footCount; i++) {
      const fx = ix + iw * (0.14 + (i / (footCount - 1)) * 0.72);
      const glow = ctx.createRadialGradient(fx, footY, 0.5, fx, footY, 9);
      glow.addColorStop(0, 'rgba(255, 224, 152, 0.92)');
      glow.addColorStop(1, 'rgba(232, 168, 73, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, footY, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner recessed shadow framing proscenium arch
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.lineWidth = 4;
    ctx.strokeRect(ix + 1, iy + 1, iw - 2, ih - 2);

    // Brass corner L-brackets on outer dark-pine frame
    const corners = [
      [sb.x + 2, sb.y + 2, 1, 1],
      [sb.x + sb.w - 2, sb.y + 2, -1, 1],
      [sb.x + 2, sb.y + sb.h - 2, 1, -1],
      [sb.x + sb.w - 2, sb.y + sb.h - 2, -1, -1]
    ];
    ctx.strokeStyle = '#b99347';
    ctx.lineWidth = 2.6;
    corners.forEach(([cxp, cyp, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cxp + dx * 18, cyp);
      ctx.lineTo(cxp, cyp);
      ctx.lineTo(cxp, cyp + dy * 18);
      ctx.stroke();
    });

    // Overhead miniature lighting batten bar with fixture silhouettes
    const barY = sb.y - (isMobile ? 9 : 14);
    ctx.strokeStyle = 'rgba(42, 38, 44, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sb.x + 22, barY);
    ctx.lineTo(sb.x + sb.w - 22, barY);
    ctx.stroke();
    const lampCount = isMobile ? 4 : 6;
    for (let i = 0; i < lampCount; i++) {
      const lx = sb.x + 36 + (i / (lampCount - 1)) * (sb.w - 72);
      ctx.fillStyle = '#25212a';
      ctx.fillRect(lx - 4, barY - 3, 8, 8);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244,200,120,0.85)' : 'rgba(154,127,209,0.75)';
      ctx.beginPath();
      ctx.arc(lx, barY + 5, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Engraved subtle title plate on top wood architrave
    ctx.fillStyle = 'rgba(240, 215, 148, 0.56)';
    ctx.font = `600 ${isMobile ? 10 : 11}px "Noto Serif CJK SC", serif`;
    ctx.textAlign = 'center';
    ctx.fillText(siteTitle + ' · PROSCENIUM', sb.x + sb.w / 2, sb.y + frameThick * 0.68);
    ctx.restore();
  }

  function drawBrassRuler() {
    const rl = buildLayout.ruler;
    if (!rl) return;
    ctx.save();
    ctx.translate(rl.x, rl.y);
    ctx.rotate(rl.angle);

    ctx.shadowColor = 'rgba(0,0,0,0.62)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 7;

    const grad = ctx.createLinearGradient(-rl.w / 2, -rl.h / 2, rl.w / 2, rl.h / 2);
    grad.addColorStop(0, '#8d6b2b');
    grad.addColorStop(0.28 + Math.sin(frameTime * 0.4 + spot.x * 2) * 0.08, '#ebd18a');
    grad.addColorStop(0.55, '#b68e42');
    grad.addColorStop(0.84, '#d9bb72');
    grad.addColorStop(1, '#7a5a22');

    ctx.fillStyle = grad;
    makeRoundedRect(-rl.w / 2, -rl.h / 2, rl.w, rl.h, 3);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = 'rgba(255,244,210,0.38)';
    ctx.lineWidth = 0.9;
    makeRoundedRect(-rl.w / 2, -rl.h / 2, rl.w, rl.h, 3);
    ctx.stroke();

    // Scale tick marks
    ctx.strokeStyle = 'rgba(34,24,10,0.68)';
    ctx.lineWidth = 1;
    const ticks = Math.floor(rl.w / 9);
    for (let i = 1; i < ticks; i++) {
      const tx = -rl.w / 2 + i * 9;
      const th = i % 5 === 0 ? 9 : 5;
      ctx.beginPath();
      ctx.moveTo(tx, -rl.h / 2 + 1);
      ctx.lineTo(tx, -rl.h / 2 + th);
      ctx.stroke();
    }

    // Elliptical lighting stencil cutouts
    const holes = [-0.28, -0.06, 0.14, 0.33];
    holes.forEach((hf, idx) => {
      const hx = rl.w * hf;
      const hy = 4;
      ctx.fillStyle = '#121015';
      ctx.beginPath();
      if (idx === 0) {
        ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      } else if (idx === 1) {
        ctx.ellipse(hx, hy, 8, 5, 0, 0, Math.PI * 2);
      } else if (idx === 2) {
        ctx.moveTo(hx, hy - 5.5);
        ctx.lineTo(hx + 6.5, hy);
        ctx.lineTo(hx, hy + 5.5);
        ctx.lineTo(hx - 6.5, hy);
        ctx.closePath();
      } else {
        ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      }
      ctx.fill();
    });
    ctx.restore();
  }

  function drawObject(obj, isHovered) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.rotate(obj.angle || 0);
    const lift = isHovered ? 1.045 : 1;
    ctx.scale(lift, lift);

    ctx.shadowColor = isHovered ? 'rgba(232,168,73,0.34)' : 'rgba(0,0,0,0.62)';
    ctx.shadowBlur = isHovered ? 28 : 16;
    ctx.shadowOffsetY = isHovered ? 10 : 6;

    const hw = obj.w / 2;
    const hh = obj.h / 2;

    if (obj.kind === 'cue') {
      const gel = GEL_COLORS[obj.accent] || GEL_COLORS.amber;
      ctx.fillStyle = paperPattern || '#f2e9d6';
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Tiny vertical rule margin
      ctx.strokeStyle = 'rgba(182, 74, 74, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-hw + 14, -hh);
      ctx.lineTo(-hw + 14, hh);
      ctx.stroke();

      // Highlighted cue lines
      ctx.fillStyle = `rgba(${gel.rgb}, 0.28)`;
      ctx.fillRect(-hw + 18, -hh + 26, obj.w - 30, 8);
      ctx.fillStyle = 'rgba(42, 34, 28, 0.18)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-hw + 18, -hh + 40 + i * 10, obj.w - 34 - (i === 3 ? 22 : 0), 3);
      }

      // Colored cue tab at top-left
      ctx.fillStyle = gel.hex;
      ctx.fillRect(-hw + 8, -hh - 5, 36, 12);
      ctx.fillStyle = '#14110f';
      ctx.font = '700 8px "Noto Sans Mono CJK SC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(obj.cueNum || 'Q101', -hw + 26, -hh + 4);

      // Script title teaser
      ctx.fillStyle = '#201a14';
      ctx.font = '600 10.5px "Noto Serif CJK SC", serif';
      ctx.textAlign = 'left';
      const label = (obj.title || '').length > 9 ? obj.title.slice(0, 9) + '…' : (obj.title || '');
      ctx.fillText(label, -hw + 19, -hh + 33);

      // Translucent masking tape strip
      ctx.fillStyle = 'rgba(226, 208, 168, 0.56)';
      ctx.save();
      ctx.translate(hw - 12, -hh + 2);
      ctx.rotate(0.45);
      ctx.fillRect(-16, -5, 32, 10);
      ctx.restore();

      if (isHovered) {
        ctx.strokeStyle = gel.hex;
        ctx.lineWidth = 1.6;
        makeRoundedRect(-hw, -hh, obj.w, obj.h, 2);
        ctx.stroke();
      }
    } else if (obj.kind === 'playbill') {
      // Stacked bound season playbill programs
      ctx.fillStyle = '#1b161b';
      ctx.save();
      ctx.translate(-5, 5);
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#2d161b';
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Linen spine band
      ctx.fillStyle = '#1c0d11';
      ctx.fillRect(-hw, -hh, 18, obj.h);

      // Gold foil border & year
      ctx.strokeStyle = 'rgba(218, 182, 104, 0.58)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-hw + 24, -hh + 12, obj.w - 34, obj.h - 24);

      ctx.fillStyle = '#e8c97a';
      ctx.font = '700 11px "Noto Serif CJK SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('剧单 · 归档', 8, -2);
      ctx.font = '500 9px "Noto Sans Mono CJK SC", monospace';
      ctx.fillStyle = 'rgba(232, 201, 122, 0.72)';
      ctx.fillText(showYear.slice(0, 11), 8, 16);

      // Ribbon bookmark
      ctx.fillStyle = '#c9a252';
      ctx.fillRect(hw - 20, hh - 8, 6, 16);

      if (isHovered) {
        ctx.strokeStyle = '#e8c97a';
        ctx.lineWidth = 1.6;
        makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
        ctx.stroke();
      }
    } else if (obj.kind === 'memo') {
      ctx.fillStyle = '#e7cf8e';
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Black gaffer tape strips at top corners
      ctx.fillStyle = 'rgba(20, 19, 24, 0.88)';
      ctx.fillRect(-hw + 14, -hh - 4, 28, 10);
      ctx.fillRect(hw - 42, -hh - 4, 28, 10);

      ctx.fillStyle = '#2c2214';
      ctx.font = '700 10px "Noto Serif CJK SC", serif';
      ctx.textAlign = 'left';
      ctx.fillText('场记通告', -hw + 12, -hh + 26);

      ctx.fillStyle = 'rgba(44, 34, 20, 0.32)';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(-hw + 12, -hh + 38 + i * 11, obj.w - 28 - i * 8, 2.5);
      }

      if (isHovered) {
        ctx.strokeStyle = '#f2ead9';
        ctx.lineWidth = 1.5;
        makeRoundedRect(-hw, -hh, obj.w, obj.h, 2);
        ctx.stroke();
      }
    } else if (obj.kind === 'gels') {
      // Translucent fanned Rosco lighting-gel swatch deck
      ctx.shadowColor = 'transparent';
      const swatchKeys = ['lavender', 'cyan', 'magenta', 'amber'];
      swatchKeys.forEach((k, idx) => {
        const g = GEL_COLORS[k];
        ctx.save();
        ctx.translate(-hw + 22, 0);
        ctx.rotate(-0.34 + idx * 0.22);

        // Soft colored light pool cast onto obsidian desk
        ctx.fillStyle = `rgba(${g.rgb}, ${isHovered ? 0.26 : 0.14})`;
        ctx.beginPath();
        ctx.arc(obj.w * 0.36, 4, hh * 0.65, 0, Math.PI * 2);
        ctx.fill();

        // Translucent acetate gel sheet
        ctx.fillStyle = `rgba(${g.rgb}, 0.56)`;
        ctx.strokeStyle = `rgba(255,255,255,0.28)`;
        ctx.lineWidth = 0.8;
        makeRoundedRect(0, -hh * 0.44, obj.w * 0.72, hh * 0.78, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,252,245,0.92)';
        ctx.font = '700 8px "Noto Sans Mono CJK SC", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(g.code, obj.w * 0.67, hh * 0.22);
        ctx.restore();
      });

      // Brass split-pin brad holding the fan
      ctx.fillStyle = '#d9b86c';
      ctx.beginPath();
      ctx.arc(-hw + 22, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6c4f1c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-hw + 18, 0);
      ctx.lineTo(-hw + 26, 0);
      ctx.stroke();
    } else if (obj.kind === 'catframe') {
      // Miniature steel color-frame holder
      ctx.fillStyle = '#18171c';
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = isHovered ? '#e8a849' : 'rgba(242,234,217,0.22)';
      ctx.lineWidth = 1.4;
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
      ctx.stroke();

      const slotColors = ['#e59a3c', '#4ea5c7', '#c94d6d', '#9a7fd1'];
      const sw = (obj.w - 28) / 4;
      slotColors.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(-hw + 10 + i * (sw + 2.6), -hh + 10, sw, obj.h - 28);
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#d6c9b4';
      ctx.font = '600 9px "Noto Sans CJK SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('门类色片 · 分类', 0, hh - 6);
    } else if (obj.kind === 'stubs') {
      // Perforated neighboring theater playbill ticket stubs
      ctx.fillStyle = '#e7dcc4';
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Perforation line
      ctx.strokeStyle = 'rgba(34,28,22,0.4)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(-hw + 26, -hh);
      ctx.lineTo(-hw + 26, hh);
      ctx.stroke();
      ctx.setLineDash([]);

      // Brass clip bar
      ctx.fillStyle = '#b99347';
      ctx.fillRect(-16, -hh - 6, 32, 11);

      ctx.fillStyle = '#6c2432';
      ctx.fillRect(-hw + 32, -hh + 14, obj.w - 42, 14);
      ctx.fillStyle = '#f2ead9';
      ctx.font = '700 8.5px "Noto Serif CJK SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('ADMIT · 友邻', 10, -hh + 24);

      ctx.fillStyle = '#241e18';
      ctx.font = '600 9.5px "Noto Sans CJK SC", sans-serif';
      ctx.fillText('剧团票根', 10, 12);

      if (isHovered) {
        ctx.strokeStyle = '#e8a849';
        ctx.lineWidth = 1.6;
        makeRoundedRect(-hw, -hh, obj.w, obj.h, 3);
        ctx.stroke();
      }
    } else if (obj.kind === 'plaque') {
      // Engraved brass stage-door plaque
      const bg = ctx.createLinearGradient(-hw, -hh, hw, hh);
      bg.addColorStop(0, '#96722f');
      bg.addColorStop(0.5, '#e2c276');
      bg.addColorStop(1, '#7a5920');
      ctx.fillStyle = bg;
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 4);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      ctx.strokeStyle = 'rgba(42, 28, 10, 0.55)';
      ctx.lineWidth = 1.2;
      makeRoundedRect(-hw + 4, -hh + 4, obj.w - 8, obj.h - 8, 2);
      ctx.stroke();

      // 4 brass corner screws
      [[-hw + 9, -hh + 9], [hw - 9, -hh + 9], [-hw + 9, hh - 9], [hw - 9, hh - 9]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#4e3914';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#241908';
      ctx.font = '700 8px "Noto Sans Mono CJK SC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('STAGE DOOR', 0, -4);
      ctx.font = '700 11px "Noto Serif CJK SC", serif';
      ctx.fillText('关于 · 铭牌', 0, 12);

      if (isHovered) {
        ctx.strokeStyle = '#fff3cf';
        ctx.lineWidth = 1.5;
        makeRoundedRect(-hw, -hh, obj.w, obj.h, 4);
        ctx.stroke();
      }
    } else if (obj.kind === 'book') {
      // Open backstage cast & audience signature book
      ctx.fillStyle = '#261816';
      makeRoundedRect(-hw, -hh, obj.w, obj.h, 4);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Left & right open pages
      ctx.fillStyle = '#efe5cf';
      ctx.fillRect(-hw + 8, -hh + 7, hw - 11, obj.h - 14);
      ctx.fillStyle = '#f6eedc';
      ctx.fillRect(3, -hh + 7, hw - 11, obj.h - 14);

      // Center binding shadow
      const spine = ctx.createLinearGradient(-8, 0, 8, 0);
      spine.addColorStop(0, 'rgba(30,20,14,0)');
      spine.addColorStop(0.5, 'rgba(30,20,14,0.42)');
      spine.addColorStop(1, 'rgba(30,20,14,0)');
      ctx.fillStyle = spine;
      ctx.fillRect(-8, -hh + 7, 16, obj.h - 14);

      // Subtle ruled lines & signatures
      ctx.strokeStyle = 'rgba(42, 34, 28, 0.24)';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 4; i++) {
        const ly = -hh + 26 + i * 16;
        ctx.beginPath();
        ctx.moveTo(-hw + 16, ly);
        ctx.lineTo(-10, ly);
        ctx.moveTo(10, ly);
        ctx.lineTo(hw - 16, ly);
        ctx.stroke();
      }

      ctx.fillStyle = '#2d231a';
      ctx.font = '600 9.5px "Noto Serif CJK SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('签名簿', -hw * 0.45, hh - 16);
      ctx.fillText('留言板', hw * 0.45, hh - 16);

      // Resting fountain pen silhouette
      ctx.save();
      ctx.translate(hw * 0.22, -hh * 0.2);
      ctx.rotate(0.55);
      ctx.fillStyle = '#19171d';
      ctx.fillRect(-26, -2.5, 48, 5);
      ctx.fillStyle = '#d4af5c';
      ctx.fillRect(14, -2.5, 8, 5);
      ctx.restore();

      if (isHovered) {
        ctx.strokeStyle = '#e8a849';
        ctx.lineWidth = 1.6;
        makeRoundedRect(-hw, -hh, obj.w, obj.h, 4);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawSpotlightsAndHaze() {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Subtle ambient cool violet/cyan rim light from upper left
    const leftPool = ctx.createRadialGradient(
      width * 0.16, height * 0.22, 10,
      width * 0.2, height * 0.36, Math.max(width, height) * 0.44
    );
    leftPool.addColorStop(0, 'rgba(130, 110, 204, 0.16)');
    leftPool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = leftPool;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm tungsten key cone sweeping from upper center-right toward pointer
    const tx = spot.x * width;
    const ty = spot.y * height;
    const srcX = width * 0.52;
    const srcY = -40;

    const beamGrad = ctx.createLinearGradient(srcX, srcY, tx, ty);
    beamGrad.addColorStop(0, `rgba(${spot.rgb}, 0.24)`);
    beamGrad.addColorStop(0.55, `rgba(${spot.rgb}, 0.10)`);
    beamGrad.addColorStop(1, `rgba(${spot.rgb}, 0.0)`);

    const spread = isMobile ? 120 : 210;
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(srcX - 24, srcY);
    ctx.lineTo(srcX + 24, srcY);
    ctx.lineTo(tx + spread, ty + spread * 0.45);
    ctx.lineTo(tx - spread, ty + spread * 0.45);
    ctx.closePath();
    ctx.fill();

    // Soft circular follow-spot pool on the plotting desk
    const poolR = isMobile ? 155 : 240;
    const pool = ctx.createRadialGradient(tx, ty, 6, tx, ty, poolR);
    pool.addColorStop(0, `rgba(${spot.rgb}, ${hoveredId ? 0.26 : 0.18})`);
    pool.addColorStop(0.45, `rgba(${spot.rgb}, 0.08)`);
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(tx, ty, poolR, 0, Math.PI * 2);
    ctx.fill();

    // Slow illuminated dust motes drifting inside beams
    dustMotes.forEach((m) => {
      const mx = m.x * width;
      const my = m.y * height;
      const dist = Math.hypot(mx - tx, my - ty);
      const boost = dist < poolR * 1.15 ? 1 : 0.18;
      const twinkle = 0.65 + 0.35 * Math.sin(frameTime * 1.6 + m.phase);
      ctx.fillStyle = `rgba(255, 232, 186, ${m.alpha * boost * twinkle})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  function hitTest(px, py) {
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      const dx = px - o.x;
      const dy = py - o.y;
      const cos = Math.cos(-(o.angle || 0));
      const sin = Math.sin(-(o.angle || 0));
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const pad = isMobile ? 8 : 6;
      if (Math.abs(lx) <= o.w / 2 + pad && Math.abs(ly) <= o.h / 2 + pad) {
        return o;
      }
    }
    return null;
  }

  function updatePill(obj) {
    if (!pillEl) return;
    if (!obj) {
      pillEl.hidden = true;
      pillEl.classList.remove('is-visible');
      return;
    }
    pillMetaEl.textContent = obj.meta || '';
    pillTitleEl.textContent = obj.title || '';
    if (pillActionEl) {
      pillActionEl.href = obj.url || '/';
      pillActionEl.hidden = !isMobile;
    }
    const px = Math.min(Math.max(obj.x, 128), width - 128);
    const py = obj.y - obj.h / 2 - 22 > 54 ? obj.y - obj.h / 2 - 14 : obj.y + obj.h / 2 + 54;
    pillEl.style.left = px + 'px';
    pillEl.style.top = py + 'px';
    pillEl.hidden = false;
    requestAnimationFrame(() => pillEl.classList.add('is-visible'));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildLayout();
  }

  function render(ts) {
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
    lastTs = ts;
    frameTime += dt;

    // Gentle breathing spotlight drift when pointer idle
    const targetX = pointer.active ? pointer.x : 0.5 + Math.sin(frameTime * 0.25) * 0.07;
    const targetY = pointer.active ? pointer.y : 0.42 + Math.cos(frameTime * 0.19) * 0.05;
    spot.x += (targetX - spot.x) * Math.min(1, dt * 4.5);
    spot.y += (targetY - spot.y) * Math.min(1, dt * 4.5);

    dustMotes.forEach((m) => {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
    });

    drawTableSurface();
    drawProsceniumModelBox();
    drawBrassRuler();

    // Draw non-hovered objects first, then hovered on top
    objects.forEach((o) => {
      if (o.id !== hoveredId && o.id !== selectedMobileId) {
        drawObject(o, false);
      }
    });
    objects.forEach((o) => {
      if (o.id === hoveredId || o.id === selectedMobileId) {
        drawObject(o, true);
      }
    });

    drawSpotlightsAndHaze();
    rafId = requestAnimationFrame(render);
  }

  function handlePointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointer.x = x / width;
    pointer.y = y / height;
    pointer.active = true;

    const hit = hitTest(x, y);
    if (hit) {
      hoveredId = hit.id;
      canvas.style.cursor = 'pointer';
      const g = hit.accent && GEL_COLORS[hit.accent] ? GEL_COLORS[hit.accent] : primaryGel;
      spot.rgb = g.rgb;
      updatePill(hit);
    } else {
      hoveredId = null;
      canvas.style.cursor = 'default';
      spot.rgb = primaryGel.rgb;
      if (!selectedMobileId) updatePill(null);
    }
  }

  function handlePointerLeave() {
    pointer.active = false;
    hoveredId = null;
    spot.rgb = primaryGel.rgb;
    if (!selectedMobileId) updatePill(null);
  }

  function handlePointerDown(e) {
    pointer.downX = e.clientX;
    pointer.downY = e.clientY;
  }

  function handleClick(e) {
    const moved = Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY);
    if (moved > 12) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = hitTest(x, y);

    if (!hit) {
      selectedMobileId = null;
      updatePill(null);
      return;
    }

    if (isMobile) {
      if (selectedMobileId === hit.id) {
        window.location.href = hit.url;
      } else {
        selectedMobileId = hit.id;
        pointer.x = hit.x / width;
        pointer.y = hit.y / height;
        pointer.active = true;
        const g = hit.accent && GEL_COLORS[hit.accent] ? GEL_COLORS[hit.accent] : primaryGel;
        spot.rgb = g.rgb;
        updatePill(hit);
      }
    } else {
      window.location.href = hit.url;
    }
  }

  // Expose light-plot blueprint hook for automated QA & debugging
  window.__PROSCENIUM_STAGE__ = {
    getObjects: () => objects.map((o) => ({ id: o.id, kind: o.kind, url: o.url, x: o.x, y: o.y, w: o.w, h: o.h })),
    focusObject: (id) => {
      const o = objects.find((item) => item.id === id);
      if (o) {
        hoveredId = o.id;
        pointer.x = o.x / width;
        pointer.y = o.y / height;
        pointer.active = true;
        updatePill(o);
      }
    }
  };

  buildTextures();
  resize();
  window.addEventListener('resize', resize, { passive: true });
  canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
  canvas.addEventListener('pointerleave', handlePointerLeave, { passive: true });
  canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });
  canvas.addEventListener('click', handleClick);

  rafId = requestAnimationFrame(render);
})();
