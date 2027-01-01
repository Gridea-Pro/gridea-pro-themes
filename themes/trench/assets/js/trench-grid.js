/*
 * trench-grid.js — Procedural Canvas 2D PBR-style Archaeological Excavation Unit
 * Theme: 探方 · Trench (Gridea Pro)
 * Zero external CDN. All textures, soil strata, shadows, twine grids, pottery shards,
 * trowel, brush, brass datum plaque, scale bar & field tags rendered procedurally.
 */
(function () {
  'use strict';

  const canvas = document.getElementById('trench-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });

  // Read embedded site data passed from Pongo2 templates
  let trenchData = {
    unitCode: 'T104',
    coords: '34°15′N · 108°56′E',
    season: '2026 秋季探方',
    posts: [],
    years: ['2026', '2025', '2024'],
    linksCount: 0,
    tagsCount: 0,
    catsCount: 0,
    memosCount: 0
  };
  const dataEl = document.getElementById('trench-data');
  if (dataEl) {
    try {
      const parsed = JSON.parse(dataEl.textContent || '{}');
      trenchData = Object.assign(trenchData, parsed);
    } catch (e) {
      // Fallback to defaults if empty
    }
  }

  const tooltip = document.getElementById('trench-tooltip');
  const tooltipCode = tooltip ? tooltip.querySelector('.tt-code') : null;
  const tooltipTitle = tooltip ? tooltip.querySelector('.tt-title') : null;
  const tooltipKind = tooltip ? tooltip.querySelector('.tt-kind') : null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

  // Deterministic PRNG for organic repeatable soil, pebbles & cracks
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

  // Offscreen static texture buffer for silky 60fps hover glow + sun motes
  const bgCanvas = document.createElement('canvas');
  const bgCtx = bgCanvas.getContext('2d', { alpha: false });

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let isPortrait = W < 700 || H > W * 1.15;

  let hitZones = [];
  let hoveredId = null;
  let hoverBlend = {};
  let pointerX = -999;
  let pointerY = -999;
  let motes = [];
  let animId = null;

  function initMotes(count) {
    const rng = mulberry32(1042026);
    motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: rng() * W,
        y: rng() * H,
        r: 0.7 + rng() * 1.6,
        vx: 0.08 + rng() * 0.14,
        vy: -0.03 + rng() * 0.08,
        a: 0.06 + rng() * 0.12,
        phase: rng() * Math.PI * 2
      });
    }
  }

  // Compute trench geometry
  function getLayout() {
    isPortrait = W < 700 || H > W * 1.12;
    const outerPadX = isPortrait ? Math.max(16, W * 0.045) : Math.max(46, W * 0.055);
    const outerPadY = isPortrait ? Math.max(22, H * 0.035) : Math.max(38, H * 0.055);
    const baulkT = isPortrait ? 34 : Math.max(54, Math.min(76, H * 0.095));
    const baulkB = isPortrait ? 38 : Math.max(56, Math.min(78, H * 0.095));
    const baulkL = isPortrait ? 30 : Math.max(58, Math.min(86, W * 0.072));
    const baulkR = isPortrait ? 28 : Math.max(58, Math.min(86, W * 0.072));

    const rim = {
      x: outerPadX,
      y: outerPadY,
      w: W - outerPadX * 2,
      h: H - outerPadY * 2
    };
    const floor = {
      x: rim.x + baulkL,
      y: rim.y + baulkT,
      w: rim.w - baulkL - baulkR,
      h: rim.h - baulkT - baulkB
    };
    return { rim, floor, baulkT, baulkB, baulkL, baulkR };
  }

  // Paint tamped earth micro-grain, speckles, pebbles, and trowel marks onto context
  function paintSoilTexture(c, x, y, w, h, palette, seed, density) {
    const rng = mulberry32(seed);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();

    // Base vertical-oblique soil gradient
    const g = c.createLinearGradient(x, y, x + w * 0.9, y + h);
    g.addColorStop(0, palette[0]);
    g.addColorStop(0.5, palette[1]);
    g.addColorStop(1, palette[2]);
    c.fillStyle = g;
    c.fillRect(x, y, w, h);

    // Soft organic mottling patches (damp clay vs dry silt)
    const patchCount = Math.floor((w * h) / (isPortrait ? 5200 : 8800)) + 14;
    for (let i = 0; i < patchCount; i++) {
      const px = x + rng() * w;
      const py = y + rng() * h;
      const pr = (isPortrait ? 28 : 48) + rng() * (isPortrait ? 65 : 120);
      const isWarm = rng() > 0.45;
      const pg = c.createRadialGradient(px, py, 2, px, py, pr);
      if (isWarm) {
        pg.addColorStop(0, palette[3]);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        pg.addColorStop(0, palette[4]);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
      }
      c.fillStyle = pg;
      c.beginPath();
      c.arc(px, py, pr, 0, Math.PI * 2);
      c.fill();
    }

    // Subtle curved trowel scrape arcs across excavated floor
    c.lineWidth = 1.1;
    const scrapeCount = Math.floor(density * 0.015) + 18;
    for (let i = 0; i < scrapeCount; i++) {
      const sx = x + rng() * w;
      const sy = y + rng() * h;
      const sr = 22 + rng() * 58;
      const a0 = rng() * Math.PI * 2;
      const a1 = a0 + 0.6 + rng() * 0.9;
      c.strokeStyle = rng() > 0.5 ? 'rgba(255,228,190,0.065)' : 'rgba(38,22,10,0.08)';
      c.beginPath();
      c.arc(sx, sy, sr, a0, a1);
      c.stroke();
    }

    // Fine sand/silt grit & mineral flecks
    const gritCount = Math.min(7000, Math.floor((w * h * density) / 140));
    for (let i = 0; i < gritCount; i++) {
      const gx = x + rng() * w;
      const gy = y + rng() * h;
      const gs = 0.6 + rng() * 1.6;
      const r = rng();
      if (r < 0.36) {
        c.fillStyle = 'rgba(42,24,12,0.16)';
      } else if (r < 0.72) {
        c.fillStyle = 'rgba(222,182,130,0.12)';
      } else if (r < 0.92) {
        c.fillStyle = 'rgba(130,68,36,0.14)';
      } else {
        c.fillStyle = 'rgba(244,232,208,0.18)';
      }
      c.fillRect(gx, gy, gs, gs);
    }

    // Small rounded pebbles & pottery crumbs with directional shadows
    const pebbleCount = Math.floor((w * h) / (isPortrait ? 5600 : 9500)) + 20;
    for (let i = 0; i < pebbleCount; i++) {
      const px = x + rng() * w;
      const py = y + rng() * h;
      const prx = 1.4 + rng() * 3.6;
      const pry = prx * (0.55 + rng() * 0.45);
      const rot = rng() * Math.PI;
      c.save();
      c.translate(px, py);
      c.rotate(rot);
      // SE cast shadow
      c.fillStyle = 'rgba(24,14,7,0.34)';
      c.beginPath();
      c.ellipse(1.6, 1.8, prx * 1.05, pry * 0.95, 0, 0, Math.PI * 2);
      c.fill();
      // Pebble body
      const tone = rng();
      c.fillStyle = tone < 0.4 ? '#8a6d52' : tone < 0.7 ? '#b79e82' : tone < 0.88 ? '#5d422d' : '#a95c3c';
      c.beginPath();
      c.ellipse(0, 0, prx, pry, 0, 0, Math.PI * 2);
      c.fill();
      // NW highlight
      c.fillStyle = 'rgba(255,244,220,0.28)';
      c.beginPath();
      c.ellipse(-prx * 0.25, -pry * 0.25, prx * 0.42, pry * 0.34, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    c.restore();
  }

  // Draw crisp layered stratum bands on the 4 sloped excavation walls (baulk cutaways)
  function drawBaulkWalls(c, lay, dark) {
    const { rim, floor } = lay;
    const rng = mulberry32(4409);

    function drawWall(pts, shadeTint, layers, horizontal) {
      c.save();
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.closePath();
      c.clip();

      // Base wall fill
      const minX = Math.min(...pts.map(p => p[0]));
      const maxX = Math.max(...pts.map(p => p[0]));
      const minY = Math.min(...pts.map(p => p[1]));
      const maxY = Math.max(...pts.map(p => p[1]));

      const grad = horizontal
        ? c.createLinearGradient(0, minY, 0, maxY)
        : c.createLinearGradient(minX, 0, maxX, 0);
      layers.forEach((l, idx) => grad.addColorStop(idx / (layers.length - 1), l));
      c.fillStyle = grad;
      c.fillRect(minX, minY, maxX - minX, maxY - minY);

      // Organic wavy stratum bedding lines
      const steps = 3;
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        c.beginPath();
        if (horizontal) {
          const ly = minY + (maxY - minY) * t;
          for (let x = minX; x <= maxX + 12; x += 24) {
            const wy = ly + Math.sin(x * 0.02 + s * 1.9) * 3.5 + (rng() - 0.5) * 2.2;
            if (x === minX) c.moveTo(x, wy); else c.lineTo(x, wy);
          }
        } else {
          const lx = minX + (maxX - minX) * t;
          for (let y = minY; y <= maxY + 12; y += 24) {
            const wx = lx + Math.sin(y * 0.025 + s * 2.1) * 3.5 + (rng() - 0.5) * 2.2;
            if (y === minY) c.moveTo(wx, y); else c.lineTo(wx, y);
          }
        }
        c.strokeStyle = 'rgba(28,15,6,0.28)';
        c.lineWidth = 1.25;
        c.stroke();
      }

      // Micro root fibers & soil flecks on wall face
      const n = Math.floor((maxX - minX) * (maxY - minY) / 360);
      for (let i = 0; i < Math.min(900, n); i++) {
        const rx = minX + rng() * (maxX - minX);
        const ry = minY + rng() * (maxY - minY);
        c.fillStyle = rng() > 0.5 ? 'rgba(30,17,8,0.20)' : 'rgba(240,206,158,0.14)';
        c.fillRect(rx, ry, 1.4, 1.4);
      }

      // Directional shade tint
      c.fillStyle = shadeTint;
      c.fillRect(minX, minY, maxX - minX, maxY - minY);

      c.restore();
    }

    const northColors = dark ? ['#3b2416', '#4a2e1b', '#332013', '#27190f'] : ['#6b3f22', '#7d4d2c', '#57331d', '#492b18'];
    const westColors = dark ? ['#372113', '#432917', '#2f1d11', '#25170e'] : ['#62391f', '#754627', '#52301a', '#442815'];
    const southColors = dark ? ['#54361f', '#664226', '#492e1a', '#3a2414'] : ['#9c6538', '#b57b45', '#8a5730', '#704424'];
    const eastColors = dark ? ['#5c3a21', '#6e4728', '#4f321c', '#3f2715'] : ['#a66d3c', '#bd834b', '#915c33', '#764826'];

    // North wall (top inner)
    drawWall([[rim.x, rim.y], [rim.x + rim.w, rim.y], [floor.x + floor.w, floor.y], [floor.x, floor.y]], 'rgba(18,10,4,0.24)', northColors, true);
    // West wall (left inner)
    drawWall([[rim.x, rim.y], [floor.x, floor.y], [floor.x, floor.y + floor.h], [rim.x, rim.y + rim.h]], 'rgba(18,10,4,0.32)', westColors, false);
    // South wall (bottom inner, sunlit)
    drawWall([[floor.x, floor.y + floor.h], [floor.x + floor.w, floor.y + floor.h], [rim.x + rim.w, rim.y + rim.h], [rim.x, rim.y + rim.h]], 'rgba(255,212,150,0.08)', southColors, true);
    // East wall (right inner, sunlit)
    drawWall([[floor.x + floor.w, floor.y], [rim.x + rim.w, rim.y], [rim.x + rim.w, rim.y + rim.h], [floor.x + floor.w, floor.y + floor.h]], 'rgba(255,218,162,0.10)', eastColors, false);

    // Inner baulk shadow falling from N & W walls onto the floor (NW afternoon sun)
    const nShadow = c.createLinearGradient(0, floor.y, 0, floor.y + (isPortrait ? 32 : 52));
    nShadow.addColorStop(0, 'rgba(22,12,5,0.48)');
    nShadow.addColorStop(1, 'rgba(22,12,5,0)');
    c.fillStyle = nShadow;
    c.fillRect(floor.x, floor.y, floor.w, isPortrait ? 32 : 52);

    const wShadow = c.createLinearGradient(floor.x, 0, floor.x + (isPortrait ? 30 : 48), 0);
    wShadow.addColorStop(0, 'rgba(22,12,5,0.52)');
    wShadow.addColorStop(1, 'rgba(22,12,5,0)');
    c.fillStyle = wShadow;
    c.fillRect(floor.x, floor.y, isPortrait ? 30 : 48, floor.h);

    // Crisp rim bevel edges (cut soil edge)
    c.save();
    c.strokeStyle = dark ? 'rgba(218,158,92,0.34)' : 'rgba(255,232,196,0.42)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(rim.x + rim.w, rim.y);
    c.lineTo(rim.x + rim.w, rim.y + rim.h);
    c.lineTo(rim.x, rim.y + rim.h);
    c.stroke();

    c.strokeStyle = 'rgba(28,15,6,0.55)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(rim.x, rim.y + rim.h);
    c.lineTo(rim.x, rim.y);
    c.lineTo(rim.x + rim.w, rim.y);
    c.stroke();
    c.restore();
  }

  // Draw a soft ash-pit feature (灰坑 H12) subtly recessed in the floor
  function drawAshPit(c, cx, cy, rx, ry, dark) {
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.14);
    const g = c.createRadialGradient(-rx * 0.15, -ry * 0.15, rx * 0.12, 0, 0, rx * 1.15);
    if (dark) {
      g.addColorStop(0, 'rgba(24,20,17,0.68)');
      g.addColorStop(0.6, 'rgba(42,33,26,0.44)');
      g.addColorStop(1, 'rgba(42,33,26,0)');
    } else {
      g.addColorStop(0, 'rgba(66,54,44,0.48)');
      g.addColorStop(0.62, 'rgba(89,68,48,0.28)');
      g.addColorStop(1, 'rgba(89,68,48,0)');
    }
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(0, 0, rx * 1.12, ry * 1.05, 0, 0, Math.PI * 2);
    c.fill();

    // Dashed archaeological feature contour line
    c.strokeStyle = dark ? 'rgba(224,148,88,0.26)' : 'rgba(54,36,20,0.28)';
    c.setLineDash([5, 5]);
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(0, 0, rx * 0.92, ry * 0.86, 0, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.restore();
  }

  // Draw wooden survey stake with twine knot & SE shadow
  function drawWoodenStake(c, x, y, scale, isCorner) {
    const r = (isCorner ? 9.5 : 6.2) * scale;
    c.save();
    c.translate(x, y);

    // Long SE cast shadow from afternoon sun
    c.save();
    c.rotate(0.66);
    const sg = c.createLinearGradient(0, 0, r * 4.2, 0);
    sg.addColorStop(0, 'rgba(24,13,6,0.52)');
    sg.addColorStop(1, 'rgba(24,13,6,0)');
    c.fillStyle = sg;
    c.beginPath();
    c.ellipse(r * 1.9, 0, r * 2.1, r * 0.82, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Wrapped orange-ochre twine collar
    c.strokeStyle = '#d9712c';
    c.lineWidth = isCorner ? 3.2 : 2.1;
    c.beginPath();
    c.arc(0, 0, r + 1.4, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#f2aa6b';
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(-0.5, -0.5, r + 1.8, Math.PI * 0.9, Math.PI * 1.8);
    c.stroke();

    // Wooden stake body (cross-section end grain)
    const wg = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    wg.addColorStop(0, '#c79a66');
    wg.addColorStop(0.55, '#8c5f34');
    wg.addColorStop(1, '#4f3319');
    c.fillStyle = wg;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();

    // Growth ring lines on stake top
    c.strokeStyle = 'rgba(54,32,14,0.34)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    c.stroke();

    // Slight top chamfer crack
    c.strokeStyle = 'rgba(34,18,7,0.48)';
    c.beginPath();
    c.moveTo(-r * 0.1, -r * 0.2);
    c.lineTo(r * 0.72, r * 0.28);
    c.stroke();

    c.restore();
  }

  // Draw taut orange-ochre string grid stretched between stakes
  function drawStringGrid(c, lay, cols, rows) {
    const { floor } = lay;
    const pad = isPortrait ? 10 : 14;
    const gx0 = floor.x - pad;
    const gy0 = floor.y - pad;
    const gx1 = floor.x + floor.w + pad;
    const gy1 = floor.y + floor.h + pad;
    const gw = gx1 - gx0;
    const gh = gy1 - gy0;

    function drawTwine(x1, y1, x2, y2, major) {
      // Cast shadow on earth below taut string
      c.save();
      c.strokeStyle = 'rgba(24,13,6,0.34)';
      c.lineWidth = major ? 2.6 : 1.7;
      c.beginPath();
      c.moveTo(x1 + 5, y1 + 6);
      c.lineTo(x2 + 5, y2 + 6);
      c.stroke();

      // Main orange-ochre braided twine
      c.strokeStyle = major ? '#d96e2a' : '#d57c3a';
      c.lineWidth = major ? 2.1 : 1.35;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();

      // Sunlit twisted top highlight
      c.strokeStyle = 'rgba(255,212,158,0.62)';
      c.setLineDash([4, 4]);
      c.lineWidth = major ? 0.9 : 0.65;
      c.beginPath();
      c.moveTo(x1 - 0.3, y1 - 0.4);
      c.lineTo(x2 - 0.3, y2 - 0.4);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    // Internal grid lines
    for (let i = 1; i < cols; i++) {
      const lx = gx0 + (gw * i) / cols;
      drawTwine(lx, gy0, lx, gy1, false);
    }
    for (let j = 1; j < rows; j++) {
      const ly = gy0 + (gh * j) / rows;
      drawTwine(gx0, ly, gx1, ly, false);
    }

    // Outer perimeter taut twine
    drawTwine(gx0, gy0, gx1, gy0, true);
    drawTwine(gx1, gy0, gx1, gy1, true);
    drawTwine(gx1, gy1, gx0, gy1, true);
    drawTwine(gx0, gy1, gx0, gy0, true);

    // Subtle grid coordinate stencils along top & left string edge
    c.save();
    c.font = `600 ${isPortrait ? 9 : 10}px ui-monospace, Menlo, Consolas, monospace`;
    c.fillStyle = isDark() ? 'rgba(244,210,164,0.52)' : 'rgba(255,244,224,0.68)';
    c.textAlign = 'center';
    const colLetters = ['A', 'B', 'C', 'D', 'E'];
    for (let i = 0; i < cols; i++) {
      const lx = gx0 + (gw * (i + 0.5)) / cols;
      c.fillText(colLetters[i] || String(i + 1), lx, gy0 - (isPortrait ? 6 : 9));
    }
    c.textAlign = 'right';
    for (let j = 0; j < rows; j++) {
      const ly = gy0 + (gh * (j + 0.5)) / rows + 3;
      c.fillText(String(j + 1), gx0 - (isPortrait ? 6 : 9), ly);
    }
    c.restore();

    // Intermediate pegs
    const sc = isPortrait ? 0.8 : 1;
    for (let i = 1; i < cols; i++) {
      drawWoodenStake(c, gx0 + (gw * i) / cols, gy0, sc, false);
      drawWoodenStake(c, gx0 + (gw * i) / cols, gy1, sc, false);
    }
    for (let j = 1; j < rows; j++) {
      drawWoodenStake(c, gx0, gy0 + (gh * j) / rows, sc, false);
      drawWoodenStake(c, gx1, gy0 + (gh * j) / rows, sc, false);
    }

    // 4 Corner stakes
    drawWoodenStake(c, gx0, gy0, sc, true);
    drawWoodenStake(c, gx1, gy0, sc, true);
    drawWoodenStake(c, gx1, gy1, sc, true);
    drawWoodenStake(c, gx0, gy1, sc, true);
  }

  // Draw black-and-white photographic north-arrow scale bar (0–50 cm)
  function drawScaleBar(c, x, y, len, angle) {
    const h = isPortrait ? 10 : 12;
    const segs = 5;
    const sw = len / segs;
    c.save();
    c.translate(x, y);
    c.rotate(angle);

    // Shadow
    c.fillStyle = 'rgba(20,10,4,0.38)';
    c.fillRect(3, 4, len, h);

    // Outer ivory frame
    c.fillStyle = '#efe9dc';
    c.fillRect(-1, -1, len + 2, h + 2);

    // Alternating ebony/ivory photographic blocks
    for (let i = 0; i < segs; i++) {
      c.fillStyle = i % 2 === 0 ? '#1b1714' : '#efe9dc';
      c.fillRect(i * sw, 0, sw, h);
    }
    c.strokeStyle = '#1b1714';
    c.lineWidth = 1;
    c.strokeRect(0, 0, len, h);

    // Micro cm labels
    c.font = `600 ${isPortrait ? 7.5 : 8.5}px ui-monospace, Menlo, Consolas, monospace`;
    c.fillStyle = isDark() ? 'rgba(244,232,208,0.82)' : 'rgba(252,246,232,0.88)';
    c.textAlign = 'left';
    c.fillText('0', 0, -4);
    c.textAlign = 'center';
    c.fillText('25', len * 0.5, -4);
    c.textAlign = 'right';
    c.fillText('50 cm', len, -4);

    // Photographic North Arrow beside scale bar
    const nx = len + (isPortrait ? 20 : 28);
    const ny = h * 0.5;
    const nr = isPortrait ? 11 : 14;
    c.save();
    c.translate(nx, ny);
    // Shadow
    c.fillStyle = 'rgba(20,10,4,0.38)';
    c.beginPath();
    c.arc(2.5, 3, nr, 0, Math.PI * 2);
    c.fill();
    // Arrow disc
    c.fillStyle = '#efe9dc';
    c.beginPath();
    c.arc(0, 0, nr, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#1b1714';
    c.lineWidth = 1.2;
    c.stroke();
    // Sharp north pointer
    c.fillStyle = '#1b1714';
    c.beginPath();
    c.moveTo(0, -nr * 0.85);
    c.lineTo(nr * 0.34, nr * 0.35);
    c.lineTo(0, nr * 0.14);
    c.lineTo(-nr * 0.34, nr * 0.35);
    c.closePath();
    c.fill();
    // 'N' glyph
    c.fillStyle = '#1b1714';
    c.font = `700 ${isPortrait ? 8 : 9}px ui-serif, Georgia, serif`;
    c.textAlign = 'center';
    c.fillText('N', 0, nr * 0.78);
    c.restore();

    c.restore();
  }

  // Draw steel pointing trowel (Marshalltown diamond blade + brass ferrule + walnut handle)
  function drawTrowel(c, x, y, scale, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);

    // Cast shadow
    c.save();
    c.translate(6, 7);
    c.fillStyle = 'rgba(20,10,4,0.36)';
    c.beginPath();
    c.moveTo(-66, 0);
    c.lineTo(-14, -22);
    c.lineTo(14, -14);
    c.lineTo(16, 14);
    c.lineTo(-14, 22);
    c.closePath();
    c.fill();
    c.fillRect(14, -6, 62, 12);
    c.restore();

    // Diamond steel blade
    const bg = c.createLinearGradient(-64, -20, 14, 20);
    bg.addColorStop(0, '#c8c5bd');
    bg.addColorStop(0.35, '#9d988f');
    bg.addColorStop(0.55, '#d9d4c9');
    bg.addColorStop(0.85, '#7c766d');
    bg.addColorStop(1, '#5e5850');
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(-66, 0);
    c.lineTo(-12, -23);
    c.lineTo(15, -13);
    c.lineTo(15, 13);
    c.lineTo(-12, 23);
    c.closePath();
    c.fill();
    // Slight ochre dust dusting near blade tip
    const dg = c.createRadialGradient(-44, 2, 4, -42, 0, 26);
    dg.addColorStop(0, 'rgba(182,126,64,0.44)');
    dg.addColorStop(1, 'rgba(182,126,64,0)');
    c.fillStyle = dg;
    c.fill();

    // Center bevel ridge
    c.strokeStyle = 'rgba(255,250,240,0.42)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-64, 0);
    c.lineTo(15, 0);
    c.stroke();

    // Neck tang
    c.fillStyle = '#5a554e';
    c.fillRect(14, -4, 16, 8);

    // Brass ferrule
    const fg = c.createLinearGradient(30, -8, 30, 8);
    fg.addColorStop(0, '#f0d28b');
    fg.addColorStop(0.5, '#b88b3a');
    fg.addColorStop(1, '#6e4f1a');
    c.fillStyle = fg;
    c.fillRect(28, -7, 10, 14);

    // Turned hardwood handle
    const hg = c.createLinearGradient(38, -9, 38, 9);
    hg.addColorStop(0, '#a66d3f');
    hg.addColorStop(0.42, '#7c4c27');
    hg.addColorStop(1, '#442812');
    c.fillStyle = hg;
    c.beginPath();
    c.roundRect(37, -8.5, 42, 17, [3, 8, 8, 3]);
    c.fill();

    // Handle wood sheen
    c.strokeStyle = 'rgba(255,220,174,0.28)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(42, -5);
    c.lineTo(72, -5);
    c.stroke();

    c.restore();
  }

  // Draw camel-hair archaeological bristle brush
  function drawBrush(c, x, y, scale, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);

    // Shadow
    c.save();
    c.translate(4, 5);
    c.fillStyle = 'rgba(20,10,4,0.34)';
    c.beginPath();
    c.moveTo(-48, -14);
    c.lineTo(-14, -10);
    c.lineTo(54, -5);
    c.lineTo(54, 5);
    c.lineTo(-14, 10);
    c.lineTo(-48, 14);
    c.closePath();
    c.fill();
    c.restore();

    // Fanned camel-hair bristles
    const brg = c.createLinearGradient(-48, 0, -14, 0);
    brg.addColorStop(0, '#c89b5c');
    brg.addColorStop(0.35, '#a87c42');
    brg.addColorStop(1, '#6f4e27');
    c.fillStyle = brg;
    c.beginPath();
    c.moveTo(-48, -13);
    c.lineTo(-14, -9.5);
    c.lineTo(-14, 9.5);
    c.lineTo(-48, 13);
    c.closePath();
    c.fill();

    // Bristle strands
    c.strokeStyle = 'rgba(54,32,12,0.32)';
    c.lineWidth = 0.7;
    for (let i = -10; i <= 10; i += 2.2) {
      c.beginPath();
      c.moveTo(-48, i * 1.15);
      c.lineTo(-14, i * 0.85);
      c.stroke();
    }
    // Ochre silt dust on bristle tips
    c.fillStyle = 'rgba(214,162,96,0.38)';
    c.fillRect(-48, -12, 8, 24);

    // Tin ferrule band
    const mg = c.createLinearGradient(-14, -10, -14, 10);
    mg.addColorStop(0, '#dedad2');
    mg.addColorStop(0.5, '#9d988f');
    mg.addColorStop(1, '#58534b');
    c.fillStyle = mg;
    c.fillRect(-15, -10, 12, 20);
    c.strokeStyle = '#3f3a34';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-9, -10);
    c.lineTo(-9, 10);
    c.stroke();

    // Tapered raw-wood handle
    const hwg = c.createLinearGradient(-3, -9, -3, 9);
    hwg.addColorStop(0, '#e3be8a');
    hwg.addColorStop(0.5, '#c19055');
    hwg.addColorStop(1, '#7c5328');
    c.fillStyle = hwg;
    c.beginPath();
    c.moveTo(-3, -8.5);
    c.quadraticCurveTo(22, -6.5, 52, -4.5);
    c.arc(52, 0, 4.5, -Math.PI / 2, Math.PI / 2);
    c.quadraticCurveTo(22, 6.5, -3, 8.5);
    c.closePath();
    c.fill();

    // Hanging hole near end
    c.fillStyle = 'rgba(42,24,10,0.65)';
    c.beginPath();
    c.arc(46, 0, 1.8, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  // Draw a partially unearthed pottery shard in a sculpted soil depression + pinned Tyvek tag
  function drawArtifactShard(c, item, dark) {
    const { x, y, style, angle, code, r } = item;
    c.save();
    c.translate(x, y);

    // Sculpted excavation hollow (AO depression around embedded sherd)
    const hg = c.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.25, 0, 0, r * 1.45);
    hg.addColorStop(0, 'rgba(18,10,4,0.58)');
    hg.addColorStop(0.68, 'rgba(26,14,6,0.30)');
    hg.addColorStop(1, 'rgba(26,14,6,0)');
    c.fillStyle = hg;
    c.beginPath();
    c.ellipse(2, 3, r * 1.38, r * 1.12, angle * 0.4, 0, Math.PI * 2);
    c.fill();

    // Shard body with organic fractured polygon
    c.save();
    c.rotate(angle);
    c.beginPath();
    if (style === 0) {
      // Terracotta painted Yangshao-style sherd
      c.moveTo(-r * 0.92, -r * 0.32);
      c.lineTo(-r * 0.25, -r * 0.78);
      c.lineTo(r * 0.68, -r * 0.56);
      c.lineTo(r * 0.95, r * 0.12);
      c.lineTo(r * 0.34, r * 0.76);
      c.lineTo(-r * 0.58, r * 0.64);
    } else if (style === 1) {
      // Celadon Song rim sherd
      c.moveTo(-r * 0.88, -r * 0.48);
      c.quadraticCurveTo(0, -r * 0.95, r * 0.86, -r * 0.42);
      c.lineTo(r * 0.62, r * 0.46);
      c.lineTo(-r * 0.12, r * 0.72);
      c.lineTo(-r * 0.72, r * 0.32);
    } else if (style === 2) {
      // Cord-marked gray earthenware
      c.moveTo(-r * 0.82, -r * 0.62);
      c.lineTo(r * 0.24, -r * 0.72);
      c.lineTo(r * 0.92, -r * 0.10);
      c.lineTo(r * 0.52, r * 0.66);
      c.lineTo(-r * 0.38, r * 0.78);
      c.lineTo(-r * 0.86, r * 0.18);
    } else {
      // Polished black Longshan rim fragment
      c.moveTo(-r * 0.92, -r * 0.26);
      c.lineTo(-r * 0.38, -r * 0.74);
      c.lineTo(r * 0.76, -r * 0.46);
      c.lineTo(r * 0.84, r * 0.22);
      c.lineTo(r * 0.18, r * 0.68);
      c.lineTo(-r * 0.68, r * 0.48);
    }
    c.closePath();

    // Fracture thickness rim (SE edge)
    c.save();
    c.translate(2.6, 3.2);
    c.fillStyle = style === 1 ? '#8a8576' : style === 3 ? '#221f1c' : '#5c311b';
    c.fill();
    c.restore();

    c.save();
    c.clip();
    if (style === 0) {
      // Terracotta surface + dark mineral geometric pigment bands
      const sg = c.createLinearGradient(-r, -r, r, r);
      sg.addColorStop(0, '#cf6f44');
      sg.addColorStop(0.55, '#b1512d');
      sg.addColorStop(1, '#7c3219');
      c.fillStyle = sg;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.strokeStyle = 'rgba(34,20,13,0.72)';
      c.lineWidth = 3.2;
      c.beginPath();
      c.arc(-r * 0.2, r * 0.1, r * 0.68, -1.2, 1.4);
      c.stroke();
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-r, -r * 0.36);
      c.lineTo(r, -r * 0.08);
      c.stroke();
    } else if (style === 1) {
      // Celadon glazed ceramic with subtle crackle & specular highlight
      const cg = c.createLinearGradient(-r, -r, r, r);
      cg.addColorStop(0, '#a6b59d');
      cg.addColorStop(0.45, '#7e9078');
      cg.addColorStop(1, '#586853');
      c.fillStyle = cg;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      // Glaze crackle lines
      c.strokeStyle = 'rgba(42,48,38,0.32)';
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(-r * 0.6, -r * 0.2);
      c.lineTo(r * 0.1, r * 0.05);
      c.lineTo(r * 0.55, -r * 0.35);
      c.moveTo(r * 0.1, r * 0.05);
      c.lineTo(r * 0.28, r * 0.62);
      c.stroke();
      // Crisp specular highlight
      c.fillStyle = 'rgba(248,252,240,0.28)';
      c.beginPath();
      c.ellipse(-r * 0.22, -r * 0.35, r * 0.42, r * 0.12, -0.25, 0, Math.PI * 2);
      c.fill();
    } else if (style === 2) {
      // Cord-marked gray earthenware
      const gg = c.createLinearGradient(-r, -r, r, r);
      gg.addColorStop(0, '#968b7c');
      gg.addColorStop(0.55, '#766b5e');
      gg.addColorStop(1, '#4c433a');
      c.fillStyle = gg;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.strokeStyle = 'rgba(34,26,20,0.38)';
      c.lineWidth = 1.6;
      for (let k = -r; k <= r; k += 5.5) {
        c.beginPath();
        c.moveTo(k, -r);
        c.lineTo(k - 10, r);
        c.stroke();
      }
    } else {
      // Burnished black pottery
      const bg = c.createLinearGradient(-r, -r, r, r);
      bg.addColorStop(0, '#5a534c');
      bg.addColorStop(0.35, '#2f2b27');
      bg.addColorStop(1, '#1a1714');
      c.fillStyle = bg;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.fillStyle = 'rgba(255,238,210,0.16)';
      c.beginPath();
      c.ellipse(-r * 0.18, -r * 0.22, r * 0.48, r * 0.14, 0.35, 0, Math.PI * 2);
      c.fill();
    }
    // Partial soil crust clinging to edge
    c.fillStyle = dark ? 'rgba(66,42,24,0.44)' : 'rgba(126,80,42,0.38)';
    c.beginPath();
    c.arc(r * 0.64, r * 0.48, r * 0.52, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.restore();

    // Pinned Tyvek field-find tag tethered by thin red twine
    const tagOffX = item.tagSide < 0 ? -r * 1.38 - (isPortrait ? 20 : 28) : r * 0.92;
    const tagOffY = r * 0.36;
    const tw = isPortrait ? 52 : 62;
    const th = isPortrait ? 19 : 21;

    // Twine string
    c.strokeStyle = 'rgba(182,56,42,0.78)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(item.tagSide < 0 ? -r * 0.45 : r * 0.45, r * 0.18);
    c.quadraticCurveTo(tagOffX * 0.62, tagOffY + 6, tagOffX + (item.tagSide < 0 ? tw - 5 : 5), tagOffY + th * 0.5);
    c.stroke();

    // Tag shadow
    c.save();
    c.translate(tagOffX, tagOffY);
    c.rotate(item.tagRot || -0.08);
    c.fillStyle = 'rgba(20,10,4,0.34)';
    c.fillRect(2, 3, tw, th);

    // Clipped-corner Tyvek body
    c.fillStyle = dark ? '#ded5c5' : '#f4efe6';
    c.beginPath();
    c.moveTo(4, 0);
    c.lineTo(tw, 0);
    c.lineTo(tw, th);
    c.lineTo(4, th);
    c.lineTo(0, th * 0.5);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(84,62,40,0.45)';
    c.lineWidth = 0.9;
    c.stroke();

    // Brass eyelet pin
    c.fillStyle = '#b98936';
    c.beginPath();
    c.arc(6.5, th * 0.5, 2.2, 0, Math.PI * 2);
    c.fill();

    // Stamped specimen code
    c.fillStyle = '#2d2116';
    c.font = `700 ${isPortrait ? 8 : 8.5}px ui-monospace, Menlo, Consolas, monospace`;
    c.textAlign = 'left';
    c.fillText(code, 12, th * 0.67);
    c.restore();

    c.restore();
  }

  // Draw stamped brass datum-point plaque (/about/)
  function drawBrassPlaque(c, x, y, w, h) {
    c.save();
    c.translate(x, y);

    // Shadow
    c.fillStyle = 'rgba(18,10,4,0.45)';
    c.beginPath();
    c.roundRect(2.5, 3, w, h, 3);
    c.fill();

    // Brushed brass plate
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#e5c478');
    bg.addColorStop(0.45, '#be9342');
    bg.addColorStop(1, '#7c5a20');
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(0, 0, w, h, 3);
    c.fill();

    // Inset stamped border
    c.strokeStyle = 'rgba(54,34,10,0.58)';
    c.lineWidth = 1;
    c.strokeRect(3.5, 3.5, w - 7, h - 7);

    // 4 Corner rivets
    const rivets = [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]];
    rivets.forEach(([rx, ry]) => {
      c.fillStyle = '#4e3712';
      c.beginPath();
      c.arc(rx, ry, 1.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f6df9e';
      c.beginPath();
      c.arc(rx - 0.5, ry - 0.5, 0.7, 0, Math.PI * 2);
      c.fill();
    });

    // Stamped crosshair datum mark + text
    c.fillStyle = '#2d1e0a';
    c.font = `700 ${isPortrait ? 8.5 : 9.5}px ui-monospace, Menlo, Consolas, monospace`;
    c.textAlign = 'center';
    c.fillText(`⊕ BM · ${trenchData.unitCode}`, w / 2, h / 2 + 3.2);
    c.restore();
  }

  // Draw chronological stratum swatch strip along west wall (/archives/)
  function drawArchivesStrip(c, x, y, w, h) {
    c.save();
    c.translate(x, y);
    const years = (trenchData.years && trenchData.years.length ? trenchData.years : ['2026', '2025', '2024']).slice(0, 4);
    const bh = h / years.length;
    const tones = ['#8b562e', '#6f4222', '#523018', '#3c2312'];
    // Outer shadow
    c.fillStyle = 'rgba(18,10,4,0.34)';
    c.fillRect(2, 2, w, h);

    years.forEach((yr, idx) => {
      c.fillStyle = tones[idx % tones.length];
      c.fillRect(0, idx * bh, w, bh - 1);
      c.fillStyle = 'rgba(248,228,194,0.82)';
      c.font = `600 ${isPortrait ? 7.5 : 8.5}px ui-monospace, Menlo, Consolas, monospace`;
      c.textAlign = 'center';
      c.fillText(String(yr), w / 2, idx * bh + bh / 2 + 3);
    });
    c.strokeStyle = 'rgba(255,222,172,0.35)';
    c.lineWidth = 1;
    c.strokeRect(0, 0, w, h);
    c.restore();
  }

  // Draw stratum color swatches (/tags/ & /categories/)
  function drawSwatches(c, x, y, w, h, items) {
    c.save();
    c.translate(x, y);
    // Card frame shadow
    c.fillStyle = 'rgba(18,10,4,0.38)';
    c.fillRect(3, 3, w, h);
    c.fillStyle = isDark() ? '#d7ccb9' : '#efe7d8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(64,46,28,0.45)';
    c.lineWidth = 1;
    c.strokeRect(0, 0, w, h);

    const pad = 4;
    const cw = (w - pad * (items.length + 1)) / items.length;
    const ch = h - (isPortrait ? 18 : 20);
    items.forEach((it, idx) => {
      const cx = pad + idx * (cw + pad);
      c.fillStyle = it.color;
      c.fillRect(cx, pad, cw, ch);
      c.strokeStyle = 'rgba(28,18,10,0.35)';
      c.strokeRect(cx, pad, cw, ch);
      c.fillStyle = '#2d2116';
      c.font = `600 ${isPortrait ? 7.5 : 8.5}px "Noto Sans SC", "PingFang SC", sans-serif`;
      c.textAlign = 'center';
      c.fillText(it.label, cx + cw / 2, h - 5);
    });
    c.restore();
  }

  // Draw small pencil-marked field-notebook slips (/memos/)
  function drawFieldSlips(c, x, y, w, h) {
    c.save();
    c.translate(x, y);
    // Bottom slip
    c.save();
    c.rotate(-0.08);
    c.fillStyle = 'rgba(18,10,4,0.34)';
    c.fillRect(3, 4, w, h);
    c.fillStyle = '#eae0cc';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(84,62,40,0.36)';
    c.lineWidth = 0.8;
    c.strokeRect(0, 0, w, h);
    c.restore();

    // Top slip
    c.save();
    c.translate(6, 5);
    c.rotate(0.06);
    c.fillStyle = 'rgba(18,10,4,0.3)';
    c.fillRect(2, 3, w, h);
    c.fillStyle = '#f5eee0';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(140,118,90,0.35)';
    c.lineWidth = 0.7;
    for (let ly = 12; ly < h - 4; ly += 8) {
      c.beginPath();
      c.moveTo(6, ly);
      c.lineTo(w - 6, ly);
      c.stroke();
    }
    // Pencil squiggles
    c.strokeStyle = 'rgba(42,36,30,0.58)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(8, 10); c.lineTo(w * 0.62, 10);
    c.moveTo(8, 18); c.lineTo(w * 0.82, 18);
    c.moveTo(8, 26); c.lineTo(w * 0.48, 26);
    c.stroke();
    c.restore();

    // Short cedar pencil across edge
    c.save();
    c.translate(w - 10, h - 6);
    c.rotate(-0.42);
    c.fillStyle = '#c98834';
    c.fillRect(-26, -2.5, 42, 5);
    c.fillStyle = '#e5cfa4';
    c.beginPath();
    c.moveTo(-26, -2.5);
    c.lineTo(-34, 0);
    c.lineTo(-26, 2.5);
    c.closePath();
    c.fill();
    c.fillStyle = '#2d2925';
    c.beginPath();
    c.moveTo(-31, -1);
    c.lineTo(-35, 0);
    c.lineTo(-31, 1);
    c.closePath();
    c.fill();
    c.restore();

    c.restore();
  }

  // Draw open waterproof field excavation diary (/guestbook/)
  function drawFieldDiary(c, x, y, w, h) {
    c.save();
    c.translate(x, y);
    c.rotate(0.05);

    // Shadow
    c.fillStyle = 'rgba(18,10,4,0.42)';
    c.beginPath();
    c.roundRect(4, 5, w, h, 2);
    c.fill();

    // Olive-tan waterproof cover
    c.fillStyle = '#6c6848';
    c.beginPath();
    c.roundRect(-2, -2, w + 4, h + 4, 2);
    c.fill();

    // Left & right ivory ruled pages
    c.fillStyle = '#f3eddf';
    c.fillRect(0, 0, w / 2 - 0.5, h);
    c.fillStyle = '#ebe4d3';
    c.fillRect(w / 2 + 0.5, 0, w / 2 - 0.5, h);

    // Center spine crease
    const sg = c.createLinearGradient(w / 2 - 6, 0, w / 2 + 6, 0);
    sg.addColorStop(0, 'rgba(60,48,32,0)');
    sg.addColorStop(0.5, 'rgba(42,32,20,0.34)');
    sg.addColorStop(1, 'rgba(60,48,32,0)');
    c.fillStyle = sg;
    c.fillRect(w / 2 - 6, 0, 12, h);

    // Grid lines
    c.strokeStyle = 'rgba(108,136,112,0.28)';
    c.lineWidth = 0.6;
    for (let lx = 6; lx < w; lx += 8) {
      c.beginPath(); c.moveTo(lx, 2); c.lineTo(lx, h - 2); c.stroke();
    }
    for (let ly = 8; ly < h; ly += 8) {
      c.beginPath(); c.moveTo(2, ly); c.lineTo(w - 2, ly); c.stroke();
    }

    // Tiny sketched profile on left page + lines on right
    c.strokeStyle = 'rgba(48,38,28,0.58)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(7, h * 0.45);
    c.quadraticCurveTo(w * 0.25, h * 0.28, w * 0.42, h * 0.52);
    c.stroke();
    c.beginPath();
    c.moveTo(w / 2 + 6, 12); c.lineTo(w - 7, 12);
    c.moveTo(w / 2 + 6, 20); c.lineTo(w - 11, 20);
    c.moveTo(w / 2 + 6, 28); c.lineTo(w - 8, 28);
    c.stroke();

    c.restore();
  }

  // Draw neighboring dig-team / museum kraft tags (/links/)
  function drawNeighborTags(c, x, y, w, h) {
    c.save();
    c.translate(x, y);
    // Underlying tag
    c.save();
    c.rotate(-0.14);
    c.fillStyle = 'rgba(18,10,4,0.34)';
    c.fillRect(2, 3, w, h);
    c.fillStyle = '#c9a675';
    c.fillRect(0, 0, w, h);
    c.restore();

    // Top kraft museum tag
    c.save();
    c.translate(4, 2);
    c.rotate(0.06);
    c.fillStyle = 'rgba(18,10,4,0.36)';
    c.fillRect(2, 3, w, h);
    c.fillStyle = '#d9b98a';
    c.beginPath();
    c.moveTo(5, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h);
    c.lineTo(5, h);
    c.lineTo(0, h / 2);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(84,54,28,0.48)';
    c.lineWidth = 0.9;
    c.stroke();
    c.fillStyle = '#8b4e2b';
    c.beginPath(); c.arc(6.5, h / 2, 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#332213';
    c.font = `700 ${isPortrait ? 8 : 8.5}px ui-monospace, Menlo, Consolas, monospace`;
    c.textAlign = 'left';
    c.fillText('T105 · 邻方', 12, h / 2 + 3);
    c.restore();

    c.restore();
  }

  // Build static scene + register all interactive hitZones
  function rebuildScene() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    bgCanvas.width = Math.round(W * DPR);
    bgCanvas.height = Math.round(H * DPR);
    bgCtx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const dark = isDark();
    const lay = getLayout();
    const { rim, floor } = lay;
    hitZones = [];

    // 1. Outer ambient ground (tamped dry sienna/loess)
    const outerPalette = dark
      ? ['#2c1c12', '#23160e', '#1a100a', 'rgba(130,82,42,0.16)', 'rgba(12,7,3,0.22)']
      : ['#9b6d41', '#885b33', '#714927', 'rgba(214,162,98,0.22)', 'rgba(48,26,12,0.16)'];
    paintSoilTexture(bgCtx, 0, 0, W, H, outerPalette, 1041, 0.9);

    // 2. Stepped excavation cutaway walls (baulk strata)
    drawBaulkWalls(bgCtx, lay, dark);

    // 3. Excavated trench floor (rich sienna/ochre/raw-umber tamped earth)
    const floorPalette = dark
      ? ['#3b2517', '#321f13', '#28180e', 'rgba(176,108,52,0.18)', 'rgba(18,10,4,0.26)']
      : ['#ad7442', '#975f32', '#7e4c26', 'rgba(228,174,106,0.24)', 'rgba(54,28,12,0.18)'];
    paintSoilTexture(bgCtx, floor.x, floor.y, floor.w, floor.h, floorPalette, 2026, 1.35);

    // 4. Subtle recessed ash-pit feature (灰坑 H12)
    drawAshPit(
      bgCtx,
      floor.x + floor.w * (isPortrait ? 0.62 : 0.68),
      floor.y + floor.h * (isPortrait ? 0.66 : 0.56),
      isPortrait ? floor.w * 0.24 : floor.w * 0.14,
      isPortrait ? floor.h * 0.11 : floor.h * 0.16,
      dark
    );

    // 5. Taut orange-ochre string grid & wooden stakes
    drawStringGrid(bgCtx, lay, isPortrait ? 2 : 3, isPortrait ? 3 : 2);

    // 6. Black-and-white photographic north-arrow scale bar
    drawScaleBar(
      bgCtx,
      floor.x + (isPortrait ? 18 : 34),
      floor.y + (isPortrait ? 18 : 26),
      isPortrait ? Math.min(118, floor.w * 0.42) : Math.min(168, floor.w * 0.22),
      isPortrait ? -0.02 : -0.03
    );

    // 7. Steel pointing trowel & camel-hair bristle brush
    drawTrowel(
      bgCtx,
      rim.x + rim.w - (isPortrait ? 46 : 74),
      floor.y + (isPortrait ? 44 : 18),
      isPortrait ? 0.58 : 0.86,
      isPortrait ? 2.48 : 2.66
    );
    drawBrush(
      bgCtx,
      floor.x + floor.w - (isPortrait ? 48 : 88),
      floor.y + floor.h - (isPortrait ? 52 : 58),
      isPortrait ? 0.64 : 0.92,
      -0.62
    );

    // 8. Interactive Route Objects (mapped strictly to Gridea Pro routes)
    // A. Brass Datum-Point Plaque -> /about/
    const plaqueW = isPortrait ? 84 : 104;
    const plaqueH = isPortrait ? 28 : 32;
    const plaqueX = rim.x + (isPortrait ? 10 : 14);
    const plaqueY = rim.y + (isPortrait ? 8 : 14);
    drawBrassPlaque(bgCtx, plaqueX, plaqueY, plaqueW, plaqueH);
    hitZones.push({
      id: 'about',
      x: plaqueX - 8,
      y: plaqueY - 8,
      w: Math.max(48, plaqueW + 16),
      h: Math.max(44, plaqueH + 16),
      cx: plaqueX + plaqueW / 2,
      cy: plaqueY + plaqueH / 2,
      url: '/about/',
      code: `BM · ${trenchData.unitCode}`,
      title: '探方基点铭牌',
      kind: '关于'
    });

    // B. Chronological Stratum Layers (west inner edge) -> /archives/
    const archW = isPortrait ? 38 : 54;
    const archH = isPortrait ? Math.min(116, floor.h * 0.24) : Math.min(156, floor.h * 0.36);
    const archX = floor.x - (isPortrait ? 12 : 20);
    const archY = floor.y + floor.h * (isPortrait ? 0.42 : 0.34);
    drawArchivesStrip(bgCtx, archX, archY, archW, archH);
    hitZones.push({
      id: 'archives',
      x: archX - 6,
      y: archY - 4,
      w: Math.max(48, archW + 12),
      h: Math.max(48, archH + 8),
      cx: archX + archW / 2,
      cy: archY + archH / 2,
      url: '/archives/',
      code: 'STRATA',
      title: '历年地层年表',
      kind: '归档'
    });

    // C. Stratum Color Swatches -> /tags/ & /categories/
    const swW = isPortrait ? 120 : 156;
    const swH = isPortrait ? 44 : 52;
    const swX = rim.x + (isPortrait ? 14 : 26);
    const swY = rim.y + rim.h - swH - (isPortrait ? 8 : 10);
    drawSwatches(bgCtx, swX, swY, swW, swH, [
      { label: '表土', color: '#8f653d' },
      { label: '文化层', color: '#6b4528' },
      { label: '陶片', color: '#b45836' },
      { label: '灰坑', color: '#41362c' }
    ]);
    hitZones.push({
      id: 'tags',
      x: swX,
      y: swY - 4,
      w: Math.max(48, swW / 2),
      h: Math.max(48, swH + 8),
      cx: swX + swW * 0.25,
      cy: swY + swH / 2,
      url: '/tags/',
      code: 'MUNSELL',
      title: '遗物土质色卡',
      kind: `标签 (${trenchData.tagsCount || 0})`
    });
    hitZones.push({
      id: 'categories',
      x: swX + swW / 2,
      y: swY - 4,
      w: Math.max(48, swW / 2),
      h: Math.max(48, swH + 8),
      cx: swX + swW * 0.75,
      cy: swY + swH / 2,
      url: '/categories/',
      code: 'LAYER',
      title: '文化层位分类',
      kind: `分类 (${trenchData.catsCount || 0})`
    });

    // D. Small Pencil-Marked Field-Notebook Slips -> /memos/
    const slipW = isPortrait ? 66 : 86;
    const slipH = isPortrait ? 44 : 52;
    const slipX = floor.x + floor.w * (isPortrait ? 0.56 : 0.74);
    const slipY = floor.y + floor.h * (isPortrait ? 0.80 : 0.70);
    drawFieldSlips(bgCtx, slipX, slipY, slipW, slipH);
    hitZones.push({
      id: 'memos',
      x: slipX - 6,
      y: slipY - 6,
      w: Math.max(52, slipW + 16),
      h: Math.max(48, slipH + 14),
      cx: slipX + slipW / 2,
      cy: slipY + slipH / 2,
      url: '/memos/',
      code: 'SLIP',
      title: '铅笔田野手记',
      kind: `随记 (${trenchData.memosCount || 0})`
    });

    // E. Open Waterproof Field Excavation Diary (east baulk) -> /guestbook/
    const dW = isPortrait ? 72 : 96;
    const dH = isPortrait ? 46 : 62;
    const dX = rim.x + rim.w - dW - (isPortrait ? 10 : 12);
    const dY = rim.y + rim.h * (isPortrait ? 0.56 : 0.48);
    drawFieldDiary(bgCtx, dX, dY, dW, dH);
    hitZones.push({
      id: 'guestbook',
      x: dX - 6,
      y: dY - 6,
      w: Math.max(52, dW + 12),
      h: Math.max(48, dH + 12),
      cx: dX + dW / 2,
      cy: dY + dH / 2,
      url: '/guestbook/',
      code: 'LOG',
      title: '防水田野日志',
      kind: '留言板'
    });

    // F. Neighboring Dig-Team / Museum Tags (east-north edge) -> /links/
    const nW = isPortrait ? 68 : 82;
    const nH = isPortrait ? 22 : 25;
    const nX = rim.x + rim.w - nW - (isPortrait ? 10 : 14);
    const nY = rim.y + (isPortrait ? 14 : 22);
    drawNeighborTags(bgCtx, nX, nY, nW, nH);
    hitZones.push({
      id: 'links',
      x: nX - 6,
      y: nY - 12,
      w: Math.max(52, nW + 14),
      h: Math.max(46, nH + 24),
      cx: nX + nW / 2,
      cy: nY + nH / 2,
      url: '/links/',
      code: 'MUSEUM',
      title: '邻方与馆藏名录',
      kind: `友链 (${trenchData.linksCount || 0})`
    });

    // G. Artifact Shards & Find-Squares -> /post/<slug>/
    const posts = Array.isArray(trenchData.posts) ? trenchData.posts : [];
    const fallbackShards = [
      { title: '彩陶几何纹钵残片', slug: '', code: `${trenchData.unitCode}③:01`, layer: '③ 文化层', url: (document.documentElement.dataset.postList || "/post/") },
      { title: '青瓷划花碗口沿', slug: '', code: `${trenchData.unitCode}②:04`, layer: '② 扰土层', url: (document.documentElement.dataset.postList || "/post/") },
      { title: '灰陶绳纹罐腹片', slug: '', code: `${trenchData.unitCode}③:07`, layer: '③ 文化层', url: (document.documentElement.dataset.postList || "/post/") },
      { title: '磨光黑陶高领残口', slug: '', code: `${trenchData.unitCode}④:02`, layer: '④ 早文化层', url: (document.documentElement.dataset.postList || "/post/") }
    ];

    const slotDesktop = [
      { fx: 0.24, fy: 0.34, style: 0, angle: -0.35, side: 1, rot: -0.08 },
      { fx: 0.50, fy: 0.28, style: 1, angle: 0.42, side: 1, rot: 0.06 },
      { fx: 0.77, fy: 0.34, style: 2, angle: -0.18, side: -1, rot: -0.05 },
      { fx: 0.27, fy: 0.70, style: 3, angle: 0.28, side: 1, rot: 0.07 },
      { fx: 0.53, fy: 0.68, style: 0, angle: 1.05, side: 1, rot: -0.06 },
      { fx: 0.39, fy: 0.50, style: 1, angle: -0.82, side: 1, rot: 0.05 }
    ];
    const slotPortrait = [
      { fx: 0.32, fy: 0.26, style: 0, angle: -0.32, side: 1, rot: -0.07 },
      { fx: 0.70, fy: 0.38, style: 1, angle: 0.40, side: -1, rot: 0.06 },
      { fx: 0.32, fy: 0.56, style: 2, angle: -0.20, side: 1, rot: -0.05 },
      { fx: 0.68, fy: 0.66, style: 3, angle: 0.28, side: -1, rot: 0.07 },
      { fx: 0.34, fy: 0.79, style: 0, angle: 0.85, side: 1, rot: -0.06 }
    ];

    const slots = isPortrait ? slotPortrait : slotDesktop;
    const displayCount = Math.min(slots.length, Math.max(4, posts.length || 4));
    const baseR = isPortrait ? 24 : 30;

    for (let i = 0; i < displayCount; i++) {
      const slot = slots[i];
      const p = posts[i] || fallbackShards[i % fallbackShards.length];
      const sx = floor.x + floor.w * slot.fx;
      const sy = floor.y + floor.h * slot.fy;
      const code = p.code || `${trenchData.unitCode}③:${String(i + 1).padStart(2, '0')}`;
      const shardObj = {
        x: sx,
        y: sy,
        r: baseR + (i % 2 === 0 ? 2 : -1),
        style: slot.style,
        angle: slot.angle,
        code: code,
        tagSide: slot.side,
        tagRot: slot.rot
      };
      drawArtifactShard(bgCtx, shardObj, dark);
      hitZones.push({
        id: `post-${i}`,
        x: sx - Math.max(36, shardObj.r * 1.4),
        y: sy - Math.max(34, shardObj.r * 1.3),
        w: Math.max(72, shardObj.r * 3.1),
        h: Math.max(68, shardObj.r * 2.6),
        cx: sx,
        cy: sy,
        url: p.url || (p.slug ? `/post/${p.slug}/` : (document.documentElement.dataset.postList || "/post/")),
        code: code,
        title: p.title || '出土遗物记录',
        kind: p.layer || '③ 文化层'
      });
    }

    // 9. Afternoon oblique sunlight wash from NW corner
    const sun = bgCtx.createLinearGradient(0, 0, W, H);
    if (dark) {
      sun.addColorStop(0, 'rgba(242,172,96,0.10)');
      sun.addColorStop(0.45, 'rgba(0,0,0,0)');
      sun.addColorStop(1, 'rgba(8,4,2,0.34)');
    } else {
      sun.addColorStop(0, 'rgba(255,228,176,0.22)');
      sun.addColorStop(0.48, 'rgba(255,228,176,0.0)');
      sun.addColorStop(1, 'rgba(38,20,8,0.24)');
    }
    bgCtx.fillStyle = sun;
    bgCtx.fillRect(0, 0, W, H);

    // Subtle photographic corner vignette
    const vig = bgCtx.createRadialGradient(W * 0.48, H * 0.48, Math.min(W, H) * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, dark ? 'rgba(6,3,1,0.52)' : 'rgba(32,16,6,0.30)');
    bgCtx.fillStyle = vig;
    bgCtx.fillRect(0, 0, W, H);

    if (!motes.length) initMotes(isPortrait ? 18 : 32);
    renderFrame();
  }

  function renderFrame() {
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    // Animated warm hover relief highlights
    for (let i = 0; i < hitZones.length; i++) {
      const z = hitZones[i];
      const target = hoveredId === z.id ? 1 : 0;
      const cur = hoverBlend[z.id] || 0;
      const next = cur + (target - cur) * 0.16;
      hoverBlend[z.id] = Math.abs(next) < 0.005 ? 0 : next;

      if (hoverBlend[z.id] > 0.01) {
        const a = hoverBlend[z.id];
        const gr = ctx.createRadialGradient(z.cx, z.cy, 4, z.cx, z.cy, Math.max(z.w, z.h) * 0.75);
        gr.addColorStop(0, `rgba(255,214,142,${(0.28 * a).toFixed(3)})`);
        gr.addColorStop(0.55, `rgba(232,158,82,${(0.12 * a).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(232,158,82,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(z.cx, z.cy, Math.max(z.w, z.h) * 0.75, 0, Math.PI * 2);
        ctx.fill();

        // Subtle dashed focus ring around hovered object
        ctx.save();
        ctx.strokeStyle = `rgba(248,224,180,${(0.62 * a).toFixed(3)})`;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(z.x + 2, z.y + 2, z.w - 4, z.h - 4, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Gentle drifting afternoon sunlight dust motes
    if (!prefersReducedMotion) {
      const t = performance.now() * 0.001;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx;
        m.y += m.vy + Math.sin(t + m.phase) * 0.04;
        if (m.x > W + 8) m.x = -8;
        if (m.y < -8) m.y = H + 8;
        if (m.y > H + 8) m.y = -8;
        const alpha = m.a * (0.65 + 0.35 * Math.sin(t * 1.4 + m.phase));
        ctx.fillStyle = `rgba(255,232,188,${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = window.requestAnimationFrame(renderFrame);
    }
  }

  function findHitZone(px, py) {
    // Check in reverse order so top-most small targets (artifacts) win
    for (let i = hitZones.length - 1; i >= 0; i--) {
      const z = hitZones[i];
      if (px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h) {
        return z;
      }
    }
    return null;
  }

  function showTooltipFor(zone) {
    if (!tooltip) return;
    if (!zone) {
      tooltip.classList.remove('is-visible');
      tooltip.setAttribute('aria-hidden', 'true');
      return;
    }
    if (tooltipCode) tooltipCode.textContent = zone.code;
    if (tooltipTitle) tooltipTitle.textContent = zone.title;
    if (tooltipKind) tooltipKind.textContent = zone.kind;

    const tx = Math.max(16, Math.min(W - 220, zone.cx));
    const ty = Math.max(54, zone.y - 10);
    tooltip.style.left = tx + 'px';
    tooltip.style.top = ty + 'px';
    tooltip.classList.add('is-visible');
    tooltip.setAttribute('aria-hidden', 'false');
  }

  // Pointer interactions
  canvas.addEventListener('pointermove', function (e) {
    const rect = canvas.getBoundingClientRect();
    pointerX = e.clientX - rect.left;
    pointerY = e.clientY - rect.top;
    const hit = findHitZone(pointerX, pointerY);
    hoveredId = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
    showTooltipFor(hit);
    if (prefersReducedMotion) renderFrame();
  });

  canvas.addEventListener('pointerleave', function () {
    hoveredId = null;
    showTooltipFor(null);
    if (prefersReducedMotion) renderFrame();
  });

  canvas.addEventListener('click', function (e) {
    // Ignore if blueprint overlay is open
    const overlay = document.getElementById('blueprint-overlay');
    if (overlay && overlay.classList.contains('is-open')) return;
    const rect = canvas.getBoundingClientRect();
    const hit = findHitZone(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  // Expose theme & resize hooks
  window.addEventListener('trench:themechange', function () {
    rebuildScene();
  });

  let resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      initMotes(window.innerWidth < 700 ? 18 : 32);
      rebuildScene();
    }, 90);
  });

  // Kick off render
  rebuildScene();
})();
