/* caliber · 《机芯》 — Procedural Canvas 2D PBR-Style Watchmaker's Bench Engine */
(function () {
  "use strict";

  const canvas = document.getElementById("caliber-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  const pill = document.getElementById("caliber-hover-pill");
  const pillCode = pill ? pill.querySelector(".pill-code") : null;
  const pillTitle = pill ? pill.querySelector(".pill-title") : null;

  const data = window.CALIBER_DATA || {};
  const posts = Array.isArray(data.posts) ? data.posts : [];
  const archives = Array.isArray(data.archives) ? data.archives : [];
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const memos = Array.isArray(data.memos) ? data.memos : [];
  const links = Array.isArray(data.links) ? data.links : [];
  const routes = data.routes || {
    blog: (document.documentElement.dataset.postList || "/post/"),
    archives: "/archives/",
    memos: "/memos/",
    tags: "/tags/",
    categories: "/categories/",
    links: "/links/",
    about: "/about/",
    guestbook: "/guestbook/"
  };
  const caliberCode = data.caliberCode || "CAL. 28800-A";
  const beatRateText = data.beatRate || "28,800 vph";
  const jewelCountText = data.jewelCount || "27 JEWELS";
  const animateMotion = data.showMovementMotion !== false;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let pointer = { x: W * 0.5, y: H * 0.5, active: false };
  let hoveredId = null;
  let hitTargets = [];
  let t0 = performance.now();
  let matNoiseCanvas = null;

  function isLight() {
    return document.documentElement.getAttribute("data-theme") === "light";
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function buildNoiseTile() {
    const off = document.createElement("canvas");
    off.width = 128;
    off.height = 128;
    const octx = off.getContext("2d");
    const img = octx.createImageData(128, 128);
    let seed = 1337;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(rand() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 10;
    }
    octx.putImageData(img, 0, 0);
    matNoiseCanvas = off;
  }

  function drawMatBackground(light) {
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    if (light) {
      grad.addColorStop(0, "#f2eee4");
      grad.addColorStop(0.65, "#e6e0d2");
      grad.addColorStop(1, "#d5cebc");
    } else {
      grad.addColorStop(0, "#293e39");
      grad.addColorStop(0.62, "#1f302c");
      grad.addColorStop(1, "#131f1c");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle anti-static rubber micro-grain
    if (matNoiseCanvas) {
      const pat = ctx.createPattern(matNoiseCanvas, "repeat");
      ctx.save();
      ctx.globalAlpha = light ? 0.4 : 0.65;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Precision millimeter cutting mat grid
    const step = W < 600 ? 28 : 40;
    ctx.save();
    ctx.strokeStyle = light ? "rgba(42, 58, 52, 0.07)" : "rgba(186, 214, 204, 0.065)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = (W * 0.5) % step; x < W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = (H * 0.5) % step; y < H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    // Pointer loupe inspection halo
    if (pointer.active) {
      const glow = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, 170);
      if (light) {
        glow.addColorStop(0, "rgba(255, 248, 224, 0.32)");
        glow.addColorStop(1, "rgba(255, 248, 224, 0)");
      } else {
        glow.addColorStop(0, "rgba(240, 212, 143, 0.14)");
        glow.addColorStop(1, "rgba(240, 212, 143, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(pointer.x - 180, pointer.y - 180, 360, 360);
    }
    ctx.restore();
  }

  function drawWorkTrayRings(cx, cy, R, light) {
    ctx.save();
    ctx.translate(cx, cy);
    const rings = [R * 1.12, R * 1.32, R * 1.62];
    rings.forEach((rr, idx) => {
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.strokeStyle = light
        ? `rgba(142, 108, 43, ${idx === 0 ? 0.3 : 0.14})`
        : `rgba(212, 175, 99, ${idx === 0 ? 0.28 : 0.12})`;
      ctx.lineWidth = idx === 0 ? 1.2 : 0.8;
      if (idx === 1) ctx.setLineDash([5, 6]);
      else ctx.setLineDash([]);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Degree tick marks around outer tray ring
    const outerR = R * 1.12;
    ctx.strokeStyle = light ? "rgba(62, 74, 68, 0.35)" : "rgba(212, 175, 99, 0.35)";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const len = i % 5 === 0 ? 9 : 4.5;
      ctx.lineWidth = i % 5 === 0 ? 1.2 : 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (outerR + 2), Math.sin(a) * (outerR + 2));
      ctx.lineTo(Math.cos(a) * (outerR + 2 + len), Math.sin(a) * (outerR + 2 + len));
      ctx.stroke();
    }

    // Crosshairs
    ctx.strokeStyle = light ? "rgba(42, 58, 52, 0.12)" : "rgba(212, 175, 99, 0.11)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-R * 1.85, 0);
    ctx.lineTo(R * 1.85, 0);
    ctx.moveTo(0, -R * 1.85);
    ctx.lineTo(0, R * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  function drawRubyJewel(x, y, r, highlighted) {
    ctx.save();
    // Gold chaton mount
    const cg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    cg.addColorStop(0, "#f5dfa0");
    cg.addColorStop(0.5, "#be913c");
    cg.addColorStop(1, "#6f5019");
    ctx.beginPath();
    ctx.arc(x, y, r * 1.38, 0, Math.PI * 2);
    ctx.fillStyle = cg;
    ctx.fill();

    // Dark recessed seat
    ctx.beginPath();
    ctx.arc(x, y, r * 1.06, 0, Math.PI * 2);
    ctx.fillStyle = "#320b15";
    ctx.fill();

    // Synthetic ruby crystal dome
    const rg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    rg.addColorStop(0, highlighted ? "#ff97b2" : "#f26b8f");
    rg.addColorStop(0.45, "#c5224b");
    rg.addColorStop(1, "#6d0f28");
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = rg;
    ctx.fill();

    // Pivot hole
    ctx.beginPath();
    ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "#d9dee0";
    ctx.fill();

    // Specular glint
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fill();
    ctx.restore();
  }

  function drawBluedScrew(x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Countersink shadow
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(8, 12, 14, 0.55)";
    ctx.fill();

    // Heat-blued steel dome
    const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    bg.addColorStop(0, "#7ec0f2");
    bg.addColorStop(0.45, "#2b6fa8");
    bg.addColorStop(1, "#12314d");
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    // Machined screw slot
    ctx.strokeStyle = "#0a1c2e";
    ctx.lineWidth = Math.max(1.2, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, 0);
    ctx.lineTo(r * 0.92, 0);
    ctx.stroke();

    ctx.strokeStyle = "rgba(180, 224, 255, 0.45)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.16);
    ctx.lineTo(r * 0.85, -r * 0.16);
    ctx.stroke();
    ctx.restore();
  }

  function drawGear(x, y, outerR, teeth, angle, spokes, material) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const innerR = outerR * 0.86;
    const hubR = outerR * 0.26;
    const rimR = outerR * 0.70;
    const step = (Math.PI * 2) / teeth;

    // Shadow
    ctx.save();
    ctx.translate(2.5, 3.5);
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(5, 10, 8, 0.35)";
    ctx.fill();
    ctx.restore();

    // Metallic gradient
    const g = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
    if (material === "steel") {
      g.addColorStop(0, "#eef2f4");
      g.addColorStop(0.45, "#aeb7bc");
      g.addColorStop(0.75, "#cfd6da");
      g.addColorStop(1, "#798389");
    } else if (material === "blued") {
      g.addColorStop(0, "#75b3e6");
      g.addColorStop(0.5, "#2b6aa0");
      g.addColorStop(1, "#163b5c");
    } else {
      g.addColorStop(0, "#f5dc97");
      g.addColorStop(0.42, "#d2ab58");
      g.addColorStop(0.72, "#f0d386");
      g.addColorStop(1, "#8d6a27");
    }

    // Teeth outline
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.42;
      const a3 = a0 + step * 0.64;
      const a4 = a0 + step * 0.82;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    ctx.closePath();

    // Spokes cut-outs using evenodd rule
    if (spokes > 0) {
      const spStep = (Math.PI * 2) / spokes;
      const gap = 0.22;
      for (let s = 0; s < spokes; s++) {
        const sa = s * spStep + gap;
        const ea = (s + 1) * spStep - gap;
        ctx.moveTo(Math.cos(sa) * rimR, Math.sin(sa) * rimR);
        ctx.arc(0, 0, rimR, sa, ea, false);
        ctx.lineTo(Math.cos(ea) * hubR, Math.sin(ea) * hubR);
        ctx.arc(0, 0, hubR, ea, sa, true);
        ctx.closePath();
      }
    }

    ctx.fillStyle = g;
    ctx.fill("evenodd");
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = material === "steel" ? "rgba(60,68,72,0.4)" : "rgba(74,52,14,0.45)";
    ctx.stroke();

    // Subtle circular satin brush line
    ctx.beginPath();
    ctx.arc(0, 0, (rimR + innerR) * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.restore();
  }

  function drawBalanceWheel(x, y, r, oscAngle) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.beginPath();
    ctx.arc(2, 3, r * 1.02, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(6, 12, 10, 0.38)";
    ctx.fill();

    // Breathing blued hairspring coils
    ctx.save();
    ctx.rotate(oscAngle * 0.65);
    ctx.strokeStyle = "#4fa0df";
    ctx.lineWidth = Math.max(1, r * 0.032);
    ctx.beginPath();
    const turns = 5.5;
    const maxSprR = r * 0.62;
    const breath = 1 + Math.sin(oscAngle * 2) * 0.035;
    for (let i = 0; i <= 140; i++) {
      const f = i / 140;
      const a = f * turns * Math.PI * 2;
      const rr = (r * 0.14 + f * (maxSprR - r * 0.14)) * breath;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // Oscillating brass rim & crossbar
    ctx.save();
    ctx.rotate(oscAngle);
    const rg = ctx.createLinearGradient(-r, -r, r, r);
    rg.addColorStop(0, "#fae4a4");
    rg.addColorStop(0.5, "#cda34f");
    rg.addColorStop(1, "#876220");

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2, true);
    ctx.fillStyle = rg;
    ctx.fill("evenodd");

    // Crossbar
    ctx.fillRect(-r * 0.84, -r * 0.065, r * 1.68, r * 0.13);

    // Timing masselottes / screws along rim
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r * 1.04), Math.sin(a) * (r * 1.04), r * 0.048, 0, Math.PI * 2);
      ctx.fillStyle = "#f2d68b";
      ctx.fill();
    }
    ctx.restore();

    // Incabloc shock spring + center ruby jewel
    drawRubyJewel(0, 0, r * 0.15, false);
    ctx.restore();
  }

  function drawMovement(cx, cy, R, timeSec, light) {
    ctx.save();

    // Outer recessed case rim
    const caseGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    caseGrad.addColorStop(0, "#e6ecef");
    caseGrad.addColorStop(0.28, "#8c969b");
    caseGrad.addColorStop(0.58, "#f0f4f5");
    caseGrad.addColorStop(1, "#4e585d");

    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
    ctx.shadowColor = "rgba(0, 0, 0, 0.52)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = caseGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Mainplate (rhodium frosted with perlage dots)
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = "#2c3638";
    ctx.fill();
    ctx.save();
    ctx.clip();

    const plateGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.08, cx, cy, R);
    plateGrad.addColorStop(0, "#4c5759");
    plateGrad.addColorStop(0.6, "#343f42");
    plateGrad.addColorStop(1, "#222a2c");
    ctx.fillStyle = plateGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Perlage engine turning
    ctx.strokeStyle = "rgba(218, 226, 230, 0.09)";
    ctx.lineWidth = 0.8;
    const perlageR = R * 0.105;
    for (let ring = 1; ring <= 4; ring++) {
      const rr = ring * R * 0.22;
      const n = ring * 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, perlageR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Animated gear train
    const t = animateMotion ? timeSec : 0;
    // Barrel / ratchet wheel (top)
    drawGear(cx - R * 0.06, cy - R * 0.43, R * 0.36, 44, t * 0.08, 0, "steel");
    // Center wheel
    drawGear(cx, cy, R * 0.30, 36, -t * 0.22, 5, "brass");
    // Third wheel
    drawGear(cx + R * 0.42, cy - R * 0.08, R * 0.22, 28, t * 0.48, 4, "brass");
    // Fourth wheel
    drawGear(cx + R * 0.26, cy + R * 0.38, R * 0.20, 24, -t * 0.85, 5, "steel");
    // Escape wheel
    drawGear(cx - R * 0.06, cy + R * 0.48, R * 0.135, 15, t * 1.9, 3, "blued");

    // Exposed brushed-brass Côtes de Genève 3/4 upper bridge
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.94, Math.PI * 0.88, Math.PI * 1.88, false);
    ctx.lineTo(cx + R * 0.18, cy - R * 0.18);
    ctx.quadraticCurveTo(cx - R * 0.05, cy + R * 0.06, cx - R * 0.32, cy + R * 0.02);
    ctx.closePath();

    const brGrad = ctx.createLinearGradient(cx - R, cy - R * 0.7, cx + R * 0.6, cy + R * 0.1);
    brGrad.addColorStop(0, "#ebd18c");
    brGrad.addColorStop(0.42, "#c89f4e");
    brGrad.addColorStop(0.75, "#e2c374");
    brGrad.addColorStop(1, "#8f6c27");

    ctx.shadowColor = "rgba(0,0,0,0.42)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = brGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Côtes de Genève stripes inside bridge
    ctx.save();
    ctx.clip();
    for (let sx = cx - R * 1.1; sx < cx + R; sx += R * 0.13) {
      const sg = ctx.createLinearGradient(sx, 0, sx + R * 0.13, 0);
      sg.addColorStop(0, "rgba(255,255,255,0.14)");
      sg.addColorStop(0.5, "rgba(255,255,255,0)");
      sg.addColorStop(1, "rgba(40,28,8,0.16)");
      ctx.fillStyle = sg;
      ctx.fillRect(sx, cy - R, R * 0.13, R * 1.4);
    }
    ctx.restore();

    // Beveled anglage rim
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#f7e7b6";
    ctx.stroke();

    // Engraved serial inscription on main brass bridge
    ctx.save();
    ctx.translate(cx - R * 0.44, cy - R * 0.32);
    ctx.rotate(-0.42);
    ctx.font = `600 ${Math.max(8.5, Math.round(R * 0.056))}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillStyle = "rgba(38, 28, 12, 0.78)";
    ctx.textAlign = "center";
    ctx.fillText(caliberCode, 0, 0);
    ctx.font = `500 ${Math.max(7, Math.round(R * 0.042))}px "Noto Sans Mono CJK SC", monospace`;
    ctx.fillText(jewelCountText, 0, R * 0.068);
    ctx.restore();

    // Jewels & blued screws on main bridge
    drawRubyJewel(cx - R * 0.06, cy - R * 0.43, R * 0.055, false);
    drawRubyJewel(cx, cy, R * 0.06, false);
    drawBluedScrew(cx - R * 0.72, cy - R * 0.12, R * 0.045, 0.4);
    drawBluedScrew(cx - R * 0.50, cy - R * 0.65, R * 0.045, 1.1);
    drawBluedScrew(cx + R * 0.28, cy - R * 0.74, R * 0.042, -0.5);
    ctx.restore();

    // Balance wheel (oscillating at 4 Hz feel)
    const osc = Math.sin(t * 9.5) * 1.45;
    drawBalanceWheel(cx - R * 0.42, cy + R * 0.30, R * 0.27, osc);

    // Balance cock bridge arm
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx - R * 0.42, cy + R * 0.30, R * 0.095, 0, Math.PI * 2);
    ctx.moveTo(cx - R * 0.42, cy + R * 0.24);
    ctx.lineTo(cx - R * 0.80, cy + R * 0.50);
    ctx.lineTo(cx - R * 0.68, cy + R * 0.66);
    ctx.lineTo(cx - R * 0.38, cy + R * 0.38);
    ctx.closePath();
    ctx.fillStyle = "rgba(218, 181, 98, 0.9)";
    ctx.strokeStyle = "#f7e7b6";
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    drawBluedScrew(cx - R * 0.69, cy + R * 0.56, R * 0.042, 0.85);
    ctx.restore();

    // Train bridge jewels
    drawRubyJewel(cx + R * 0.42, cy - R * 0.08, R * 0.048, false);
    drawRubyJewel(cx + R * 0.26, cy + R * 0.38, R * 0.048, false);
    drawRubyJewel(cx - R * 0.06, cy + R * 0.48, R * 0.040, false);

    // Subtle sapphire crystal curved AR specular glare arc
    const glare = ctx.createLinearGradient(cx - R * 0.9, cy - R * 0.9, cx + R * 0.4, cy + R * 0.4);
    glare.addColorStop(0, "rgba(182, 224, 255, 0.16)");
    glare.addColorStop(0.35, "rgba(255, 255, 255, 0.05)");
    glare.addColorStop(0.55, "rgba(255, 255, 255, 0)");
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = glare;
    ctx.fill();

    ctx.restore(); // end clip

    // Fine sapphire bezel edge ring
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2);
    ctx.strokeStyle = light ? "rgba(255,255,255,0.6)" : "rgba(148, 206, 245, 0.36)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }

  function drawScrewdriver(x, y, len, angle, collarColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = "rgba(0,0,0,0.38)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    // Blade
    ctx.fillStyle = "#b8c1c4";
    ctx.fillRect(0, -1.6, len * 0.28, 3.2);
    // Shaft
    const sg = ctx.createLinearGradient(0, -5.5, 0, 5.5);
    sg.addColorStop(0, "#e6ecef");
    sg.addColorStop(0.5, "#8f9aa0");
    sg.addColorStop(1, "#4e585d");
    ctx.fillStyle = sg;
    ctx.fillRect(len * 0.28, -5.5, len * 0.56, 11);
    // Knurl ridges
    ctx.strokeStyle = "rgba(25, 32, 36, 0.32)";
    ctx.lineWidth = 1;
    for (let k = len * 0.34; k < len * 0.78; k += 5) {
      ctx.beginPath();
      ctx.moveTo(k, -5);
      ctx.lineTo(k, 5);
      ctx.stroke();
    }
    // Rotating anodized collar
    ctx.fillStyle = collarColor;
    ctx.fillRect(len * 0.84, -6.5, len * 0.16, 13);
    ctx.restore();
  }

  function drawTweezers(x, y, len, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const tg = ctx.createLinearGradient(0, -8, 0, 8);
    tg.addColorStop(0, "#edf2f4");
    tg.addColorStop(0.5, "#9ea9ae");
    tg.addColorStop(1, "#5c666b");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(len, -8);
    ctx.lineTo(len, -2.5);
    ctx.lineTo(len * 0.12, 0);
    ctx.lineTo(len, 2.5);
    ctx.lineTo(len, 8);
    ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function roundRectPath(x, y, w, h, r) {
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

  function drawInteractiveObjects(cx, cy, R, timeSec, light) {
    hitTargets = [];
    const isMobile = W < 700 || H > W * 1.15;

    function registerHit(id, shape, label, code, href) {
      hitTargets.push({ id, shape, label, code, href });
    }

    function drawBrassTag(id, x, y, w, h, code, title, href, alignLeft) {
      const hovered = hoveredId === id;
      ctx.save();
      ctx.shadowColor = hovered ? "rgba(235, 208, 140, 0.45)" : "rgba(0,0,0,0.42)";
      ctx.shadowBlur = hovered ? 18 : 10;
      ctx.shadowOffsetY = 4;

      const bg = ctx.createLinearGradient(x, y, x + w, y + h);
      if (light) {
        bg.addColorStop(0, hovered ? "#f9eed0" : "#efe3c2");
        bg.addColorStop(1, hovered ? "#e2c885" : "#d4bd87");
      } else {
        bg.addColorStop(0, hovered ? "#f0d691" : "#3a4a44");
        bg.addColorStop(1, hovered ? "#b88d3a" : "#25332f");
      }
      roundRectPath(x, y, w, h, 2);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = hovered ? 1.5 : 1;
      ctx.strokeStyle = hovered ? "#f5e0a3" : "rgba(212, 175, 99, 0.52)";
      ctx.stroke();

      // Tiny ruby jewel rivet on bridge tag
      const jx = alignLeft ? x + 13 : x + w - 13;
      drawRubyJewel(jx, y + h * 0.5, 4.2, hovered);

      const tx = alignLeft ? x + 26 : x + 12;
      const maxTw = w - 38;
      ctx.textAlign = "left";
      ctx.fillStyle = hovered && !light ? "#1b160c" : (light ? "#6e521b" : "#d4af63");
      ctx.font = `600 9.5px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillText(code, tx, y + h * 0.42);

      ctx.fillStyle = hovered && !light ? "#1b160c" : (light ? "#1d2623" : "#f0ebe0");
      ctx.font = `600 ${isMobile ? 12 : 12.5}px "Noto Serif CJK SC", serif`;
      let shortTitle = title || "机芯检定笔记";
      while (ctx.measureText(shortTitle).width > maxTw && shortTitle.length > 3) {
        shortTitle = shortTitle.slice(0, -1);
      }
      if (shortTitle !== title && title.length > 3) shortTitle += "…";
      ctx.fillText(shortTitle, tx, y + h * 0.74);

      ctx.restore();
      registerHit(id, { type: "rect", x, y, w, h, cx: x + w / 2, cy: y }, title, code, href);
    }

    function drawPartTray(x, y, w, h) {
      const hovered = hoveredId === "tray-archives";
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = 14;
      roundRectPath(x, y, w, h, 3);
      ctx.fillStyle = light ? "#ede7d8" : "#22312e";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = hovered ? "#f0d48f" : "rgba(212, 175, 99, 0.45)";
      ctx.lineWidth = hovered ? 1.6 : 1;
      ctx.stroke();

      // Compartments
      const cols = 3;
      const rows = 2;
      const cw = (w - 16) / cols;
      const ch = (h - 28) / rows;
      ctx.font = `600 9px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillStyle = light ? "#7d5b1c" : "#d4af63";
      ctx.textAlign = "left";
      ctx.fillText("归档 · 零件盒", x + 8, y + 15);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const bx = x + 8 + c * cw + 2;
          const by = y + 21 + r * ch + 2;
          ctx.fillStyle = light ? "rgba(205, 195, 172, 0.55)" : "rgba(18, 28, 26, 0.7)";
          ctx.fillRect(bx, by, cw - 4, ch - 4);
          ctx.strokeStyle = "rgba(212, 175, 99, 0.25)";
          ctx.lineWidth = 0.7;
          ctx.strokeRect(bx, by, cw - 4, ch - 4);
          const yr = archives[idx] ? String(archives[idx].Year) : String(2026 - idx);
          ctx.fillStyle = light ? "#504a3e" : "#9fb0a9";
          ctx.font = `500 8.5px "Noto Sans Mono CJK SC", monospace`;
          ctx.fillText(yr.slice(-2), bx + 4, by + 11);
          // Tiny screw dot inside tray slot
          ctx.beginPath();
          ctx.arc(bx + cw * 0.56, by + ch * 0.58, 3, 0, Math.PI * 2);
          ctx.fillStyle = idx % 2 === 0 ? "#d4af63" : "#4d90c8";
          ctx.fill();
        }
      }
      ctx.restore();
      registerHit("tray-archives", { type: "rect", x, y, w, h, cx: x + w / 2, cy: y }, "零件归档托盘", "ARCHIVES", routes.archives);
    }

    function drawMemoSlips(x, y, w, h) {
      const hovered = hoveredId === "slips-memos";
      ctx.save();
      ctx.translate(x + w * 0.5, y + h * 0.5);
      // Back slip rotated
      ctx.save();
      ctx.rotate(-0.08);
      ctx.fillStyle = "#e3d9c3";
      ctx.fillRect(-w * 0.48, -h * 0.44, w * 0.96, h * 0.88);
      ctx.restore();
      // Front waxed slip
      ctx.rotate(hovered ? 0.01 : 0.03);
      ctx.shadowColor = "rgba(0,0,0,0.36)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#f2ecde";
      ctx.fillRect(-w * 0.48, -h * 0.46, w * 0.96, h * 0.92);
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = hovered ? "#b88b35" : "#cfc3a7";
      ctx.lineWidth = hovered ? 1.5 : 1;
      ctx.strokeRect(-w * 0.48, -h * 0.46, w * 0.96, h * 0.92);
      // Ruled lines
      ctx.strokeStyle = "rgba(92, 82, 62, 0.22)";
      ctx.lineWidth = 0.8;
      for (let ly = -h * 0.16; ly < h * 0.34; ly += 12) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.38, ly);
        ctx.lineTo(w * 0.38, ly);
        ctx.stroke();
      }
      // Brass pin
      ctx.beginPath();
      ctx.arc(0, -h * 0.34, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#c99f49";
      ctx.fill();
      ctx.fillStyle = "#3a3428";
      ctx.font = `600 10.5px "Noto Serif CJK SC", serif`;
      ctx.textAlign = "center";
      ctx.fillText("随记检定单", 0, -h * 0.18);
      ctx.font = `500 8.5px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillStyle = "#7a6f58";
      ctx.fillText(`MEMOS · ${memos.length || 6}`, 0, h * 0.34);
      ctx.restore();
      registerHit("slips-memos", { type: "rect", x, y, w, h, cx: x + w / 2, cy: y }, "蜡纸随记小条", "MEMOS", routes.memos);
    }

    function drawGemDish(cxD, cyD, r) {
      const hovered = hoveredId === "dish-tags";
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(cxD, cyD, r, 0, Math.PI * 2);
      ctx.fillStyle = light ? "#ede6d6" : "#1c2a27";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = hovered ? 2 : 1.3;
      ctx.strokeStyle = hovered ? "#f2d894" : "rgba(212, 175, 99, 0.55)";
      ctx.stroke();

      // 4 signature synthetic gems (红宝石 / 蓝钢 / 黄金 / 银丝)
      const colors = [
        ["#ff7f9f", "#c9254c", "#6c1026"],
        ["#8bc4f2", "#2b6fa8", "#133554"],
        ["#f7dfa0", "#c99c41", "#6d4e15"],
        ["#f4f7f8", "#a8b3b8", "#586266"]
      ];
      const offsets = [[-r * 0.38, -r * 0.22], [r * 0.38, -r * 0.22], [-r * 0.26, r * 0.28], [r * 0.28, r * 0.28]];
      offsets.forEach(([ox, oy], idx) => {
        const g = ctx.createRadialGradient(cxD + ox - 2, cyD + oy - 2, 1, cxD + ox, cyD + oy, r * 0.25);
        g.addColorStop(0, colors[idx][0]);
        g.addColorStop(0.5, colors[idx][1]);
        g.addColorStop(1, colors[idx][2]);
        ctx.beginPath();
        ctx.arc(cxD + ox, cyD + oy, r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "rgba(212, 175, 99, 0.65)";
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      ctx.fillStyle = light ? "#6e521b" : "#d4af63";
      ctx.font = `600 9px "Noto Sans Mono CJK SC", monospace`;
      ctx.textAlign = "center";
      ctx.fillText(`标签 · ${tags.length || 4}`, cxD, cyD + r + 14);
      ctx.restore();
      registerHit("dish-tags", { type: "circle", x: cxD, y: cyD, r: Math.max(r + 6, 26), cx: cxD, cy: cyD - r }, "宝石标签分类盘", "TAGS", routes.tags);
    }

    function drawSerialPlate(x, y, w, h) {
      const hovered = hoveredId === "plate-about";
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 12;
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, hovered ? "#f5dfa0" : "#e3c57c");
      g.addColorStop(0.5, "#c59a47");
      g.addColorStop(1, "#8c6925");
      roundRectPath(x, y, w, h, 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "#f9eac0";
      ctx.lineWidth = 1;
      ctx.stroke();
      drawBluedScrew(x + 9, y + 9, 3.2, 0.3);
      drawBluedScrew(x + w - 9, y + 9, 3.2, 1.2);
      drawBluedScrew(x + 9, y + h - 9, 3.2, 0.8);
      drawBluedScrew(x + w - 9, y + h - 9, 3.2, -0.4);
      ctx.fillStyle = "#1f190e";
      ctx.textAlign = "center";
      ctx.font = `700 10.5px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillText(caliberCode, x + w / 2, y + h * 0.44);
      ctx.font = `600 10px "Noto Serif CJK SC", serif`;
      ctx.fillText("关于铭牌 · 知予", x + w / 2, y + h * 0.76);
      ctx.restore();
      registerHit("plate-about", { type: "rect", x, y, w, h, cx: x + w / 2, cy: y }, "关于 · 机芯铭牌", "ABOUT", routes.about);
    }

    function drawLogsheet(x, y, w, h) {
      const hovered = hoveredId === "log-guestbook";
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = 12;
      roundRectPath(x, y, w, h, 2);
      ctx.fillStyle = light ? "#fcfaf2" : "#223431";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = hovered ? "#f0d48f" : "rgba(124, 182, 230, 0.45)";
      ctx.lineWidth = hovered ? 1.5 : 1;
      ctx.stroke();

      // Faint beat-rate waveform trace
      ctx.strokeStyle = light ? "#1f5f94" : "#7cb6e6";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const base = y + h * 0.56;
      for (let i = 0; i <= 28; i++) {
        const px = x + 10 + (i / 28) * (w - 20);
        const phase = i * 0.7 + (animateMotion ? timeSec * 1.4 : 0);
        const py = base + (i % 6 === 0 ? -9 : (i % 6 === 3 ? 6 : Math.sin(phase) * 1.5));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = light ? "#1d2623" : "#dce6ea";
      ctx.font = `600 10px "Noto Serif CJK SC", serif`;
      ctx.textAlign = "left";
      ctx.fillText("校表留言", x + 10, y + 17);
      ctx.font = `500 9px "Noto Sans Mono CJK SC", monospace`;
      ctx.fillStyle = light ? "#7d5b1c" : "#d4af63";
      ctx.textAlign = "right";
      ctx.fillText("+1.2 s/d", x + w - 10, y + 17);
      ctx.restore();
      registerHit("log-guestbook", { type: "rect", x, y, w, h, cx: x + w / 2, cy: y }, "校表留言记录", "GUESTBOOK", routes.guestbook);
    }

    function drawHallmarkSeals(x, y) {
      const hovered = hoveredId === "seals-links";
      ctx.save();
      const offsets = [[0, 0], [32, 10]];
      offsets.forEach(([ox, oy], idx) => {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 18, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? (hovered ? "#d93a5f" : "#9c213f") : (hovered ? "#f0d48f" : "#b8903e");
        ctx.shadowColor = "rgba(0,0,0,0.4)";
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "rgba(247, 231, 182, 0.7)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = "#faf3e3";
        ctx.font = `700 11px "Noto Serif CJK SC", serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(idx === 0 ? "友" : "链", x + ox, y + oy + 0.5);
      });
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = light ? "#6e521b" : "#d4af63";
      ctx.font = `600 9px "Noto Sans Mono CJK SC", monospace`;
      ctx.textAlign = "center";
      ctx.fillText(`工坊 · ${links.length || 5}`, x + 16, y + 40);
      ctx.restore();
      registerHit("seals-links", { type: "circle", x: x + 16, y: y + 6, r: 34, cx: x + 16, cy: y - 14 }, "同行工坊印记", "LINKS", routes.links);
    }

    if (isMobile) {
      // Portrait 390×844 layout: zero overlap, all hit targets >= 44px
      const pad = 16;
      const topY = Math.max(20, H * 0.04);
      drawPartTray(pad, topY, 152, 74);
      drawHallmarkSeals(W - pad - 56, topY + 28);

      // Post brass bridge tags (2 columns below movement)
      const tagY1 = cy + R * 1.26;
      const tagW = (W - pad * 2 - 12) / 2;
      const pShow = posts.slice(0, 4);
      pShow.forEach((p, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        drawBrassTag(
          "post-" + idx,
          pad + col * (tagW + 12),
          tagY1 + row * 56,
          tagW,
          46,
          "CAL-" + String(idx + 1).padStart(2, "0"),
          p.title,
          p.url,
          true
        );
      });

      const bottomY = Math.min(H - 156, tagY1 + 124);
      drawGemDish(pad + 44, bottomY + 26, 28);
      drawMemoSlips(W * 0.5 + 4, bottomY - 4, 114, 64);
      drawSerialPlate(pad, H - 72, 146, 44);
      drawLogsheet(pad + 158, H - 72, 152, 44);
    } else {
      // Desktop 1200×800+ spacious overhead bench layout
      const sideM = Math.max(30, W * 0.04);
      const topM = Math.max(30, H * 0.055);
      const botM = Math.max(34, H * 0.065);

      drawPartTray(sideM, topM, 174, 88);
      drawHallmarkSeals(W - sideM - 68, topM + 34);

      drawGemDish(sideM + 48, H - botM - 122, 36);
      drawSerialPlate(sideM, H - botM - 52, 166, 52);

      drawMemoSlips(W - sideM - 140, H * 0.44, 130, 100);
      drawLogsheet(W - sideM - 230, H - botM - 58, 168, 58);

      // Precision watchmaker tools resting in open bench space (zero tag overlap)
      drawScrewdriver(sideM + 12, H * 0.23, 126, 0.14, "#c93255");
      drawScrewdriver(sideM + 18, H * 0.285, 114, 0.08, "#2f6fa8");
      drawTweezers(W - sideM - 122, H * 0.22, 124, 2.66);

      // 5 post brass bridge tags fanning cleanly around the movement (zero overlap)
      const anchors = [
        [cx - R * 1.42 - 196, cy - R * 0.56, true],
        [cx - R * 1.48 - 196, cy + R * 0.04, true],
        [cx - R * 1.32 - 196, cy + R * 0.64, true],
        [cx + R * 1.42, cy - R * 0.68, false],
        [cx + R * 1.42, cy + R * 0.66, false]
      ];
      const tagW = Math.min(206, Math.max(152, W * 0.165));
      posts.slice(0, 5).forEach((p, idx) => {
        const [ax, ay, alignLeft] = anchors[idx];
        const tx = Math.max(sideM, Math.min(W - sideM - tagW, ax));
        const ty = Math.max(topM + 10, Math.min(H - botM - 58, ay));
        drawBrassTag("post-" + idx, tx, ty, tagW, 48, "CAL-" + String(idx + 1).padStart(2, "0"), p.title, p.url, alignLeft);
      });
    }
  }

  function findHit(px, py) {
    for (let i = hitTargets.length - 1; i >= 0; i--) {
      const h = hitTargets[i];
      const s = h.shape;
      if (s.type === "rect") {
        if (px >= s.x - 4 && px <= s.x + s.w + 4 && py >= s.y - 4 && py <= s.y + s.h + 4) return h;
      } else if (s.type === "circle") {
        const dx = px - s.x;
        const dy = py - s.y;
        if (dx * dx + dy * dy <= s.r * s.r) return h;
      }
    }
    return null;
  }

  function updateHoverPill(hit) {
    if (!pill || !pillCode || !pillTitle) return;
    if (!hit) {
      pill.classList.remove("is-visible");
      canvas.classList.remove("is-hovering");
      return;
    }
    pillCode.textContent = hit.code;
    pillTitle.textContent = hit.label;
    pill.style.left = Math.max(90, Math.min(W - 90, hit.shape.cx)) + "px";
    pill.style.top = Math.max(60, hit.shape.cy) + "px";
    pill.classList.add("is-visible");
    canvas.classList.add("is-hovering");
  }

  function frame(now) {
    const timeSec = (now - t0) * 0.001;
    const light = isLight();
    const isMobile = W < 700 || H > W * 1.15;

    const R = isMobile
      ? Math.min(W * 0.34, H * 0.19, 134)
      : Math.min(W * 0.22, H * 0.34, 218);
    const cx = W * 0.5;
    const cy = isMobile ? H * 0.35 : H * 0.49;

    drawMatBackground(light);
    drawWorkTrayRings(cx, cy, R, light);
    drawMovement(cx, cy, R, timeSec, light);
    drawInteractiveObjects(cx, cy, R, timeSec, light);

    requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    const hit = findHit(e.clientX, e.clientY);
    hoveredId = hit ? hit.id : null;
    updateHoverPill(hit);
  });

  canvas.addEventListener("pointerleave", function () {
    pointer.active = false;
    hoveredId = null;
    updateHoverPill(null);
  });

  canvas.addEventListener("click", function (e) {
    const hit = findHit(e.clientX, e.clientY);
    if (hit && hit.href) {
      window.location.href = hit.href;
    }
  });

  window.addEventListener("resize", resize);
  buildNoiseTile();
  resize();
  requestAnimationFrame(frame);
})();
