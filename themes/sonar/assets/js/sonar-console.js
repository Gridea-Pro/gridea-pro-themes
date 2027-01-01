/*!
 * sonar-console.js — Procedural Canvas 2D PBR-style Abyssal Sonar Plotting Console
 * Theme: sonar《声呐》 by 陈知予 (Chloe) — Zero external CDN
 */
(function () {
  "use strict";

  const canvas = document.getElementById("sonar-console-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  const pill = document.getElementById("sonar-reticle-pill");
  const pillMeta = pill ? pill.querySelector(".sonar-reticle-meta") : null;
  const pillTitle = pill ? pill.querySelector(".sonar-reticle-title") : null;

  const data = window.__SONAR_DATA__ || {
    vessel: "R/V PELAGOS · IV",
    coords: "33°42'N 118°24'W",
    maxDepth: 4000,
    sweepSpeed: "normal",
    posts: [],
    archivesCount: 0,
    memosCount: 0,
    tagsCount: 0,
    categoriesCount: 0,
    linksCount: 0
  };

  // Deterministic PRNG for organic bathymetry & blip coordinates
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    s = String(s || "sonar");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRand(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // State
  let W = 1200;
  let H = 800;
  let DPR = 1;
  let isPortrait = false;
  let layout = null;
  let metalCanvas = null;

  const speedMap = { slow: 0.42, normal: 0.72, fast: 1.18 };
  let speedPresets = ["slow", "normal", "fast"];
  let speedIdx = Math.max(0, speedPresets.indexOf(data.sweepSpeed || "normal"));
  let sweepSpeed = speedMap[speedPresets[speedIdx]] || 0.72;
  let sweepAngle = -Math.PI * 0.25; // start upper-right for dramatic composition
  let gainLevel = 0.76; // 0.35 - 1.0
  let knobGainAngle = 0.6;
  let knobRangeAngle = -0.4;
  let maxDepth = parseInt(data.maxDepth, 10) || 4000;
  let rangeScaleIdx = 2;
  const rangePresets = [1000, 2000, 4000, 6000];
  let reelAngle = 0;
  let echoOffset = 0;

  let pointer = { x: -9999, y: -9999, inside: false };
  let hoveredTarget = null;
  let lockedTouchId = null;

  // Build persistent sonar contact blips from posts
  const contacts = (Array.isArray(data.posts) ? data.posts : []).slice(0, 14).map((p, idx) => {
    const rng = seededRand(hashStr(p.slug || p.title || idx));
    // Spread bearings evenly with organic jitter so contacts never pile up
    const count = Math.max(1, Math.min(14, data.posts.length));
    const baseAngle = ((idx / count) * Math.PI * 2) - Math.PI / 2 + (rng() - 0.5) * 0.38;
    const normR = 0.26 + ((idx % 4) * 0.16) + rng() * 0.12;
    const r = Math.min(0.86, Math.max(0.22, normR));
    const bearingDeg = ((Math.round((baseAngle + Math.PI / 2) * (180 / Math.PI)) % 360) + 360) % 360;
    const depthM = Math.round(r * maxDepth);
    return {
      id: "post-" + idx,
      type: "post",
      title: p.title || "未命名观测记录",
      url: p.url || (document.documentElement.dataset.postList || "/post/"),
      date: p.date || "",
      angle: baseAngle,
      r: r,
      bearingDeg: bearingDeg,
      depthM: depthM,
      glow: 0.48 + rng() * 0.38,
      pulse: rng() * Math.PI * 2,
      x: 0,
      y: 0
    };
  });

  // Procedural seabed bathymetry contour loops (normalized to scope radius)
  const bathymetryContours = (function () {
    const rng = seededRand(hashStr(data.vessel || "pelagos-4"));
    const loops = [];
    const centers = [
      { cx: -0.26, cy: -0.18, rx: 0.42, ry: 0.30, rot: -0.35, levels: 4 },
      { cx: 0.30, cy: 0.24, rx: 0.34, ry: 0.26, rot: 0.48, levels: 3 },
      { cx: 0.14, cy: -0.36, rx: 0.22, ry: 0.16, rot: 0.18, levels: 2 }
    ];
    centers.forEach((c) => {
      for (let l = 0; l < c.levels; l++) {
        const s = 1 - l * 0.24;
        const pts = [];
        const n = 28;
        const phase = rng() * Math.PI * 2;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const wob = 1 + 0.13 * Math.sin(a * 3 + phase) + 0.08 * Math.cos(a * 5 - phase * 0.7);
          const lx = Math.cos(a) * c.rx * s * wob;
          const ly = Math.sin(a) * c.ry * s * wob;
          const rx = lx * Math.cos(c.rot) - ly * Math.sin(c.rot) + c.cx;
          const ry = lx * Math.sin(c.rot) + ly * Math.cos(c.rot) + c.cy;
          pts.push({ x: rx, y: ry });
        }
        loops.push({
          pts,
          level: l,
          angle: Math.atan2(c.cy, c.cx)
        });
      }
    });
    return loops;
  })();

  // Ambient acoustic echogram waveform buffer
  const echoPts = new Float32Array(260);
  (function initEcho() {
    for (let i = 0; i < echoPts.length; i++) {
      echoPts[i] =
        0.5 +
        0.16 * Math.sin(i * 0.14) +
        0.09 * Math.sin(i * 0.37) +
        0.05 * Math.cos(i * 0.81);
    }
  })();

  // Build offscreen brushed anodized navy metal texture
  function buildMetalTexture() {
    const oc = document.createElement("canvas");
    oc.width = 256;
    oc.height = 256;
    const octx = oc.getContext("2d");
    octx.fillStyle = "#040d18";
    octx.fillRect(0, 0, 256, 256);
    const rng = seededRand(9042);
    for (let y = 0; y < 256; y++) {
      const a = 0.015 + rng() * 0.032;
      octx.fillStyle = rng() > 0.5 ? `rgba(110,165,195,${a})` : `rgba(0,0,0,${a + 0.02})`;
      octx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 420; i++) {
      const x = Math.floor(rng() * 256);
      const y = Math.floor(rng() * 256);
      const l = 10 + Math.floor(rng() * 44);
      octx.fillStyle = "rgba(56,242,230,0.018)";
      octx.fillRect(x, y, l, 1);
    }
    metalCanvas = oc;
  }

  // Compute responsive console geometry for both landscape desktop & 390x844 portrait
  function computeLayout() {
    isPortrait = W < 768 || H > W * 1.05;
    const pad = isPortrait ? 14 : Math.max(18, Math.min(34, W * 0.024));
    const echoH = isPortrait ? 52 : Math.max(58, Math.min(82, H * 0.1));
    const echoRect = {
      x: pad,
      y: H - pad - echoH,
      w: W - pad * 2,
      h: echoH
    };

    if (isPortrait) {
      const availH = echoRect.y - pad * 2 - 190;
      const scopeR = Math.max(96, Math.min((W - pad * 2 - 16) / 2, availH / 2, 168));
      const scopeCx = W / 2;
      const scopeCy = pad + scopeR + 18;
      const topY = scopeCy + scopeR + 22;
      const gridH = Math.max(146, echoRect.y - topY - 12);
      const cellW = (W - pad * 2 - 16) / 3;
      const cellH = (gridH - 10) / 2;

      layout = {
        pad,
        echoRect,
        scope: { cx: scopeCx, cy: scopeCy, r: scopeR },
        objects: [
          {
            id: "archives",
            type: "route",
            url: "/archives/",
            meta: "CRUISE LOG · " + (data.archivesCount || 0),
            title: "航次归档",
            x: pad,
            y: topY,
            w: cellW,
            h: Math.max(54, cellH)
          },
          {
            id: "memos",
            type: "route",
            url: "/memos/",
            meta: "HYDROPHONE NOTE · " + (data.memosCount || 0),
            title: "水听随记",
            x: pad + cellW + 8,
            y: topY,
            w: cellW,
            h: Math.max(54, cellH)
          },
          {
            id: "about",
            type: "route",
            url: "/about/",
            meta: "HULL PLAQUE",
            title: "舰体铭牌 · 关于",
            x: pad + (cellW + 8) * 2,
            y: topY,
            w: cellW,
            h: Math.max(54, cellH)
          },
          {
            id: "tags",
            type: "route",
            url: "/tags/",
            meta: "DEPTH ZONES · " + (data.tagsCount || 0),
            title: "水深带 · 标签",
            x: pad,
            y: topY + Math.max(54, cellH) + 10,
            w: cellW,
            h: Math.max(54, cellH)
          },
          {
            id: "links",
            type: "route",
            url: "/links/",
            meta: "BUOY CALLSIGNS · " + (data.linksCount || 0),
            title: "科考浮标 · 友链",
            x: pad + cellW + 8,
            y: topY + Math.max(54, cellH) + 10,
            w: cellW,
            h: Math.max(54, cellH)
          },
          {
            id: "guestbook",
            type: "route",
            url: "/guestbook/",
            meta: "DECK LOG",
            title: "观测甲板 · 留言板",
            x: pad + (cellW + 8) * 2,
            y: topY + Math.max(54, cellH) + 10,
            w: cellW,
            h: Math.max(54, cellH)
          }
        ],
        knobs: [
          { id: "gain", x: scopeCx - scopeR + 12, y: scopeCy - scopeR + 12, r: 22, label: "GAIN" },
          { id: "range", x: scopeCx + scopeR - 12, y: scopeCy - scopeR + 12, r: 22, label: "RNG" }
        ]
      };
    } else {
      const availH = echoRect.y - pad * 2;
      const sideW = Math.max(190, Math.min(268, W * 0.215));
      const scopeR = Math.max(150, Math.min(availH * 0.455, (W - sideW * 2 - pad * 4) * 0.46, 295));
      const scopeCx = W / 2;
      const scopeCy = pad + availH * 0.49;

      const leftX = pad;
      const rightX = W - pad - sideW;

      const reelH = Math.min(182, availH * 0.34);
      const zoneH = Math.min(146, availH * 0.27);
      const memoH = Math.max(110, availH - reelH - zoneH - 28);

      const plaqueH = Math.min(156, availH * 0.29);
      const buoyH = Math.min(196, availH * 0.36);
      const deckH = Math.max(110, availH - plaqueH - buoyH - 28);

      layout = {
        pad,
        echoRect,
        scope: { cx: scopeCx, cy: scopeCy, r: scopeR },
        objects: [
          {
            id: "archives",
            type: "route",
            url: "/archives/",
            meta: "CRUISE LOG TAPE · " + (data.archivesCount || 0),
            title: "航次归档",
            x: leftX,
            y: pad,
            w: sideW,
            h: reelH
          },
          {
            id: "tags",
            type: "route",
            url: "/tags/",
            meta: "DEPTH ZONES · " + (data.tagsCount || 0),
            title: "水深带 · 标签与分类",
            x: leftX,
            y: pad + reelH + 14,
            w: sideW,
            h: zoneH
          },
          {
            id: "memos",
            type: "route",
            url: "/memos/",
            meta: "HYDROPHONE SLIPS · " + (data.memosCount || 0),
            title: "水听随记",
            x: leftX,
            y: pad + reelH + zoneH + 28,
            w: sideW,
            h: memoH
          },
          {
            id: "about",
            type: "route",
            url: "/about/",
            meta: "HULL PLAQUE · " + (data.vessel || "R/V"),
            title: "舰体铭牌 · 关于",
            x: rightX,
            y: pad,
            w: sideW,
            h: plaqueH
          },
          {
            id: "links",
            type: "route",
            url: "/links/",
            meta: "BUOY CALLSIGNS · " + (data.linksCount || 0),
            title: "邻近科考浮标 · 友链",
            x: rightX,
            y: pad + plaqueH + 14,
            w: sideW,
            h: buoyH
          },
          {
            id: "guestbook",
            type: "route",
            url: "/guestbook/",
            meta: "OBSERVATION DECK LOG",
            title: "观测甲板 · 留言板",
            x: rightX,
            y: pad + plaqueH + buoyH + 28,
            w: sideW,
            h: deckH
          }
        ],
        knobs: [
          {
            id: "gain",
            x: scopeCx - scopeR + 18,
            y: scopeCy + scopeR - 18,
            r: 23,
            label: "GAIN"
          },
          {
            id: "range",
            x: scopeCx + scopeR - 18,
            y: scopeCy + scopeR - 18,
            r: 23,
            label: "RNG"
          }
        ]
      };
    }

    // Update contact screen positions
    contacts.forEach((c) => {
      c.x = layout.scope.cx + Math.cos(c.angle) * (c.r * layout.scope.r);
      c.y = layout.scope.cy + Math.sin(c.angle) * (c.r * layout.scope.r);
    });
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    computeLayout();
  }

  // Drawing helpers
  function roundRectPath(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawScrew(x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, "#9ab0be");
    g.addColorStop(0.6, "#3c4d5b");
    g.addColorStop(1, "#0d1620");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(8,14,22,0.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.52, y - r * 0.18);
    ctx.lineTo(x + r * 0.52, y + r * 0.18);
    ctx.stroke();
  }

  function drawPanelBase(x, y, w, h, isHovered) {
    roundRectPath(x, y, w, h, 8);
    const pg = ctx.createLinearGradient(x, y, x, y + h);
    pg.addColorStop(0, isHovered ? "#0d2438" : "#091928");
    pg.addColorStop(1, "#040d17");
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.lineWidth = isHovered ? 1.5 : 1;
    ctx.strokeStyle = isHovered ? "rgba(56,242,230,0.68)" : "rgba(56,242,230,0.16)";
    ctx.stroke();
    // Top specular edge
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 1);
    ctx.lineTo(x + w - 10, y + 1);
    ctx.strokeStyle = "rgba(180,225,235,0.14)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawBrassKnob(k, angle, isHovered) {
    const { x, y, r, label } = k;
    ctx.save();
    // Shadow
    ctx.beginPath();
    ctx.arc(x, y + 4, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.58)";
    ctx.fill();

    // Knurled rim ticks
    const teeth = 24;
    for (let i = 0; i < teeth; i++) {
      const a = angle + (i / teeth) * Math.PI * 2;
      const x1 = x + Math.cos(a) * (r - 2);
      const y1 = y + Math.sin(a) * (r - 2);
      const x2 = x + Math.cos(a) * (r + 2.5);
      const y2 = y + Math.sin(a) * (r + 2.5);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = i % 2 === 0 ? "#e6bd73" : "#704d19";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Main brass face
    const bg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
    bg.addColorStop(0, isHovered ? "#f7da9a" : "#e9c176");
    bg.addColorStop(0.55, "#9c6d28");
    bg.addColorStop(1, "#3b270b");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x, y, r - 2, 0, Math.PI * 2);
    ctx.fill();

    // Indicator notch
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4);
    ctx.lineTo(x + Math.cos(angle) * (r - 5), y + Math.sin(angle) * (r - 5));
    ctx.strokeStyle = "#120c04";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Label below
    ctx.font = '10px "Noto Sans Mono CJK SC", monospace';
    ctx.fillStyle = isHovered ? "#38f2e6" : "rgba(217,164,82,0.8)";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y + r + 14);
    ctx.restore();
  }

  function drawTapeReels(obj, isHovered) {
    drawPanelBase(obj.x, obj.y, obj.w, obj.h, isHovered);
    const { x, y, w, h } = obj;
    drawScrew(x + 9, y + 9, 3);
    drawScrew(x + w - 9, y + 9, 3);

    const rr = Math.min(w * 0.2, h * 0.3, 40);
    const cy = y + h * 0.52;
    const lx = x + w * 0.3;
    const rx = x + w * 0.7;

    // Connecting magnetic tape path
    ctx.beginPath();
    ctx.moveTo(lx, cy + rr * 0.78);
    ctx.lineTo(x + w * 0.5, y + h * 0.84);
    ctx.lineTo(rx, cy + rr * 0.78);
    ctx.strokeStyle = "rgba(180,145,88,0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    [lx, rx].forEach((cx, idx) => {
      // Wound tape
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.fillStyle = "#161d24";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(217,164,82,0.45)";
      ctx.stroke();

      // Inner brushed flange
      ctx.beginPath();
      ctx.arc(cx, cy, rr * 0.72, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(158,176,190,0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Rotating spokes
      const a0 = reelAngle * (idx === 0 ? 1 : 0.86);
      for (let i = 0; i < 3; i++) {
        const a = a0 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rr * 0.28, cy + Math.sin(a) * rr * 0.28);
        ctx.lineTo(cx + Math.cos(a) * rr * 0.68, cy + Math.sin(a) * rr * 0.68);
        ctx.strokeStyle = isHovered ? "#38f2e6" : "#9eb0be";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Hub
      ctx.beginPath();
      ctx.arc(cx, cy, rr * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#d9a452";
      ctx.fill();
    });

    // Subtle diegetic dial mark (no menu text)
    ctx.font = '10px "Noto Sans Mono CJK SC", monospace';
    ctx.fillStyle = isHovered ? "#38f2e6" : "rgba(142,183,190,0.68)";
    ctx.textAlign = "center";
    ctx.fillText("TAPE · 2024—2026", x + w / 2, y + 18);
  }

  function drawDepthZones(obj, isHovered) {
    drawPanelBase(obj.x, obj.y, obj.w, obj.h, isHovered);
    const { x, y, w, h } = obj;
    const zones = [
      { label: "表层", depth: "0–200m", col: "rgba(56,242,230,0.34)" },
      { label: "中层", depth: "200–1000m", col: "rgba(28,197,187,0.28)" },
      { label: "深渊", depth: "1000–4000m", col: "rgba(14,120,130,0.28)" },
      { label: "海沟", depth: "4000m+", col: "rgba(10,60,82,0.36)" }
    ];
    const top = y + 14;
    const bh = (h - 24) / 4;
    zones.forEach((z, i) => {
      const zy = top + i * bh;
      ctx.fillStyle = z.col;
      roundRectPath(x + 12, zy + 2, w - 24, Math.max(12, bh - 6), 3);
      ctx.fill();
      if (isHovered) {
        ctx.strokeStyle = "rgba(56,242,230,0.5)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.font = `${h < 80 ? 10 : 11}px "Noto Sans CJK SC", sans-serif`;
      ctx.fillStyle = "#d8efee";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(z.label, x + 20, zy + bh / 2 - 1);
      if (w > 130) {
        ctx.font = '10px "Noto Sans Mono CJK SC", monospace';
        ctx.fillStyle = "rgba(216,239,238,0.68)";
        ctx.textAlign = "right";
        ctx.fillText(z.depth, x + w - 20, zy + bh / 2 - 1);
      }
    });
    ctx.textBaseline = "alphabetic";
  }

  function drawMemoSlips(obj, isHovered) {
    drawPanelBase(obj.x, obj.y, obj.w, obj.h, isHovered);
    const { x, y, w, h } = obj;
    // Two slightly angled clipped thermal slips
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.56);
    ctx.rotate(-0.045);
    const sw = Math.min(w * 0.78, 178);
    const sh = Math.min(h * 0.62, 110);
    ctx.fillStyle = isHovered ? "#dfeff0" : "#c7dbdd";
    roundRectPath(-sw / 2 + 5, -sh / 2 + 4, sw, sh, 2);
    ctx.fill();

    ctx.rotate(0.08);
    ctx.fillStyle = isHovered ? "#edf8f8" : "#d9ecec";
    roundRectPath(-sw / 2, -sh / 2, sw, sh, 2);
    ctx.fill();

    // Faint waveform / ink lines on thermal slip
    ctx.strokeStyle = "rgba(12,56,72,0.34)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const ly = -sh * 0.18 + i * (sh * 0.18);
      ctx.beginPath();
      ctx.moveTo(-sw * 0.36, ly);
      ctx.lineTo(sw * (i === 3 ? 0.1 : 0.34), ly);
      ctx.stroke();
    }
    // Titanium clip
    ctx.fillStyle = "#5b6e7d";
    roundRectPath(-18, -sh / 2 - 6, 36, 12, 3);
    ctx.fill();
    ctx.strokeStyle = "#9eb0be";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawHullPlaque(obj, isHovered) {
    const { x, y, w, h } = obj;
    roundRectPath(x, y, w, h, 8);
    const tg = ctx.createLinearGradient(x, y, x + w, y + h);
    tg.addColorStop(0, isHovered ? "#6d808f" : "#566877");
    tg.addColorStop(0.5, isHovered ? "#879ba9" : "#6c7e8d");
    tg.addColorStop(1, "#384754");
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = isHovered ? "#38f2e6" : "rgba(216,232,240,0.4)";
    ctx.lineWidth = isHovered ? 1.6 : 1;
    ctx.stroke();

    // Corner rivets
    drawScrew(x + 11, y + 11, 3.6);
    drawScrew(x + w - 11, y + 11, 3.6);
    drawScrew(x + 11, y + h - 11, 3.6);
    drawScrew(x + w - 11, y + h - 11, 3.6);

    ctx.textAlign = "center";
    ctx.fillStyle = "#08141e";
    ctx.font = `600 ${w < 130 ? 9.5 : 13}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillText(data.vessel || "R/V PELAGOS", x + w / 2, y + h * 0.44);
    ctx.font = `${w < 130 ? 9 : 10.5}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = "rgba(8,20,30,0.78)";
    ctx.fillText(data.coords || "33°42'N 118°24'W", x + w / 2, y + h * 0.65);
  }

  function drawBuoyPanel(obj, isHovered) {
    drawPanelBase(obj.x, obj.y, obj.w, obj.h, isHovered);
    const { x, y, w, h } = obj;
    const beacons = [
      { cx: 0.28, cy: 0.34, code: "B-01", col: "#38f2e6" },
      { cx: 0.72, cy: 0.42, code: "B-04", col: "#d9a452" },
      { cx: 0.46, cy: 0.72, code: "B-09", col: "#38f2e6" }
    ];
    // Mini connecting triangulation lines
    ctx.strokeStyle = "rgba(56,242,230,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w * beacons[0].cx, y + h * beacons[0].cy);
    ctx.lineTo(x + w * beacons[1].cx, y + h * beacons[1].cy);
    ctx.lineTo(x + w * beacons[2].cx, y + h * beacons[2].cy);
    ctx.closePath();
    ctx.stroke();

    const t = performance.now() * 0.0024;
    beacons.forEach((b, i) => {
      const bx = x + w * b.cx;
      const by = y + h * b.cy;
      const p = (t + i * 1.1) % (Math.PI * 2);
      const pr = 6 + (Math.sin(p) * 0.5 + 0.5) * 10;
      ctx.beginPath();
      ctx.arc(bx, by, pr, 0, Math.PI * 2);
      ctx.strokeStyle = i === 1 ? "rgba(217,164,82,0.38)" : "rgba(56,242,230,0.38)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fillStyle = b.col;
      ctx.fill();

      ctx.font = '10px "Noto Sans Mono CJK SC", monospace';
      ctx.fillStyle = "rgba(216,239,238,0.72)";
      ctx.textAlign = "center";
      ctx.fillText(b.code, bx, by + 18);
    });
  }

  function drawDeckLog(obj, isHovered) {
    drawPanelBase(obj.x, obj.y, obj.w, obj.h, isHovered);
    const { x, y, w, h } = obj;
    const bw = Math.min(w * 0.78, 174);
    const bh = Math.min(h * 0.66, 108);
    const bx = x + (w - bw) / 2;
    const by = y + (h - bh) / 2;

    // Open stitched waterproof book
    roundRectPath(bx, by, bw, bh, 4);
    ctx.fillStyle = isHovered ? "#123447" : "#0d2838";
    ctx.fill();
    ctx.strokeStyle = isHovered ? "#38f2e6" : "rgba(217,164,82,0.55)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Spine
    ctx.beginPath();
    ctx.moveTo(x + w / 2, by + 3);
    ctx.lineTo(x + w / 2, by + bh - 3);
    ctx.strokeStyle = "rgba(217,164,82,0.45)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Faint acoustic ink wave inside pages
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const lx = bx + 10 + (i / 20) * (bw - 20);
      const ly = by + bh * 0.52 + Math.sin(i * 0.7 + reelAngle) * 7;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.strokeStyle = "rgba(56,242,230,0.68)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  function drawEchogramStrip() {
    const { x, y, w, h } = layout.echoRect;
    roundRectPath(x, y, w, h, 6);
    ctx.fillStyle = "#040f19";
    ctx.fill();
    ctx.strokeStyle = "rgba(56,242,230,0.18)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    roundRectPath(x + 2, y + 2, w - 4, h - 4, 5);
    ctx.clip();

    // Fine chart horizontal grid
    ctx.strokeStyle = "rgba(56,242,230,0.08)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const gy = y + (i / 4) * h;
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }

    // Seabed bathymetry wave trace
    ctx.beginPath();
    const len = echoPts.length;
    const shift = Math.floor(echoOffset) % len;
    for (let i = 0; i < len; i++) {
      const val = echoPts[(i + shift) % len];
      const px = x + (i / (len - 1)) * w;
      const py = y + 10 + val * (h - 20);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = "rgba(56,242,230,0.52)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Soft fill below trace
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    const eg = ctx.createLinearGradient(0, y, 0, y + h);
    eg.addColorStop(0, "rgba(56,242,230,0.14)");
    eg.addColorStop(1, "rgba(4,15,25,0)");
    ctx.fillStyle = eg;
    ctx.fill();

    // Secondary amber hydrophone whisper trace
    ctx.beginPath();
    for (let i = 0; i < len; i++) {
      const val = 0.5 + 0.14 * Math.cos((i + shift * 1.4) * 0.22);
      const px = x + (i / (len - 1)) * w;
      const py = y + 8 + val * (h - 16);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = "rgba(217,164,82,0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function angleDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d < 0) d += Math.PI * 2;
    return d;
  }

  function drawSonarScope(now) {
    const { cx, cy, r } = layout.scope;

    // Outer recessed titanium bezel ring
    const bezelR = r + (isPortrait ? 14 : 22);
    const outerGrad = ctx.createRadialGradient(cx, cy - bezelR * 0.2, r * 0.9, cx, cy, bezelR + 12);
    outerGrad.addColorStop(0, "#0e2235");
    outerGrad.addColorStop(0.65, "#193042");
    outerGrad.addColorStop(1, "#02070d");
    ctx.beginPath();
    ctx.arc(cx, cy, bezelR, 0, Math.PI * 2);
    ctx.fillStyle = outerGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(158,176,190,0.28)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner recessed CRT shadow rim
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = "#01060b";
    ctx.fill();

    // Clip to glass CRT scope
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Deep CRT radial background
    const bg = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
    bg.addColorStop(0, "#062030");
    bg.addColorStop(0.62, "#03121e");
    bg.addColorStop(1, "#010810");
    ctx.fillStyle = bg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Subtle seabed bathymetry contours (energized as beam passes)
    bathymetryContours.forEach((loop) => {
      const lag = angleDiff(sweepAngle, loop.angle);
      const echo = Math.max(0, 1 - lag / (Math.PI * 1.15)) * gainLevel;
      ctx.beginPath();
      loop.pts.forEach((pt, idx) => {
        const px = cx + pt.x * r;
        const py = cy + pt.y * r;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.strokeStyle = `rgba(56, 242, 230, ${(0.085 + echo * 0.22 + loop.level * 0.025).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Range/depth concentric rings
    const rings = [0.25, 0.5, 0.75, 1.0];
    const activeMax = rangePresets[rangeScaleIdx] || maxDepth;
    rings.forEach((frac, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 3 ? "rgba(56,242,230,0.42)" : "rgba(56,242,230,0.16)";
      ctx.lineWidth = idx === 3 ? 1.4 : 1;
      ctx.stroke();
      if (idx < 3) {
        ctx.font = '10px "Noto Sans Mono CJK SC", monospace';
        ctx.fillStyle = "rgba(56,242,230,0.48)";
        ctx.textAlign = "left";
        ctx.fillText(Math.round(activeMax * frac) + "m", cx + 6, cy - r * frac + 12);
      }
    });

    // Cardinal crosshairs
    ctx.strokeStyle = "rgba(56,242,230,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // Sweeping phosphor-cyan persistence wedge
    const slices = 38;
    const sweepArc = 1.05;
    for (let i = 0; i < slices; i++) {
      const t = i / slices;
      const a0 = sweepAngle - (1 - t) * sweepArc;
      const a1 = sweepAngle - (1 - t - 1 / slices) * sweepArc;
      const alpha = Math.pow(t, 2.3) * 0.28 * gainLevel;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = `rgba(56,242,230,${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Leading bright phosphor scanline
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepAngle) * r, cy + Math.sin(sweepAngle) * r);
    ctx.strokeStyle = "rgba(130,255,248,0.92)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "rgba(56,242,230,0.85)";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Persistent luminous sonar contact blips (= posts)
    contacts.forEach((c) => {
      const lag = angleDiff(sweepAngle, c.angle);
      const persist = Math.max(0.24, Math.exp(-lag * 0.55) * 0.95) * gainLevel;
      const isHov = hoveredTarget && hoveredTarget.id === c.id;
      const pulseR = 6 + (Math.sin(now * 0.003 + c.pulse) * 0.5 + 0.5) * 6;

      // Fade echo halo
      const hg = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, 18);
      hg.addColorStop(0, `rgba(56,242,230,${(persist * 0.65).toFixed(3)})`);
      hg.addColorStop(1, "rgba(56,242,230,0)");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 18, 0, Math.PI * 2);
      ctx.fill();

      // Expanding echo ring when freshly pinged or hovered
      if (lag < 0.7 || isHov) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, isHov ? 16 : pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = isHov ? "#f2ca7d" : `rgba(56,242,230,${(persist * 0.72).toFixed(3)})`;
        ctx.lineWidth = isHov ? 1.5 : 1;
        ctx.stroke();
      }

      // Solid blip core
      ctx.beginPath();
      ctx.arc(c.x, c.y, isHov ? 5.2 : 4, 0, Math.PI * 2);
      ctx.fillStyle = isHov ? "#f2ca7d" : `rgba(195,255,252,${Math.min(1, persist + 0.25).toFixed(3)})`;
      ctx.fill();

      // Locked crosshair reticle on hover/tap
      if (isHov) {
        ctx.strokeStyle = "#f2ca7d";
        ctx.lineWidth = 1.2;
        const cr = 18;
        ctx.beginPath();
        ctx.moveTo(c.x - cr, c.y);
        ctx.lineTo(c.x - 9, c.y);
        ctx.moveTo(c.x + 9, c.y);
        ctx.lineTo(c.x + cr, c.y);
        ctx.moveTo(c.x, c.y - cr);
        ctx.lineTo(c.x, c.y - 9);
        ctx.moveTo(c.x, c.y + 9);
        ctx.lineTo(c.x, c.y + cr);
        ctx.stroke();
      }
    });

    // Subtle convex glass reflection arc
    ctx.beginPath();
    ctx.arc(cx - r * 0.14, cy - r * 0.16, r * 0.92, Math.PI * 1.12, Math.PI * 1.58);
    ctx.strokeStyle = "rgba(210,248,250,0.08)";
    ctx.lineWidth = r * 0.08;
    ctx.stroke();

    ctx.restore();

    // Polar degree ticks outside glass bezel
    for (let deg = 0; deg < 360; deg += 5) {
      const a = (deg - 90) * (Math.PI / 180);
      const major = deg % 30 === 0;
      const r1 = r + 3;
      const r2 = r + (major ? 11 : 6);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.strokeStyle = major ? "rgba(56,242,230,0.68)" : "rgba(56,242,230,0.25)";
      ctx.lineWidth = major ? 1.4 : 0.9;
      ctx.stroke();

      if (major && !isPortrait) {
        const tr = r + 29;
        ctx.font = '10px "Noto Sans Mono CJK SC", monospace';
        ctx.fillStyle = deg % 90 === 0 ? "#38f2e6" : "rgba(142,183,190,0.64)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(deg).padStart(3, "0") + "°", cx + Math.cos(a) * tr, cy + Math.sin(a) * tr);
      }
    }
    ctx.textBaseline = "alphabetic";
  }

  function renderFrame(now) {
    // 1. Background brushed anodized navy chassis
    if (metalCanvas) {
      const pat = ctx.createPattern(metalCanvas, "repeat");
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#030b14";
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle ambient overhead light vignette
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vg.addColorStop(0, "rgba(22, 68, 96, 0.24)");
    vg.addColorStop(1, "rgba(1, 5, 10, 0.65)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // Outer recessed mounting screws
    drawScrew(10, 10, 3.5);
    drawScrew(W - 10, 10, 3.5);
    drawScrew(10, H - 10, 3.5);

    // 2. Render center CRT sonar scope
    drawSonarScope(now);

    // 3. Render tactile peripheral objects
    layout.objects.forEach((obj) => {
      const isHov = hoveredTarget && hoveredTarget.id === obj.id;
      if (obj.id === "archives") drawTapeReels(obj, isHov);
      else if (obj.id === "tags") drawDepthZones(obj, isHov);
      else if (obj.id === "memos") drawMemoSlips(obj, isHov);
      else if (obj.id === "about") drawHullPlaque(obj, isHov);
      else if (obj.id === "links") drawBuoyPanel(obj, isHov);
      else if (obj.id === "guestbook") drawDeckLog(obj, isHov);
    });

    // 4. Render knurled brass hydrophone knobs
    layout.knobs.forEach((k) => {
      const isHov = hoveredTarget && hoveredTarget.id === k.id;
      drawBrassKnob(k, k.id === "gain" ? knobGainAngle : knobRangeAngle, isHov);
    });

    // 5. Render drifting echogram paper strip
    drawEchogramStrip();
  }

  let lastTime = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    sweepAngle = (sweepAngle + dt * sweepSpeed) % (Math.PI * 2);
    reelAngle += dt * 0.42;
    echoOffset += dt * 16;
    renderFrame(now);
    requestAnimationFrame(tick);
  }

  // Hit-testing
  function hitTest(mx, my) {
    // 1. Contact blips on CRT scope (generous 22px touch target)
    let bestBlip = null;
    let bestDist = isPortrait ? 26 : 22;
    contacts.forEach((c) => {
      const d = Math.hypot(mx - c.x, my - c.y);
      if (d < bestDist) {
        bestDist = d;
        bestBlip = c;
      }
    });
    if (bestBlip) return bestBlip;

    // 2. Knurled brass knobs
    for (let i = 0; i < layout.knobs.length; i++) {
      const k = layout.knobs[i];
      if (Math.hypot(mx - k.x, my - k.y) <= k.r + 8) {
        return {
          id: k.id,
          type: "knob",
          x: k.x,
          y: k.y - k.r,
          meta: k.id === "gain" ? "HYDROPHONE GAIN" : "RANGE SCALE",
          title:
            k.id === "gain"
              ? "点击切换扫频增益 / 速率"
              : "点击切换量程 " + rangePresets[rangeScaleIdx] + "m"
        };
      }
    }

    // 3. Peripheral tactile console objects
    for (let i = 0; i < layout.objects.length; i++) {
      const o = layout.objects[i];
      if (mx >= o.x && mx <= o.x + o.w && my >= o.y && my <= o.y + o.h) {
        return {
          id: o.id,
          type: "route",
          url: o.url,
          x: o.x + o.w / 2,
          y: o.y + 8,
          meta: o.meta,
          title: o.title
        };
      }
    }
    return null;
  }

  function updatePill(target) {
    if (!pill || !pillMeta || !pillTitle) return;
    if (!target) {
      pill.classList.remove("is-visible");
      return;
    }
    if (target.type === "post") {
      pillMeta.textContent =
        "BRG " + String(target.bearingDeg).padStart(3, "0") + "° · " + target.depthM + "m";
      pillTitle.textContent = target.title;
    } else {
      pillMeta.textContent = target.meta || "";
      pillTitle.textContent = target.title || "";
    }
    const px = Math.max(150, Math.min(W - 150, target.x));
    const py = Math.max(66, Math.min(H - 24, target.y));
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  function activateTarget(target) {
    if (!target) return;
    if (target.type === "knob") {
      if (target.id === "gain") {
        speedIdx = (speedIdx + 1) % speedPresets.length;
        sweepSpeed = speedMap[speedPresets[speedIdx]];
        gainLevel = speedIdx === 0 ? 0.68 : speedIdx === 1 ? 0.84 : 1.0;
        knobGainAngle += 0.85;
      } else {
        rangeScaleIdx = (rangeScaleIdx + 1) % rangePresets.length;
        knobRangeAngle += 0.85;
        target.title = "量程已切换至 " + rangePresets[rangeScaleIdx] + "m";
      }
      updatePill(target);
      return;
    }
    if (target.url) {
      window.location.href = target.url;
    }
  }

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.inside = true;
    const t = hitTest(pointer.x, pointer.y);
    hoveredTarget = t;
    canvas.style.cursor = t ? "pointer" : "crosshair";
    updatePill(t);
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
    hoveredTarget = null;
    updatePill(null);
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const t = hitTest(x, y);
    if (!t) {
      lockedTouchId = null;
      hoveredTarget = null;
      updatePill(null);
      return;
    }
    // On mobile touch for post blips, first tap locks reticle & shows title, second tap opens
    if (isPortrait && t.type === "post" && lockedTouchId !== t.id) {
      lockedTouchId = t.id;
      hoveredTarget = t;
      updatePill(t);
      return;
    }
    activateTarget(t);
  });

  window.addEventListener("resize", resize);
  buildMetalTexture();
  resize();
  requestAnimationFrame(tick);
})();
