/* =====================================================================
 * cupping-table.js — Procedural Canvas 2D Overhead Oak Cupping Table
 * Renders warm oiled white-oak planks, morning sunbeams, porcelain cupping
 * bowls with crema/amber liquid shading, ripples & steam, brushed silver
 * cupping spoons, roasted coffee beans, kraft origin cards, flavor-wheel
 * radar ring, vintage roast tins, tally slips, roastery stickers, brass
 * nameplate, and open leather SCA scorecard.
 * Zero external CDN. Responsive desktop + portrait mobile (390x844).
 * ===================================================================== */
(function () {
  "use strict";

  const canvas = document.getElementById("cupping-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const dataNode = document.getElementById("cupping-table-data");
  let siteData = {
    posts: [],
    archiveCount: 0,
    memoCount: 0,
    roasteryName: "知予札记",
    ambientSteam: true,
    sunbeamIntensity: "warm"
  };

  if (dataNode) {
    try {
      const parsed = JSON.parse(dataNode.textContent || "{}");
      siteData = Object.assign(siteData, parsed);
    } catch (e) {
      // Fallback safely to defaults
    }
  }

  const FALLBACK_POSTS = [
    { title: "耶加雪菲 · 科契尔", link: (document.documentElement.dataset.postList || "/post/"), date: "2026-12-20", tag: "水洗 · 花香", tone: "amber" },
    { title: "巴拿马 · 波奎特", link: (document.documentElement.dataset.postList || "/post/"), date: "2026-12-14", tag: "日晒 · 蜜桃", tone: "crema" },
    { title: "哥伦比亚 · 慧兰", link: (document.documentElement.dataset.postList || "/post/"), date: "2026-12-08", tag: "蜜处理 · 焦糖", tone: "dark" },
    { title: "肯尼亚 · 涅里", link: (document.documentElement.dataset.postList || "/post/"), date: "2026-11-29", tag: "K72 · 黑加仑", tone: "amber" },
    { title: "危地马拉 · 安提瓜", link: (document.documentElement.dataset.postList || "/post/"), date: "2026-11-18", tag: "水洗 · 可可", tone: "dark" }
  ];

  const posts = (Array.isArray(siteData.posts) && siteData.posts.length > 0)
    ? siteData.posts.slice(0, 5)
    : FALLBACK_POSTS;

  const isPortrait = () => W < 768 || H > W * 1.05;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let woodCache = null;
  let beans = [];
  let steamParticles = [];
  let hitTargets = [];
  let hoveredId = null;
  let hoverAlpha = {};
  let pointer = { x: -999, y: -999 };
  let rippleBoost = {};
  let startTime = performance.now();
  let reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function buildWoodCache() {
    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.floor(W * DPR));
    off.height = Math.max(1, Math.floor(H * DPR));
    const c = off.getContext("2d");
    c.scale(DPR, DPR);

    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const rand = seededRandom(9012);

    // Base plank layout (horizontal oiled white-oak boards)
    const plankCount = isPortrait() ? 8 : 6;
    const plankH = H / plankCount;

    for (let i = 0; i < plankCount; i++) {
      const y = i * plankH;
      const shadeShift = (rand() - 0.5) * 16;

      let r0, g0, b0;
      if (dark) {
        r0 = 66 + shadeShift;
        g0 = 46 + shadeShift * 0.72;
        b0 = 31 + shadeShift * 0.52;
      } else {
        r0 = 178 + shadeShift;
        g0 = 132 + shadeShift * 0.78;
        b0 = 88 + shadeShift * 0.56;
      }

      const plankGrad = c.createLinearGradient(0, y, 0, y + plankH);
      plankGrad.addColorStop(0, `rgb(${r0 - 10}, ${g0 - 9}, ${b0 - 7})`);
      plankGrad.addColorStop(0.2, `rgb(${r0 + 8}, ${g0 + 6}, ${b0 + 4})`);
      plankGrad.addColorStop(0.55, `rgb(${r0}, ${g0}, ${b0})`);
      plankGrad.addColorStop(0.92, `rgb(${r0 - 12}, ${g0 - 10}, ${b0 - 8})`);
      plankGrad.addColorStop(1, `rgb(${r0 - 24}, ${g0 - 20}, ${b0 - 16})`);
      c.fillStyle = plankGrad;
      c.fillRect(0, y, W, plankH + 1);

      // Subtle oiled oak grain fibers
      const grainLines = Math.floor(plankH / 2.2);
      for (let g = 0; g < grainLines; g++) {
        const gy = y + (g / grainLines) * plankH;
        const amp = 1.2 + rand() * 3.8;
        const freq = 0.004 + rand() * 0.008;
        const phase = rand() * Math.PI * 2;
        const isDarkFiber = rand() > 0.35;
        c.beginPath();
        c.strokeStyle = isDarkFiber
          ? (dark ? `rgba(22, 13, 7, ${0.09 + rand() * 0.14})` : `rgba(88, 55, 28, ${0.07 + rand() * 0.12})`)
          : (dark ? `rgba(120, 86, 56, ${0.05 + rand() * 0.08})` : `rgba(235, 199, 152, ${0.06 + rand() * 0.10})`);
        c.lineWidth = 0.7 + rand() * 1.3;
        for (let x = 0; x <= W; x += 24) {
          const offset = Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.43 + i) * 1.4;
          if (x === 0) c.moveTo(x, gy + offset);
          else c.lineTo(x, gy + offset);
        }
        c.stroke();
      }

      // Occasional oak knot ring
      if (rand() > 0.45) {
        const kx = (0.12 + rand() * 0.76) * W;
        const ky = y + (0.28 + rand() * 0.44) * plankH;
        const krx = 18 + rand() * 26;
        const kry = 6 + rand() * 8;
        for (let ring = 1; ring <= 4; ring++) {
          c.beginPath();
          c.ellipse(kx, ky, krx * (ring / 4), kry * (ring / 4), (rand() - 0.5) * 0.08, 0, Math.PI * 2);
          c.strokeStyle = dark ? `rgba(18, 10, 5, ${0.22 - ring * 0.03})` : `rgba(92, 58, 30, ${0.18 - ring * 0.03})`;
          c.lineWidth = 1.1;
          c.stroke();
        }
      }

      // Plank bevel seam
      c.fillStyle = dark ? "rgba(10, 6, 3, 0.58)" : "rgba(56, 34, 16, 0.34)";
      c.fillRect(0, y + plankH - 1.5, W, 1.5);
      c.fillStyle = dark ? "rgba(150, 108, 68, 0.08)" : "rgba(255, 232, 198, 0.24)";
      c.fillRect(0, y + plankH, W, 1);

      // Subtle vertical plank butt joint
      const jointX = (0.2 + rand() * 0.65) * W;
      c.fillStyle = dark ? "rgba(10, 6, 3, 0.35)" : "rgba(62, 38, 18, 0.22)";
      c.fillRect(jointX, y, 1.5, plankH);
    }

    // Soft satin oil sheen across the table center
    const sheen = c.createRadialGradient(W * 0.42, H * 0.34, W * 0.04, W * 0.46, H * 0.45, Math.max(W, H) * 0.72);
    if (dark) {
      sheen.addColorStop(0, "rgba(195, 134, 72, 0.14)");
      sheen.addColorStop(0.55, "rgba(0, 0, 0, 0.08)");
      sheen.addColorStop(1, "rgba(0, 0, 0, 0.52)");
    } else {
      sheen.addColorStop(0, "rgba(255, 238, 206, 0.26)");
      sheen.addColorStop(0.55, "rgba(140, 92, 48, 0.02)");
      sheen.addColorStop(1, "rgba(48, 28, 14, 0.28)");
    }
    c.fillStyle = sheen;
    c.fillRect(0, 0, W, H);

    // Subtle café morning sunbeam shafts from upper-left
    const intensity = siteData.sunbeamIntensity || "warm";
    const beamOpacity = dark ? 0.07 : (intensity === "bright" ? 0.22 : (intensity === "dusk" ? 0.11 : 0.16));
    c.save();
    c.translate(W * 0.08, -H * 0.1);
    c.rotate(0.46);
    for (let s = 0; s < 3; s++) {
      const sx = s * (W * 0.22) - W * 0.05;
      const bw = W * (0.14 + s * 0.025);
      const beam = c.createLinearGradient(sx, 0, sx + bw, 0);
      beam.addColorStop(0, "rgba(255, 240, 205, 0)");
      beam.addColorStop(0.35, `rgba(255, 236, 192, ${beamOpacity})`);
      beam.addColorStop(0.65, `rgba(255, 232, 180, ${beamOpacity * 0.8})`);
      beam.addColorStop(1, "rgba(255, 240, 205, 0)");
      c.fillStyle = beam;
      c.fillRect(sx, 0, bw, Math.max(W, H) * 1.8);
    }
    c.restore();

    woodCache = off;
  }

  function initProps() {
    const rand = seededRandom(4209);
    beans = [];
    const beanCount = isPortrait() ? 14 : 26;
    for (let i = 0; i < beanCount; i++) {
      beans.push({
        rx: 0.06 + rand() * 0.88,
        ry: 0.08 + rand() * 0.84,
        angle: rand() * Math.PI * 2,
        scale: 0.8 + rand() * 0.55,
        roast: rand()
      });
    }
    steamParticles = [];
    for (let i = 0; i < 18; i++) {
      steamParticles.push({
        bowlIdx: i % Math.max(1, posts.length),
        phase: rand(),
        speed: 0.12 + rand() * 0.08,
        drift: (rand() - 0.5) * 18
      });
    }
  }

  function getLayout() {
    const mobile = isPortrait();
    const minDim = Math.min(W, H);

    if (mobile) {
      // Portrait 390x844 balanced cupping layout (every item visible, >=44px hit target)
      const bowlR = Math.max(36, Math.min(48, W * 0.118));
      const wheelR = Math.max(66, Math.min(82, W * 0.205));
      const wheelX = W * 0.5;
      const wheelY = H * 0.53;

      const bowlCoords = [
        { x: W * 0.27, y: H * 0.17 },
        { x: W * 0.71, y: H * 0.17 },
        { x: W * 0.27, y: H * 0.33 },
        { x: W * 0.71, y: H * 0.33 }
      ];

      return {
        mobile: true,
        bowlR,
        wheel: { x: wheelX, y: wheelY, r: wheelR },
        bowls: posts.slice(0, 4).map((p, idx) => ({
          post: p,
          x: bowlCoords[idx].x,
          y: bowlCoords[idx].y,
          r: bowlR,
          cardAngle: idx % 2 === 0 ? -0.14 : 0.14
        })),
        tins: { x: W * 0.80, y: H * 0.67, r: 30 },
        memos: { x: W * 0.22, y: H * 0.68, w: 94, h: 60, angle: -0.09 },
        stickers: { x: W * 0.17, y: H * 0.08, w: 96, h: 40, angle: -0.06 },
        brass: { x: W * 0.29, y: H * 0.83, w: 146, h: 44 },
        scorecard: { x: W * 0.70, y: H * 0.83, w: 138, h: 72, angle: 0.05 }
      };
    }

    // Desktop overhead landscape cupping table layout
    const bowlR = Math.max(46, Math.min(68, minDim * 0.082));
    const wheelR = Math.max(92, Math.min(132, minDim * 0.165));
    const wheelX = W * 0.50;
    const wheelY = H * 0.54;

    // Gentle arc of cupping bowls framing the flavor wheel
    const arcSpecs = [
      { x: W * 0.21, y: H * 0.27, cardAngle: -0.16 },
      { x: W * 0.38, y: H * 0.20, cardAngle: -0.06 },
      { x: W * 0.58, y: H * 0.21, cardAngle: 0.08 },
      { x: W * 0.74, y: H * 0.31, cardAngle: 0.15 },
      { x: W * 0.24, y: H * 0.62, cardAngle: -0.12 }
    ];

    return {
      mobile: false,
      bowlR,
      wheel: { x: wheelX, y: wheelY, r: wheelR },
      bowls: posts.slice(0, 5).map((p, idx) => ({
        post: p,
        x: arcSpecs[idx].x,
        y: arcSpecs[idx].y,
        r: bowlR,
        cardAngle: arcSpecs[idx].cardAngle
      })),
      tins: { x: W * 0.87, y: H * 0.17, r: Math.max(34, minDim * 0.052) },
      memos: { x: W * 0.79, y: H * 0.58, w: Math.min(156, W * 0.125), h: 86, angle: -0.07 },
      stickers: { x: W * 0.085, y: H * 0.45, w: 120, h: 120, angle: -0.09 },
      brass: { x: W * 0.17, y: H * 0.84, w: Math.min(200, W * 0.165), h: 50 },
      scorecard: { x: W * 0.75, y: H * 0.80, w: Math.min(238, W * 0.20), h: 118, angle: 0.045 }
    };
  }

  function registerHit(id, type, href, label, sub, testFn) {
    hitTargets.push({ id, type, href, label, sub, testFn });
  }

  function drawCoffeeBean(x, y, angle, scale, roast) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = "rgba(22, 12, 5, 0.34)";
    ctx.beginPath();
    ctx.ellipse(2, 3, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bean body
    const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 8);
    if (roast > 0.55) {
      g.addColorStop(0, "#6b4328");
      g.addColorStop(0.65, "#3d2212");
      g.addColorStop(1, "#221208");
    } else {
      g.addColorStop(0, "#855534");
      g.addColorStop(0.65, "#54311b");
      g.addColorStop(1, "#2f190c");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.2, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Center S-cleft
    ctx.strokeStyle = "rgba(18, 9, 4, 0.78)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-6, 0.2);
    ctx.bezierCurveTo(-2, -1.6, 2, 1.6, 6, -0.2);
    ctx.stroke();

    // Subtle oil sheen
    ctx.fillStyle = "rgba(255, 224, 182, 0.16)";
    ctx.beginPath();
    ctx.ellipse(-2.2, -1.8, 2.5, 1.1, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFlavorWheel(wheel, time) {
    const { x, y, r } = wheel;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    const segments = [
      { id: "seg-floral", label: "花香", en: "FLORAL", start: -Math.PI, end: -Math.PI / 2, color: "rgba(201, 149, 98, ", href: "/tags/" },
      { id: "seg-fruity", label: "果酸", en: "FRUITY", start: -Math.PI / 2, end: 0, color: "rgba(184, 93, 56, ", href: "/tags/" },
      { id: "seg-nutty", label: "坚果", en: "NUTTY", start: 0, end: Math.PI / 2, color: "rgba(143, 98, 57, ", href: "/categories/" },
      { id: "seg-caramel", label: "焦糖", en: "CARAMEL", start: Math.PI / 2, end: Math.PI, color: "rgba(110, 66, 32, ", href: "/categories/" }
    ];

    ctx.save();
    ctx.translate(x, y);

    // Subtle outer engraved dial ring
    ctx.strokeStyle = dark ? "rgba(235, 198, 138, 0.22)" : "rgba(58, 36, 18, 0.26)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    ctx.stroke();

    // Tick marks around perimeter
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const major = i % 9 === 0;
      const r0 = r * (major ? 1.02 : 1.06);
      const r1 = r * 1.12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.strokeStyle = dark
        ? `rgba(235, 198, 138, ${major ? 0.36 : 0.16})`
        : `rgba(58, 36, 18, ${major ? 0.36 : 0.18})`;
      ctx.lineWidth = major ? 1.5 : 0.9;
      ctx.stroke();
    }

    // Inner radar polygon guide
    ctx.strokeStyle = dark ? "rgba(235, 198, 138, 0.14)" : "rgba(58, 36, 18, 0.16)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw 4 interactive flavor-wheel quadrant segments
    segments.forEach((seg) => {
      const isHov = hoveredId === seg.id;
      const alpha = hoverAlpha[seg.id] || 0;
      const baseFill = dark ? 0.20 : 0.18;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * (1 + alpha * 0.045), seg.start + 0.025, seg.end - 0.025);
      ctx.closePath();
      ctx.fillStyle = `${seg.color}${baseFill + alpha * 0.34})`;
      ctx.fill();
      ctx.strokeStyle = isHov
        ? (dark ? "rgba(242, 212, 152, 0.85)" : "rgba(181, 108, 42, 0.85)")
        : (dark ? "rgba(235, 198, 138, 0.26)" : "rgba(58, 36, 18, 0.26)");
      ctx.lineWidth = isHov ? 1.8 : 1;
      ctx.stroke();

      // Label inside quadrant
      const midA = (seg.start + seg.end) / 2;
      const lr = r * 0.64;
      ctx.fillStyle = dark
        ? `rgba(246, 232, 210, ${0.76 + alpha * 0.24})`
        : `rgba(48, 28, 14, ${0.78 + alpha * 0.22})`;
      ctx.font = `600 ${Math.max(12, Math.round(r * 0.135))}px "Noto Serif SC", "Noto Serif CJK SC", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(seg.label, Math.cos(midA) * lr, Math.sin(midA) * lr - 4);

      ctx.font = `500 ${Math.max(8, Math.round(r * 0.072))}px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillStyle = dark ? "rgba(235, 198, 138, 0.56)" : "rgba(68, 42, 22, 0.56)";
      ctx.fillText(seg.en, Math.cos(midA) * lr, Math.sin(midA) * lr + 11);

      registerHit(seg.id, "wheel", seg.href, seg.label, seg.href === "/tags/" ? "风味标签" : "处理法分类", (px, py) => {
        const dx = px - x;
        const dy = py - y;
        const dist = Math.hypot(dx, dy);
        if (dist < r * 0.16 || dist > r * 1.12) return false;
        const ang = Math.atan2(dy, dx);
        return ang >= seg.start && ang <= seg.end;
      });
    });

    // Subtle animated radar pulse ring
    if (!reducedMotion) {
      const pulse = (time * 0.22) % 1;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.24 + pulse * 0.72), 0, Math.PI * 2);
      ctx.strokeStyle = dark
        ? `rgba(214, 147, 72, ${(1 - pulse) * 0.18})`
        : `rgba(181, 108, 42, ${(1 - pulse) * 0.16})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Brass center pin
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(10, r * 0.14), 0, Math.PI * 2);
    const pinG = ctx.createRadialGradient(-3, -3, 1, 0, 0, r * 0.14);
    pinG.addColorStop(0, "#ebd08c");
    pinG.addColorStop(0.65, "#b88e3d");
    pinG.addColorStop(1, "#6f511c");
    ctx.fillStyle = pinG;
    ctx.fill();
    ctx.strokeStyle = "rgba(42, 26, 12, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function drawCuppingSpoon(x, y, angle, len) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Shadow
    ctx.fillStyle = "rgba(24, 14, 8, 0.28)";
    ctx.beginPath();
    ctx.roundRect(2, 3, len, 4.5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2, 4, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brushed silver handle
    const handleG = ctx.createLinearGradient(0, -3, 0, 3);
    handleG.addColorStop(0, "#8f9499");
    handleG.addColorStop(0.35, "#f0f2f4");
    handleG.addColorStop(0.7, "#c6cbd0");
    handleG.addColorStop(1, "#6c7176");
    ctx.fillStyle = handleG;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(len, -3.2);
    ctx.arc(len, 0, 3.2, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();

    // Spoon bowl
    const bowlG = ctx.createRadialGradient(-3, -2, 1, 0, 0, 12);
    bowlG.addColorStop(0, "#ffffff");
    bowlG.addColorStop(0.45, "#d8dce0");
    bowlG.addColorStop(0.85, "#8b9096");
    bowlG.addColorStop(1, "#5c6066");
    ctx.fillStyle = bowlG;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner concave tint
    ctx.fillStyle = "rgba(181, 108, 42, 0.20)";
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 7.6, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCuppingBowl(item, idx, time) {
    const { post, x, y, r, cardAngle } = item;
    const id = `bowl-${idx}`;
    const alpha = hoverAlpha[id] || 0;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    // Paired kraft origin sample card tucked beneath/beside the bowl
    ctx.save();
    ctx.translate(x + r * 0.50, y + r * 1.12);
    ctx.rotate(cardAngle);
    const cw = Math.max(92, r * 1.88);
    const ch = Math.max(40, r * 0.78);
    ctx.fillStyle = "rgba(24, 14, 8, 0.26)";
    ctx.fillRect(-cw / 2 + 3, -ch / 2 + 4, cw, ch);
    ctx.fillStyle = dark ? "#4a3524" : "#dec4a1";
    ctx.strokeStyle = dark ? "#6e5037" : "#b89368";
    ctx.lineWidth = 1;
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);

    // Printed origin code + tiny roast dot on kraft card
    ctx.fillStyle = dark ? "#e5a862" : "#9c521b";
    ctx.beginPath();
    ctx.arc(-cw / 2 + 10, -ch / 2 + 11, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `600 ${Math.max(8, Math.round(r * 0.14))}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = dark ? "#efe2d0" : "#3a2412";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`LOT 0${idx + 1}`, -cw / 2 + 18, -ch / 2 + 11);

    const shortTitle = (post.title || "杯测记录").replace(/\s*·\s*/g, "·").slice(0, 8);
    ctx.font = `600 ${Math.max(9, Math.round(r * 0.165))}px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    ctx.fillStyle = dark ? "#f5eadb" : "#2d1a0c";
    ctx.fillText(shortTitle, -cw / 2 + 9, ch / 2 - 11);
    ctx.restore();

    // Bowl drop shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 6 + alpha * 2, y + 8 + alpha * 2, r * (1.03 + alpha * 0.03), 0, Math.PI * 2);
    ctx.fillStyle = dark ? "rgba(0, 0, 0, 0.56)" : "rgba(38, 22, 10, 0.34)";
    ctx.fill();

    // Porcelain outer bowl rim
    const scale = 1 + alpha * 0.045;
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const rimG = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.2, 0, 0, r);
    rimG.addColorStop(0, "#ffffff");
    rimG.addColorStop(0.76, "#f2ece2");
    rimG.addColorStop(0.94, "#d9cebc");
    rimG.addColorStop(1, "#bfb19b");
    ctx.fillStyle = rimG;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner bevel shadow
    const liqR = r * 0.80;
    const bevelG = ctx.createRadialGradient(r * 0.1, r * 0.12, liqR * 0.85, 0, 0, liqR * 1.08);
    bevelG.addColorStop(0, "rgba(0,0,0,0)");
    bevelG.addColorStop(1, "rgba(58, 38, 20, 0.28)");
    ctx.fillStyle = bevelG;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Coffee / Amber tea liquid shading
    const tone = post.tone || (idx % 3 === 0 ? "amber" : (idx % 3 === 1 ? "crema" : "dark"));
    const liqG = ctx.createRadialGradient(-liqR * 0.22, -liqR * 0.22, liqR * 0.06, 0, 0, liqR);
    if (tone === "amber") {
      liqG.addColorStop(0, "#df9a49");
      liqG.addColorStop(0.45, "#a6591e");
      liqG.addColorStop(0.86, "#5a2b0e");
      liqG.addColorStop(1, "#381808");
    } else if (tone === "crema") {
      liqG.addColorStop(0, "#cfa068");
      liqG.addColorStop(0.38, "#9d5d25");
      liqG.addColorStop(0.82, "#4a240e");
      liqG.addColorStop(1, "#2a1207");
    } else {
      liqG.addColorStop(0, "#8f5427");
      liqG.addColorStop(0.45, "#4d2712");
      liqG.addColorStop(0.88, "#291408");
      liqG.addColorStop(1, "#180b04");
    }
    ctx.fillStyle = liqG;
    ctx.beginPath();
    ctx.arc(0, 0, liqR, 0, Math.PI * 2);
    ctx.fill();

    // Crema swirl halo ring
    ctx.strokeStyle = "rgba(232, 186, 124, 0.32)";
    ctx.lineWidth = r * 0.055;
    ctx.beginPath();
    ctx.arc(0, 0, liqR * 0.87, 0.2, Math.PI * 1.78);
    ctx.stroke();

    // Gentle animated surface ripples (boosted on hover)
    const boost = rippleBoost[id] || 0;
    if (!reducedMotion || boost > 0.05) {
      for (let k = 0; k < 2; k++) {
        const phase = ((time * (0.45 + boost * 0.65) + idx * 0.4 + k * 0.5) % 1);
        const rr = liqR * (0.14 + phase * 0.72);
        const op = (1 - phase) * (0.16 + alpha * 0.36 + boost * 0.22);
        ctx.strokeStyle = `rgba(255, 232, 198, ${op})`;
        ctx.lineWidth = 1 + alpha * 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Soft window reflection arc on liquid
    ctx.strokeStyle = "rgba(255, 246, 228, 0.34)";
    ctx.lineWidth = r * 0.05;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, liqR * 0.64, Math.PI * 1.12, Math.PI * 1.56);
    ctx.stroke();

    // Hover warm ring glow
    if (alpha > 0.02) {
      ctx.strokeStyle = `rgba(226, 168, 92, ${alpha * 0.78})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.07, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Resting silver cupping spoon beside alternating bowls
    if (idx % 2 === 0) {
      drawCuppingSpoon(x - r * 1.04, y + r * 0.42, -0.58 + idx * 0.14, r * 0.95);
    }

    // Subtle rising steam wisps
    if (siteData.ambientSteam !== false && !reducedMotion) {
      steamParticles.forEach((sp) => {
        if (sp.bowlIdx !== idx) return;
        const p = (sp.phase + time * sp.speed) % 1;
        const sx = x + Math.sin(p * Math.PI * 2 + idx) * (r * 0.18) + sp.drift * p;
        const sy = y - p * r * 1.15;
        const op = Math.sin(p * Math.PI) * (dark ? 0.12 : 0.16);
        ctx.save();
        ctx.fillStyle = `rgba(255, 248, 236, ${op})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r * (0.14 + p * 0.24), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    registerHit(id, "bowl", post.link || (document.documentElement.dataset.postList || "/post/"), post.title || "杯测记录", post.date || "点击阅读", (px, py) => {
      const hitR = Math.max(r * 1.1, 24);
      if (Math.hypot(px - x, py - y) <= hitR) return true;
      // Also allow tapping paired kraft origin card
      const cx = x + r * 0.50;
      const cy = y + r * 1.12;
      return Math.abs(px - cx) <= cw * 0.54 && Math.abs(py - cy) <= ch * 0.62;
    });
  }

  function drawRoastTins(tins) {
    const { x, y, r } = tins;
    const id = "tins";
    const alpha = hoverAlpha[id] || 0;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    const drawTin = (tx, ty, tr, label, color) => {
      ctx.save();
      ctx.translate(tx, ty);
      // Shadow
      ctx.fillStyle = "rgba(18, 10, 5, 0.36)";
      ctx.beginPath();
      ctx.arc(4, 5, tr, 0, Math.PI * 2);
      ctx.fill();
      // Lid rim
      ctx.fillStyle = color;
      ctx.strokeStyle = dark ? "#c99f4c" : "#d8be89";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner brass ring
      ctx.strokeStyle = "rgba(255, 232, 186, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, tr * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      // Year stamp
      ctx.fillStyle = "#f4e6cf";
      ctx.font = `600 ${Math.max(10, Math.round(tr * 0.34))}px "Noto Sans Mono CJK SC", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 0);
      ctx.restore();
    };

    const offset = alpha * 4;
    drawTin(x - r * 0.52 - offset, y + r * 0.34, r * 0.86, "2025", "#5a3a22");
    drawTin(x + offset, y - offset * 0.5, r, "2026", "#2f1f14");

    registerHit(id, "tins", "/archives/", "年度烘焙归档", `${siteData.archiveCount || 0} 批次台账`, (px, py) => {
      return Math.hypot(px - x, py - y) <= Math.max(r * 1.35, 32);
    });
  }

  function drawTallySlips(memos) {
    const { x, y, w, h, angle } = memos;
    const id = "memos";
    const alpha = hoverAlpha[id] || 0;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    ctx.save();
    ctx.translate(x, y - alpha * 3);
    ctx.rotate(angle);

    // Back slip
    ctx.save();
    ctx.rotate(0.11);
    ctx.fillStyle = "rgba(24, 14, 8, 0.25)";
    ctx.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
    ctx.fillStyle = dark ? "#402d1e" : "#cfb08a";
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();

    // Front kraft sample-bag tally slip
    ctx.fillStyle = "rgba(24, 14, 8, 0.26)";
    ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
    ctx.fillStyle = dark ? "#533b27" : "#e3cba9";
    ctx.strokeStyle = dark ? "#7c5b3e" : "#b89368";
    ctx.lineWidth = 1.2;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    // Folded bag clip notch
    ctx.fillStyle = dark ? "rgba(255, 224, 180, 0.22)" : "rgba(68, 42, 20, 0.25)";
    ctx.fillRect(-14, -h / 2 + 6, 28, 3);

    // Ruled tally lines + label
    ctx.fillStyle = dark ? "#f5e7d2" : "#3a2412";
    ctx.font = `600 ${Math.max(11, Math.round(h * 0.20))}px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    ctx.textAlign = "center";
    ctx.fillText("随记便笺", 0, -2);
    ctx.font = `500 ${Math.max(9, Math.round(h * 0.14))}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = dark ? "#e5a862" : "#9c521b";
    ctx.fillText(`${siteData.memoCount || 0} SLIPS`, 0, 14);
    ctx.restore();

    registerHit(id, "memos", "/memos/", "样品袋随记", "零散风味笔记", (px, py) => {
      return Math.abs(px - x) <= Math.max(w * 0.56, 36) && Math.abs(py - y) <= Math.max(h * 0.56, 28);
    });
  }

  function drawRoasteryStickers(stickers) {
    const { x, y, w, h, angle } = stickers;
    const id = "stickers";
    const alpha = hoverAlpha[id] || 0;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    ctx.save();
    ctx.translate(x, y - alpha * 2);
    ctx.rotate(angle);

    const bw = isPortrait() ? w : 104;
    const bh = isPortrait() ? h : 46;
    ctx.fillStyle = "rgba(20, 12, 6, 0.26)";
    ctx.beginPath();
    ctx.roundRect(-bw / 2 + 2, -bh / 2 + 3, bw, bh, 8);
    ctx.fill();

    ctx.fillStyle = dark ? "#2a1e15" : "#fbf6ee";
    ctx.strokeStyle = alpha > 0.1 ? "#c9853b" : (dark ? "#6d5139" : "#b89368");
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dark ? "#f0e2ce" : "#3a2412";
    ctx.font = `600 ${isPortrait() ? 11 : 12}px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("邻舍烘焙所", 0, -4);
    ctx.font = `500 8px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = dark ? "#e5a862" : "#a35a22";
    ctx.fillText("ROASTERY LINKS", 0, 11);

    ctx.restore();

    registerHit(id, "links", "/links/", "邻舍烘焙所", "友情链接贴纸", (px, py) => {
      return Math.abs(px - x) <= Math.max(bw * 0.56, 36) && Math.abs(py - y) <= Math.max(bh * 0.65, 24);
    });
  }

  function drawBrassNameplate(brass) {
    const { x, y, w, h } = brass;
    const id = "about";
    const alpha = hoverAlpha[id] || 0;

    ctx.save();
    ctx.translate(x, y - alpha * 2);

    // Shadow
    ctx.fillStyle = "rgba(18, 10, 5, 0.40)";
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 3, -h / 2 + 5, w, h, 5);
    ctx.fill();

    // Engraved brass metallic gradient
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, "#b88e3d");
    g.addColorStop(0.35, "#e6c97f");
    g.addColorStop(0.7, "#b48632");
    g.addColorStop(1, "#7d5b1c");
    ctx.fillStyle = g;
    ctx.strokeStyle = alpha > 0.1 ? "#f7e3a8" : "#614514";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 5);
    ctx.fill();
    ctx.stroke();

    // Corner rivets
    const rx = w / 2 - 9;
    const ry = h / 2 - 9;
    [[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]].forEach(([px, py]) => {
      ctx.fillStyle = "#5c3f11";
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Engraved nameplate text
    ctx.fillStyle = "#261607";
    ctx.font = `700 ${Math.max(12, Math.round(h * 0.30))}px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const name = (siteData.roasteryName || "知予札记").slice(0, 12);
    ctx.fillText(name, 0, -4);
    ctx.font = `600 8px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = "rgba(38, 22, 7, 0.72)";
    ctx.fillText("ABOUT · 吧台铭牌", 0, 11);

    ctx.restore();

    registerHit(id, "about", "/about/", "关于与吧台铭牌", siteData.roasteryName || "知予札记", (px, py) => {
      return Math.abs(px - x) <= Math.max(w * 0.52, 40) && Math.abs(py - y) <= Math.max(h * 0.58, 24);
    });
  }

  function drawLeatherScorecard(sc) {
    const { x, y, w, h, angle } = sc;
    const id = "guestbook";
    const alpha = hoverAlpha[id] || 0;
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    ctx.save();
    ctx.translate(x, y - alpha * 3);
    ctx.rotate(angle);

    // Leather folio backing
    ctx.fillStyle = "rgba(18, 10, 5, 0.38)";
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w, h, 6);
    ctx.fill();

    ctx.fillStyle = dark ? "#2a1a10" : "#51311e";
    ctx.strokeStyle = alpha > 0.1 ? "#d69348" : "#3a2214";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Inner SCA scorecard paper sheet
    const pw = w - 16;
    const ph = h - 14;
    ctx.fillStyle = dark ? "#261c15" : "#faf5eb";
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);

    // Center fold crease
    ctx.strokeStyle = dark ? "rgba(214, 147, 72, 0.25)" : "rgba(92, 60, 32, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -ph / 2);
    ctx.lineTo(0, ph / 2);
    ctx.stroke();

    // Printed ruled scorecard lines
    for (let i = 1; i <= 3; i++) {
      const ly = -ph / 2 + (ph / 4) * i;
      ctx.beginPath();
      ctx.moveTo(-pw / 2 + 8, ly);
      ctx.lineTo(-6, ly);
      ctx.moveTo(6, ly);
      ctx.lineTo(pw / 2 - 8, ly);
      ctx.stroke();
    }

    ctx.fillStyle = dark ? "#f2e5d2" : "#2f1b0d";
    ctx.font = `700 ${Math.max(10, Math.round(h * 0.14))}px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("杯测评分卡", 0, -ph * 0.16);

    ctx.font = `600 8px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = dark ? "#e5a862" : "#a35a22";
    ctx.fillText("GUESTBOOK · 留言", 0, ph * 0.22);

    ctx.restore();

    registerHit(id, "guestbook", "/guestbook/", "SCA 评分卡留言板", "写下你的风味记录", (px, py) => {
      return Math.abs(px - x) <= Math.max(w * 0.52, 40) && Math.abs(py - y) <= Math.max(h * 0.54, 28);
    });
  }

  function drawHoverPill() {
    if (!hoveredId) return;
    const target = hitTargets.find((t) => t.id === hoveredId);
    if (!target) return;

    const label = target.label || "";
    const sub = target.sub || "";
    const dark = document.documentElement.getAttribute("data-theme") === "dark";

    ctx.save();
    ctx.font = `600 13px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    const lw = ctx.measureText(label).width;
    ctx.font = `500 11px "Noto Sans Mono CJK SC", monospace`;
    const sw = ctx.measureText(sub).width;
    const bw = Math.min(W - 32, Math.max(lw, sw) + 34);
    const bh = sub ? 48 : 34;

    let px = pointer.x + 16;
    let py = pointer.y - bh - 14;
    if (px + bw > W - 16) px = pointer.x - bw - 16;
    if (px < 12) px = 12;
    if (py < 12) py = pointer.y + 22;

    ctx.fillStyle = dark ? "rgba(32, 22, 16, 0.94)" : "rgba(252, 248, 241, 0.95)";
    ctx.strokeStyle = dark ? "rgba(214, 147, 72, 0.72)" : "rgba(181, 108, 42, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(px, py, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dark ? "#f5eadb" : "#24160e";
    ctx.font = `600 13px "Noto Serif SC", "Noto Serif CJK SC", serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, px + 14, sub ? py + 17 : py + bh / 2, bw - 28);

    if (sub) {
      ctx.fillStyle = dark ? "#d69348" : "#9c521b";
      ctx.font = `500 10.5px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillText(sub, px + 14, py + 34, bw - 28);
    }

    ctx.restore();
  }

  function render(now) {
    const time = (now - startTime) * 0.001;
    if (!woodCache) buildWoodCache();

    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(woodCache, 0, 0, W, H);

    hitTargets = [];
    const layout = getLayout();

    // Decorative scattered roasted coffee beans
    beans.forEach((b) => {
      drawCoffeeBean(b.rx * W, b.ry * H, b.angle, b.scale, b.roast);
    });

    // Center flavor-wheel radar ring
    drawFlavorWheel(layout.wheel, time);

    // Side props
    drawRoasteryStickers(layout.stickers);
    drawRoastTins(layout.tins);
    drawTallySlips(layout.memos);
    drawBrassNameplate(layout.brass);
    drawLeatherScorecard(layout.scorecard);

    // Cupping bowls & paired origin cards
    layout.bowls.forEach((item, idx) => drawCuppingBowl(item, idx, time));

    // Update hover interpolation & ripple decay
    const allIds = hitTargets.map((t) => t.id);
    allIds.forEach((id) => {
      const target = id === hoveredId ? 1 : 0;
      const cur = hoverAlpha[id] || 0;
      hoverAlpha[id] = cur + (target - cur) * 0.16;
      if (rippleBoost[id]) {
        rippleBoost[id] *= 0.94;
        if (rippleBoost[id] < 0.01) rippleBoost[id] = 0;
      }
    });

    // Hover pill (only when pointer hovers an interactive object)
    if (!isPortrait() && hoveredId) {
      drawHoverPill();
    }

    ctx.restore();

    if (!reducedMotion) {
      requestAnimationFrame(render);
    }
  }

  function updateHit(x, y) {
    pointer.x = x;
    pointer.y = y;
    let found = null;
    for (let i = hitTargets.length - 1; i >= 0; i--) {
      if (hitTargets[i].testFn(x, y)) {
        found = hitTargets[i];
        break;
      }
    }
    const newId = found ? found.id : null;
    if (newId !== hoveredId) {
      hoveredId = newId;
      if (newId && newId.startsWith("bowl-")) {
        rippleBoost[newId] = 1.0;
      }
      canvas.style.cursor = newId ? "pointer" : "default";
      if (reducedMotion) render(performance.now());
    }
  }

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    updateHit(e.clientX - rect.left, e.clientY - rect.top);
  });

  canvas.addEventListener("pointerleave", () => {
    hoveredId = null;
    canvas.style.cursor = "default";
  });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    updateHit(x, y);
    const target = hitTargets.find((t) => t.id === hoveredId);
    if (target && target.href) {
      window.location.href = target.href;
    }
  });

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(W * DPR));
    canvas.height = Math.max(1, Math.floor(H * DPR));
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    buildWoodCache();
    initProps();
    if (reducedMotion) render(performance.now());
  }

  window.addEventListener("resize", resize);

  // Rebuild wood cache cleanly when theme toggles
  const observer = new MutationObserver(() => {
    buildWoodCache();
    if (reducedMotion) render(performance.now());
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  resize();
  requestAnimationFrame(render);
})();
