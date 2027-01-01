(function () {
  'use strict';

  const canvas = document.getElementById('newsroom-desk');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const data = window.__TYPEWRITER_DESK__ || {
    siteTitle: '知予札记',
    masthead: '知予编辑室 · DESK NO. 28',
    edition: 'VOL. IV · NO. 28',
    showCoffeeRing: true,
    posts: [],
    years: [],
    categories: ['报道', '专栏', '评论', '速记'],
    memosCount: 0,
    linksCount: 0
  };

  let width = 1200;
  let height = 800;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let hoveredId = null;
  let hoverProgress = {};
  let rafId = null;
  let hotspots = [];
  let woodPatternCanvas = null;
  let paperPatternCanvas = null;
  let lastTheme = '';

  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildTextures(dark) {
    // 1. Aged newsroom oak wood grain texture
    const wc = document.createElement('canvas');
    wc.width = 512;
    wc.height = 512;
    const wctx = wc.getContext('2d');
    const rand = mulberry32(2819);

    wctx.fillStyle = dark ? '#1a1410' : '#4a3525';
    wctx.fillRect(0, 0, 512, 512);

    // Horizontal planks
    const plankCount = 4;
    const plankH = 512 / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const py = p * plankH;
      const toneShift = (rand() - 0.5) * (dark ? 10 : 18);
      const r = Math.max(0, Math.min(255, (dark ? 28 : 78) + toneShift));
      const g = Math.max(0, Math.min(255, (dark ? 21 : 56) + toneShift * 0.72));
      const b = Math.max(0, Math.min(255, (dark ? 16 : 38) + toneShift * 0.5));
      wctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      wctx.fillRect(0, py, 512, plankH);

      // Fine wood fibers
      for (let i = 0; i < 190; i++) {
        const y = py + rand() * plankH;
        const alpha = (dark ? 0.06 : 0.08) + rand() * 0.08;
        wctx.strokeStyle = rand() > 0.35
          ? `rgba(${dark ? 10 : 38}, ${dark ? 7 : 24}, ${dark ? 5 : 15}, ${alpha})`
          : `rgba(${dark ? 62 : 128}, ${dark ? 48 : 96}, ${dark ? 35 : 64}, ${alpha * 0.75})`;
        wctx.lineWidth = 0.6 + rand() * 1.4;
        wctx.beginPath();
        wctx.moveTo(0, y);
        for (let x = 0; x <= 512; x += 64) {
          const wave = Math.sin((x / 512) * Math.PI * 2 + p * 1.9 + i * 0.1) * (1.2 + rand() * 1.4);
          wctx.lineTo(x, y + wave);
        }
        wctx.stroke();
      }

      // Plank seam
      wctx.fillStyle = dark ? 'rgba(0,0,0,0.42)' : 'rgba(24,15,9,0.42)';
      wctx.fillRect(0, py + plankH - 1.5, 512, 1.5);
      wctx.fillStyle = dark ? 'rgba(255,230,200,0.03)' : 'rgba(255,235,205,0.06)';
      wctx.fillRect(0, py, 512, 1);
    }
    woodPatternCanvas = wc;

    // 2. Cream cotton bond paper fiber texture
    const pc = document.createElement('canvas');
    pc.width = 256;
    pc.height = 256;
    const pctx = pc.getContext('2d');
    const prand = mulberry32(8402);
    pctx.fillStyle = dark ? '#26221c' : '#f7f1e1';
    pctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 650; i++) {
      const x = prand() * 256;
      const y = prand() * 256;
      const len = 1 + prand() * 4;
      const ang = prand() * Math.PI * 2;
      pctx.strokeStyle = dark
        ? `rgba(255,244,220,${0.015 + prand() * 0.03})`
        : `rgba(120,98,68,${0.025 + prand() * 0.04})`;
      pctx.lineWidth = 0.6;
      pctx.beginPath();
      pctx.moveTo(x, y);
      pctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      pctx.stroke();
    }
    paperPatternCanvas = pc;
    lastTheme = dark ? 'dark' : 'light';
  }

  function roundedRect(c, x, y, w, h, r) {
    c.beginPath();
    if (typeof c.roundRect === 'function') {
      c.roundRect(x, y, w, h, r);
    } else {
      const rr = Array.isArray(r) ? Math.min(r[0] || 0, w / 2, h / 2) : Math.min(r, w / 2, h / 2);
      c.moveTo(x + rr, y);
      c.arcTo(x + w, y, x + w, y + h, rr);
      c.arcTo(x + w, y + h, x, y + h, rr);
      c.arcTo(x, y + h, x, y, rr);
      c.arcTo(x, y, x + w, y, rr);
      c.closePath();
    }
  }

  function fillPaper(x, y, w, h, r, tint) {
    ctx.save();
    roundedRect(ctx, x, y, w, h, r);
    ctx.clip();
    if (paperPatternCanvas) {
      const pat = ctx.createPattern(paperPatternCanvas, 'repeat');
      ctx.fillStyle = pat || (isDark() ? '#26221c' : '#f7f1e1');
    } else {
      ctx.fillStyle = isDark() ? '#26221c' : '#f7f1e1';
    }
    ctx.fillRect(x, y, w, h);
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  function drawCoffeeRing(cx, cy, radius, dark) {
    if (!data.showCoffeeRing) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.4);
    const alpha = dark ? 0.14 : 0.22;
    ctx.strokeStyle = dark ? `rgba(110,74,42,${alpha})` : `rgba(68,38,16,${alpha})`;
    ctx.lineWidth = radius * 0.085;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.15, Math.PI * 1.92);
    ctx.stroke();

    ctx.strokeStyle = dark ? `rgba(92,58,32,${alpha * 0.7})` : `rgba(88,52,24,${alpha * 0.65})`;
    ctx.lineWidth = radius * 0.04;
    ctx.beginPath();
    ctx.ellipse(2, -1.5, radius * 1.03, radius * 0.96, 0.3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = dark ? 'rgba(92,58,32,0.035)' : 'rgba(72,42,18,0.05)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPencil(x, y, len, angle, bodyHex, tipHex, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Shadow
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.48)' : 'rgba(20,12,6,0.34)';
    ctx.beginPath();
    ctx.roundRect(-len / 2 + 5, 5, len, 11, 4);
    ctx.fill();

    // Hexagonal shaft (3 shaded facets)
    const h = 9;
    ctx.fillStyle = bodyHex;
    ctx.fillRect(-len / 2, -h / 2, len - 24, h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-len / 2, -h / 2, len - 24, h * 0.32);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-len / 2, h * 0.16, len - 24, h * 0.34);

    // Gold ferrule & eraser at left
    ctx.fillStyle = '#c9a354';
    ctx.fillRect(-len / 2 - 11, -h / 2, 11, h);
    ctx.fillStyle = '#9e8040';
    ctx.fillRect(-len / 2 - 8, -h / 2, 2, h);
    ctx.fillStyle = '#c97c74';
    ctx.beginPath();
    ctx.roundRect(-len / 2 - 17, -h / 2 + 0.6, 7, h - 1.2, [3, 0, 0, 3]);
    ctx.fill();

    // Sharpened wood cone at right
    ctx.fillStyle = '#d9be92';
    ctx.beginPath();
    ctx.moveTo(len / 2 - 24, -h / 2);
    ctx.lineTo(len / 2, 0);
    ctx.lineTo(len / 2 - 24, h / 2);
    ctx.closePath();
    ctx.fill();

    // Colored wax/graphite tip
    ctx.fillStyle = tipHex;
    ctx.beginPath();
    ctx.moveTo(len / 2 - 8, -1.7);
    ctx.lineTo(len / 2, 0);
    ctx.lineTo(len / 2 - 8, 1.7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawRibbonSpool(cx, cy, r, isLeft, dark) {
    ctx.save();
    ctx.translate(cx, cy);

    // Recessed well
    ctx.fillStyle = '#121412';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.14, 0, Math.PI * 2);
    ctx.fill();

    // Outer brass/steel flange
    const rim = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    rim.addColorStop(0, '#5a6058');
    rim.addColorStop(0.55, '#2b302b');
    rim.addColorStop(1, '#141714');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Wound bicolor ink ribbon edge (black outer, subtle red lower ring)
    ctx.strokeStyle = isLeft ? '#9c2420' : '#1b1a19';
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isLeft ? '#181817' : '#a82a24';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Spool cutouts
    ctx.fillStyle = '#101210';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.35;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center brass spindle nut
    const nut = ctx.createRadialGradient(-2, -2, 1, 0, 0, r * 0.2);
    nut.addColorStop(0, '#ebd08a');
    nut.addColorStop(0.7, '#a88136');
    nut.addColorStop(1, '#5e4519');
    ctx.fillStyle = nut;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Subtle red dot indicator on spool
    ctx.fillStyle = dark ? '#df5348' : '#b82d26';
    ctx.beginPath();
    ctx.arc(0, -r * 0.85, Math.max(1.8, r * 0.055), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function computeLayout(w, h) {
    const portrait = w < 768 || h > w * 1.15;
    hotspots = [];

    const posts = data.posts || [];
    const primaryPost = posts[0] || {
      title: '编辑室发稿测试页',
      slug: '',
      url: (document.documentElement.dataset.postList || "/post/"),
      date: '2026-12-31',
      category: '专栏'
    };

    const slipPosts = posts.slice(1, 4);

    if (portrait) {
      // Mobile portrait layout (390×844 tuned)
      const twW = Math.min(w * 0.92, 368);
      const twH = twW * 0.62;
      const twX = (w - twW) / 2;
      const twY = h - twH - 62;

      const paperW = twW * 0.72;
      const paperH = Math.min(h * 0.34, 290);
      const paperX = (w - paperW) / 2;
      const paperY = twY - paperH + 46;

      // Hotspots (every target >= 44×44)
      hotspots.push({
        id: 'archives',
        type: 'archives',
        label: '剪报归档',
        sub: (data.years.length || 1) + ' 年旧报',
        url: '/archives/',
        x: 16,
        y: 26,
        w: Math.max(122, w * 0.34),
        h: 96,
        angle: -0.05
      });

      hotspots.push({
        id: 'memos',
        type: 'memos',
        label: '电讯便条',
        sub: (data.memosCount || 0) + ' 条速电',
        url: '/memos/',
        x: w - Math.max(126, w * 0.35) - 14,
        y: 24,
        w: Math.max(126, w * 0.35),
        h: 92,
        angle: 0.04
      });

      hotspots.push({
        id: 'post-main',
        type: 'main-sheet',
        label: primaryPost.title,
        sub: primaryPost.slug || primaryPost.date || 'HEADLINE',
        url: primaryPost.url || (document.documentElement.dataset.postList || "/post/"),
        x: paperX,
        y: paperY,
        w: paperW,
        h: paperH,
        angle: 0
      });

      // Tabs peeking right edge
      hotspots.push({
        id: 'categories',
        type: 'tabs',
        label: '栏目标签',
        sub: '报道 · 专栏 · 评论 · 速记',
        url: '/categories/',
        x: w - 68,
        y: paperY + 28,
        w: 64,
        h: 170,
        angle: 0
      });

      // Secondary slip on left
      if (slipPosts[0]) {
        hotspots.push({
          id: 'slip-0',
          type: 'slip',
          post: slipPosts[0],
          label: slipPosts[0].title,
          sub: slipPosts[0].date || slipPosts[0].slug,
          url: slipPosts[0].url,
          x: 12,
          y: paperY + 62,
          w: 76,
          h: 108,
          angle: -0.14
        });
      }

      // Press card lower-left
      hotspots.push({
        id: 'links',
        type: 'presscard',
        label: '驻站名片',
        sub: (data.linksCount || 0) + ' 位同行',
        url: '/links/',
        x: 16,
        y: h - 54,
        w: 112,
        h: 44,
        angle: -0.02
      });

      // Brass masthead on typewriter
      hotspots.push({
        id: 'about',
        type: 'masthead',
        label: '社论铭牌 · 关于',
        sub: data.masthead,
        url: '/about/',
        x: twX + twW * 0.24,
        y: twY + twH * 0.42,
        w: twW * 0.52,
        h: 44,
        angle: 0
      });

      // Guestbook tray bottom-center-right
      hotspots.push({
        id: 'guestbook',
        type: 'tray',
        label: '读者来函',
        sub: '留言信盘',
        url: '/guestbook/',
        x: w - 166,
        y: h - 54,
        w: 108,
        h: 44,
        angle: 0
      });

      return { portrait: true, twX, twY, twW, twH, paperX, paperY, paperW, paperH };
    }

    // Desktop overhead landscape layout
    const scale = Math.min(w / 1280, h / 820);
    const twW = Math.min(540 * scale, w * 0.48);
    const twH = twW * 0.56;
    const twX = (w - twW) / 2;
    const twY = h - twH - 18;

    const paperW = twW * 0.68;
    const paperH = Math.min(340 * scale, h * 0.46);
    const paperX = (w - paperW) / 2;
    const paperY = twY - paperH + twH * 0.24;

    // 1. Bound newspaper clippings archive (upper-left)
    hotspots.push({
      id: 'archives',
      type: 'archives',
      label: '剪报归档',
      sub: (data.years.length || 1) + ' 年旧报 · /archives/',
      url: '/archives/',
      x: Math.max(36, w * 0.055),
      y: Math.max(38, h * 0.075),
      w: Math.max(190, 225 * scale),
      h: Math.max(150, 178 * scale),
      angle: -0.06
    });

    // 2. Press-wire yellow teletype memo strips (upper-right)
    hotspots.push({
      id: 'memos',
      type: 'memos',
      label: '电讯便条',
      sub: (data.memosCount || 0) + ' 条速电 · /memos/',
      url: '/memos/',
      x: w - Math.max(210, 240 * scale) - Math.max(38, w * 0.055),
      y: Math.max(40, h * 0.08),
      w: Math.max(185, 215 * scale),
      h: Math.max(132, 152 * scale),
      angle: 0.05
    });

    // 3. Main manuscript sheet protruding from typewriter platen
    hotspots.push({
      id: 'post-main',
      type: 'main-sheet',
      label: primaryPost.title,
      sub: (primaryPost.slug || 'dispatch') + ' · ' + (primaryPost.date || ''),
      url: primaryPost.url || (document.documentElement.dataset.postList || "/post/"),
      x: paperX,
      y: paperY,
      w: paperW,
      h: paperH,
      angle: 0
    });

    // 4. Stacked dispatch slips left & right of platen
    if (slipPosts[0]) {
      hotspots.push({
        id: 'slip-0',
        type: 'slip',
        post: slipPosts[0],
        label: slipPosts[0].title,
        sub: (slipPosts[0].slug || 'draft') + ' · ' + (slipPosts[0].date || ''),
        url: slipPosts[0].url,
        x: Math.max(44, twX - 188 * scale),
        y: twY - 125 * scale,
        w: Math.max(145, 165 * scale),
        h: Math.max(176, 200 * scale),
        angle: -0.11
      });
    }
    if (slipPosts[1]) {
      hotspots.push({
        id: 'slip-1',
        type: 'slip',
        post: slipPosts[1],
        label: slipPosts[1].title,
        sub: (slipPosts[1].slug || 'draft') + ' · ' + (slipPosts[1].date || ''),
        url: slipPosts[1].url,
        x: Math.min(w - 196 * scale, twX + twW + 24 * scale),
        y: twY - 140 * scale,
        w: Math.max(142, 160 * scale),
        h: Math.max(172, 195 * scale),
        angle: 0.08
      });
    }

    // 5. Copy-desk color tabs (报道 / 专栏 / 评论 / 速记) on far right edge
    hotspots.push({
      id: 'categories',
      type: 'tabs',
      label: '校对台分栏与标签',
      sub: '报道 · 专栏 · 评论 · 速记',
      url: '/categories/',
      x: w - Math.max(122, 138 * scale),
      y: h * 0.34,
      w: Math.max(114, 132 * scale),
      h: Math.max(200, 232 * scale),
      angle: 0
    });

    // 6. Side correspondent press-card stubs (lower-left)
    hotspots.push({
      id: 'links',
      type: 'presscard',
      label: '驻站记者名片',
      sub: (data.linksCount || 0) + ' 张同行证件 · /links/',
      url: '/links/',
      x: Math.max(42, w * 0.058),
      y: h - Math.max(148, 164 * scale),
      w: Math.max(178, 205 * scale),
      h: Math.max(106, 118 * scale),
      angle: -0.05
    });

    // 7. Open letters-to-the-editor correspondence tray (lower-right)
    hotspots.push({
      id: 'guestbook',
      type: 'tray',
      label: '读者来函信盘',
      sub: '致编者 · /guestbook/',
      url: '/guestbook/',
      x: w - Math.max(206, 228 * scale) - Math.max(36, w * 0.048),
      y: h - Math.max(150, 166 * scale),
      w: Math.max(182, 208 * scale),
      h: Math.max(110, 122 * scale),
      angle: 0.03
    });

    // 8. Stamped brass desk masthead plate on typewriter front face
    hotspots.push({
      id: 'about',
      type: 'masthead',
      label: '社论铭牌 · 关于',
      sub: data.masthead + ' · /about/',
      url: '/about/',
      x: twX + twW * 0.25,
      y: twY + twH * 0.44,
      w: twW * 0.5,
      h: Math.max(42, 48 * scale),
      angle: 0
    });

    // Subtle secondary tag tab directly below copy-desk tabs
    hotspots.push({
      id: 'tags',
      type: 'tag-stamp',
      label: '版面标签印戳',
      sub: '/tags/',
      url: '/tags/',
      x: w - Math.max(122, 138 * scale),
      y: h * 0.34 + Math.max(200, 232 * scale) + 8,
      w: Math.max(114, 132 * scale),
      h: 44,
      angle: 0
    });

    return { portrait: false, twX, twY, twW, twH, paperX, paperY, paperW, paperH, scale };
  }

  function drawArchives(h, lift, dark) {
    ctx.save();
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2 - lift * 6);
    ctx.rotate(h.angle);

    // Drop shadow
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.58)' : 'rgba(20,12,6,0.40)';
    roundedRect(ctx, -h.w / 2 + 8, -h.h / 2 + 10 + lift * 4, h.w, h.h, 3);
    ctx.fill();

    // Lower stacked newsprint sheets
    for (let i = 2; i >= 0; i--) {
      const off = i * 4;
      ctx.save();
      ctx.rotate((i - 1) * 0.025);
      fillPaper(
        -h.w / 2 + off,
        -h.h / 2 + off,
        h.w - 4,
        h.h - 4,
        2,
        dark ? 'rgba(20,16,12,0.2)' : 'rgba(218,205,176,0.45)'
      );
      ctx.strokeStyle = dark ? 'rgba(220,200,168,0.16)' : 'rgba(110,92,66,0.34)';
      ctx.lineWidth = 1;
      roundedRect(ctx, -h.w / 2 + off, -h.h / 2 + off, h.w - 4, h.h - 4, 2);
      ctx.stroke();
      ctx.restore();
    }

    // Masthead line on clipped broadsheet
    const ink = dark ? '#dcd1bd' : '#26211c';
    const red = dark ? '#df5348' : '#b22c25';
    ctx.fillStyle = ink;
    ctx.fillRect(-h.w / 2 + 16, -h.h / 2 + 24, h.w - 36, 2.5);
    ctx.fillStyle = red;
    ctx.font = `700 ${Math.max(10, Math.round(h.w * 0.072))}px "Noto Serif CJK SC", "Songti SC", serif`;
    ctx.fillText('旧报剪辑册', -h.w / 2 + 16, -h.h / 2 + 44);
    ctx.fillStyle = dark ? 'rgba(220,209,189,0.55)' : 'rgba(60,52,44,0.68)';
    ctx.font = `500 ${Math.max(9, Math.round(h.w * 0.048))}px "Noto Sans Mono CJK SC", monospace`;
    const yearsStr = (data.years && data.years.length ? data.years.slice(0, 3).join(' · ') : '2026');
    ctx.fillText(yearsStr, -h.w / 2 + 16, -h.h / 2 + 60);

    // Faux newsprint columns
    for (let col = 0; col < 2; col++) {
      const cx = -h.w / 2 + 16 + col * ((h.w - 44) / 2 + 8);
      const cw = (h.w - 48) / 2;
      for (let r = 0; r < 6; r++) {
        ctx.fillStyle = dark ? 'rgba(220,209,189,0.22)' : 'rgba(42,36,30,0.25)';
        ctx.fillRect(cx, -h.h / 2 + 76 + r * 9, cw * (r === 5 ? 0.65 : 1), 2.5);
      }
    }

    // Binding twine & brass brad
    ctx.strokeStyle = dark ? '#9c8358' : '#7a5c32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-h.w / 2, 12);
    ctx.lineTo(h.w / 2 - 4, 12);
    ctx.stroke();

    ctx.fillStyle = '#c8a156';
    ctx.beginPath();
    ctx.arc(-h.w / 2 + 18, 12, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Small year label sticker
    ctx.fillStyle = dark ? '#3a2b1d' : '#efe1b6';
    ctx.fillRect(h.w / 2 - 58, h.h / 2 - 30, 44, 18);
    ctx.strokeStyle = red;
    ctx.lineWidth = 1;
    ctx.strokeRect(h.w / 2 - 58, h.h / 2 - 30, 44, 18);
    ctx.fillStyle = red;
    ctx.font = '700 9px "Noto Sans Mono CJK SC", monospace';
    ctx.fillText(String((data.years && data.years[0]) || '2026'), h.w / 2 - 50, h.h / 2 - 18);

    ctx.restore();
  }

  function drawMemos(h, lift, dark) {
    ctx.save();
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2 - lift * 6);
    ctx.rotate(h.angle);

    // Shadow
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.52)' : 'rgba(20,12,6,0.34)';
    roundedRect(ctx, -h.w / 2 + 6, -h.h / 2 + 8 + lift * 4, h.w, h.h, 2);
    ctx.fill();

    // Teletype yellow strip body
    ctx.fillStyle = dark ? '#4d4324' : '#f2df96';
    roundedRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 2);
    ctx.fill();

    ctx.strokeStyle = dark ? 'rgba(242,223,150,0.22)' : 'rgba(130,104,42,0.36)';
    ctx.lineWidth = 1;
    roundedRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 2);
    ctx.stroke();

    // Tractor-feed sprocket holes on both margins
    ctx.fillStyle = dark ? '#1a1410' : '#2f3d33';
    for (let y = -h.h / 2 + 12; y < h.h / 2 - 8; y += 14) {
      ctx.beginPath();
      ctx.arc(-h.w / 2 + 8, y, 2.4, 0, Math.PI * 2);
      ctx.arc(h.w / 2 - 8, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Perforated rule & header
    const red = dark ? '#f06e63' : '#b22c25';
    const ink = dark ? '#f3e7bc' : '#312817';
    ctx.strokeStyle = red;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(-h.w / 2 + 18, -h.h / 2 + 28);
    ctx.lineTo(h.w / 2 - 18, -h.h / 2 + 28);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = red;
    ctx.font = '700 10px "Noto Sans Mono CJK SC", monospace';
    ctx.fillText('PRESS-WIRE · 电讯', -h.w / 2 + 20, -h.h / 2 + 20);

    // Faux teletype lines
    ctx.fillStyle = ink;
    for (let i = 0; i < 5; i++) {
      const ly = -h.h / 2 + 44 + i * 16;
      if (ly > h.h / 2 - 16) break;
      ctx.globalAlpha = 0.65 - i * 0.06;
      ctx.fillRect(-h.w / 2 + 20, ly, (h.w - 42) * (i === 4 ? 0.56 : 0.92 - (i % 2) * 0.14), 2.8);
    }
    ctx.globalAlpha = 1;

    // Red pushpin at top center
    const pin = ctx.createRadialGradient(-2, -h.h / 2 + 5, 1, 0, -h.h / 2 + 7, 6.5);
    pin.addColorStop(0, '#f26a62');
    pin.addColorStop(1, '#7a1914');
    ctx.fillStyle = pin;
    ctx.beginPath();
    ctx.arc(0, -h.h / 2 + 7, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSlip(h, lift, dark) {
    ctx.save();
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2 - lift * 12);
    ctx.rotate(h.angle * (1 - lift * 0.45));

    ctx.fillStyle = dark ? 'rgba(0,0,0,0.52)' : 'rgba(20,12,6,0.34)';
    roundedRect(ctx, -h.w / 2 + 5, -h.h / 2 + 8 + lift * 6, h.w, h.h, 2);
    ctx.fill();

    fillPaper(-h.w / 2, -h.h / 2, h.w, h.h, 2, dark ? 'rgba(30,26,22,0.12)' : 'rgba(244,236,216,0.3)');
    ctx.strokeStyle = dark ? 'rgba(235,222,196,0.16)' : 'rgba(98,84,64,0.28)';
    ctx.lineWidth = 1;
    roundedRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 2);
    ctx.stroke();

    // Brass paperclip at top edge
    ctx.strokeStyle = '#c29e53';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-h.w / 2 + 22, -h.h / 2 - 4);
    ctx.lineTo(-h.w / 2 + 22, -h.h / 2 + 18);
    ctx.arc(-h.w / 2 + 26.5, -h.h / 2 + 18, 4.5, Math.PI, 0, true);
    ctx.lineTo(-h.w / 2 + 31, -h.h / 2 - 2);
    ctx.stroke();

    const ink = dark ? '#e6dcc8' : '#221e1a';
    const red = dark ? '#df5348' : '#b22c25';

    // Category stamp
    ctx.fillStyle = red;
    ctx.font = '700 9px "Noto Sans Mono CJK SC", monospace';
    const cat = (h.post && h.post.category) || 'DISPATCH';
    ctx.fillText('[' + cat + ']', -h.w / 2 + 14, -h.h / 2 + 34);

    // Slip title (truncated cleanly)
    ctx.fillStyle = ink;
    ctx.font = '600 12px "Noto Serif CJK SC", "Songti SC", serif';
    const title = (h.post && h.post.title) || '稿件';
    const maxChars = Math.max(6, Math.floor((h.w - 28) / 12));
    const line1 = title.slice(0, maxChars);
    const line2 = title.slice(maxChars, maxChars * 2);
    ctx.fillText(line1, -h.w / 2 + 14, -h.h / 2 + 56);
    if (line2) ctx.fillText(line2 + (title.length > maxChars * 2 ? '…' : ''), -h.w / 2 + 14, -h.h / 2 + 74);

    // Typewriter lines
    for (let i = 0; i < 6; i++) {
      const ly = -h.h / 2 + 96 + i * 11;
      if (ly > h.h / 2 - 14) break;
      ctx.fillStyle = dark ? 'rgba(230,220,200,0.22)' : 'rgba(34,30,26,0.22)';
      ctx.fillRect(-h.w / 2 + 14, ly, (h.w - 28) * (i === 5 ? 0.55 : 0.92), 2);
    }

    // Red copy-edit proof tick
    ctx.strokeStyle = red;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(h.w / 2 - 28, h.h / 2 - 24);
    ctx.lineTo(h.w / 2 - 14, h.h / 2 - 24);
    ctx.stroke();

    ctx.restore();
  }

  function drawCopyDeskTabs(h, lift, dark) {
    const colors = [
      { label: '报道', fill: dark ? '#6e2823' : '#b8322a', text: '#faf3e4' },
      { label: '专栏', fill: dark ? '#2a4b69' : '#24588a', text: '#faf3e4' },
      { label: '评论', fill: dark ? '#6b5324' : '#b88c34', text: '#fdf8eb' },
      { label: '速记', fill: dark ? '#2d4a36' : '#355c42', text: '#faf3e4' }
    ];
    const tabH = h.h / colors.length;
    ctx.save();
    for (let i = 0; i < colors.length; i++) {
      const c = colors[i];
      const slide = lift * (8 + (i % 2) * 3);
      const tx = h.x - slide + (i % 2 === 0 ? 12 : 4);
      const ty = h.y + i * tabH + 4;
      const tw = h.w - (i % 2 === 0 ? 12 : 4) + slide;
      const th = tabH - 10;

      ctx.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(20,12,6,0.28)';
      roundedRect(ctx, tx + 3, ty + 5, tw, th, [6, 0, 0, 6]);
      ctx.fill();

      ctx.fillStyle = c.fill;
      roundedRect(ctx, tx, ty, tw, th, [6, 0, 0, 6]);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,248,232,0.24)';
      ctx.lineWidth = 1;
      roundedRect(ctx, tx + 1, ty + 1, tw - 1, th - 2, [5, 0, 0, 5]);
      ctx.stroke();

      ctx.fillStyle = c.text;
      ctx.font = '600 13px "Noto Serif CJK SC", "Songti SC", serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.label, tx + 16, ty + th / 2);
    }
    ctx.restore();
  }

  function drawTagStamp(h, lift, dark) {
    ctx.save();
    const slide = lift * 6;
    const x = h.x - slide + 22;
    const y = h.y + 4;
    const w = h.w - 22 + slide;
    const th = h.h - 8;

    ctx.fillStyle = dark ? 'rgba(38,34,28,0.92)' : 'rgba(247,241,225,0.94)';
    roundedRect(ctx, x, y, w, th, [4, 0, 0, 4]);
    ctx.fill();
    ctx.strokeStyle = dark ? '#df5348' : '#b22c25';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    roundedRect(ctx, x + 2, y + 2, w - 3, th - 4, [3, 0, 0, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = dark ? '#df5348' : '#b22c25';
    ctx.font = '700 11px "Noto Sans Mono CJK SC", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('# 版面标签', x + 12, y + th / 2);
    ctx.restore();
  }

  function drawPressCard(h, lift, dark) {
    ctx.save();
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2 - lift * 6);
    ctx.rotate(h.angle);

    ctx.fillStyle = dark ? 'rgba(0,0,0,0.52)' : 'rgba(20,12,6,0.34)';
    roundedRect(ctx, -h.w / 2 + 5, -h.h / 2 + 7 + lift * 4, h.w, h.h, 4);
    ctx.fill();

    fillPaper(-h.w / 2, -h.h / 2, h.w, h.h, 4, dark ? 'rgba(42,36,28,0.1)' : 'rgba(235,225,198,0.22)');
    ctx.strokeStyle = dark ? 'rgba(216,182,108,0.32)' : 'rgba(84,68,46,0.38)';
    ctx.lineWidth = 1.2;
    roundedRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 4);
    ctx.stroke();

    // Red PRESS header bar
    const red = dark ? '#df5348' : '#b22c25';
    ctx.fillStyle = red;
    ctx.fillRect(-h.w / 2, -h.h / 2, h.w, Math.max(16, h.h * 0.24));

    ctx.fillStyle = '#faf3e4';
    ctx.font = `700 ${Math.max(8, Math.round(h.h * 0.11))}px "Noto Sans Mono CJK SC", monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText('PRESS · 驻站证', -h.w / 2 + 12, -h.h / 2 + Math.max(8, h.h * 0.12));

    if (h.h >= 66) {
      ctx.fillStyle = dark ? '#e8dcc6' : '#1e1a16';
      ctx.font = '700 13px "Noto Serif CJK SC", "Songti SC", serif';
      ctx.fillText('同行驻站名片', -h.w / 2 + 12, 4);
      ctx.fillStyle = dark ? 'rgba(232,220,198,0.62)' : 'rgba(62,54,44,0.7)';
      ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
      ctx.fillText('CORRESPONDENTS', -h.w / 2 + 12, 24);
    }

    // Punch hole
    ctx.fillStyle = dark ? '#1a1410' : '#3d2c1e';
    ctx.beginPath();
    ctx.arc(h.w / 2 - 14, -h.h / 2 + Math.max(8, h.h * 0.12), 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTray(h, lift, dark) {
    ctx.save();
    ctx.translate(h.x + h.w / 2, h.y + h.h / 2 - lift * 5);
    ctx.rotate(h.angle);

    // Oak tray frame shadow
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.6)' : 'rgba(18,11,5,0.42)';
    roundedRect(ctx, -h.w / 2 + 6, -h.h / 2 + 8, h.w, h.h, 5);
    ctx.fill();

    // Wooden box walls
    ctx.fillStyle = dark ? '#2a1e15' : '#5e412a';
    roundedRect(ctx, -h.w / 2, -h.h / 2, h.w, h.h, 5);
    ctx.fill();
    ctx.strokeStyle = dark ? '#4a3524' : '#7b583a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner bed
    ctx.fillStyle = dark ? '#140f0b' : '#2e1f14';
    roundedRect(ctx, -h.w / 2 + 8, -h.h / 2 + 8, h.w - 16, h.h - 16, 3);
    ctx.fill();

    // Correspondence envelope inside
    ctx.save();
    ctx.translate(0, -lift * 5);
    ctx.rotate(-0.04);
    fillPaper(-h.w / 2 + 14, -h.h / 2 + 14, h.w - 28, h.h - 28, 2);
    // Envelope flap V
    ctx.strokeStyle = dark ? 'rgba(220,206,182,0.28)' : 'rgba(90,74,54,0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-h.w / 2 + 14, -h.h / 2 + 14);
    ctx.lineTo(0, 4);
    ctx.lineTo(h.w / 2 - 14, -h.h / 2 + 14);
    ctx.stroke();

    // Airmail red corner stripe & label
    ctx.fillStyle = dark ? '#df5348' : '#b22c25';
    ctx.fillRect(h.w / 2 - 36, -h.h / 2 + 20, 14, 16);
    if (h.h >= 66) {
      ctx.fillStyle = dark ? '#e5d8c0' : '#241f1a';
      ctx.font = '600 12px "Noto Serif CJK SC", "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('读者来函', 0, h.h / 2 - 22);
    }
    ctx.restore();

    ctx.restore();
  }

  function drawTypewriterAndSheet(layout, mainLift, aboutLift, dark) {
    const { twX, twY, twW, twH, paperX, paperY, paperW, paperH, portrait } = layout;

    // 1. Cream Cotton Manuscript Paper protruding from platen
    ctx.save();
    const sheetShift = mainLift * 14;
    const py = paperY - sheetShift;

    // Paper soft drop shadow onto blotter
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.48)' : 'rgba(18,14,10,0.30)';
    roundedRect(ctx, paperX + 6, py + 8 + sheetShift * 0.4, paperW, paperH, 2);
    ctx.fill();

    // Paper body
    fillPaper(paperX, py, paperW, paperH, 2);
    ctx.strokeStyle = dark ? 'rgba(235,220,192,0.18)' : 'rgba(116,96,68,0.28)';
    ctx.lineWidth = 1;
    roundedRect(ctx, paperX, py, paperW, paperH, 2);
    ctx.stroke();

    // Subtle curvature shadow where sheet enters steel platen
    const curveGrad = ctx.createLinearGradient(0, py + paperH - 58, 0, py + paperH);
    curveGrad.addColorStop(0, 'rgba(0,0,0,0)');
    curveGrad.addColorStop(1, dark ? 'rgba(0,0,0,0.46)' : 'rgba(42,32,20,0.22)');
    ctx.fillStyle = curveGrad;
    ctx.fillRect(paperX, py + paperH - 58, paperW, 58);

    // Subtle red left margin rule on manuscript paper
    const red = dark ? '#df5348' : '#b62d26';
    const ink = dark ? '#ebe2cf' : '#1e1b18';
    ctx.strokeStyle = dark ? 'rgba(223,83,72,0.35)' : 'rgba(182,45,38,0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paperX + 26, py + 14);
    ctx.lineTo(paperX + 26, py + paperH - 18);
    ctx.stroke();

    // Top monospace dispatch header
    ctx.fillStyle = red;
    ctx.font = `700 ${portrait ? 9 : 10}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillText(data.edition || 'VOL. IV · NO. 28', paperX + 36, py + 32);

    const primaryPost = (data.posts && data.posts[0]) || {
      title: data.siteTitle || '知予札记',
      date: '2026-12-31',
      excerpt: ''
    };
    ctx.fillStyle = dark ? 'rgba(235,226,207,0.58)' : 'rgba(90,82,72,0.75)';
    ctx.textAlign = 'right';
    ctx.fillText(primaryPost.date || '', paperX + paperW - 22, py + 32);
    ctx.textAlign = 'left';

    // Headline typed on cream cotton sheet
    ctx.fillStyle = ink;
    const hSize = portrait ? 15 : Math.max(15, Math.round(paperW * 0.056));
    ctx.font = `700 ${hSize}px "Noto Serif CJK SC", "Songti SC", serif`;
    const maxLineW = paperW - 58;
    const words = Array.from(primaryPost.title || data.siteTitle);
    let line = '';
    let ly = py + 62;
    let linesUsed = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i];
      if (ctx.measureText(test).width > maxLineW && line) {
        ctx.fillText(line, paperX + 36, ly);
        line = words[i];
        ly += hSize * 1.42;
        linesUsed++;
        if (linesUsed >= 2) break;
      } else {
        line = test;
      }
    }
    if (line && linesUsed < 2) ctx.fillText(line, paperX + 36, ly);

    // Crisp monospace draft lines with red copy-edit brackets [ ]
    const lineStartY = ly + (portrait ? 22 : 28);
    const numLines = portrait ? 6 : 8;
    for (let i = 0; i < numLines; i++) {
      const y = lineStartY + i * (portrait ? 15 : 18);
      if (y > py + paperH - 52) break;
      const frac = i === numLines - 1 ? 0.42 : (i % 3 === 1 ? 0.88 : 0.96);
      ctx.fillStyle = dark ? 'rgba(235,226,207,0.34)' : 'rgba(29,27,24,0.34)';
      ctx.fillRect(paperX + 36, y, (paperW - 60) * frac, 2.2);

      // Red copy-edit bracket mark on lines 1 and 4
      if (i === 1) {
        ctx.strokeStyle = red;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(paperX + 32, y - 5);
        ctx.lineTo(paperX + 29, y - 5);
        ctx.lineTo(paperX + 29, y + 7);
        ctx.lineTo(paperX + 32, y + 7);
        ctx.stroke();
      }
      if (i === 3) {
        ctx.strokeStyle = red;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(paperX + 36 + (paperW - 60) * 0.62, y + 5);
        ctx.lineTo(paperX + 36 + (paperW - 60) * 0.84, y + 5);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 2. Vintage Mechanical Typewriter Chassis (Olive / Matte-Black)
    ctx.save();
    // Deep desk contact shadow
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.72)' : 'rgba(14,10,6,0.52)';
    roundedRect(ctx, twX + 10, twY + 14, twW, twH, 26);
    ctx.fill();

    // Steel platen & knurled rubber roller edge
    const platenY = twY - 6;
    const platenH = portrait ? 26 : 34;
    const rollerGrad = ctx.createLinearGradient(0, platenY, 0, platenY + platenH);
    rollerGrad.addColorStop(0, '#464a47');
    rollerGrad.addColorStop(0.28, '#232624');
    rollerGrad.addColorStop(0.75, '#0e100f');
    rollerGrad.addColorStop(1, '#262927');
    ctx.fillStyle = rollerGrad;
    roundedRect(ctx, twX + twW * 0.08, platenY, twW * 0.84, platenH, 8);
    ctx.fill();

    // Side platen knobs (left & right knurled cylinders)
    const knobW = portrait ? 24 : 32;
    const knobH = platenH * 0.86;
    ctx.fillStyle = '#1b1d1c';
    roundedRect(ctx, twX - 4, platenY + 2, knobW, knobH, 5);
    ctx.fill();
    roundedRect(ctx, twX + twW - knobW + 4, platenY + 2, knobW, knobH, 5);
    ctx.fill();
    // Knurl lines
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      const kx = twX + 1 + k * 4.5;
      ctx.beginPath();
      ctx.moveTo(kx, platenY + 4);
      ctx.lineTo(kx, platenY + knobH);
      ctx.stroke();
      const rx = twX + twW - knobW + 8 + k * 4.5;
      ctx.beginPath();
      ctx.moveTo(rx, platenY + 4);
      ctx.lineTo(rx, platenY + knobH);
      ctx.stroke();
    }

    // Brass paper bail bar with twin pinch rollers across the protruding sheet
    const bailY = platenY + platenH * 0.34;
    const brass = ctx.createLinearGradient(0, bailY - 3, 0, bailY + 5);
    brass.addColorStop(0, '#f0d792');
    brass.addColorStop(0.5, '#b89146');
    brass.addColorStop(1, '#71531c');
    ctx.fillStyle = brass;
    ctx.fillRect(twX + twW * 0.12, bailY, twW * 0.76, 5);
    // Twin pinch rollers
    ctx.fillStyle = '#161817';
    roundedRect(ctx, paperX + paperW * 0.18, bailY - 3.5, 16, 12, 3);
    ctx.fill();
    roundedRect(ctx, paperX + paperW * 0.82 - 16, bailY - 3.5, 16, 12, 3);
    ctx.fill();

    // Main enamel body (olive-charcoal classic typewriter)
    const bodyGrad = ctx.createLinearGradient(twX, twY + 18, twX + twW, twY + twH);
    if (dark) {
      bodyGrad.addColorStop(0, '#2a3029');
      bodyGrad.addColorStop(0.45, '#1b1f1b');
      bodyGrad.addColorStop(1, '#101310');
    } else {
      bodyGrad.addColorStop(0, '#444f42');
      bodyGrad.addColorStop(0.4, '#2d352c');
      bodyGrad.addColorStop(1, '#1b201b');
    }
    ctx.fillStyle = bodyGrad;
    roundedRect(ctx, twX, twY + 16, twW, twH - 16, 22);
    ctx.fill();

    // Subtle specular metallic rim
    ctx.strokeStyle = 'rgba(232,226,204,0.16)';
    ctx.lineWidth = 1.5;
    roundedRect(ctx, twX + 1.5, twY + 17.5, twW - 3, twH - 19, 21);
    ctx.stroke();

    // Ribbon cover bay
    const spoolR = Math.min(twW * 0.125, twH * 0.25);
    const leftSpoolX = twX + twW * 0.21;
    const rightSpoolX = twX + twW * 0.79;
    const spoolY = twY + twH * 0.44;

    // Bicolor silk ink ribbon path connecting spools to vibrator
    ctx.strokeStyle = '#181716';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(leftSpoolX, spoolY - spoolR * 0.6);
    ctx.lineTo(twX + twW / 2, platenY + platenH + 8);
    ctx.lineTo(rightSpoolX, spoolY - spoolR * 0.6);
    ctx.stroke();

    ctx.strokeStyle = '#a82a24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftSpoolX, spoolY - spoolR * 0.56);
    ctx.lineTo(twX + twW / 2, platenY + platenH + 10);
    ctx.lineTo(rightSpoolX, spoolY - spoolR * 0.56);
    ctx.stroke();

    drawRibbonSpool(leftSpoolX, spoolY, spoolR, true, dark);
    drawRibbonSpool(rightSpoolX, spoolY, spoolR, false, dark);

    // Stamped Brass Desk Masthead Plate (clickable -> /about/)
    const plateW = twW * 0.44;
    const plateH = portrait ? 30 : 38;
    const plateX = twX + (twW - plateW) / 2;
    const plateY = spoolY - plateH / 2 + 2 - aboutLift * 2;
    const plateGrad = ctx.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
    plateGrad.addColorStop(0, aboutLift > 0.1 ? '#f5dfa0' : '#dec074');
    plateGrad.addColorStop(0.55, '#b68d40');
    plateGrad.addColorStop(1, '#7c5b20');
    ctx.fillStyle = plateGrad;
    roundedRect(ctx, plateX, plateY, plateW, plateH, 4);
    ctx.fill();
    ctx.strokeStyle = '#4e3710';
    ctx.lineWidth = 1;
    roundedRect(ctx, plateX + 2.5, plateY + 2.5, plateW - 5, plateH - 5, 2.5);
    ctx.stroke();

    // Corner brass rivets
    ctx.fillStyle = '#5c4114';
    const rv = 6;
    [[plateX + rv, plateY + rv], [plateX + plateW - rv, plateY + rv],
     [plateX + rv, plateY + plateH - rv], [plateX + plateW - rv, plateY + plateH - rv]].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#241908';
    ctx.font = `700 ${portrait ? 9 : 11}px "Noto Serif CJK SC", "Songti SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(data.masthead || data.siteTitle, plateX + plateW / 2, plateY + plateH / 2 + 0.5);
    ctx.textAlign = 'left';

    // Round glass-rimmed metal keycap rim hints along bottom chassis
    const keyRows = [
      { count: 10, yOff: 0.72, rScale: 0.029 },
      { count: 9, yOff: 0.85, rScale: 0.030 }
    ];
    keyRows.forEach((row) => {
      const span = twW * 0.72;
      const startX = twX + (twW - span) / 2;
      const step = span / (row.count - 1);
      const ky = twY + twH * row.yOff;
      const kr = twW * row.rScale;
      for (let i = 0; i < row.count; i++) {
        const kx = startX + i * step;
        // Metal rim
        ctx.fillStyle = '#a79e8d';
        ctx.beginPath();
        ctx.arc(kx, ky, kr + 1.8, 0, Math.PI * 2);
        ctx.fill();
        // Key cap top
        ctx.fillStyle = '#1d1c19';
        ctx.beginPath();
        ctx.arc(kx, ky, kr, 0, Math.PI * 2);
        ctx.fill();
        // Subtle glass glint
        ctx.strokeStyle = 'rgba(255,248,225,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(kx, ky, kr * 0.72, Math.PI * 1.1, Math.PI * 1.82);
        ctx.stroke();
      }
    });

    // Spacebar hint along bottom edge
    ctx.fillStyle = '#191917';
    roundedRect(ctx, twX + twW * 0.28, twY + twH * 0.935, twW * 0.44, 10, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,225,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function drawHoverPill(h) {
    if (!h) return;
    const dark = isDark();
    ctx.save();
    ctx.font = '600 13px "Noto Serif CJK SC", "Songti SC", serif';
    const label = h.label || '';
    const sub = h.sub || '';
    const lw = ctx.measureText(label).width;
    ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
    const sw = ctx.measureText(sub).width;
    const pillW = Math.min(width - 24, Math.max(lw, sw) + 34);
    const pillH = sub ? 46 : 32;

    let px = h.x + h.w / 2 - pillW / 2;
    let py = h.y - pillH - 12;
    if (py < 12) py = Math.min(height - pillH - 12, h.y + h.h + 12);
    px = Math.max(12, Math.min(width - pillW - 12, px));

    ctx.fillStyle = dark ? 'rgba(24,20,16,0.95)' : 'rgba(249,244,230,0.96)';
    roundedRect(ctx, px, py, pillW, pillH, 4);
    ctx.fill();
    ctx.strokeStyle = dark ? '#df5348' : '#b22c25';
    ctx.lineWidth = 1.2;
    roundedRect(ctx, px, py, pillW, pillH, 4);
    ctx.stroke();

    ctx.fillStyle = dark ? '#efe5d2' : '#1f1b17';
    ctx.font = '600 13px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.textBaseline = 'top';
    ctx.fillText(label, px + 14, py + (sub ? 8 : 9));

    if (sub) {
      ctx.fillStyle = dark ? '#df5348' : '#b22c25';
      ctx.font = '500 10px "Noto Sans Mono CJK SC", monospace';
      ctx.fillText(sub, px + 14, py + 27);
    }
    ctx.restore();
  }

  function render() {
    const dark = isDark();
    if (!woodPatternCanvas || lastTheme !== (dark ? 'dark' : 'light')) {
      buildTextures(dark);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Aged newsroom oak wood desk
    const woodPat = ctx.createPattern(woodPatternCanvas, 'repeat');
    ctx.fillStyle = woodPat || (dark ? '#1a1410' : '#4a3525');
    ctx.fillRect(0, 0, width, height);

    // 2. Green-black leather desk blotter pad
    const bx = Math.max(18, width * 0.04);
    const by = Math.max(18, height * 0.045);
    const bw = width - bx * 2;
    const bh = height - by * 2;
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(16,10,5,0.28)';
    roundedRect(ctx, bx + 4, by + 6, bw, bh, 10);
    ctx.fill();

    ctx.fillStyle = dark ? '#18211c' : '#24352c';
    roundedRect(ctx, bx, by, bw, bh, 10);
    ctx.fill();

    // Subtle blotter stitching border
    ctx.strokeStyle = dark ? 'rgba(200,161,86,0.22)' : 'rgba(216,182,108,0.34)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 5]);
    roundedRect(ctx, bx + 10, by + 10, bw - 20, bh - 20, 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Natural window side-light shaft from upper-left
    const lightGrad = ctx.createLinearGradient(0, 0, width * 0.78, height * 0.85);
    if (dark) {
      lightGrad.addColorStop(0, 'rgba(235,194,122,0.10)');
      lightGrad.addColorStop(0.5, 'rgba(235,194,122,0.03)');
      lightGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
    } else {
      lightGrad.addColorStop(0, 'rgba(255,244,214,0.18)');
      lightGrad.addColorStop(0.45, 'rgba(255,244,214,0.04)');
      lightGrad.addColorStop(1, 'rgba(14,10,6,0.28)');
    }
    ctx.fillStyle = lightGrad;
    ctx.fillRect(0, 0, width, height);

    // 4. Coffee ring stain whisper
    if (width >= 768) {
      drawCoffeeRing(width * 0.84, height * 0.28, 36, dark);
    } else {
      drawCoffeeRing(width * 0.83, height * 0.21, 22, dark);
    }

    const layout = computeLayout(width, height);

    // 5. Render interactive desk objects
    hotspots.forEach((h) => {
      const lift = hoverProgress[h.id] || 0;
      if (h.type === 'archives') drawArchives(h, lift, dark);
      else if (h.type === 'memos') drawMemos(h, lift, dark);
      else if (h.type === 'slip') drawSlip(h, lift, dark);
      else if (h.type === 'tabs') drawCopyDeskTabs(h, lift, dark);
      else if (h.type === 'tag-stamp') drawTagStamp(h, lift, dark);
      else if (h.type === 'presscard') drawPressCard(h, lift, dark);
      else if (h.type === 'tray') drawTray(h, lift, dark);
    });

    // 6. Editor's red grease copy-pencil & blue proof pencil
    if (!layout.portrait) {
      drawPencil(width * 0.21, height * 0.37, 146, -0.44, '#b82d26', '#d83830', dark);
      drawPencil(width * 0.77, height * 0.39, 136, 0.32, '#24588a', '#2e72b2', dark);
    }

    // 7. Hero vintage typewriter & protruding cream cotton manuscript paper
    drawTypewriterAndSheet(
      layout,
      hoverProgress['post-main'] || 0,
      hoverProgress['about'] || 0,
      dark
    );

    // 8. Soft desk edge vignette
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.34,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, dark ? 'rgba(0,0,0,0.52)' : 'rgba(18,12,6,0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // 9. Discreet hover pill ONLY when actively hovering an object
    if (hoveredId) {
      const target = hotspots.find((h) => h.id === hoveredId);
      if (target) drawHoverPill(target);
    }

    ctx.restore();
  }

  function animate() {
    let needsMore = false;
    hotspots.forEach((h) => {
      const target = h.id === hoveredId ? 1 : 0;
      const cur = hoverProgress[h.id] || 0;
      const next = cur + (target - cur) * 0.22;
      if (Math.abs(next - target) > 0.008) {
        hoverProgress[h.id] = next;
        needsMore = true;
      } else {
        hoverProgress[h.id] = target;
      }
    });
    render();
    if (needsMore) {
      rafId = requestAnimationFrame(animate);
    } else {
      rafId = null;
    }
  }

  function hitTest(px, py) {
    // Check front-most objects first (masthead on top of typewriter, then slips, then rest)
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) {
        return h;
      }
    }
    return null;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    render();
  }

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    const nextId = hit ? hit.id : null;
    if (nextId !== hoveredId) {
      hoveredId = nextId;
      canvas.style.cursor = nextId ? 'pointer' : 'default';
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
  });

  canvas.addEventListener('pointerleave', () => {
    if (hoveredId !== null) {
      hoveredId = null;
      canvas.style.cursor = 'default';
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
  });

  canvas.addEventListener('click', (e) => {
    const bp = document.getElementById('newsroom-blueprint');
    if (bp && !bp.hidden) return;
    const rect = canvas.getBoundingClientRect();
    const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  // React to light/dark toggle
  const observer = new MutationObserver(() => {
    buildTextures(isDark());
    render();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('resize', resize);
  resize();
})();
