/* ============================================================================
   Herbarium — Procedural Botanical Specimen & Archival Material Primitives
   Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
   Zero external dependencies. Pure Canvas 2D layered watercolor/sepia rendering.
   ============================================================================ */
(function (global) {
  'use strict';

  function createRng(seed) {
    let s = (seed >>> 0) || 1337;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* Layered watercolor wash helper */
  function strokeVein(ctx, x1, y1, cx, cy, x2, y2, width, color, alpha) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /* ── GINKGO BILOBIA (银杏扇叶) ─────────────────────────────────────────── */
  function drawGinkgo(ctx, size, pal, rng, variant) {
    const s = size * 0.92;
    const leaves = variant % 2 === 0 ? [
      { ox: -s * 0.2, oy: s * 0.08, rot: -0.34, sc: 0.92 },
      { ox: s * 0.24, oy: -s * 0.08, rot: 0.42, sc: 0.72 }
    ] : [
      { ox: 0, oy: s * 0.04, rot: -0.1, sc: 1.02 }
    ];

    /* Shared branching stem */
    ctx.save();
    ctx.strokeStyle = pal.stem;
    ctx.lineWidth = Math.max(1.8, s * 0.032);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, s * 0.78);
    ctx.bezierCurveTo(-s * 0.02, s * 0.52, -s * 0.06, s * 0.36, leaves[0].ox, leaves[0].oy + s * 0.14);
    ctx.stroke();
    if (leaves.length > 1) {
      ctx.beginPath();
      ctx.lineWidth = Math.max(1.4, s * 0.024);
      ctx.moveTo(-s * 0.03, s * 0.44);
      ctx.quadraticCurveTo(s * 0.12, s * 0.24, leaves[1].ox, leaves[1].oy + s * 0.1);
      ctx.stroke();
    }
    ctx.restore();

    leaves.forEach((lf, li) => {
      ctx.save();
      ctx.translate(lf.ox, lf.oy);
      ctx.rotate(lf.rot);
      const r = s * 0.58 * lf.sc;

      /* Subtle pressed contact shadow */
      ctx.save();
      ctx.translate(2.5, 4);
      buildGinkgoPath(ctx, r, rng);
      ctx.fillStyle = pal.specimenShadow;
      ctx.fill();
      ctx.restore();

      /* Multi-layered watercolor pigment */
      const grad = ctx.createRadialGradient(0, r * 0.18, r * 0.06, 0, -r * 0.18, r * 1.05);
      if (li === 0) {
        grad.addColorStop(0, pal.ginkgoBase);
        grad.addColorStop(0.62, pal.ginkgoMid);
        grad.addColorStop(1, pal.ginkgoEdge);
      } else {
        grad.addColorStop(0, pal.sageLight);
        grad.addColorStop(0.65, pal.ginkgoMid);
        grad.addColorStop(1, pal.ginkgoEdge);
      }

      buildGinkgoPath(ctx, r, rng);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.88;
      ctx.fill();

      /* Dried organic mottling spots */
      ctx.save();
      ctx.clip();
      for (let i = 0; i < 6; i++) {
        const mx = (rng() - 0.5) * r * 1.4;
        const my = -rng() * r * 0.72;
        const mr = r * (0.14 + rng() * 0.18);
        const mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
        mg.addColorStop(0, pal.blotch);
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mg;
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      /* Radiating dichotomous veins */
      const veinCount = 34;
      for (let i = 0; i <= veinCount; i++) {
        const t = i / veinCount;
        const ang = -Math.PI * 0.84 + t * Math.PI * 0.68;
        const notchFactor = 1 - 0.18 * Math.exp(-Math.pow((t - 0.5) * 9, 2));
        const len = r * (0.94 + (rng() - 0.5) * 0.04) * notchFactor;
        const ex = Math.cos(ang) * len;
        const ey = Math.sin(ang) * len;
        const cx = Math.cos(ang + (rng() - 0.5) * 0.04) * len * 0.5;
        const cy = Math.sin(ang + (rng() - 0.5) * 0.04) * len * 0.5;
        strokeVein(ctx, 0, r * 0.1, cx, cy, ex, ey, i % 4 === 0 ? 0.95 : 0.55, pal.vein, i % 4 === 0 ? 0.42 : 0.22);
      }
      ctx.restore();

      /* Delicate browned edge rim */
      buildGinkgoPath(ctx, r, rng);
      ctx.strokeStyle = pal.ginkgoEdge;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      /* Petiole base */
      ctx.beginPath();
      ctx.moveTo(0, r * 0.12);
      ctx.quadraticCurveTo(-r * 0.03, r * 0.42, 0, r * 0.68);
      ctx.strokeStyle = pal.stem;
      ctx.globalAlpha = 0.88;
      ctx.lineWidth = Math.max(1.4, r * 0.035);
      ctx.stroke();

      ctx.restore();
    });
  }

  function buildGinkgoPath(ctx, r, rng) {
    const steps = 32;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.16);
    const startA = -Math.PI * 0.85;
    const endA = -Math.PI * 0.15;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = startA + t * (endA - startA);
      const wave = Math.sin(t * Math.PI * 10) * r * 0.024 + Math.cos(t * Math.PI * 22) * r * 0.011;
      const notch = 0.2 * Math.exp(-Math.pow((t - 0.5) * 11, 2));
      const rad = r * (0.98 - notch) + wave + (rng() - 0.5) * r * 0.008;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.quadraticCurveTo(px * 0.48, r * 0.02, px, py);
      else ctx.lineTo(px, py);
    }
    ctx.quadraticCurveTo(Math.cos(endA) * r * 0.48, r * 0.02, 0, r * 0.16);
    ctx.closePath();
  }

  /* ── FERN FROND (羽状蕨叶) ─────────────────────────────────────────────── */
  function drawFern(ctx, size, pal, rng, scaleBoost) {
    const sc = scaleBoost || 1;
    const h = size * 1.48 * sc;
    const w = size * 0.56 * sc;

    /* Shadow offset pass */
    ctx.save();
    ctx.translate(2.5, 4);
    drawFernPass(ctx, h, w, pal, rng, true);
    ctx.restore();

    /* Main pigment pass */
    drawFernPass(ctx, h, w, pal, rng, false);
  }

  function drawFernPass(ctx, h, w, pal, rng, shadowOnly) {
    const startY = h * 0.48;
    const endY = -h * 0.46;
    const bend = w * 0.24;

    function rachisPoint(t) {
      const x = Math.sin(t * Math.PI * 0.92) * bend - bend * 0.18;
      const y = startY + (endY - startY) * t;
      return { x, y };
    }

    if (!shadowOnly) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const p = rachisPoint(i / 24);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = pal.stem;
      ctx.lineWidth = Math.max(1.2, h * 0.012);
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.stroke();
      ctx.restore();
    }

    const pairs = 13;
    for (let i = 0; i < pairs; i++) {
      const t = 0.16 + (i / (pairs - 1)) * 0.8;
      const p = rachisPoint(t);
      const env = Math.sin(Math.pow((t - 0.12) / 0.88, 0.72) * Math.PI);
      const pinnaLen = w * (0.28 + 0.72 * Math.max(0.14, env));
      const pinnaWid = Math.max(3.2, pinnaLen * 0.22);

      [-1, 1].forEach((dir) => {
        const angle = dir * (1.12 - t * 0.42) - 0.12 + (rng() - 0.5) * 0.08;
        ctx.save();
        ctx.translate(p.x, p.y + (dir === -1 ? 1.5 : -1.5));
        ctx.rotate(angle - Math.PI / 2);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        const segs = 7;
        for (let k = 1; k <= segs; k++) {
          const u = k / segs;
          const lobe = Math.sin(u * Math.PI) * pinnaWid * (0.9 + 0.28 * Math.sin(u * Math.PI * 5));
          ctx.lineTo(u * pinnaLen, -lobe);
        }
        ctx.lineTo(pinnaLen * 1.05, 0);
        for (let k = segs; k >= 1; k--) {
          const u = k / segs;
          const lobe = Math.sin(u * Math.PI) * pinnaWid * (0.86 + 0.26 * Math.sin(u * Math.PI * 5));
          ctx.lineTo(u * pinnaLen, lobe);
        }
        ctx.closePath();

        if (shadowOnly) {
          ctx.fillStyle = pal.specimenShadow;
          ctx.fill();
        } else {
          const g = ctx.createLinearGradient(0, 0, pinnaLen, 0);
          g.addColorStop(0, pal.sageDark);
          g.addColorStop(0.6, i % 2 === 0 ? pal.sageMid : pal.sageLight);
          g.addColorStop(1, pal.oliveEdge);
          ctx.fillStyle = g;
          ctx.globalAlpha = 0.84;
          ctx.fill();

          ctx.strokeStyle = pal.oliveEdge;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 0.65;
          ctx.stroke();

          /* Central pinna vein */
          strokeVein(ctx, 0, 0, pinnaLen * 0.5, 0.5, pinnaLen * 0.94, 0, 0.7, pal.vein, 0.38);
          for (let v = 1; v < 5; v++) {
            const vx = (v / 5) * pinnaLen;
            const vw = pinnaWid * Math.sin((v / 5) * Math.PI) * 0.72;
            strokeVein(ctx, vx, 0, vx + 3, -vw * 0.5, vx + 5, -vw, 0.4, pal.vein, 0.22);
            strokeVein(ctx, vx, 0, vx + 3, vw * 0.5, vx + 5, vw, 0.4, pal.vein, 0.22);
          }
        }
        ctx.restore();
      });
    }
  }

  /* ── PLUM / BLOSSOM BRANCH (早春疏梅) ──────────────────────────────────── */
  function drawPlum(ctx, size, pal, rng) {
    const s = size * 1.08;
    const drawBranch = (shadow) => {
      ctx.save();
      if (shadow) ctx.translate(2.5, 4);
      ctx.strokeStyle = shadow ? pal.specimenShadow : pal.bark;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      /* Main gnarled twig */
      ctx.lineWidth = Math.max(2.6, s * 0.044);
      ctx.beginPath();
      ctx.moveTo(-s * 0.44, s * 0.56);
      ctx.bezierCurveTo(-s * 0.16, s * 0.28, s * 0.02, s * 0.04, s * 0.38, -s * 0.44);
      ctx.stroke();

      /* Secondary forks */
      ctx.lineWidth = Math.max(1.6, s * 0.026);
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, s * 0.22);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.06, -s * 0.4, -s * 0.34);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(s * 0.08, -s * 0.06);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.08, s * 0.48, -s * 0.26);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(s * 0.18, -s * 0.2);
      ctx.quadraticCurveTo(s * 0.06, -s * 0.46, s * 0.14, -s * 0.62);
      ctx.stroke();
      ctx.restore();
    };

    drawBranch(true);
    drawBranch(false);

    const blossoms = [
      { x: -s * 0.32, y: -s * 0.14, r: s * 0.16, rot: 0.2 },
      { x: s * 0.06, y: -s * 0.02, r: s * 0.19, rot: 0.7 },
      { x: s * 0.28, y: -s * 0.32, r: s * 0.14, rot: 1.1 },
      { x: -s * 0.08, y: s * 0.24, r: s * 0.13, rot: -0.4 },
      { x: s * 0.14, y: -s * 0.56, r: s * 0.12, rot: 0.5 }
    ];

    blossoms.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);

      /* Petal shadow */
      ctx.save();
      ctx.translate(1.8, 2.8);
      for (let i = 0; i < 5; i++) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(b.r * 0.56, 0, b.r * 0.54, b.r * 0.44, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.specimenShadow;
        ctx.fill();
      }
      ctx.restore();

      /* 5 pressed cream/blush petals */
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / 5 + (rng() - 0.5) * 0.08);
        const pg = ctx.createRadialGradient(b.r * 0.2, 0, b.r * 0.06, b.r * 0.62, 0, b.r * 0.66);
        pg.addColorStop(0, pal.blossomCore);
        pg.addColorStop(0.5, pal.blossomPetal);
        pg.addColorStop(1, pal.blossomEdge);
        ctx.beginPath();
        ctx.ellipse(b.r * 0.56, 0, b.r * 0.54, b.r * 0.42, 0, 0, Math.PI * 2);
        ctx.fillStyle = pg;
        ctx.globalAlpha = 0.88;
        ctx.fill();
        ctx.strokeStyle = pal.blossomEdge;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 0.65;
        ctx.stroke();
        ctx.restore();
      }

      /* Delicate stamens */
      ctx.strokeStyle = pal.bark;
      ctx.fillStyle = pal.brass;
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + rng() * 0.2;
        const lr = b.r * (0.28 + rng() * 0.2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * lr, Math.sin(a) * lr);
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(Math.cos(a) * lr, Math.sin(a) * lr, Math.max(1.1, b.r * 0.055), 0, Math.PI * 2);
        ctx.globalAlpha = 0.78;
        ctx.fill();
      }
      ctx.restore();
    });

    /* Small unopened buds */
    [{ x: -s * 0.4, y: -s * 0.34 }, { x: s * 0.46, y: -s * 0.25 }].forEach((bd) => {
      ctx.save();
      ctx.translate(bd.x, bd.y);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.05, 0, Math.PI * 2);
      ctx.fillStyle = pal.blossomEdge;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.restore();
    });
  }

  /* ── MAPLE / ACER LEAF (掌状赤枫) ──────────────────────────────────────── */
  function drawMaple(ctx, size, pal, rng) {
    const r = size * 0.66;

    /* Stem */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, r * 0.1);
    ctx.quadraticCurveTo(-r * 0.14, r * 0.56, -r * 0.24, r * 0.96);
    ctx.strokeStyle = pal.stem;
    ctx.lineWidth = Math.max(1.8, r * 0.036);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    function buildMaplePath() {
      const lobeAngles = [-2.25, -1.62, -Math.PI / 2, -1.52 + 1.62, -0.88];
      const lobeLens = [0.68, 0.94, 1.08, 0.92, 0.66];
      const realAngles = [-2.42, -1.88, -Math.PI / 2, -1.26, -0.72];
      ctx.beginPath();
      ctx.moveTo(0, r * 0.22);
      for (let i = 0; i < 5; i++) {
        const a = realAngles[i];
        const l = r * lobeLens[i];
        const aPrev = i === 0 ? -2.92 : (realAngles[i - 1] + a) / 2;
        const aNext = i === 4 ? -0.22 : (a + realAngles[i + 1]) / 2;
        const sIn = r * (i === 0 ? 0.34 : 0.44);
        const sOut = r * (i === 4 ? 0.34 : 0.44);
        const ix = Math.cos(aPrev) * sIn;
        const iy = Math.sin(aPrev) * sIn;
        const tx = Math.cos(a) * l;
        const ty = Math.sin(a) * l;
        const ox = Math.cos(aNext) * sOut;
        const oy = Math.sin(aNext) * sOut;

        if (i === 0) ctx.lineTo(ix, iy);
        ctx.quadraticCurveTo(Math.cos(a - 0.14) * l * 0.66, Math.sin(a - 0.14) * l * 0.66, tx, ty);
        ctx.quadraticCurveTo(Math.cos(a + 0.14) * l * 0.66, Math.sin(a + 0.14) * l * 0.66, ox, oy);
      }
      ctx.closePath();
      void lobeAngles;
    }

    ctx.save();
    ctx.translate(2.5, 4);
    buildMaplePath();
    ctx.fillStyle = pal.specimenShadow;
    ctx.fill();
    ctx.restore();

    const grad = ctx.createRadialGradient(0, r * 0.14, r * 0.08, 0, -r * 0.34, r * 1.1);
    grad.addColorStop(0, pal.mapleBase);
    grad.addColorStop(0.55, pal.mapleMid);
    grad.addColorStop(1, pal.mapleEdge);

    buildMaplePath();
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.87;
    ctx.fill();

    ctx.save();
    ctx.clip();
    const realAngles = [-2.42, -1.88, -Math.PI / 2, -1.26, -0.72];
    const lobeLens = [0.68, 0.94, 1.08, 0.92, 0.66];
    realAngles.forEach((a, i) => {
      const l = r * lobeLens[i];
      strokeVein(ctx, 0, r * 0.16, Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5, Math.cos(a) * l * 0.94, Math.sin(a) * l * 0.94, 1.0, pal.vein, 0.45);
      for (let v = 1; v <= 3; v++) {
        const f = 0.3 + v * 0.2;
        const bx = Math.cos(a) * l * f;
        const by = Math.sin(a) * l * f;
        strokeVein(ctx, bx, by, bx + Math.cos(a - 0.65) * l * 0.14, by + Math.sin(a - 0.65) * l * 0.14, bx + Math.cos(a - 0.8) * l * 0.22, by + Math.sin(a - 0.8) * l * 0.22, 0.5, pal.vein, 0.25);
        strokeVein(ctx, bx, by, bx + Math.cos(a + 0.65) * l * 0.14, by + Math.sin(a + 0.65) * l * 0.14, bx + Math.cos(a + 0.8) * l * 0.22, by + Math.sin(a + 0.8) * l * 0.22, 0.5, pal.vein, 0.25);
      }
    });
    for (let i = 0; i < 4; i++) {
      const mx = (rng() - 0.5) * r * 1.1;
      const my = -rng() * r * 0.8;
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, r * 0.22);
      mg.addColorStop(0, pal.blotch);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(mx, my, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    buildMaplePath();
    ctx.strokeStyle = pal.mapleEdge;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  /* ── EUCALYPTUS / WILLOW SPRIG (灰绿桉柳枝) ─────────────────────────────── */
  function drawWillow(ctx, size, pal, rng) {
    const h = size * 1.42;
    const drawStem = (shadow) => {
      ctx.save();
      if (shadow) ctx.translate(2.5, 4);
      ctx.beginPath();
      ctx.moveTo(-h * 0.08, h * 0.5);
      ctx.bezierCurveTo(h * 0.06, h * 0.12, -h * 0.08, -h * 0.16, h * 0.05, -h * 0.48);
      ctx.strokeStyle = shadow ? pal.specimenShadow : pal.stem;
      ctx.lineWidth = Math.max(1.5, h * 0.015);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    };
    drawStem(true);
    drawStem(false);

    const nodes = 8;
    for (let i = 0; i < nodes; i++) {
      const t = 0.14 + (i / (nodes - 1)) * 0.78;
      const sx = -h * 0.04 + Math.sin(t * Math.PI * 1.6) * h * 0.05;
      const sy = h * 0.46 - t * h * 0.9;
      const env = 0.65 + 0.45 * Math.sin(t * Math.PI);
      const lLen = size * 0.34 * env;
      const lWid = lLen * 0.36;

      [-1, 1].forEach((dir) => {
        const ang = dir * (0.92 - t * 0.3) - Math.PI / 2 + (rng() - 0.5) * 0.14;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);

        ctx.save();
        ctx.translate(2, 3);
        ctx.beginPath();
        ctx.ellipse(lLen * 0.52, 0, lLen * 0.52, lWid * 0.52, 0, 0, Math.PI * 2);
        ctx.fillStyle = pal.specimenShadow;
        ctx.fill();
        ctx.restore();

        const g = ctx.createRadialGradient(lLen * 0.35, -lWid * 0.1, 1, lLen * 0.52, 0, lLen * 0.58);
        g.addColorStop(0, pal.eucLight);
        g.addColorStop(0.7, pal.sageMid);
        g.addColorStop(1, pal.sageDark);
        ctx.beginPath();
        ctx.ellipse(lLen * 0.52, 0, lLen * 0.52, lWid * 0.52, 0, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.86;
        ctx.fill();
        ctx.strokeStyle = pal.oliveEdge;
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = 0.7;
        ctx.stroke();

        strokeVein(ctx, 2, 0, lLen * 0.5, 0, lLen * 0.94, 0, 0.75, pal.vein, 0.38);
        ctx.restore();
      });
    }
  }

  /* ── CAMELLIA / DRIED BLOOM (素白山茶压叶) ──────────────────────────────── */
  function drawCamellia(ctx, size, pal, rng) {
    const s = size * 0.92;
    ctx.save();
    ctx.strokeStyle = pal.stem;
    ctx.lineWidth = Math.max(1.8, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, s * 0.7);
    ctx.quadraticCurveTo(0, s * 0.25, 0, -s * 0.12);
    ctx.stroke();
    ctx.restore();

    /* Two ovate olive leaves */
    [
      { x: -s * 0.04, y: s * 0.24, ang: -2.18, len: s * 0.56, wid: s * 0.3 },
      { x: s * 0.02, y: s * 0.16, ang: -0.92, len: s * 0.52, wid: s * 0.27 }
    ].forEach((lf) => {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.ang);
      ctx.save();
      ctx.translate(2, 3.5);
      ctx.beginPath();
      ctx.ellipse(lf.len * 0.5, 0, lf.len * 0.5, lf.wid * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.specimenShadow;
      ctx.fill();
      ctx.restore();

      const g = ctx.createLinearGradient(0, 0, lf.len, 0);
      g.addColorStop(0, pal.sageDark);
      g.addColorStop(0.58, pal.sageMid);
      g.addColorStop(1, pal.oliveEdge);
      ctx.beginPath();
      ctx.ellipse(lf.len * 0.5, 0, lf.len * 0.5, lf.wid * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.88;
      ctx.fill();
      strokeVein(ctx, 2, 0, lf.len * 0.5, 0, lf.len * 0.94, 0, 0.9, pal.vein, 0.42);
      ctx.restore();
    });

    /* Pressed layered dried camellia flower */
    ctx.save();
    ctx.translate(0, -s * 0.18);
    const pr = s * 0.3;
    const rings = [
      { count: 7, dist: pr * 0.52, rw: pr * 0.52, rh: pr * 0.42, alpha: 0.92 },
      { count: 6, dist: pr * 0.32, rw: pr * 0.38, rh: pr * 0.32, alpha: 0.88 }
    ];
    rings.forEach((rg, ri) => {
      for (let i = 0; i < rg.count; i++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / rg.count + ri * 0.42 + (rng() - 0.5) * 0.1);
        const pg = ctx.createRadialGradient(rg.dist * 0.4, 0, 2, rg.dist, 0, rg.rw * 1.2);
        pg.addColorStop(0, pal.blossomCore);
        pg.addColorStop(0.65, pal.blossomPetal);
        pg.addColorStop(1, pal.blossomEdge);
        ctx.beginPath();
        ctx.ellipse(rg.dist, 0, rg.rw, rg.rh, 0, 0, Math.PI * 2);
        ctx.fillStyle = pg;
        ctx.globalAlpha = rg.alpha;
        ctx.fill();
        ctx.strokeStyle = pal.blossomEdge;
        ctx.globalAlpha = 0.38;
        ctx.lineWidth = 0.65;
        ctx.stroke();
        ctx.restore();
      }
    });
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = pal.brass;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.restore();
  }

  /* ── LINEN MOUNTING TAPE STRIP (亚麻固定胶带) ───────────────────────────── */
  function drawLinenTape(ctx, x, y, w, h, angle, pal) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    /* Subtle cast shadow */
    ctx.fillStyle = pal.tapeShadow;
    ctx.fillRect(-w / 2 + 1.2, -h / 2 + 1.8, w, h);

    /* Translucent linen body with torn/serrated short ends */
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2 - 1.5, -h / 4);
    ctx.lineTo(w / 2 + 0.8, 0);
    ctx.lineTo(w / 2 - 1.2, h / 4);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.lineTo(-w / 2 + 1.2, h / 4);
    ctx.lineTo(-w / 2 - 0.8, 0);
    ctx.lineTo(-w / 2 + 1.5, -h / 4);
    ctx.closePath();

    ctx.fillStyle = pal.tape;
    ctx.fill();

    /* Faint woven linen grain */
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = pal.tapeFiber;
    ctx.lineWidth = 0.5;
    for (let tx = -w / 2; tx < w / 2; tx += 3.5) {
      ctx.beginPath();
      ctx.moveTo(tx, -h / 2);
      ctx.lineTo(tx, h / 2);
      ctx.stroke();
    }
    for (let ty = -h / 2; ty < h / 2; ty += 3) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, ty);
      ctx.lineTo(w / 2, ty);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = pal.tapeBorder;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();
  }

  /* ── GLASSINE OVERLAY SHEET (硫酸护纸) ─────────────────────────────────── */
  function drawGlassineOverlay(ctx, x, y, w, h, angle, lift, pal) {
    ctx.save();
    ctx.translate(x, y - lift * 6);
    ctx.rotate(angle + lift * 0.024);

    /* Soft floating drop shadow */
    ctx.save();
    ctx.shadowColor = pal.paperShadow;
    ctx.shadowBlur = 10 + lift * 16;
    ctx.shadowOffsetX = 2 + lift * 4;
    ctx.shadowOffsetY = 4 + lift * 7;
    ctx.fillStyle = pal.glassine;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    /* Subtle frosted crease highlight */
    const gl = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    gl.addColorStop(0, pal.glassineSheen);
    gl.addColorStop(0.42, 'rgba(255,255,255,0)');
    gl.addColorStop(0.55, pal.glassineSheenSoft);
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(-w / 2, -h / 2, w, h);

    ctx.strokeStyle = pal.glassineEdge;
    ctx.lineWidth = 0.85;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  global.HerbariumSpecimens = {
    createRng,
    hashString,
    drawSpecimen: function (ctx, key, size, pal, seed) {
      const rng = createRng(seed);
      switch (key) {
        case 'ginkgo': return drawGinkgo(ctx, size, pal, rng, seed);
        case 'fern': return drawFern(ctx, size, pal, rng, 1);
        case 'plum': return drawPlum(ctx, size, pal, rng);
        case 'maple': return drawMaple(ctx, size, pal, rng);
        case 'willow': return drawWillow(ctx, size, pal, rng);
        case 'camellia': return drawCamellia(ctx, size, pal, rng);
        default: return drawGinkgo(ctx, size, pal, rng, seed);
      }
    },
    drawLinenTape,
    drawGlassineOverlay,
    drawFern
  };
})(window);
