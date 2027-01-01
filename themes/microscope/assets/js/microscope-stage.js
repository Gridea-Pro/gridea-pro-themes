/* ==========================================================================
   Microscope · 玻片台 — Procedural Canvas 2D PBR-Style Stage Engine
   Renders brushed-aluminum bench, backlit condenser glow, micrometer reticle,
   frosted glass slides with H&E-inspired abstract cellular textures, steel
   spring clips, brass focus dial, and tactile object->route hitboxes.
   Zero external CDN dependencies.
   ========================================================================== */

(function () {
  "use strict";

  const STAIN_PALETTE = {
    indigo: {
      name: "靛",
      dot: "#3f5296",
      darkDot: "#8da2f2",
      base: "rgba(63, 82, 150, 0.20)",
      deep: "rgba(42, 56, 118, 0.56)",
      soft: "rgba(116, 138, 204, 0.28)",
      halo: "rgba(79, 108, 198, 0.32)"
    },
    emerald: {
      name: "翠",
      dot: "#1f7d6a",
      darkDot: "#5fd1b8",
      base: "rgba(31, 125, 106, 0.18)",
      deep: "rgba(20, 96, 80, 0.54)",
      soft: "rgba(86, 184, 160, 0.28)",
      halo: "rgba(46, 174, 146, 0.30)"
    },
    amber: {
      name: "琥",
      dot: "#b37422",
      darkDot: "#ebb765",
      base: "rgba(179, 116, 34, 0.18)",
      deep: "rgba(140, 82, 16, 0.52)",
      soft: "rgba(222, 172, 92, 0.28)",
      halo: "rgba(208, 146, 52, 0.30)"
    },
    coral: {
      name: "珊",
      dot: "#b9505e",
      darkDot: "#ee8c98",
      base: "rgba(185, 80, 94, 0.18)",
      deep: "rgba(148, 48, 66, 0.52)",
      soft: "rgba(228, 138, 148, 0.28)",
      halo: "rgba(212, 96, 112, 0.30)"
    }
  };

  const STAIN_KEYS = ["indigo", "emerald", "amber", "coral"];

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

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function pickStain(item, idx) {
    const text = ((item.category || "") + " " + (item.title || "") + " " + (item.tag || "")).toLowerCase();
    if (text.includes("细胞") || text.includes("核") || text.includes("基因")) return "indigo";
    if (text.includes("切片") || text.includes("血管") || text.includes("植物") || text.includes("显微")) return "emerald";
    if (text.includes("观察") || text.includes("光") || text.includes("实验") || text.includes("代谢")) return "amber";
    if (text.includes("记录") || text.includes("组织") || text.includes("病理") || text.includes("伊红")) return "coral";
    return STAIN_KEYS[idx % STAIN_KEYS.length];
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function initStage() {
    const canvas = document.getElementById("stage-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const hitLayer = document.getElementById("stage-hit-layer");
    const pill = document.getElementById("stage-pill");
    const pillDot = pill ? pill.querySelector(".stage-pill-dot") : null;
    const pillCode = pill ? pill.querySelector(".stage-pill-code") : null;
    const pillTitle = pill ? pill.querySelector(".stage-pill-title") : null;

    const rawData = window.__MICROSCOPE_STAGE__ || {};
    const posts = Array.isArray(rawData.posts) ? rawData.posts.slice(0, 9) : [];
    const labCode = rawData.labCode || "LAB-08";
    const stageTitleEn = rawData.stageTitleEn || "MICROSCOPE STAGE";
    const magnification = rawData.magnification || "40× / 0.65 NA";
    const siteName = rawData.siteName || "知予札记";
    const archivesYears = Array.isArray(rawData.years) && rawData.years.length ? rawData.years.slice(0, 3) : ["2026", "2025", "2024"];

    const state = {
      w: window.innerWidth,
      h: window.innerHeight,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      pointerX: window.innerWidth * 0.5,
      pointerY: window.innerHeight * 0.48,
      pointerActive: false,
      hoveredId: null,
      objects: [],
      brushedPattern: null
    };

    function createBrushedGrain() {
      const off = document.createElement("canvas");
      off.width = 240;
      off.height = 120;
      const octx = off.getContext("2d");
      const rng = mulberry32(8088);
      octx.clearRect(0, 0, off.width, off.height);
      for (let i = 0; i < 420; i++) {
        const y = rng() * off.height;
        const alpha = 0.014 + rng() * 0.025;
        octx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,38,54,${alpha})`;
        octx.fillRect(0, y, off.width, 0.7 + rng() * 0.6);
      }
      state.brushedPattern = ctx.createPattern(off, "repeat");
    }

    function computeLayout() {
      const W = state.w;
      const H = state.h;
      const objs = [];

      if (W <= 768) {
        state.objects = [];
        return;
      }

      const cx = W * 0.5;
      const cy = H * 0.48;
      const slideW = Math.min(Math.max(W * 0.168, 168), 228);
      const slideH = slideW * 0.34;

      // Center active specimen slide on the backlit condenser ring
      const heroW = Math.min(Math.max(W * 0.255, 250), 330);
      const heroH = heroW * 0.345;
      if (posts.length > 0) {
        const p = posts[0];
        objs.push({
          id: "post-0",
          kind: "slide",
          featured: true,
          href: p.link || (document.documentElement.dataset.postList || "/post/"),
          code: "SL-01",
          title: p.title || "未命名标本",
          meta: p.date || "",
          stain: pickStain(p, 0),
          x: cx - heroW / 2,
          y: cy - heroH / 2,
          w: heroW,
          h: heroH,
          rot: -0.025,
          seed: 101
        });
      }

      // Surrounding tray slides (top tray row + bottom tray row)
      const trayCoords = [
        { x: cx - slideW * 1.62, y: H * 0.165, rot: -0.02 },
        { x: cx - slideW * 0.50, y: H * 0.145, rot: 0.012 },
        { x: cx + slideW * 0.62, y: H * 0.17, rot: 0.024 },
        { x: cx - slideW * 1.72, y: H * 0.725, rot: 0.016 },
        { x: cx - slideW * 0.52, y: H * 0.745, rot: -0.012 },
        { x: cx + slideW * 0.66, y: H * 0.72, rot: -0.022 },
        { x: cx - heroW * 0.5 - slideW * 0.98, y: cy - slideH * 0.52, rot: -0.03 },
        { x: cx + heroW * 0.5 + slideW * 0.14, y: cy - slideH * 0.48, rot: 0.028 }
      ];

      for (let i = 1; i < posts.length && i - 1 < trayCoords.length; i++) {
        const p = posts[i];
        const slot = trayCoords[i - 1];
        objs.push({
          id: "post-" + i,
          kind: "slide",
          featured: false,
          href: p.link || (document.documentElement.dataset.postList || "/post/"),
          code: "SL-" + String(i + 1).padStart(2, "0"),
          title: p.title || "未命名标本",
          meta: p.date || "",
          stain: pickStain(p, i),
          x: Math.max(122, Math.min(W - 122 - slideW, slot.x)),
          y: Math.max(24, Math.min(H - 24 - slideH, slot.y)),
          w: slideW,
          h: slideH,
          rot: slot.rot,
          seed: 101 + i * 37
        });
      }

      // 1. Left margin vertical aluminum slide-storage racks by year -> /archives/
      objs.push({
        id: "obj-archives",
        kind: "rack",
        href: "/archives/",
        code: "ARC",
        title: "玻片归档架",
        meta: archivesYears.join(" / "),
        stain: "indigo",
        x: Math.max(18, W * 0.02),
        y: H * 0.25,
        w: Math.min(84, Math.max(66, W * 0.064)),
        h: Math.min(258, H * 0.34),
        rot: 0
      });

      // 2. Small ruled lab bench sticky tags -> /memos/
      objs.push({
        id: "obj-memos",
        kind: "memos",
        href: "/memos/",
        code: "MEM",
        title: "实验台便签 · 随记",
        meta: "观察速记",
        stain: "amber",
        x: Math.max(22, W * 0.025),
        y: H * 0.68,
        w: Math.min(116, W * 0.095),
        h: 82,
        rot: -0.04
      });

      // 3. Stain color-code dots (靛/翠/琥/珊) -> /tags/
      objs.push({
        id: "obj-tags",
        kind: "stains",
        href: "/tags/",
        code: "TAG",
        title: "染色编码 · 标签",
        meta: "靛 · 翠 · 琥 · 珊",
        stain: "coral",
        x: Math.max(22, W * 0.026),
        y: H * 0.065,
        w: 138,
        h: 52,
        rot: 0
      });

      // 4. Slide tray section dividers (细胞/切片/观察/记录) -> /categories/
      objs.push({
        id: "obj-categories",
        kind: "dividers",
        href: "/categories/",
        code: "CAT",
        title: "托盘分区 · 分类",
        meta: "细胞 / 切片 / 观察 / 记录",
        stain: "emerald",
        x: cx - 160,
        y: Math.max(16, H * 0.036),
        w: 320,
        h: 36,
        rot: 0
      });

      // 5. Engraved stainless-steel instrument spec plate -> /about/
      objs.push({
        id: "obj-about",
        kind: "specplate",
        href: "/about/",
        code: labCode,
        title: "仪器铭牌 · 关于",
        meta: siteName + " · " + magnification,
        stain: "indigo",
        x: W - Math.min(184, Math.max(150, W * 0.14)) - 22,
        y: Math.max(22, H * 0.055),
        w: Math.min(184, Math.max(150, W * 0.14)),
        h: 74,
        rot: 0
      });

      // 6. Side partner lab sample labels -> /links/
      objs.push({
        id: "obj-links",
        kind: "labels",
        href: "/links/",
        code: "LAB",
        title: "合作实验室 · 友链",
        meta: "交换样本标签",
        stain: "emerald",
        x: W - Math.min(110, Math.max(88, W * 0.082)) - 20,
        y: H * 0.28,
        w: Math.min(110, Math.max(88, W * 0.082)),
        h: 176,
        rot: 0.015
      });

      // 7. Open ruled lab observation logbook -> /guestbook/
      objs.push({
        id: "obj-guestbook",
        kind: "logbook",
        href: "/guestbook/",
        code: "LOG",
        title: "观察日志本 · 留言板",
        meta: "记录到访批注",
        stain: "coral",
        x: W - Math.min(156, Math.max(126, W * 0.12)) - 76,
        y: H - 108,
        w: Math.min(156, Math.max(126, W * 0.12)),
        h: 82,
        rot: 0.028
      });

      state.objects = objs;
    }

    function syncHitboxes() {
      if (!hitLayer) return;
      hitLayer.innerHTML = "";
      state.objects.forEach((obj) => {
        const a = document.createElement("a");
        a.className = "stage-hit";
        a.href = obj.href;
        a.setAttribute("aria-label", obj.title + (obj.meta ? " — " + obj.meta : ""));
        a.style.left = obj.x + "px";
        a.style.top = obj.y + "px";
        a.style.width = obj.w + "px";
        a.style.height = obj.h + "px";
        if (obj.rot) {
          a.style.transform = `rotate(${obj.rot}rad)`;
        }

        const enter = () => {
          state.hoveredId = obj.id;
          showPill(obj);
          draw();
        };
        const leave = () => {
          if (state.hoveredId === obj.id) state.hoveredId = null;
          hidePill();
          draw();
        };

        a.addEventListener("mouseenter", enter);
        a.addEventListener("focus", enter);
        a.addEventListener("mouseleave", leave);
        a.addEventListener("blur", leave);
        hitLayer.appendChild(a);
      });
    }

    function showPill(obj) {
      if (!pill) return;
      const stain = STAIN_PALETTE[obj.stain] || STAIN_PALETTE.indigo;
      if (pillDot) pillDot.style.background = isDark() ? stain.darkDot : stain.dot;
      if (pillCode) pillCode.textContent = obj.code;
      if (pillTitle) pillTitle.textContent = obj.title;
      const px = Math.max(110, Math.min(state.w - 110, obj.x + obj.w / 2));
      const py = Math.max(58, obj.y);
      pill.style.left = px + "px";
      pill.style.top = py + "px";
      pill.classList.add("is-visible");
    }

    function hidePill() {
      if (pill) pill.classList.remove("is-visible");
    }

    function drawBench(dark) {
      const W = state.w;
      const H = state.h;
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.06, W * 0.5, H * 0.48, Math.max(W, H) * 0.78);
      if (dark) {
        grad.addColorStop(0, "#173245");
        grad.addColorStop(0.42, "#0e1c28");
        grad.addColorStop(1, "#080f16");
      } else {
        grad.addColorStop(0, "#f3f9fc");
        grad.addColorStop(0.42, "#dae4ec");
        grad.addColorStop(1, "#bcc9d4");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (state.brushedPattern) {
        ctx.save();
        ctx.globalAlpha = dark ? 0.35 : 0.75;
        ctx.fillStyle = state.brushedPattern;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // Delicate millimeter / micrometer grid
      const step = W <= 768 ? 32 : 44;
      ctx.save();
      ctx.strokeStyle = dark ? "rgba(130, 200, 230, 0.06)" : "rgba(38, 62, 86, 0.065)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle ruled stage border & edge micrometer ticks (desktop)
      if (W > 768) {
        ctx.save();
        const pad = 12;
        ctx.strokeStyle = dark ? "rgba(148, 214, 240, 0.14)" : "rgba(36, 62, 86, 0.15)";
        ctx.lineWidth = 1;
        ctx.strokeRect(pad + 0.5, pad + 0.5, W - pad * 2 - 1, H - pad * 2 - 1);
        for (let x = 40; x < W - 40; x += 20) {
          const major = x % 100 === 0;
          ctx.beginPath();
          ctx.moveTo(x + 0.5, pad);
          ctx.lineTo(x + 0.5, pad + (major ? 10 : 5));
          ctx.moveTo(x + 0.5, H - pad);
          ctx.lineTo(x + 0.5, H - pad - (major ? 10 : 5));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function drawCondenser(dark) {
      const W = state.w;
      const H = state.h;
      const cx = W * 0.5;
      const cy = W <= 768 ? H * 0.36 : H * 0.48;
      const r = Math.min(W, H) * (W <= 768 ? 0.36 : 0.30);

      // Soft backlit optical glow
      const glow = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 1.48);
      if (dark) {
        glow.addColorStop(0, "rgba(116, 224, 238, 0.34)");
        glow.addColorStop(0.35, "rgba(56, 152, 184, 0.18)");
        glow.addColorStop(0.7, "rgba(24, 72, 98, 0.08)");
        glow.addColorStop(1, "rgba(8, 15, 22, 0)");
      } else {
        glow.addColorStop(0, "rgba(255, 255, 255, 0.96)");
        glow.addColorStop(0.38, "rgba(220, 244, 252, 0.68)");
        glow.addColorStop(0.72, "rgba(166, 206, 224, 0.22)");
        glow.addColorStop(1, "rgba(188, 204, 216, 0)");
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
      ctx.fill();

      // Machined anodized condenser ring bezel
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = dark ? "rgba(148, 224, 242, 0.38)" : "rgba(46, 76, 102, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
      ctx.strokeStyle = dark ? "rgba(130, 212, 234, 0.20)" : "rgba(46, 76, 102, 0.14)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reticle degree ticks
      for (let deg = 0; deg < 360; deg += 5) {
        const rad = (deg * Math.PI) / 180;
        const major = deg % 30 === 0;
        const med = deg % 15 === 0;
        const inner = r - (major ? 14 : med ? 9 : 5);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
        ctx.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
        ctx.strokeStyle = dark
          ? major ? "rgba(154, 228, 246, 0.44)" : "rgba(154, 228, 246, 0.18)"
          : major ? "rgba(42, 68, 92, 0.34)" : "rgba(42, 68, 92, 0.14)";
        ctx.lineWidth = major ? 1.3 : 0.8;
        ctx.stroke();
      }

      // Delicate optical crosshairs
      ctx.strokeStyle = dark ? "rgba(148, 224, 242, 0.18)" : "rgba(46, 76, 102, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.92, cy);
      ctx.lineTo(cx + r * 0.92, cy);
      ctx.moveTo(cx, cy - r * 0.92);
      ctx.lineTo(cx, cy + r * 0.92);
      ctx.stroke();
      ctx.restore();

      // Faint engraved scale readout near bottom arc
      ctx.save();
      ctx.font = '500 10px "JetBrains Mono", "SFMono-Regular", monospace';
      ctx.fillStyle = dark ? "rgba(164, 226, 244, 0.46)" : "rgba(46, 72, 96, 0.44)";
      ctx.textAlign = "center";
      ctx.fillText(stageTitleEn + "  ·  " + magnification, cx, cy + r * 0.67);
      ctx.restore();
    }

    function drawBrassDial(dark) {
      if (state.w <= 768) return;
      const dx = state.w + 26;
      const dy = state.h * 0.77;
      const rad = 76;

      ctx.save();
      const grad = ctx.createRadialGradient(dx - 24, dy - 24, 8, dx, dy, rad);
      grad.addColorStop(0, dark ? "#e0c282" : "#ead199");
      grad.addColorStop(0.55, dark ? "#9c7c3f" : "#b38f4f");
      grad.addColorStop(1, dark ? "#4a391c" : "#6d5428");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(dx, dy, rad, 0, Math.PI * 2);
      ctx.fill();

      // Knurled rim ticks
      ctx.strokeStyle = dark ? "rgba(30, 22, 10, 0.55)" : "rgba(62, 44, 18, 0.35)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(dx + Math.cos(a) * (rad - 11), dy + Math.sin(a) * (rad - 11));
        ctx.lineTo(dx + Math.cos(a) * rad, dy + Math.sin(a) * rad);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawCellularTexture(x, y, w, h, stainKey, seed, dark) {
      const stain = STAIN_PALETTE[stainKey] || STAIN_PALETTE.indigo;
      const rng = mulberry32(seed);
      ctx.save();
      roundedRectPath(ctx, x, y, w, h, 3);
      ctx.clip();

      // Translucent stain wash
      const wash = ctx.createLinearGradient(x, y, x + w, y + h);
      wash.addColorStop(0, stain.base);
      wash.addColorStop(0.5, stain.soft);
      wash.addColorStop(1, dark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.22)");
      ctx.fillStyle = wash;
      ctx.fillRect(x, y, w, h);

      // Abstract tissue ribbons / filaments
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const sy = y + h * (0.2 + rng() * 0.6);
        ctx.moveTo(x - 6, sy);
        ctx.bezierCurveTo(
          x + w * 0.3,
          sy + (rng() - 0.5) * h * 0.7,
          x + w * 0.7,
          sy + (rng() - 0.5) * h * 0.7,
          x + w + 6,
          y + h * (0.2 + rng() * 0.6)
        );
        ctx.strokeStyle = stain.soft;
        ctx.lineWidth = 5 + rng() * 7;
        ctx.stroke();
      }

      // H&E-inspired cell clusters & nuclei dots
      const count = 18 + Math.floor(rng() * 14);
      for (let i = 0; i < count; i++) {
        const cx = x + 8 + rng() * (w - 16);
        const cy = y + 6 + rng() * (h - 12);
        const cr = 2.6 + rng() * 6.4;

        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fillStyle = stain.soft;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx + (rng() - 0.5) * 2, cy + (rng() - 0.5) * 2, cr * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = dark ? stain.darkDot : stain.deep;
        ctx.globalAlpha = 0.65 + rng() * 0.3;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Coverslip sheen
      const sheen = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
      sheen.addColorStop(0, "rgba(255,255,255,0.34)");
      sheen.addColorStop(0.5, "rgba(255,255,255,0.06)");
      sheen.addColorStop(1, "rgba(255,255,255,0.18)");
      ctx.fillStyle = sheen;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    function drawSlide(obj, dark, hovered) {
      const stain = STAIN_PALETTE[obj.stain] || STAIN_PALETTE.indigo;
      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(obj.rot || 0);
      if (hovered) ctx.scale(1.03, 1.03);
      const x = -obj.w / 2;
      const y = -obj.h / 2;
      const w = obj.w;
      const h = obj.h;

      // Hover backlit halo under slide
      if (hovered || obj.featured) {
        ctx.save();
        ctx.shadowColor = hovered ? stain.halo : (dark ? "rgba(88, 206, 224, 0.32)" : "rgba(110, 184, 214, 0.45)");
        ctx.shadowBlur = hovered ? 30 : 20;
        roundedRectPath(ctx, x, y, w, h, 4);
        ctx.fillStyle = dark ? "rgba(28, 52, 70, 0.25)" : "rgba(255, 255, 255, 0.4)";
        ctx.fill();
        ctx.restore();
      }

      // Ground drop shadow
      ctx.save();
      ctx.shadowColor = dark ? "rgba(0, 0, 0, 0.58)" : "rgba(22, 44, 64, 0.22)";
      ctx.shadowBlur = hovered ? 24 : 14;
      ctx.shadowOffsetY = hovered ? 10 : 6;
      roundedRectPath(ctx, x, y, w, h, 4);
      ctx.fillStyle = dark ? "rgba(24, 42, 58, 0.66)" : "rgba(248, 253, 255, 0.72)";
      ctx.fill();
      ctx.restore();

      // Frosted glass rim refraction
      roundedRectPath(ctx, x, y, w, h, 4);
      ctx.strokeStyle = hovered
        ? (dark ? stain.darkDot : stain.dot)
        : (dark ? "rgba(164, 226, 248, 0.38)" : "rgba(255, 255, 255, 0.92)");
      ctx.lineWidth = hovered ? 1.8 : 1.3;
      ctx.stroke();

      // Inner etched glass border
      roundedRectPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 3);
      ctx.strokeStyle = dark ? "rgba(120, 188, 216, 0.16)" : "rgba(44, 72, 98, 0.14)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Paper end-label tab (left 30% of slide)
      const labelW = w * 0.31;
      roundedRectPath(ctx, x + 5, y + 5, labelW - 5, h - 10, 2);
      ctx.fillStyle = dark ? "#1e2c3a" : "#f5f1e8";
      ctx.fill();
      ctx.strokeStyle = dark ? "rgba(148, 206, 232, 0.22)" : "rgba(62, 72, 82, 0.18)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Stain color-code dot on paper label
      ctx.beginPath();
      ctx.arc(x + 14, y + 14, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = dark ? stain.darkDot : stain.dot;
      ctx.fill();

      // Accession code & short title on paper label
      ctx.fillStyle = dark ? "#a8c0d4" : "#5a6c7d";
      ctx.font = '600 9.5px "JetBrains Mono", "SFMono-Regular", monospace';
      ctx.textAlign = "left";
      ctx.fillText(obj.code, x + 22, y + 17);

      const shortTitle = (obj.title || "").slice(0, obj.featured ? 7 : 5);
      ctx.fillStyle = dark ? "#e5eff7" : "#1f2e3b";
      ctx.font = '500 ' + (obj.featured ? 11.5 : 10.5) + 'px "Noto Sans CJK SC", "PingFang SC", sans-serif';
      ctx.fillText(shortTitle, x + 10, y + h - 13);

      // Coverslip specimen window (right 64%)
      const winX = x + labelW + 5;
      const winY = y + 6;
      const winW = w - labelW - 11;
      const winH = h - 12;
      drawCellularTexture(winX, winY, winW, winH, obj.stain, obj.seed || 42, dark);

      roundedRectPath(ctx, winX, winY, winW, winH, 2);
      ctx.strokeStyle = dark ? "rgba(182, 232, 250, 0.28)" : "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Brushed stainless-steel spring clips on active center slide
      if (obj.featured) {
        drawSpringClip(x + w * 0.26, y - 16, 1, dark);
        drawSpringClip(x + w * 0.74, y + h + 16, -1, dark);
      }

      ctx.restore();
    }

    function drawSpringClip(px, py, dir, dark) {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, dir);

      // Steel arm shadow
      ctx.shadowColor = dark ? "rgba(0,0,0,0.6)" : "rgba(18,34,50,0.28)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;

      const grad = ctx.createLinearGradient(-12, 0, 12, 42);
      grad.addColorStop(0, dark ? "#4c6072" : "#dce5ec");
      grad.addColorStop(0.5, dark ? "#7c94a8" : "#f4f8fb");
      grad.addColorStop(1, dark ? "#2a3846" : "#9aaab8");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-7, -8);
      ctx.lineTo(7, -8);
      ctx.lineTo(5, 32);
      ctx.lineTo(0, 36);
      ctx.lineTo(-5, 32);
      ctx.closePath();
      ctx.fill();

      // Brass thumbscrew
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      const screw = ctx.createRadialGradient(-2, -10, 1, 0, -8, 9);
      screw.addColorStop(0, "#f0d9a2");
      screw.addColorStop(1, "#8f6f36");
      ctx.fillStyle = screw;
      ctx.beginPath();
      ctx.arc(0, -8, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(40,28,10,0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }

    function drawBenchObject(obj, dark, hovered) {
      ctx.save();
      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate(obj.rot || 0);
      if (hovered) ctx.scale(1.035, 1.035);
      const x = -obj.w / 2;
      const y = -obj.h / 2;
      const w = obj.w;
      const h = obj.h;

      if (obj.kind === "rack") {
        // Vertical aluminum slide storage rack
        roundedRectPath(ctx, x, y, w, h, 6);
        const grad = ctx.createLinearGradient(x, y, x + w, y);
        grad.addColorStop(0, dark ? "#1c2a38" : "#cfd9e1");
        grad.addColorStop(0.5, dark ? "#2a3b4c" : "#e9eff4");
        grad.addColorStop(1, dark ? "#16222e" : "#bac7d2");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = hovered ? (dark ? "#8da2f2" : "#3f5296") : (dark ? "rgba(148,206,232,0.28)" : "rgba(42,64,84,0.28)");
        ctx.lineWidth = hovered ? 1.6 : 1;
        ctx.stroke();

        // Rack slots & year labels
        const slots = 9;
        for (let i = 0; i < slots; i++) {
          const sy = y + 18 + i * ((h - 36) / slots);
          ctx.fillStyle = dark ? "#0d161f" : "#9db0bf";
          ctx.fillRect(x + 9, sy, w - 18, 4);
        }
        ctx.fillStyle = dark ? "#c8dce8" : "#2d4050";
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        archivesYears.slice(0, 3).forEach((yr, idx) => {
          ctx.fillText(yr, 0, y + 36 + idx * 72);
        });
      } else if (obj.kind === "memos") {
        // Ruled sticky note slip
        ctx.shadowColor = dark ? "rgba(0,0,0,0.5)" : "rgba(24,42,58,0.18)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 5;
        roundedRectPath(ctx, x, y, w, h, 3);
        ctx.fillStyle = dark ? "#1f2b36" : "#f7f3e8";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = hovered ? (dark ? "#ebb765" : "#b37422") : (dark ? "rgba(235,183,101,0.3)" : "rgba(68,82,94,0.22)");
        ctx.stroke();

        // Ruled lines
        ctx.strokeStyle = dark ? "rgba(160,196,220,0.12)" : "rgba(63,82,150,0.12)";
        for (let ly = y + 22; ly < y + h - 8; ly += 13) {
          ctx.beginPath();
          ctx.moveTo(x + 10, ly);
          ctx.lineTo(x + w - 10, ly);
          ctx.stroke();
        }
        // Tape strip
        ctx.fillStyle = dark ? "rgba(160,200,220,0.25)" : "rgba(182,202,216,0.58)";
        ctx.fillRect(-18, y - 5, 36, 10);

        ctx.fillStyle = dark ? "#e5edf4" : "#2b3b49";
        ctx.font = '500 11px "Noto Sans CJK SC", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText("随记", x + 12, y + 18);
      } else if (obj.kind === "stains") {
        // Stain reagent color-code wells
        roundedRectPath(ctx, x, y, w, h, 26);
        ctx.fillStyle = dark ? "rgba(18,31,44,0.72)" : "rgba(248,252,255,0.76)";
        ctx.fill();
        ctx.strokeStyle = hovered ? (dark ? "#ee8c98" : "#b9505e") : (dark ? "rgba(148,212,238,0.24)" : "rgba(42,68,90,0.18)");
        ctx.stroke();

        STAIN_KEYS.forEach((k, i) => {
          const sx = x + 22 + i * 31;
          const sy = 0;
          const pal = STAIN_PALETTE[k];
          ctx.beginPath();
          ctx.arc(sx, sy, 9.5, 0, Math.PI * 2);
          ctx.fillStyle = dark ? pal.darkDot : pal.dot;
          ctx.fill();
          ctx.fillStyle = dark ? "#0d161f" : "#ffffff";
          ctx.font = '600 9.5px "Noto Sans CJK SC", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(pal.name, sx, sy + 0.5);
        });
      } else if (obj.kind === "dividers") {
        // Anodized tray section divider tabs
        const cats = ["细胞", "切片", "观察", "记录"];
        const tw = (w - 18) / 4;
        cats.forEach((label, i) => {
          const tx = x + i * (tw + 6);
          roundedRectPath(ctx, tx, y, tw, h, 6);
          ctx.fillStyle = dark ? "rgba(24,40,54,0.78)" : "rgba(232,240,246,0.82)";
          ctx.fill();
          ctx.strokeStyle = hovered ? (dark ? "#5fd1b8" : "#1f7d6a") : (dark ? "rgba(148,212,238,0.26)" : "rgba(44,72,98,0.22)");
          ctx.stroke();
          ctx.fillStyle = dark ? "#d9e8f2" : "#263847";
          ctx.font = '500 11.5px "Noto Sans CJK SC", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, tx + tw / 2, 0.5);
        });
      } else if (obj.kind === "specplate") {
        // Engraved stainless-steel spec plate with corner rivets
        roundedRectPath(ctx, x, y, w, h, 6);
        const grad = ctx.createLinearGradient(x, y, x + w, y + h);
        grad.addColorStop(0, dark ? "#2a3948" : "#e5ecf1");
        grad.addColorStop(0.5, dark ? "#1a2632" : "#c8d4dd");
        grad.addColorStop(1, dark ? "#243240" : "#dde6ec");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = hovered ? (dark ? "#8da2f2" : "#3f5296") : (dark ? "rgba(156,214,240,0.34)" : "rgba(44,68,88,0.34)");
        ctx.stroke();

        // Corner rivets
        [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = dark ? "#7c92a6" : "#8092a1";
          ctx.fill();
        });

        ctx.fillStyle = dark ? "#d8e7f2" : "#1e2e3b";
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText(labCode + " · " + siteName, 0, -6);
        ctx.fillStyle = dark ? "#90a8bc" : "#4b6072";
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.fillText(magnification, 0, 14);
      } else if (obj.kind === "labels") {
        // Partner lab sample label strip
        for (let i = 0; i < 3; i++) {
          const ly = y + i * 60;
          roundedRectPath(ctx, x, ly, w, 50, 5);
          ctx.fillStyle = dark ? "#1d2b38" : "#f4f1ea";
          ctx.fill();
          ctx.strokeStyle = hovered ? (dark ? "#5fd1b8" : "#1f7d6a") : (dark ? "rgba(148,212,238,0.24)" : "rgba(56,74,90,0.24)");
          ctx.stroke();

          ctx.fillStyle = dark ? "#5fd1b8" : "#1f7d6a";
          ctx.fillRect(x + 8, ly + 10, 4, 30);
          ctx.fillStyle = dark ? "#d8e6f2" : "#253543";
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.textAlign = "left";
          ctx.fillText("L-0" + (i + 1), x + 18, ly + 22);
          ctx.fillStyle = dark ? "#8da4b8" : "#5e7284";
          ctx.font = '500 10px "Noto Sans CJK SC", sans-serif';
          ctx.fillText(i === 0 ? "友链" : i === 1 ? "协作" : "样本", x + 18, ly + 38);
        }
      } else if (obj.kind === "logbook") {
        // Open ruled lab observation logbook
        ctx.shadowColor = dark ? "rgba(0,0,0,0.5)" : "rgba(22,40,58,0.22)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
        roundedRectPath(ctx, x, y, w, h, 4);
        ctx.fillStyle = dark ? "#1a2835" : "#f9f7f2";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = hovered ? (dark ? "#ee8c98" : "#b9505e") : (dark ? "rgba(156,214,240,0.3)" : "rgba(48,68,86,0.28)");
        ctx.stroke();

        // Spine crease
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(0, y + h);
        ctx.strokeStyle = dark ? "rgba(156,214,240,0.28)" : "rgba(48,68,86,0.25)";
        ctx.stroke();

        // Ruled pages
        ctx.strokeStyle = dark ? "rgba(148,198,224,0.12)" : "rgba(63,82,150,0.11)";
        for (let ly = y + 18; ly < y + h - 8; ly += 11) {
          ctx.beginPath();
          ctx.moveTo(x + 8, ly);
          ctx.lineTo(-7, ly);
          ctx.moveTo(7, ly);
          ctx.lineTo(x + w - 8, ly);
          ctx.stroke();
        }
        ctx.fillStyle = dark ? "#dce9f2" : "#263644";
        ctx.font = '500 10.5px "Noto Sans CJK SC", sans-serif';
        ctx.textAlign = "center";
        ctx.fillText("日志本", -w * 0.25, y + 16);
      }

      ctx.restore();
    }

    function drawPointerGlow(dark) {
      if (!state.pointerActive || state.w <= 768) return;
      const g = ctx.createRadialGradient(state.pointerX, state.pointerY, 4, state.pointerX, state.pointerY, 180);
      g.addColorStop(0, dark ? "rgba(96, 212, 232, 0.14)" : "rgba(255, 255, 255, 0.34)");
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(state.pointerX, state.pointerY, 180, 0, Math.PI * 2);
      ctx.fill();
    }

    function draw() {
      const dark = isDark();
      ctx.save();
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      drawBench(dark);
      drawCondenser(dark);
      drawBrassDial(dark);
      drawPointerGlow(dark);

      if (state.w > 768) {
        // Draw secondary bench objects first
        state.objects.forEach((obj) => {
          if (obj.kind !== "slide") {
            drawBenchObject(obj, dark, state.hoveredId === obj.id);
          }
        });
        // Draw tray slides next, featured center slide last so spring clips stay crisp on top
        state.objects.forEach((obj) => {
          if (obj.kind === "slide" && !obj.featured) {
            drawSlide(obj, dark, state.hoveredId === obj.id);
          }
        });
        state.objects.forEach((obj) => {
          if (obj.kind === "slide" && obj.featured) {
            drawSlide(obj, dark, state.hoveredId === obj.id);
          }
        });
      }

      ctx.restore();
    }

    function resize() {
      state.w = window.innerWidth;
      state.h = window.innerHeight;
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.w * state.dpr);
      canvas.height = Math.round(state.h * state.dpr);
      canvas.style.width = state.w + "px";
      canvas.style.height = state.h + "px";
      createBrushedGrain();
      computeLayout();
      syncHitboxes();
      draw();
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => {
      if (rawData.enableCondenserGlow === false) return;
      state.pointerX = e.clientX;
      state.pointerY = e.clientY;
      state.pointerActive = true;
      draw();
    });
    window.addEventListener("mouseleave", () => {
      state.pointerActive = false;
      draw();
    });

    // Re-render when dark/light field changes
    const themeObs = new MutationObserver(() => draw());
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    resize();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStage);
  } else {
    initStage();
  }
})();
