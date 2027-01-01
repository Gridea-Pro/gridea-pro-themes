/**
 * chalkboard-slate.js
 * High-resolution procedural Canvas 2D PBR-style classroom chalkboard engine.
 * Renders matte forest-slate grain, erased chalk-dust haze & swipe arcs,
 * faint mathematical diagrams, afternoon window beam (or evening lamp),
 * warm brushed-oak frame, protruding chalk tray, colored chalk sticks,
 * felt eraser, and wooden meter ruler. Zero external dependencies.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('chalkboard-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var mode = canvas.getAttribute('data-slate-mode') || 'full';
  var showFormulas = canvas.getAttribute('data-formulas') !== 'false';
  var enableDust = canvas.getAttribute('data-dust') !== 'false';
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var offscreen = document.createElement('canvas');
  var offCtx = offscreen.getContext('2d');

  var width = 0;
  var height = 0;
  var dpr = 1;
  var rafId = null;
  var motes = [];

  function mulberry32(seed) {
    return function () {
      var t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function getMetrics(w, h) {
    var mobile = w <= 768;
    var frameTop = mobile ? 10 : 18;
    var frameSide = mobile ? 10 : 20;
    var trayHeight = mobile ? 36 : 48;
    return {
      mobile: mobile,
      frameTop: frameTop,
      frameSide: frameSide,
      trayHeight: trayHeight,
      boardX: frameSide,
      boardY: frameTop,
      boardW: w - frameSide * 2,
      boardH: h - frameTop - trayHeight
    };
  }

  function drawWoodTexture(c, x, y, w, h, horizontal, dark, rand) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();

    var grad = horizontal
      ? c.createLinearGradient(x, y, x, y + h)
      : c.createLinearGradient(x, y, x + w, y);
    if (dark) {
      grad.addColorStop(0, '#4f3822');
      grad.addColorStop(0.28, '#66492d');
      grad.addColorStop(0.65, '#4c351f');
      grad.addColorStop(1, '#362414');
    } else {
      grad.addColorStop(0, '#9e764d');
      grad.addColorStop(0.25, '#b68c60');
      grad.addColorStop(0.62, '#8b633c');
      grad.addColorStop(1, '#6d4c2c');
    }
    c.fillStyle = grad;
    c.fillRect(x, y, w, h);

    // Subtle wood grain striations
    var lines = Math.max(12, Math.floor((horizontal ? h : w) * 1.4));
    for (var i = 0; i < lines; i++) {
      var pos = rand() * (horizontal ? h : w);
      var alpha = 0.04 + rand() * 0.09;
      c.strokeStyle = rand() > 0.35
        ? 'rgba(42, 24, 10, ' + alpha.toFixed(3) + ')'
        : 'rgba(232, 198, 152, ' + (alpha * 0.7).toFixed(3) + ')';
      c.lineWidth = 0.6 + rand() * 1.2;
      c.beginPath();
      if (horizontal) {
        c.moveTo(x, y + pos);
        var mid = y + pos + (rand() - 0.5) * 3.5;
        c.quadraticCurveTo(x + w * 0.5, mid, x + w, y + pos + (rand() - 0.5) * 2);
      } else {
        c.moveTo(x + pos, y);
        var midX = x + pos + (rand() - 0.5) * 3.5;
        c.quadraticCurveTo(midX, y + h * 0.5, x + pos + (rand() - 0.5) * 2, y + h);
      }
      c.stroke();
    }
    c.restore();
  }

  function drawSlateBase(c, w, h, m, dark, rand) {
    // Deep matte forest-slate radial base
    var cx = dark ? w * 0.76 : w * 0.38;
    var cy = dark ? h * 0.22 : h * 0.28;
    var maxR = Math.max(w, h) * 0.92;
    var bg = c.createRadialGradient(cx, cy, maxR * 0.04, w * 0.5, h * 0.52, maxR);
    if (dark) {
      bg.addColorStop(0, '#1e3129');
      bg.addColorStop(0.42, '#14221c');
      bg.addColorStop(1, '#0c1512');
    } else {
      bg.addColorStop(0, '#2c483c');
      bg.addColorStop(0.42, '#1f352b');
      bg.addColorStop(0.82, '#192b23');
      bg.addColorStop(1, '#13211b');
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Fine mineral slate grain (sparse stipple for authentic matte texture)
    var count = Math.min(26000, Math.floor((w * h) / (mode === 'full' ? 38 : 68)));
    for (var i = 0; i < count; i++) {
      var gx = rand() * w;
      var gy = rand() * h;
      var bright = rand() > 0.48;
      var ga = bright ? (0.015 + rand() * 0.028) : (0.02 + rand() * 0.04);
      c.fillStyle = bright
        ? 'rgba(232, 238, 226, ' + ga.toFixed(3) + ')'
        : 'rgba(6, 12, 9, ' + ga.toFixed(3) + ')';
      var s = rand() > 0.9 ? 1.5 : 1;
      c.fillRect(gx, gy, s, s);
    }

    // Erased chalk-dust haze & cloud wipes
    var clouds = mode === 'full' ? 14 : 6;
    for (var k = 0; k < clouds; k++) {
      var ex = m.boardX + rand() * m.boardW;
      var ey = m.boardY + rand() * m.boardH;
      var erx = 90 + rand() * (m.mobile ? 110 : 210);
      var ery = 45 + rand() * (m.mobile ? 75 : 115);
      var ea = (mode === 'full' ? 0.022 : 0.011) + rand() * (mode === 'full' ? 0.036 : 0.014);
      c.save();
      c.translate(ex, ey);
      c.rotate((rand() - 0.5) * 0.85);
      var cg = c.createRadialGradient(0, 0, 10, 0, 0, erx);
      cg.addColorStop(0, 'rgba(234, 238, 228, ' + ea.toFixed(3) + ')');
      cg.addColorStop(0.55, 'rgba(222, 230, 218, ' + (ea * 0.45).toFixed(3) + ')');
      cg.addColorStop(1, 'rgba(222, 230, 218, 0)');
      c.fillStyle = cg;
      c.scale(1, ery / erx);
      c.beginPath();
      c.arc(0, 0, erx, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Sweeping vertical/diagonal eraser wipe arcs
    if (mode === 'full') {
      c.save();
      c.beginPath();
      c.rect(m.boardX, m.boardY, m.boardW, m.boardH);
      c.clip();
      var swipes = m.mobile ? 12 : 22;
      for (var sw = 0; sw < swipes; sw++) {
        var sx = m.boardX + m.boardW * (0.08 + rand() * 0.84);
        var sy = m.boardY + m.boardH * (0.1 + rand() * 0.78);
        var len = 70 + rand() * 160;
        var ang = -0.35 + rand() * 0.7;
        c.save();
        c.translate(sx, sy);
        c.rotate(ang);
        var sg = c.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
        var sa = 0.015 + rand() * 0.025;
        sg.addColorStop(0, 'rgba(235, 240, 230, 0)');
        sg.addColorStop(0.35, 'rgba(235, 240, 230, ' + sa.toFixed(3) + ')');
        sg.addColorStop(0.7, 'rgba(235, 240, 230, ' + (sa * 0.75).toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(235, 240, 230, 0)');
        c.fillStyle = sg;
        c.fillRect(-len * 0.5, -14 - rand() * 18, len, 28 + rand() * 34);
        c.restore();
      }
      c.restore();
    }

    // Gentle window-beam afternoon sunlight (light mode) or tungsten pool (dark mode)
    c.save();
    if (!dark) {
      var beam = c.createLinearGradient(w * 0.05, 0, w * 0.78, h * 0.88);
      beam.addColorStop(0, 'rgba(255, 247, 222, 0.13)');
      beam.addColorStop(0.35, 'rgba(255, 244, 212, 0.065)');
      beam.addColorStop(0.7, 'rgba(255, 244, 212, 0.015)');
      beam.addColorStop(1, 'rgba(255, 244, 212, 0)');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(w * 0.04, 0);
      c.lineTo(w * 0.44, 0);
      c.lineTo(w * 0.86, h);
      c.lineTo(w * 0.24, h);
      c.closePath();
      c.fill();
    } else {
      var lamp = c.createRadialGradient(w * 0.82, h * 0.04, 10, w * 0.76, h * 0.28, w * 0.6);
      lamp.addColorStop(0, 'rgba(248, 214, 148, 0.14)');
      lamp.addColorStop(0.45, 'rgba(242, 198, 120, 0.045)');
      lamp.addColorStop(1, 'rgba(242, 198, 120, 0)');
      c.fillStyle = lamp;
      c.fillRect(0, 0, w, h);
    }
    c.restore();
  }

  function chalkStrokeLine(c, x1, y1, x2, y2, color, lw, rand) {
    c.save();
    c.strokeStyle = color;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y1);
    var steps = 6;
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      var jx = i < steps ? (rand() - 0.5) * 0.9 : 0;
      var jy = i < steps ? (rand() - 0.5) * 0.9 : 0;
      c.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
    }
    c.stroke();
    c.restore();
  }

  function drawMathSketches(c, w, h, m, dark, rand) {
    if (mode !== 'full' || !showFormulas) return;
    var baseAlpha = dark ? 0.14 : 0.18;
    var whiteChalk = 'rgba(236, 240, 232, ' + baseAlpha + ')';
    var yellowChalk = 'rgba(242, 223, 142, ' + (baseAlpha * 0.92).toFixed(3) + ')';
    var faintText = 'rgba(232, 238, 226, ' + (baseAlpha * 0.9).toFixed(3) + ')';
    var faintYellow = 'rgba(242, 223, 142, ' + (baseAlpha * 0.88).toFixed(3) + ')';

    c.save();
    c.beginPath();
    c.rect(m.boardX + 10, m.boardY + 10, m.boardW - 20, m.boardH - 20);
    c.clip();

    // Faint ruled baseline grid near center-bottom (ultra-delicate)
    c.strokeStyle = 'rgba(225, 235, 225, ' + (dark ? 0.025 : 0.032) + ')';
    c.lineWidth = 1;
    var step = m.mobile ? 48 : 64;
    for (var gx = m.boardX + step; gx < m.boardX + m.boardW; gx += step) {
      c.beginPath();
      c.moveTo(gx, m.boardY);
      c.lineTo(gx, m.boardY + m.boardH);
      c.stroke();
    }
    for (var gy = m.boardY + step; gy < m.boardY + m.boardH; gy += step) {
      c.beginPath();
      c.moveTo(m.boardX, gy);
      c.lineTo(m.boardX + m.boardW, gy);
      c.stroke();
    }

    // 1. Unit circle + right triangle (centered subtly around middle-left)
    var ucx = m.mobile ? w * 0.52 : w * 0.49;
    var ucy = m.mobile ? h * 0.46 : h * 0.53;
    var ur = m.mobile ? 58 : Math.min(92, w * 0.068);

    chalkStrokeLine(c, ucx - ur * 1.45, ucy, ucx + ur * 1.45, ucy, whiteChalk, 1.1, rand);
    chalkStrokeLine(c, ucx, ucy - ur * 1.38, ucx, ucy + ur * 1.38, whiteChalk, 1.1, rand);
    c.strokeStyle = whiteChalk;
    c.lineWidth = 1.25;
    c.beginPath();
    c.arc(ucx, ucy, ur, 0, Math.PI * 2);
    c.stroke();

    // Dashed inner angle arc & radius vector
    var theta = -0.68;
    var px = ucx + Math.cos(theta) * ur;
    var py = ucy + Math.sin(theta) * ur;
    chalkStrokeLine(c, ucx, ucy, px, py, yellowChalk, 1.35, rand);
    c.save();
    c.setLineDash([4, 4]);
    chalkStrokeLine(c, px, py, px, ucy, whiteChalk, 1, rand);
    c.restore();
    c.strokeStyle = yellowChalk;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(ucx, ucy, ur * 0.3, theta, 0);
    c.stroke();

    c.font = (m.mobile ? '12px' : '14px') + ' "Noto Serif CJK SC", Georgia, serif';
    c.fillStyle = faintYellow;
    c.fillText('θ', ucx + ur * 0.34, ucy - 6);
    c.fillStyle = faintText;
    c.fillText('r = 1', ucx + Math.cos(theta) * ur * 0.48 - 18, ucy + Math.sin(theta) * ur * 0.48 - 10);
    c.fillText('cos θ', ucx + (px - ucx) * 0.42 - 14, ucy + 16);
    c.fillText('sin θ', px + 7, ucy + (py - ucy) * 0.46 + 4);

    // 2. Damped harmonic wave sketch along upper-middle
    if (!m.mobile) {
      var wx0 = w * 0.31;
      var wx1 = w * 0.72;
      var wy0 = h * 0.24;
      chalkStrokeLine(c, wx0, wy0, wx1, wy0, whiteChalk, 0.9, rand);
      c.strokeStyle = 'rgba(156, 197, 206, ' + (dark ? 0.16 : 0.2) + ')';
      c.lineWidth = 1.25;
      c.beginPath();
      for (var t = 0; t <= 120; t++) {
        var frac = t / 120;
        var x = wx0 + (wx1 - wx0) * frac;
        var env = Math.exp(-frac * 2.15);
        var y = wy0 - Math.sin(frac * Math.PI * 5.5) * 34 * env;
        if (t === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
      c.font = 'italic 15px "Noto Serif CJK SC", Georgia, serif';
      c.fillStyle = faintText;
      c.fillText('x(t) = A e^(−γt) cos(ωt + φ)', wx1 - 196, wy0 - 28);
    }

    // 3. Faint iconic formulas tucked peacefully around open board space
    c.font = 'italic ' + (m.mobile ? '15px' : '19px') + ' "Noto Serif CJK SC", Georgia, serif';
    c.fillStyle = faintYellow;
    c.fillText('e^(iπ) + 1 = 0', m.mobile ? w * 0.1 : w * 0.14, m.mobile ? h * 0.8 : h * 0.78);

    c.font = 'italic ' + (m.mobile ? '13px' : '16px') + ' "Noto Serif CJK SC", Georgia, serif';
    c.fillStyle = faintText;
    c.fillText('∇²ψ + k²ψ = 0', m.mobile ? w * 0.56 : w * 0.67, m.mobile ? h * 0.81 : h * 0.75);

    if (!m.mobile) {
      c.fillText('∫ e^(−x²) dx = √π / 2', w * 0.34, h * 0.81);
      c.font = '13px "Noto Sans Mono CJK SC", monospace';
      c.fillStyle = 'rgba(222, 230, 218, ' + (dark ? 0.09 : 0.12) + ')';
      c.fillText('δS = δ ∫ L(q, q̇, t) dt = 0', w * 0.54, h * 0.13);
      c.fillText('dim(ker T) + dim(im T) = dim V', w * 0.24, h * 0.13);
    }

    // Tiny subtle chalk compass arc on right side
    if (!m.mobile) {
      c.strokeStyle = 'rgba(232, 162, 144, ' + (dark ? 0.11 : 0.14) + ')';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(w * 0.78, h * 0.52, 68, Math.PI * 0.65, Math.PI * 1.45);
      c.stroke();
    }

    c.restore();
  }

  function drawFrameAndTray(c, w, h, m, dark, rand) {
    if (mode !== 'full') return;

    // 1. Inner bevel shadow cast onto the slate board by oak frame
    var shadowTop = c.createLinearGradient(0, m.boardY, 0, m.boardY + 18);
    shadowTop.addColorStop(0, 'rgba(6, 10, 8, 0.58)');
    shadowTop.addColorStop(1, 'rgba(6, 10, 8, 0)');
    c.fillStyle = shadowTop;
    c.fillRect(m.boardX, m.boardY, m.boardW, 18);

    var shadowLeft = c.createLinearGradient(m.boardX, 0, m.boardX + 16, 0);
    shadowLeft.addColorStop(0, 'rgba(6, 10, 8, 0.45)');
    shadowLeft.addColorStop(1, 'rgba(6, 10, 8, 0)');
    c.fillStyle = shadowLeft;
    c.fillRect(m.boardX, m.boardY, 16, m.boardH);

    var shadowRight = c.createLinearGradient(m.boardX + m.boardW, 0, m.boardX + m.boardW - 16, 0);
    shadowRight.addColorStop(0, 'rgba(6, 10, 8, 0.45)');
    shadowRight.addColorStop(1, 'rgba(6, 10, 8, 0)');
    c.fillStyle = shadowRight;
    c.fillRect(m.boardX + m.boardW - 16, m.boardY, 16, m.boardH);

    var shadowBottom = c.createLinearGradient(0, m.boardY + m.boardH, 0, m.boardY + m.boardH - 22);
    shadowBottom.addColorStop(0, 'rgba(6, 10, 8, 0.52)');
    shadowBottom.addColorStop(1, 'rgba(6, 10, 8, 0)');
    c.fillStyle = shadowBottom;
    c.fillRect(m.boardX, m.boardY + m.boardH - 22, m.boardW, 22);

    // 2. Oak outer frame (top, left, right)
    drawWoodTexture(c, 0, 0, w, m.frameTop, true, dark, rand);
    drawWoodTexture(c, 0, 0, m.frameSide, h, false, dark, rand);
    drawWoodTexture(c, w - m.frameSide, 0, m.frameSide, h, false, dark, rand);

    // Crisp miter seams at top corners
    c.strokeStyle = 'rgba(30, 18, 8, 0.48)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(m.frameSide, m.frameTop);
    c.moveTo(w, 0);
    c.lineTo(w - m.frameSide, m.frameTop);
    c.stroke();

    // Inner chamfer highlight
    c.strokeStyle = dark ? 'rgba(218, 178, 126, 0.14)' : 'rgba(250, 226, 186, 0.28)';
    c.lineWidth = 1;
    c.strokeRect(m.boardX + 0.5, m.boardY + 0.5, m.boardW - 1, m.boardH - 1);

    // 3. Protruding bottom oak chalk rail / tray
    var ty = h - m.trayHeight;
    drawWoodTexture(c, 0, ty, w, m.trayHeight, true, dark, rand);

    // Top shelf lip & recessed trough shadow
    c.fillStyle = dark ? 'rgba(255, 224, 178, 0.08)' : 'rgba(255, 240, 210, 0.36)';
    c.fillRect(0, ty, w, 3);
    c.fillStyle = 'rgba(24, 14, 6, 0.36)';
    c.fillRect(m.boardX, ty + 3, m.boardW, m.mobile ? 10 : 14);
    // Front lip bevel
    c.fillStyle = dark ? 'rgba(255, 214, 160, 0.06)' : 'rgba(255, 232, 190, 0.24)';
    c.fillRect(0, ty + (m.mobile ? 13 : 17), w, 2);

    // Powdery chalk residue smeared in the tray trough
    for (var d = 0; d < 18; d++) {
      var dx = m.boardX + m.boardW * (0.12 + rand() * 0.76);
      var dw = 20 + rand() * 68;
      var dg = c.createRadialGradient(dx, ty + (m.mobile ? 9 : 11), 2, dx, ty + (m.mobile ? 9 : 11), dw * 0.6);
      dg.addColorStop(0, 'rgba(238, 240, 232, ' + (0.08 + rand() * 0.1).toFixed(3) + ')');
      dg.addColorStop(1, 'rgba(238, 240, 232, 0)');
      c.fillStyle = dg;
      c.fillRect(dx - dw * 0.6, ty + 2, dw * 1.2, 14);
    }

    // 4. Wooden meter ruler resting on left-center of tray
    var rx = m.mobile ? m.boardX + 46 : w * 0.11;
    var rw = m.mobile ? Math.min(138, w * 0.36) : Math.min(340, w * 0.27);
    var rh = m.mobile ? 12 : 16;
    var ry = ty + (m.mobile ? 8 : 10);

    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.45)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 3;
    var rg = c.createLinearGradient(rx, ry, rx, ry + rh);
    rg.addColorStop(0, dark ? '#b08b53' : '#dec087');
    rg.addColorStop(1, dark ? '#7c5f34' : '#b79253');
    c.fillStyle = rg;
    c.fillRect(rx, ry, rw, rh);
    c.restore();

    c.strokeStyle = 'rgba(42, 26, 10, 0.55)';
    c.lineWidth = 0.8;
    c.strokeRect(rx, ry, rw, rh);

    // Millimeter & centimeter graduation ticks
    var tickStep = m.mobile ? 4 : 5;
    var tickCount = Math.floor((rw - 8) / tickStep);
    c.strokeStyle = 'rgba(42, 26, 10, 0.62)';
    c.font = (m.mobile ? '7px' : '8px') + ' monospace';
    c.fillStyle = 'rgba(42, 26, 10, 0.7)';
    for (var ti = 0; ti <= tickCount; ti++) {
      var tx = rx + 4 + ti * tickStep;
      var major = ti % 10 === 0;
      var midTick = ti % 5 === 0;
      var th = major ? rh * 0.55 : (midTick ? rh * 0.38 : rh * 0.24);
      c.lineWidth = major ? 0.9 : 0.5;
      c.beginPath();
      c.moveTo(tx, ry);
      c.lineTo(tx, ry + th);
      c.stroke();
      if (major && ti > 0 && !m.mobile) {
        c.fillText(String(ti), tx - 4, ry + rh - 2.5);
      }
    }

    // 5. Felt eraser on right side of tray
    var ex = m.mobile ? w - m.boardX - 66 : w * 0.74;
    var ew = m.mobile ? 52 : 76;
    var eh = m.mobile ? 18 : 24;
    var ey = ty + (m.mobile ? 6 : 6);
    c.save();
    c.translate(ex + ew * 0.5, ey + eh * 0.5);
    c.rotate(-0.04);
    c.shadowColor = 'rgba(0, 0, 0, 0.52)';
    c.shadowBlur = 7;
    c.shadowOffsetY = 4;
    // Dusted dark felt base
    c.fillStyle = '#2b2c30';
    c.fillRect(-ew * 0.5, -eh * 0.5, ew, eh * 0.52);
    c.fillStyle = 'rgba(232, 236, 228, 0.35)';
    c.fillRect(-ew * 0.5 + 2, -eh * 0.5, ew - 4, 3);
    // Warm oak eraser grip top
    c.fillStyle = dark ? '#69492c' : '#8f653d';
    c.fillRect(-ew * 0.5, -eh * 0.5 + eh * 0.45, ew, eh * 0.55);
    c.restore();

    // 6. Interactive colored chalk sticks are rendered cleanly as DOM hotspots in the tray trough
  }

  function buildOffscreen() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    offscreen.width = canvas.width;
    offscreen.height = canvas.height;
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var m = getMetrics(width, height);
    var dark = isDark();
    var rand = mulberry32(3042026);

    drawSlateBase(offCtx, width, height, m, dark, rand);
    drawMathSketches(offCtx, width, height, m, dark, rand);
    drawFrameAndTray(offCtx, width, height, m, dark, rand);

    // Initialize floating chalk dust motes
    motes = [];
    if (mode === 'full' && enableDust && !reducedMotion) {
      var moteCount = m.mobile ? 18 : 34;
      for (var i = 0; i < moteCount; i++) {
        motes.push({
          x: Math.random() * width,
          y: Math.random() * (height - m.trayHeight),
          r: 0.6 + Math.random() * 1.4,
          vx: 0.06 + Math.random() * 0.14,
          vy: -0.05 - Math.random() * 0.12,
          a: 0.08 + Math.random() * 0.18
        });
      }
    }
  }

  function renderFrame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(offscreen, 0, 0);

    if (motes.length > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var dark = isDark();
      for (var i = 0; i < motes.length; i++) {
        var mt = motes[i];
        mt.x += mt.vx;
        mt.y += mt.vy;
        if (mt.x > width + 6) mt.x = -6;
        if (mt.y < -6) mt.y = height - 54;
        ctx.fillStyle = dark
          ? 'rgba(246, 226, 178, ' + (mt.a * 0.72).toFixed(3) + ')'
          : 'rgba(248, 246, 232, ' + mt.a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mt.x, mt.y, mt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function start() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    buildOffscreen();
    renderFrame();
  }

  // Re-render when dark/light theme toggles
  var observer = new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      if (mutations[i].attributeName === 'data-theme') {
        start();
        break;
      }
    }
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(start, 120);
  });

  start();
})();
