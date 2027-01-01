/* ==========================================================================
   ledger-desk.js — Procedural Canvas 2D PBR-style Material Engine
   Overhead warm ivory & slate-green accountant's ledger desk
   Zero external CDN · Responsive landscape (desktop) & portrait (390x844)
   ========================================================================== */
(function () {
  'use strict';

  const canvas = document.getElementById('ledger-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dataEl = document.getElementById('ledger-desk-data');
  const pill = document.getElementById('desk-hover-pill');

  let deskData = {
    siteName: '复写账',
    subtitle: '复式研究笔记 · 第拾卷',
    ledgerCode: 'LEDGER-NO.10',
    posts: [],
    years: [],
    tags: [],
    categories: [],
    linksCount: 0,
    memosCount: 0
  };
  try {
    if (dataEl && dataEl.textContent.trim()) {
      deskData = Object.assign(deskData, JSON.parse(dataEl.textContent));
    }
  } catch (e) { /* keep defaults */ }

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = window.innerWidth;
  let H = window.innerHeight;
  let isMobile = W <= 768 || H > W * 1.15;
  let darkMode = document.documentElement.getAttribute('data-theme') === 'dark';

  let hitRegions = [];
  let hoveredId = null;
  let hoverOffsets = {};
  let animRaf = null;
  let pointerX = -999;
  let pointerY = -999;
  let paperNoiseCanvas = null;
  let woodNoiseCanvas = null;

  function buildNoisePatterns() {
    // Paper micro-grain tile
    paperNoiseCanvas = document.createElement('canvas');
    paperNoiseCanvas.width = 160;
    paperNoiseCanvas.height = 160;
    const pn = paperNoiseCanvas.getContext('2d');
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 160;
      const y = Math.random() * 160;
      const a = Math.random() * 0.032;
      pn.fillStyle = Math.random() > 0.5 ? `rgba(62,74,58,${a})` : `rgba(255,252,240,${a * 1.2})`;
      pn.fillRect(x, y, 1, 1);
    }

    // Walnut wood grain tile
    woodNoiseCanvas = document.createElement('canvas');
    woodNoiseCanvas.width = 256;
    woodNoiseCanvas.height = 256;
    const wn = woodNoiseCanvas.getContext('2d');
    for (let y = 0; y < 256; y += 2) {
      const alpha = 0.04 + Math.random() * 0.08;
      wn.fillStyle = Math.random() > 0.4 ? `rgba(22,14,10,${alpha})` : `rgba(116,84,60,${alpha * 0.65})`;
      wn.fillRect(0, y, 256, 1 + Math.random() * 1.6);
    }
    for (let i = 0; i < 18; i++) {
      const y0 = Math.random() * 256;
      wn.strokeStyle = `rgba(18,10,6,${0.08 + Math.random() * 0.08})`;
      wn.lineWidth = 0.8 + Math.random() * 1.2;
      wn.beginPath();
      wn.moveTo(0, y0);
      wn.bezierCurveTo(85, y0 + (Math.random() - 0.5) * 14, 170, y0 + (Math.random() - 0.5) * 14, 256, y0);
      wn.stroke();
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    isMobile = W <= 768 || H > W * 1.15;
    darkMode = document.documentElement.getAttribute('data-theme') === 'dark';
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  function rRect(x, y, w, h, r) {
    let tl = 0, tr = 0, br = 0, bl = 0;
    if (Array.isArray(r)) {
      tl = r[0] || 0; tr = r[1] || 0; br = r[2] || 0; bl = r[3] || 0;
    } else {
      tl = tr = br = bl = r || 0;
    }
    const maxR = Math.min(w / 2, h / 2);
    tl = Math.min(tl, maxR); tr = Math.min(tr, maxR);
    br = Math.min(br, maxR); bl = Math.min(bl, maxR);
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    if (tr > 0) ctx.arcTo(x + w, y, x + w, y + tr, tr);
    ctx.lineTo(x + w, y + h - br);
    if (br > 0) ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
    ctx.lineTo(x + bl, y + h);
    if (bl > 0) ctx.arcTo(x, y + h, x, y + h - bl, bl);
    ctx.lineTo(x, y + tl);
    if (tl > 0) ctx.arcTo(x, y, x + tl, y, tl);
    ctx.closePath();
  }

  function drawDeskSurface() {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.36, Math.min(W, H) * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    if (darkMode) {
      g.addColorStop(0, '#222d27');
      g.addColorStop(0.55, '#171f1b');
      g.addColorStop(1, '#0c110f');
    } else {
      g.addColorStop(0, '#624534');
      g.addColorStop(0.52, '#412c20');
      g.addColorStop(1, '#23160f');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (woodNoiseCanvas) {
      const pat = ctx.createPattern(woodNoiseCanvas, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalAlpha = darkMode ? 0.25 : 0.72;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    // Subtle green banker's desk blotter bevel behind ledger
    const padX = isMobile ? 12 : Math.max(42, W * 0.055);
    const padY = isMobile ? 28 : Math.max(30, H * 0.045);
    ctx.save();
    rRect(padX, padY, W - padX * 2, H - padY * 2, 4);
    const bg = ctx.createLinearGradient(0, padY, 0, H - padY);
    if (darkMode) {
      bg.addColorStop(0, '#1c2b25');
      bg.addColorStop(1, '#121c18');
    } else {
      bg.addColorStop(0, '#2e4a3f');
      bg.addColorStop(1, '#21372f');
    }
    ctx.fillStyle = bg;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = darkMode ? 'rgba(226,199,125,0.22)' : 'rgba(229,204,136,0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner gold-tooled blotter border
    rRect(padX + 6, padY + 6, W - padX * 2 - 12, H - padY * 2 - 12, 2);
    ctx.strokeStyle = 'rgba(229,204,136,0.16)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  function drawLedgerSheetBase(lx, ly, lw, lh, spread) {
    // Stacked paper thickness underneath
    ctx.save();
    for (let s = 3; s >= 1; s--) {
      rRect(lx + s * 1.5, ly + s * 2.2, lw, lh, 2);
      ctx.fillStyle = darkMode ? '#141a17' : (s === 3 ? '#c6cabf' : s === 2 ? '#d7dbcf' : '#e4e7dc');
      if (s === 3) {
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 14;
      }
      ctx.fill();
      ctx.shadowColor = 'transparent';
    }

    // Main pale mint-cream green-bar ledger paper
    rRect(lx, ly, lw, lh, 2);
    const pg = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
    if (darkMode) {
      pg.addColorStop(0, '#202b26');
      pg.addColorStop(0.5, '#1b2420');
      pg.addColorStop(1, '#18201c');
    } else {
      pg.addColorStop(0, '#f5f6ee');
      pg.addColorStop(0.5, '#eff3e9');
      pg.addColorStop(1, '#e6ede0');
    }
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = darkMode ? '#394b42' : '#aebea9';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Subtle paper grain
    if (paperNoiseCanvas) {
      ctx.save();
      rRect(lx, ly, lw, lh, 2);
      ctx.clip();
      const pat = ctx.createPattern(paperNoiseCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(lx, ly, lw, lh);
      }
    }

    // Alternating green-bar rows
    const rowH = isMobile ? 22 : 24;
    const headY = ly + (isMobile ? 48 : 54);
    for (let y = headY; y < ly + lh - 22; y += rowH * 2) {
      ctx.fillStyle = darkMode ? 'rgba(54,84,69,0.22)' : 'rgba(202,219,195,0.42)';
      ctx.fillRect(lx + 10, y, lw - 20, rowH);
    }

    // Fine horizontal rule lines
    ctx.strokeStyle = darkMode ? 'rgba(92,126,108,0.2)' : 'rgba(130,158,132,0.28)';
    ctx.lineWidth = 0.7;
    for (let y = headY; y < ly + lh - 18; y += rowH) {
      ctx.beginPath();
      ctx.moveTo(lx + 12, y);
      ctx.lineTo(lx + lw - 12, y);
      ctx.stroke();
    }

    // Double red top header rule
    const redMain = darkMode ? 'rgba(212,108,99,0.62)' : 'rgba(178,58,50,0.62)';
    const redSoft = darkMode ? 'rgba(212,108,99,0.34)' : 'rgba(178,58,50,0.34)';
    ctx.strokeStyle = redMain;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lx + 12, headY);
    ctx.lineTo(lx + lw - 12, headY);
    ctx.moveTo(lx + 12, headY + 3.5);
    ctx.lineTo(lx + lw - 12, headY + 3.5);
    ctx.stroke();

    // Red vertical double margin rules
    function drawPageRules(px, pw) {
      const m1 = px + (isMobile ? 28 : 42);
      ctx.strokeStyle = redSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m1, ly + 12);
      ctx.lineTo(m1, ly + lh - 16);
      ctx.moveTo(m1 + 3.5, ly + 12);
      ctx.lineTo(m1 + 3.5, ly + lh - 16);
      ctx.stroke();

      // Right amount column rule
      if (pw > 260) {
        const c1 = px + pw - (isMobile ? 74 : 112);
        const c2 = px + pw - (isMobile ? 34 : 56);
        ctx.strokeStyle = darkMode ? 'rgba(114,148,128,0.22)' : 'rgba(114,142,118,0.32)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(c1, headY);
        ctx.lineTo(c1, ly + lh - 18);
        ctx.moveTo(c2, headY);
        ctx.lineTo(c2, ly + lh - 18);
        ctx.stroke();
      }
    }

    if (spread) {
      const midX = lx + lw / 2;
      drawPageRules(lx, lw / 2);
      drawPageRules(midX, lw / 2);

      // Center binding crease shadow
      const cg = ctx.createLinearGradient(midX - 28, 0, midX + 28, 0);
      cg.addColorStop(0, 'rgba(0,0,0,0)');
      cg.addColorStop(0.45, darkMode ? 'rgba(0,0,0,0.42)' : 'rgba(34,28,20,0.14)');
      cg.addColorStop(0.5, darkMode ? 'rgba(0,0,0,0.58)' : 'rgba(26,20,14,0.22)');
      cg.addColorStop(0.55, darkMode ? 'rgba(0,0,0,0.36)' : 'rgba(34,28,20,0.12)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(midX - 28, ly, 56, lh);

      // Subtle binding stitches
      ctx.strokeStyle = darkMode ? 'rgba(226,199,125,0.45)' : 'rgba(120,98,66,0.45)';
      ctx.lineWidth = 1.1;
      for (let sy = ly + 56; sy < ly + lh - 40; sy += 86) {
        ctx.beginPath();
        ctx.moveTo(midX, sy);
        ctx.lineTo(midX, sy + 18);
        ctx.stroke();
      }
    } else {
      drawPageRules(lx, lw);
    }

    // Fine printed ledger headers (ultra crisp, authentic, understated)
    ctx.font = `600 ${isMobile ? 9.5 : 10.5}px "Noto Serif CJK SC", "Songti SC", serif`;
    ctx.fillStyle = darkMode ? 'rgba(212,108,99,0.78)' : 'rgba(164,52,44,0.76)';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const headerTitle = `${deskData.siteName || '复写账'}  ·  ${deskData.ledgerCode || 'LEDGER-NO.10'}`;
    ctx.fillText(headerTitle, lx + (isMobile ? 36 : 52), ly + (isMobile ? 28 : 30));

    ctx.font = `500 ${isMobile ? 9 : 9.5}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = darkMode ? 'rgba(147,180,230,0.68)' : 'rgba(39,68,114,0.62)';
    ctx.textAlign = 'right';
    if (spread) {
      ctx.fillText('摘要 / FOLIO', lx + lw / 2 - 118, headY - 12);
      ctx.fillText('借方 DR', lx + lw / 2 - 62, headY - 12);
      ctx.fillText('贷方 CR', lx + lw / 2 - 18, headY - 12);
      ctx.fillText('摘录凭证', lx + lw - 118, headY - 12);
      ctx.fillText('审校 CHK', lx + lw - 18, headY - 12);
    } else {
      ctx.fillText('FOLIO · 借/贷', lx + lw - 18, ly + 28);
    }

    // Vermilion audit check-marks in right margin
    ctx.strokeStyle = darkMode ? 'rgba(212,108,99,0.72)' : 'rgba(182,48,40,0.72)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < (isMobile ? 4 : 6); i++) {
      const cy = headY + 34 + i * rowH * 2;
      if (cy > ly + lh - 40) break;
      const cx = spread ? lx + lw / 2 - 22 : lx + lw - 24;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy);
      ctx.lineTo(cx - 1, cy + 3.5);
      ctx.lineTo(cx + 5, cy - 4);
      ctx.stroke();
    }

    // Restore clip
    if (paperNoiseCanvas) ctx.restore();
    ctx.restore();
  }

  function drawBrassClip(cx, cy, width) {
    ctx.save();
    ctx.translate(cx, cy);
    // Wire handle arches
    ctx.strokeStyle = '#c4a254';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-width * 0.24, -15, width * 0.48, 16, [7, 7, 0, 0]) : ctx.rect(-width * 0.24, -14, width * 0.48, 14);
    ctx.stroke();

    // Clip body
    rRect(-width / 2, 0, width, 24, 3);
    const bg = ctx.createLinearGradient(0, 0, 0, 24);
    bg.addColorStop(0, '#ebd38e');
    bg.addColorStop(0.45, '#be9946');
    bg.addColorStop(0.75, '#8f6e27');
    bg.addColorStop(1, '#c9a656');
    ctx.fillStyle = bg;
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(66,46,12,0.72)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Brushed lip groove
    ctx.fillStyle = 'rgba(54,38,10,0.45)';
    ctx.fillRect(-width / 2 + 12, 16, width - 24, 2);
    ctx.fillStyle = 'rgba(255,248,215,0.52)';
    ctx.fillRect(-width / 2 + 10, 4, width - 20, 1.5);
    ctx.restore();
  }

  function drawCalculatorDialEdge(x, y, h) {
    ctx.save();
    rRect(x, y, 30, h, 3);
    const mg = ctx.createLinearGradient(x, 0, x + 30, 0);
    mg.addColorStop(0, '#141716');
    mg.addColorStop(0.6, '#2a302d');
    mg.addColorStop(1, '#1a1e1c');
    ctx.fillStyle = mg;
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(229,204,136,0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Mechanical dial wheels
    const digits = ['1', '0', '4', '8', '2', '6'];
    const step = Math.floor((h - 24) / digits.length);
    digits.forEach((d, idx) => {
      const dy = y + 12 + idx * step;
      ctx.fillStyle = '#e8e2ce';
      ctx.fillRect(x + 7, dy, 16, step - 6);
      ctx.fillStyle = '#232825';
      ctx.font = '700 10px "Noto Sans Mono CJK SC", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d, x + 15, dy + (step - 6) / 2);
    });
    ctx.restore();
  }

  function drawTickerRuler(x, y, w) {
    ctx.save();
    rRect(x, y, w, 18, 2);
    const rg = ctx.createLinearGradient(0, y, 0, y + 18);
    rg.addColorStop(0, '#2c302e');
    rg.addColorStop(0.5, '#1e211f');
    rg.addColorStop(1, '#151816');
    ctx.fillStyle = rg;
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Brass edge caps
    ctx.fillStyle = '#be9a48';
    ctx.fillRect(x, y, 10, 18);
    ctx.fillRect(x + w - 10, y, 10, 18);

    // Millimeter ruler ticks
    ctx.strokeStyle = 'rgba(232,211,150,0.58)';
    ctx.lineWidth = 0.7;
    for (let tx = x + 18; tx < x + w - 18; tx += 8) {
      const tall = ((tx - x) / 8) % 5 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, y + 1);
      ctx.lineTo(tx, y + (tall ? 9 : 5));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFountainNib(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Dried ink droplet on paper beside nib
    ctx.beginPath();
    ctx.arc(46, 8, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(36,56,92,0.42)';
    ctx.fill();

    // Pen barrel edge
    const barG = ctx.createLinearGradient(0, -5, 0, 5);
    barG.addColorStop(0, '#1f2b27');
    barG.addColorStop(0.4, '#364a43');
    barG.addColorStop(1, '#121916');
    ctx.fillStyle = barG;
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillRect(-74, -5, 84, 10);
    ctx.shadowColor = 'transparent';

    // Brass collar ring
    ctx.fillStyle = '#c8a656';
    ctx.fillRect(6, -5.5, 6, 11);

    // Steel fountain nib
    ctx.beginPath();
    ctx.moveTo(12, -5.5);
    ctx.lineTo(28, -4.5);
    ctx.lineTo(44, 0);
    ctx.lineTo(28, 4.5);
    ctx.lineTo(12, 5.5);
    ctx.closePath();
    const ng = ctx.createLinearGradient(12, -5, 44, 5);
    ng.addColorStop(0, '#9ba5a8');
    ng.addColorStop(0.45, '#e2e7e9');
    ng.addColorStop(1, '#6f787d');
    ctx.fillStyle = ng;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,46,50,0.6)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Breather hole & slit
    ctx.strokeStyle = '#2d3538';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(43, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(25, 0, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = '#2d3538';
    ctx.fill();
    ctx.restore();
  }

  function registerHit(id, x, y, w, h, meta) {
    hitRegions.push({ id, x, y, w, h, meta });
  }

  function getOffset(id) {
    return hoverOffsets[id] || 0;
  }

  function drawFolioSlip(id, x, y, w, h, rot, folio, title, dateStr, url, accentRed) {
    const t = getOffset(id);
    const carbonShift = 5 + t * 14;
    const lift = t * 4;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 - lift);
    ctx.rotate(rot);

    // Carbon-copy blue transfer slip peeking underneath (slides out on hover!)
    rRect(-w / 2 + carbonShift, -h / 2 + 4 + t * 4, w, h, 1.5);
    ctx.fillStyle = darkMode ? '#1e2c40' : '#dce6f6';
    ctx.strokeStyle = darkMode ? '#5b7db0' : '#7b96be';
    ctx.lineWidth = 0.9;
    ctx.shadowColor = 'rgba(18,24,36,0.22)';
    ctx.shadowBlur = 8 + t * 6;
    ctx.shadowOffsetY = 3 + t * 2;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    // Top ivory folio slip
    rRect(-w / 2, -h / 2, w, h, 1.5);
    ctx.fillStyle = darkMode ? '#24302a' : '#fafbf5';
    ctx.strokeStyle = hoveredId === id ? (darkMode ? '#93b4e6' : '#274472') : (darkMode ? '#43584d' : '#b2bfa9');
    ctx.lineWidth = hoveredId === id ? 1.4 : 0.9;
    ctx.shadowColor = 'rgba(18,14,10,0.2)';
    ctx.shadowBlur = 8 + t * 8;
    ctx.shadowOffsetY = 3 + t * 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    // Tiny vermilion margin bar
    ctx.fillStyle = accentRed ? '#b43c35' : (darkMode ? '#64ad97' : '#2e6b5b');
    ctx.fillRect(-w / 2, -h / 2, 3.5, h);

    // Paperclip pinhole dot
    ctx.fillStyle = '#c8a656';
    ctx.beginPath();
    ctx.arc(-w / 2 + 12, -h / 2 + 11, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Folio number & date
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isMobile ? 9.5 : 10}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = darkMode ? '#93b4e6' : '#274472';
    ctx.fillText(folio, -w / 2 + 20, -h / 2 + 11);

    ctx.textAlign = 'right';
    ctx.font = `400 ${isMobile ? 8.5 : 9}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = darkMode ? '#96a89a' : '#657569';
    ctx.fillText(dateStr, w / 2 - 10, -h / 2 + 11);

    // Ruled divider
    ctx.strokeStyle = darkMode ? 'rgba(212,108,99,0.4)' : 'rgba(178,58,50,0.34)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 10, -h / 2 + 21);
    ctx.lineTo(w / 2 - 10, -h / 2 + 21);
    ctx.stroke();

    // Slip title (truncated cleanly)
    ctx.textAlign = 'left';
    ctx.font = `600 ${isMobile ? 12 : 12.5}px "Noto Serif CJK SC", "Songti SC", serif`;
    ctx.fillStyle = darkMode ? '#eef2ea' : '#1e2722';
    const maxChars = isMobile ? 16 : Math.max(11, Math.floor((w - 28) / 13));
    const display = title.length > maxChars ? title.slice(0, maxChars - 1) + '…' : title;
    ctx.fillText(display, -w / 2 + 12, -h / 2 + 37);

    // Mini double-entry lines decoration
    ctx.strokeStyle = darkMode ? 'rgba(114,148,128,0.22)' : 'rgba(148,168,146,0.34)';
    ctx.lineWidth = 0.7;
    if (h > 56) {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 12, -h / 2 + 52);
      ctx.lineTo(w / 2 - 12, -h / 2 + 52);
      ctx.stroke();
    }

    ctx.restore();

    registerHit(id, x - 2, y - 2, w + 4, h + 4, {
      kicker: `凭证 ${folio} · ${dateStr}`,
      title: title,
      url: url
    });
  }

  function drawArchiveVolumes(x, y, w, h) {
    const t = getOffset('archives');
    const years = deskData.years && deskData.years.length ? deskData.years.slice(0, 3) : [{ Year: '2026', count: 6 }, { Year: '2025', count: 4 }];
    ctx.save();
    ctx.translate(0, -t * 3);
    years.forEach((yr, idx) => {
      const vy = y + idx * (isMobile ? 16 : 20);
      const vh = isMobile ? 14 : 17;
      rRect(x, vy, w - idx * 4, vh, 2);
      ctx.fillStyle = idx === 0 ? '#274c40' : idx === 1 ? '#365a4f' : '#4a3d2f';
      ctx.shadowColor = 'rgba(0,0,0,0.32)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      // Brass spine label
      ctx.fillStyle = '#c8a656';
      ctx.fillRect(x + 8, vy + 3, 2, vh - 6);
      ctx.font = `600 ${isMobile ? 8.5 : 9.5}px "Noto Mono CJK SC", monospace`;
      ctx.fillStyle = '#f2e8c8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${yr.Year || yr.year || '2026'} 账册`, x + 16, vy + vh / 2);
    });
    ctx.restore();

    const hitH = Math.max(44, h);
    registerHit('archives', x, y, w, hitH, {
      kicker: '年卷布脊 · 归档',
      title: '历年装订账册',
      url: '/archives/'
    });
  }

  function drawMemoReceipt(x, y, w, h) {
    const t = getOffset('memos');
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 - t * 3);
    ctx.rotate(-0.045);

    // Carbon-copy blue perforated receipt
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    const teeth = 8;
    for (let i = teeth; i >= 0; i--) {
      const tx = -w / 2 + (w / teeth) * i;
      const ty = h / 2 + (i % 2 === 0 ? 0 : -4);
      ctx.lineTo(tx, ty);
    }
    ctx.closePath();
    ctx.fillStyle = darkMode ? '#1e2e42' : '#dee8f7';
    ctx.strokeStyle = darkMode ? '#6789bd' : '#7b97bf';
    ctx.lineWidth = 0.9;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isMobile ? 9 : 10}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = darkMode ? '#9ec0f2' : '#264370';
    ctx.fillText('MEMO · 复写回执', -w / 2 + 10, -h / 2 + 14);

    ctx.strokeStyle = darkMode ? 'rgba(147,180,230,0.4)' : 'rgba(62,92,153,0.35)';
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 8, -h / 2 + 24);
    ctx.lineTo(w / 2 - 8, -h / 2 + 24);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = `500 ${isMobile ? 10 : 10.5}px "Noto Serif CJK SC", serif`;
    ctx.fillStyle = darkMode ? '#dce6f5' : '#23354f';
    ctx.fillText('随记便签簿', -w / 2 + 10, -h / 2 + 37);
    ctx.restore();

    registerHit('memos', x, y, w, Math.max(44, h), {
      kicker: '打孔回执 · 随记',
      title: `随记与瞬时摘录 (${deskData.memosCount || 0})`,
      url: '/memos/'
    });
  }

  function drawBinderTabs(lx, ly, lw) {
    const labels = ['纪要', '研报', '札记', '复盘'];
    const tw = isMobile ? 48 : 66;
    const th = isMobile ? 24 : 26;
    const gap = isMobile ? 5 : 6;
    const startX = lx + (isMobile ? 12 : 64);
    const totalW = labels.length * tw + (labels.length - 1) * gap;

    labels.forEach((lbl, idx) => {
      const tx = startX + idx * (tw + gap);
      const t = getOffset('categories');
      const ty = ly - th + 3 - (hoveredId === 'categories' ? 2 + t * 2 : 0);
      rRect(tx, ty, tw, th, [3, 3, 0, 0]);
      ctx.fillStyle = darkMode ? (idx % 2 === 0 ? '#27352f' : '#212d28') : (idx % 2 === 0 ? '#dfe7d7' : '#e9eee2');
      ctx.strokeStyle = darkMode ? '#44594e' : '#a8b8a3';
      ctx.lineWidth = 0.9;
      ctx.fill();
      ctx.stroke();

      ctx.font = `600 ${isMobile ? 10 : 11}px "Noto Serif CJK SC", serif`;
      ctx.fillStyle = darkMode ? '#d7e3d4' : '#2c3d35';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, tx + tw / 2, ty + th / 2 - 1);
    });

    registerHit('categories', startX, ly - Math.max(44, th), totalW, Math.max(44, th + 4), {
      kicker: '分册耳标 · 分类',
      title: '纪要 / 研报 / 札记 / 复盘',
      url: '/categories/'
    });
  }

  function drawTagFlags(rx, ry) {
    const flags = [
      { label: '红', color: '#b43c35' },
      { label: '蓝', color: '#355a8f' },
      { label: '绿', color: '#3f7655' },
      { label: '琥', color: '#c68a2c' }
    ];
    const fw = isMobile ? 28 : 34;
    const fh = isMobile ? 26 : 30;
    const gap = 8;
    const t = getOffset('tags');

    flags.forEach((fl, idx) => {
      const fy = ry + idx * (fh + gap);
      const fx = rx - 2 + (hoveredId === 'tags' ? 4 + t * 3 : 0);
      rRect(fx, fy, fw, fh, [0, 3, 3, 0]);
      ctx.fillStyle = fl.color;
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.font = `600 ${isMobile ? 10 : 11}px "Noto Serif CJK SC", serif`;
      ctx.fillStyle = '#f6f3ea';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fl.label, fx + fw / 2, fy + fh / 2);
    });

    registerHit('tags', rx - 10, ry, Math.max(44, fw + 12), flags.length * (fh + gap), {
      kicker: '索引色签 · 标签',
      title: '主题索引标签墙',
      url: '/tags/'
    });
  }

  function drawCorrespondentCard(x, y, w, h) {
    const t = getOffset('links');
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 - t * 3);
    ctx.rotate(0.032);
    rRect(-w / 2, -h / 2, w, h, 2);
    ctx.fillStyle = darkMode ? '#222d28' : '#f4f5ec';
    ctx.strokeStyle = darkMode ? '#52685b' : '#a8b7a2';
    ctx.lineWidth = 0.9;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    ctx.fillStyle = darkMode ? '#64ad97' : '#2e6b5b';
    ctx.fillRect(-w / 2, -h / 2, w, 4);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isMobile ? 8.5 : 9.5}px "Noto Mono CJK SC", monospace`;
    ctx.fillStyle = darkMode ? '#93b4e6' : '#274472';
    ctx.fillText('CORRESPONDENT', -w / 2 + 10, -h / 2 + 15);
    ctx.font = `600 ${isMobile ? 10 : 11}px "Noto Serif CJK SC", serif`;
    ctx.fillStyle = darkMode ? '#e7ece4' : '#1f2823';
    ctx.fillText('往来登记卡', -w / 2 + 10, -h / 2 + 31);
    ctx.restore();

    registerHit('links', x, y, w, Math.max(44, h), {
      kicker: '往来协作 · 友链',
      title: `往来账房名录 (${deskData.linksCount || 0})`,
      url: '/links/'
    });
  }

  function drawBrassSealPlate(x, y, w, h) {
    const t = getOffset('about');
    ctx.save();
    ctx.translate(0, -t * 2.5);
    rRect(x, y, w, h, 3);
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, '#dfc57b');
    bg.addColorStop(0.45, '#b69040');
    bg.addColorStop(1, '#846422');
    ctx.fillStyle = bg;
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#5c4314';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Inner engraved bevel
    rRect(x + 4, y + 4, w - 8, h - 8, 1.5);
    ctx.strokeStyle = 'rgba(255,244,200,0.52)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.font = `700 ${isMobile ? 11 : 12.5}px "Noto Serif CJK SC", serif`;
    ctx.fillStyle = '#2c1f08';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(deskData.siteName || '复写账', x + w / 2, y + h / 2 - 4);
    ctx.font = `600 8px "Noto Mono CJK SC", monospace`;
    ctx.fillText('ABOUT · 铜牌', x + w / 2, y + h / 2 + 10);
    ctx.restore();

    registerHit('about', x, y, w, Math.max(44, h), {
      kicker: '镌刻铜牌 · 关于',
      title: '关于本账簿与记账人',
      url: '/about/'
    });
  }

  function drawSignOffSheet(x, y, w, h) {
    const t = getOffset('guestbook');
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 - t * 3);
    ctx.rotate(-0.028);
    rRect(-w / 2, -h / 2, w, h, 1.5);
    ctx.fillStyle = darkMode ? '#212c27' : '#f7f8f0';
    ctx.strokeStyle = darkMode ? '#d46c63' : '#b23a32';
    ctx.lineWidth = 0.9;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${isMobile ? 8.5 : 9}px "Noto Mono CJK SC", monospace`;
    ctx.fillStyle = darkMode ? '#d46c63' : '#b23a32';
    ctx.fillText('AUDIT SIGN-OFF', -w / 2 + 10, -h / 2 + 14);
    ctx.font = `600 ${isMobile ? 10 : 11}px "Noto Serif CJK SC", serif`;
    ctx.fillStyle = darkMode ? '#e7ece4' : '#1f2823';
    ctx.fillText('对账签收单', -w / 2 + 10, -h / 2 + 30);
    ctx.restore();

    registerHit('guestbook', x, y, w, Math.max(44, h), {
      kicker: '平衡签收 · 留言',
      title: '对账签收与留言板',
      url: '/guestbook/'
    });
  }

  function render() {
    hitRegions = [];
    drawDeskSurface();

    const posts = Array.isArray(deskData.posts) ? deskData.posts : [];

    if (isMobile) {
      // Clean portrait single-page ledger framing (390x844 optimized)
      const lx = 22;
      const ly = 72;
      const lw = W - 48;
      const lh = H - 154;

      drawLedgerSheetBase(lx, ly, lw, lh, false);
      drawBinderTabs(lx, ly, lw);
      drawBrassClip(lx + lw - 62, ly - 11, 88);
      drawTagFlags(lx + lw, ly + 86);
      drawTickerRuler(22, H - 56, W - 44);

      // Top two side utilities
      drawArchiveVolumes(lx + 14, ly + 56, 134, 48);
      drawCorrespondentCard(lx + lw - 134, ly + 56, 118, 46);

      // Main numbered folio journal entry slips (tappable >= 56px height)
      const slipAreaY = ly + 118;
      const maxSlips = Math.min(4, Math.max(posts.length, 3));
      const slipH = 58;
      const slipGap = 14;
      for (let i = 0; i < maxSlips; i++) {
        const p = posts[i] || {
          title: `研究凭证示例 ${i + 1}`,
          date: '2026-12-31',
          link: (document.documentElement.dataset.postList || "/post/")
        };
        const folio = 'NO.' + String(i + 1).padStart(3, '0');
        const rot = i % 2 === 0 ? -0.012 : 0.01;
        drawFolioSlip(
          `post-${i}`,
          lx + 24,
          slipAreaY + i * (slipH + slipGap),
          lw - 52,
          slipH,
          rot,
          folio,
          p.title,
          (p.date || '').slice(0, 10),
          p.link || (document.documentElement.dataset.postList || "/post/"),
          i % 2 === 1
        );
      }

      // Bottom utilities inside clean portrait space
      const utilY = ly + lh - 122;
      drawMemoReceipt(lx + 16, utilY, 130, 52);
      drawSignOffSheet(lx + lw - 136, utilY, 120, 48);
      drawBrassSealPlate(lx + lw / 2 - 58, ly + lh - 58, 116, 44);
    } else {
      // Desktop overhead double-entry ledger spread
      const marginX = Math.max(82, W * 0.085);
      const lx = marginX;
      const ly = Math.max(66, H * 0.095);
      const lw = W - marginX * 2;
      const lh = H - ly - Math.max(66, H * 0.095);

      drawLedgerSheetBase(lx, ly, lw, lh, true);
      drawBinderTabs(lx, ly, lw);
      drawBrassClip(lx + lw / 2, ly - 10, 148);
      drawCalculatorDialEdge(lx - 38, ly + 66, Math.min(200, lh * 0.34));
      drawTagFlags(lx + lw, ly + 72);
      drawTickerRuler(lx + 24, H - 36, lw - 48);
      drawFountainNib(lx + lw - 106, ly + lh * 0.56, 2.38);

      // Upper-left bound cloth-spine annual ledger volumes -> /archives/
      drawArchiveVolumes(lx + 26, ly + 68, 152, 62);

      // Bottom-left perforated carbon-copy memo receipt -> /memos/
      drawMemoReceipt(lx + 28, ly + lh - 86, 156, 56);

      // Upper-right correspondent bank/partner ledger card -> /links/
      drawCorrespondentCard(lx + lw - 178, ly + 68, 146, 52);

      // Right-margin audit sign-off sheet -> /guestbook/
      drawSignOffSheet(lx + lw - 176, ly + lh - 146, 142, 48);

      // Lower-right engraved brass desk seal plate -> /about/
      drawBrassSealPlate(lx + lw - 174, ly + lh - 82, 142, 50);

      // Numbered folio journal entry slips clipped across both ledger pages
      const leftSlipW = Math.min(278, lw * 0.28);
      const rightSlipW = Math.min(268, lw * 0.27);
      const slipH = 68;
      const slotDefs = [
        { x: lx + lw * 0.19, y: ly + lh * 0.23, w: leftSlipW, rot: -0.022 },
        { x: lx + lw * 0.13, y: ly + lh * 0.43, w: leftSlipW, rot: 0.016 },
        { x: lx + lw * 0.20, y: ly + lh * 0.62, w: leftSlipW, rot: -0.01 },
        { x: lx + lw * 0.53, y: ly + lh * 0.25, w: rightSlipW, rot: 0.02 },
        { x: lx + lw * 0.56, y: ly + lh * 0.46, w: rightSlipW, rot: -0.018 },
        { x: lx + lw * 0.52, y: ly + lh * 0.66, w: rightSlipW, rot: 0.012 }
      ];

      const count = Math.min(slotDefs.length, Math.max(posts.length, 4));
      for (let i = 0; i < count; i++) {
        const s = slotDefs[i];
        const p = posts[i] || {
          title: `研究凭证示例 ${i + 1}`,
          date: '2026-12-31',
          link: (document.documentElement.dataset.postList || "/post/")
        };
        const folio = 'NO.' + String(i + 1).padStart(3, '0');
        drawFolioSlip(
          `post-${i}`,
          s.x,
          s.y,
          s.w,
          slipH,
          s.rot,
          folio,
          p.title,
          (p.date || '').slice(0, 10),
          p.link || (document.documentElement.dataset.postList || "/post/"),
          i % 3 === 1
        );
      }
    }
  }

  function stepAnimation() {
    let moving = false;
    hitRegions.forEach((r) => {
      const target = hoveredId === r.id ? 1 : 0;
      const cur = hoverOffsets[r.id] || 0;
      const next = cur + (target - cur) * 0.22;
      if (Math.abs(next - target) > 0.008) {
        hoverOffsets[r.id] = next;
        moving = true;
      } else {
        hoverOffsets[r.id] = target;
      }
    });
    render();
    if (moving) {
      animRaf = requestAnimationFrame(stepAnimation);
    } else {
      animRaf = null;
    }
  }

  function scheduleAnim() {
    if (!animRaf) {
      animRaf = requestAnimationFrame(stepAnimation);
    }
  }

  function findHit(mx, my) {
    for (let i = hitRegions.length - 1; i >= 0; i--) {
      const r = hitRegions[i];
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  function updatePill(hit, mx, my) {
    if (!pill) return;
    if (!hit) {
      pill.classList.remove('is-visible');
      return;
    }
    pill.innerHTML = `<span class="pill-kicker">${escapeHtml(hit.meta.kicker)}</span><span class="pill-title">${escapeHtml(hit.meta.title)}</span>`;
    const px = Math.min(window.innerWidth - 316, Math.max(14, mx + 16));
    const py = Math.min(window.innerHeight - 76, Math.max(14, my - 56));
    pill.style.left = px + 'px';
    pill.style.top = py + 'px';
    pill.classList.add('is-visible');
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = e.clientX - rect.left;
    pointerY = e.clientY - rect.top;
    const hit = findHit(pointerX, pointerY);
    const nextId = hit ? hit.id : null;
    if (nextId !== hoveredId) {
      hoveredId = nextId;
      canvas.classList.toggle('is-pointer', !!hit);
      scheduleAnim();
    }
    updatePill(hit, e.clientX, e.clientY);
  });

  canvas.addEventListener('mouseleave', () => {
    hoveredId = null;
    canvas.classList.remove('is-pointer');
    updatePill(null, 0, 0);
    scheduleAnim();
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const hit = findHit(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.meta && hit.meta.url) {
      window.location.href = hit.meta.url;
    }
  });

  // React to theme switching
  const observer = new MutationObserver(() => {
    darkMode = document.documentElement.getAttribute('data-theme') === 'dark';
    render();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  buildNoisePatterns();
  window.addEventListener('resize', resize);
  resize();
})();
