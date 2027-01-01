(function () {
  "use strict";

  const dataEl = document.getElementById("loupe-tray-data");
  if (!dataEl) return;

  let payload = {};
  try {
    payload = JSON.parse(dataEl.textContent || "{}");
  } catch (e) {
    payload = {};
  }

  const canvas = document.getElementById("loupe-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  const tooltipEl = document.getElementById("loupe-tooltip");
  const tooltipTitle = document.getElementById("loupe-tooltip-title");
  const tooltipMeta = document.getElementById("loupe-tooltip-meta");
  const sparkleMode = (payload.sparkleIntensity || "normal").toLowerCase();
  const sparkleScale = sparkleMode === "subtle" ? 0.55 : sparkleMode === "vivid" ? 1.45 : 1.0;

  const GEM_PALETTES = {
    sapphire: {
      name: "蓝宝",
      deep: "#0b1d4a",
      mid: "#1f4ea8",
      bright: "#5e98f2",
      spec: "#dcebff",
      caustic: "rgba(96, 158, 255, 0.24)",
      rim: "#88baff"
    },
    emerald: {
      name: "祖母绿",
      deep: "#062b1c",
      mid: "#127a51",
      bright: "#34d18e",
      spec: "#d6ffeb",
      caustic: "rgba(48, 214, 142, 0.22)",
      rim: "#75f0b8"
    },
    morganite: {
      name: "摩根",
      deep: "#5e2d39",
      mid: "#c47484",
      bright: "#f2bac4",
      spec: "#fff0f3",
      caustic: "rgba(244, 178, 192, 0.24)",
      rim: "#ffd4dc"
    },
    citrine: {
      name: "黄晶",
      deep: "#542a04",
      mid: "#bd6d12",
      bright: "#f5b83d",
      spec: "#fff4cf",
      caustic: "rgba(248, 184, 58, 0.26)",
      rim: "#ffdf8c"
    },
    diamond: {
      name: "白钻",
      deep: "#556173",
      mid: "#b7c4d6",
      bright: "#e8effa",
      spec: "#ffffff",
      caustic: "rgba(220, 236, 255, 0.28)",
      rim: "#ffffff"
    }
  };

  const posts = Array.isArray(payload.posts) ? payload.posts.slice(0, 6) : [];
  const years = Array.isArray(payload.archiveYears) ? payload.archiveYears.slice(0, 4) : ["2026", "2025"];
  const memosCount = typeof payload.memosCount === "number" ? payload.memosCount : 0;
  const tagsCount = typeof payload.tagsCount === "number" ? payload.tagsCount : 0;
  const linksCount = typeof payload.linksCount === "number" ? payload.linksCount : 0;
  const siteTitle = payload.siteTitle || "知予札记";
  const hallmark = payload.hallmark || "Au750 · ZY";

  let width = 1200;
  let height = 800;
  let dpr = 1;
  let isMobile = false;

  let pointer = { x: 0.5, y: 0.42, active: false, tx: 0.5, ty: 0.42 };
  let hoveredItem = null;
  let hitItems = [];
  let sparkles = [];
  let velvetPattern = null;
  let velvetCanvas = null;
  let rafId = null;
  let startTime = performance.now();

  function buildVelvetTexture() {
    const size = 256;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const octx = off.getContext("2d");
    const img = octx.createImageData(size, size);
    const data = img.data;
    let seed = 48271;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let i = 0; i < data.length; i += 4) {
      const n = (rand() - 0.5) * 18;
      const base = 24 + n;
      data[i] = Math.max(8, Math.min(48, base));
      data[i + 1] = Math.max(8, Math.min(50, base + 1));
      data[i + 2] = Math.max(11, Math.min(56, base + 4));
      data[i + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    // Fine suede brush fibers
    octx.strokeStyle = "rgba(255,255,255,0.018)";
    octx.lineWidth = 0.7;
    for (let i = 0; i < 160; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 3 + rand() * 8;
      const ang = (rand() - 0.5) * 0.5 + 0.25;
      octx.beginPath();
      octx.moveTo(x, y);
      octx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      octx.stroke();
    }
    velvetCanvas = off;
    velvetPattern = ctx.createPattern(off, "repeat");
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    isMobile = width < 768;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!velvetPattern) buildVelvetTexture();
    buildLayout();
  }

  function pickGemType(idx, post) {
    const order = ["sapphire", "emerald", "morganite", "citrine", "diamond", "sapphire"];
    const tagStr = (post && post.tag ? String(post.tag) : "").toLowerCase();
    if (tagStr.includes("蓝") || tagStr.includes("sapphire")) return "sapphire";
    if (tagStr.includes("绿") || tagStr.includes("emerald")) return "emerald";
    if (tagStr.includes("粉") || tagStr.includes("摩根") || tagStr.includes("morgan")) return "morganite";
    if (tagStr.includes("黄") || tagStr.includes("citrine") || tagStr.includes("金")) return "citrine";
    if (tagStr.includes("钻") || tagStr.includes("白") || tagStr.includes("diamond")) return "diamond";
    return order[idx % order.length];
  }

  function buildLayout() {
    hitItems = [];
    const W = width;
    const H = height;
    const u = Math.min(W, H) / 100;

    if (!isMobile) {
      // Desktop 1200x800+ panoramic overhead grading tray
      const padX = W * 0.048;
      const padY = H * 0.058;

      // 1. Archive velvet drawers (upper left)
      hitItems.push({
        id: "archives",
        kind: "archives",
        url: "/archives/",
        title: "编号暗绒抽屉 · 归档",
        meta: (years.length ? years[0] + "–" + years[years.length - 1] : "历年") + " · " + (payload.totalPosts || posts.length) + " 篇",
        x: padX + W * 0.02,
        y: padY + H * 0.025,
        w: Math.max(150, W * 0.165),
        h: Math.max(122, H * 0.175)
      });

      // 2. Cut / Mineral color badges (top center-left)
      hitItems.push({
        id: "tags",
        kind: "badges",
        url: "/tags/",
        title: "切工与矿物色标 · 标签",
        meta: "蓝宝 / 祖母绿 / 摩根 / 黄晶 · " + tagsCount + " 枚",
        x: W * 0.255,
        y: padY + H * 0.028,
        w: Math.max(210, W * 0.205),
        h: Math.max(78, H * 0.105)
      });

      // 3. Categories bezel bar (top center-right)
      hitItems.push({
        id: "categories",
        kind: "categories",
        url: "/categories/",
        title: "宝石分盘目录 · 分类",
        meta: (payload.categoriesCount || 0) + " 个分盘",
        x: W * 0.50,
        y: padY + H * 0.028,
        w: Math.max(175, W * 0.17),
        h: Math.max(74, H * 0.095)
      });

      // 4. Jeweler's Loupe (upper right, decorative + subtle inspect lens -> /blog/)
      hitItems.push({
        id: "loupe",
        kind: "loupe",
        url: (document.documentElement.dataset.postList || "/post/"),
        title: "10× 鉴定放大镜 · 全部文章",
        meta: "展开钻包总账",
        x: W * 0.74,
        y: padY + H * 0.03,
        w: Math.max(155, W * 0.17),
        h: Math.max(155, H * 0.22)
      });

      // 5. Centerpiece: Folded White Parcel Papers & Gem Tray Slots (posts)
      const parcelPositions = [
        { cx: 0.305, cy: 0.385, rot: -0.055, gem: "sapphire", cut: "oval" },
        { cx: 0.50,  cy: 0.365, rot: 0.025,  gem: "emerald",  cut: "emerald" },
        { cx: 0.68,  cy: 0.425, rot: 0.068,  gem: "morganite", cut: "cushion" },
        { cx: 0.385, cy: 0.62,  rot: -0.032, gem: "citrine",  cut: "round" },
        { cx: 0.59,  cy: 0.645, rot: 0.04,   gem: "diamond",  cut: "round" },
        { cx: 0.21,  cy: 0.57,  rot: -0.08,  gem: "sapphire", cut: "cushion" }
      ];
      const pw = Math.max(118, Math.min(168, W * 0.125));
      const ph = pw * 0.73;

      const slotCount = Math.max(1, Math.min(posts.length || 4, 5));
      for (let i = 0; i < slotCount; i++) {
        const p = posts[i] || {
          title: "未封口钻包 #" + (i + 1),
          url: (document.documentElement.dataset.postList || "/post/"),
          carat: (0.82 + i * 0.37).toFixed(2) + " ct",
          lot: "LOT-" + String(104 + i)
        };
        const slot = parcelPositions[i];
        const gemType = pickGemType(i, p);
        hitItems.push({
          id: "post-" + i,
          kind: "parcel",
          url: p.url || (document.documentElement.dataset.postList || "/post/"),
          title: p.title,
          meta: (p.carat || (0.85 + i * 0.42).toFixed(2) + " ct") + " · " + (GEM_PALETTES[gemType].name) + (p.date ? " · " + p.date : ""),
          x: W * slot.cx - pw / 2,
          y: H * slot.cy - ph / 2,
          w: pw,
          h: ph,
          cx: W * slot.cx,
          cy: H * slot.cy,
          rot: slot.rot,
          gemType: gemType,
          cut: slot.cut,
          lot: p.lot || ("№ " + String(i + 1).padStart(2, "0")),
          carat: p.carat || (0.88 + i * 0.46).toFixed(2) + " ct",
          shortLabel: p.shortDate || (p.date ? p.date.slice(5) : "Au750")
        });
      }

      // 6. Bench Memo Slips (lower left)
      hitItems.push({
        id: "memos",
        kind: "memos",
        url: "/memos/",
        title: "台面随记便笺 · 随记",
        meta: memosCount + " 则工坊碎语",
        x: padX + W * 0.015,
        y: H * 0.725,
        w: Math.max(138, W * 0.145),
        h: Math.max(108, H * 0.16)
      });

      // 7. Partner Atelier Hallmark Card (mid left-bottom)
      hitItems.push({
        id: "links",
        kind: "hallmark",
        url: "/links/",
        title: "合作工坊字印 · 友链",
        meta: linksCount + " 家同行工坊",
        x: W * 0.24,
        y: H * 0.79,
        w: Math.max(150, W * 0.14),
        h: Math.max(82, H * 0.11)
      });

      // 8. Engraved Brushed-Gold Bench Plaque (bottom center)
      hitItems.push({
        id: "about",
        kind: "plaque",
        url: "/about/",
        title: siteTitle + " · 工坊铭牌",
        meta: "关于作者 · " + hallmark,
        x: W * 0.425,
        y: H * 0.805,
        w: Math.max(176, W * 0.17),
        h: Math.max(76, H * 0.095)
      });

      // 9. Open Client Bespoke-Commission Sketch Book (lower right)
      hitItems.push({
        id: "guestbook",
        kind: "sketchbook",
        url: "/guestbook/",
        title: "定制委托手绘本 · 留言板",
        meta: "落下尺寸与心意",
        x: W * 0.735,
        y: H * 0.675,
        w: Math.max(190, W * 0.195),
        h: Math.max(145, H * 0.215)
      });
    } else {
      // Portrait Mobile Layout (390×844) — clean vertical jeweler tray, all >=44px hit targets
      const m = 16;
      const innerW = W - m * 2;

      // Top row: Archive drawer + Loupe
      hitItems.push({
        id: "archives",
        kind: "archives",
        url: "/archives/",
        title: "编号暗绒抽屉 · 归档",
        meta: (payload.totalPosts || posts.length) + " 篇",
        x: m,
        y: 26,
        w: innerW * 0.50,
        h: 96
      });
      hitItems.push({
        id: "loupe",
        kind: "loupe",
        url: (document.documentElement.dataset.postList || "/post/"),
        title: "鉴定放大镜 · 全部文章",
        meta: "钻包总账",
        x: m + innerW * 0.54,
        y: 20,
        w: innerW * 0.46,
        h: 108
      });

      // Mineral color badges row
      hitItems.push({
        id: "tags",
        kind: "badges",
        url: "/tags/",
        title: "切工与矿物色标 · 标签",
        meta: tagsCount + " 枚",
        x: m,
        y: 138,
        w: innerW * 0.62,
        h: 64
      });
      hitItems.push({
        id: "categories",
        kind: "categories",
        url: "/categories/",
        title: "宝石分盘 · 分类",
        meta: (payload.categoriesCount || 0) + " 个分盘",
        x: m + innerW * 0.66,
        y: 138,
        w: innerW * 0.34,
        h: 64
      });

      // Center 2x2 parcel papers grid
      const mSlots = [
        { x: m, y: 224, rot: -0.04, gem: "sapphire", cut: "oval" },
        { x: m + innerW * 0.52, y: 234, rot: 0.035, gem: "emerald", cut: "emerald" },
        { x: m + 4, y: 364, rot: 0.025, gem: "morganite", cut: "cushion" },
        { x: m + innerW * 0.51, y: 374, rot: -0.035, gem: "citrine", cut: "round" }
      ];
      const pw = innerW * 0.47;
      const ph = 112;
      const slotCount = Math.min(posts.length || 4, 4);
      for (let i = 0; i < slotCount; i++) {
        const p = posts[i] || { title: "钻包 #" + (i + 1), url: (document.documentElement.dataset.postList || "/post/") };
        const s = mSlots[i];
        const gemType = pickGemType(i, p);
        hitItems.push({
          id: "post-" + i,
          kind: "parcel",
          url: p.url || (document.documentElement.dataset.postList || "/post/"),
          title: p.title,
          meta: (p.carat || (0.85 + i * 0.42).toFixed(2) + " ct") + " · " + GEM_PALETTES[gemType].name,
          x: s.x,
          y: s.y,
          w: pw,
          h: ph,
          cx: s.x + pw / 2,
          cy: s.y + ph / 2,
          rot: s.rot,
          gemType: gemType,
          cut: s.cut,
          lot: p.lot || ("№ " + String(i + 1).padStart(2, "0")),
          carat: p.carat || (0.88 + i * 0.46).toFixed(2) + " ct",
          shortLabel: p.shortDate || (p.date ? p.date.slice(5) : "Au750")
        });
      }

      // Lower tools: memos + hallmark + plaque + sketchbook
      hitItems.push({
        id: "memos",
        kind: "memos",
        url: "/memos/",
        title: "台面随记便笺 · 随记",
        meta: memosCount + " 则",
        x: m,
        y: 522,
        w: innerW * 0.46,
        h: 92
      });
      hitItems.push({
        id: "links",
        kind: "hallmark",
        url: "/links/",
        title: "合作工坊 · 友链",
        meta: linksCount + " 家",
        x: m + innerW * 0.52,
        y: 526,
        w: innerW * 0.48,
        h: 82
      });
      hitItems.push({
        id: "about",
        kind: "plaque",
        url: "/about/",
        title: siteTitle + " · 工坊铭牌",
        meta: hallmark,
        x: m,
        y: 636,
        w: innerW * 0.52,
        h: 72
      });
      hitItems.push({
        id: "guestbook",
        kind: "sketchbook",
        url: "/guestbook/",
        title: "定制委托本 · 留言",
        meta: "留言板",
        x: m + innerW * 0.55,
        y: 626,
        w: innerW * 0.45,
        h: 112
      });
    }

    // Store subtle ambient sparkle anchors on the gems
    sparkles = [];
    hitItems.forEach((it) => {
      if (it.kind === "parcel") {
        sparkles.push({
          x: it.cx + (it.w * 0.24),
          y: it.cy - (it.h * 0.08),
          phase: Math.random() * Math.PI * 2,
          speed: 1.1 + Math.random() * 0.9,
          color: GEM_PALETTES[it.gemType].spec,
          itemId: it.id
        });
      }
    });
  }

  function roundedRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBackground(t) {
    const W = width;
    const H = height;

    // Base charcoal slate table perimeter
    ctx.fillStyle = "#0e0f12";
    ctx.fillRect(0, 0, W, H);

    // Velvet pattern fill
    const padX = isMobile ? 6 : Math.max(22, W * 0.028);
    const padY = isMobile ? 6 : Math.max(20, H * 0.032);
    const tw = W - padX * 2;
    const th = H - padY * 2;

    // Outer recessed walnut/slate bezel shadow
    ctx.save();
    roundedRect(padX, padY, tw, th, isMobile ? 10 : 14);
    ctx.fillStyle = "#181a1f";
    ctx.fill();
    if (velvetPattern) {
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = velvetPattern;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Overhead 5500K daylight grading spotlight following pointer subtly
    const lx = W * (0.48 + (pointer.x - 0.5) * 0.22);
    const ly = H * (0.40 + (pointer.y - 0.5) * 0.22);
    const spot = ctx.createRadialGradient(lx, ly, 20, lx, ly, Math.max(W, H) * 0.72);
    spot.addColorStop(0, "rgba(74, 80, 96, 0.36)");
    spot.addColorStop(0.38, "rgba(38, 42, 52, 0.16)");
    spot.addColorStop(0.75, "rgba(14, 15, 19, 0.42)");
    spot.addColorStop(1, "rgba(6, 7, 9, 0.78)");
    ctx.fillStyle = spot;
    ctx.fill();

    // Inner recessed lip bevel
    ctx.lineWidth = 1.25;
    const bevel = ctx.createLinearGradient(padX, padY, padX + tw, padY + th);
    bevel.addColorStop(0, "rgba(218, 196, 150, 0.30)");
    bevel.addColorStop(0.5, "rgba(92, 96, 108, 0.18)");
    bevel.addColorStop(1, "rgba(201, 168, 108, 0.28)");
    ctx.strokeStyle = bevel;
    ctx.stroke();

    // Delicate inner grading grid hairlines (barely perceptible)
    ctx.strokeStyle = "rgba(214, 196, 160, 0.045)";
    ctx.lineWidth = 0.75;
    const step = isMobile ? 48 : 80;
    for (let x = padX + step; x < padX + tw; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, padY + 12);
      ctx.lineTo(x, padY + th - 12);
      ctx.stroke();
    }
    for (let y = padY + step; y < padY + th; y += step) {
      ctx.beginPath();
      ctx.moveTo(padX + 12, y);
      ctx.lineTo(padX + tw - 12, y);
      ctx.stroke();
    }

    // Subtle corner miter marks
    const cornerLen = isMobile ? 12 : 20;
    ctx.strokeStyle = "rgba(212, 180, 118, 0.32)";
    ctx.lineWidth = 1;
    const corners = [
      [padX + 10, padY + 10, 1, 1],
      [padX + tw - 10, padY + 10, -1, 1],
      [padX + 10, padY + th - 10, 1, -1],
      [padX + tw - 10, padY + th - 10, -1, -1]
    ];
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * cornerLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * cornerLen);
      ctx.stroke();
    });

    // Ambient subtle dispersion shimmer line across velvet
    const wave = Math.sin(t * 0.0005) * 0.06;
    const caust = ctx.createLinearGradient(0, H * (0.2 + wave), W, H * (0.8 - wave));
    caust.addColorStop(0, "rgba(255,255,255,0)");
    caust.addColorStop(0.5, "rgba(220, 200, 160, 0.028)");
    caust.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = caust;
    ctx.fill();

    ctx.restore();
  }

  function drawDecorativeTools() {
    const W = width;
    const H = height;

    if (!isMobile) {
      // Brass sliding stone-gauge (upper-left to center-left resting diagonally)
      drawCaliper(W * 0.075, H * 0.33, Math.min(240, W * 0.195), -0.14);

      // Ring sizing rings cluster (left lower-mid)
      drawSizingRings(W * 0.14, H * 0.565);

      // Emerald-green lost-wax carving ring blank (upper center-right)
      drawWaxRing(W * 0.695, H * 0.255, 22);

      // Empty rose-gold 4-prong collet setting near bottom-left of parcel 4
      drawEmptySetting(W * 0.69, H * 0.72, 14);
      drawLooseGem(W * 0.24, H * 0.255, 11, "sapphire", "round", false, 0);
      drawLooseGem(W * 0.85, H * 0.44, 10, "citrine", "oval", false, 0);
      drawLooseGem(W * 0.89, H * 0.51, 8, "diamond", "round", false, 0);
    } else {
      // Compact mobile caliper along right edge below badges
      drawCaliper(W * 0.06, 492, 92, 0.02);
      drawLooseGem(W * 0.87, 342, 9, "diamond", "round", false, 0);
      drawWaxRing(W * 0.50, 499, 12);
    }
  }

  function drawCaliper(x, y, len, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Shadow
    ctx.shadowColor = "rgba(0,0,0,0.52)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 7;

    const beamH = 16;
    const brass = ctx.createLinearGradient(0, 0, len, beamH);
    brass.addColorStop(0, "#9b7a42");
    brass.addColorStop(0.28, "#e3c584");
    brass.addColorStop(0.55, "#b38d4f");
    brass.addColorStop(0.85, "#d8ba7b");
    brass.addColorStop(1, "#7d5e2d");

    // Fixed jaw
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(10, 44);
    ctx.lineTo(2, 44);
    ctx.closePath();
    ctx.fill();

    // Sliding jaw
    ctx.beginPath();
    ctx.moveTo(len * 0.40, 0);
    ctx.lineTo(len * 0.40 + 18, 0);
    ctx.lineTo(len * 0.40 + 10, 44);
    ctx.lineTo(len * 0.40 + 2, 44);
    ctx.closePath();
    ctx.fill();

    // Main ruler beam
    roundedRect(0, 0, len, beamH, 2.5);
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Engraved mm ticks
    ctx.strokeStyle = "rgba(38, 28, 12, 0.72)";
    ctx.lineWidth = 0.85;
    const steps = Math.floor((len - 20) / 7);
    for (let i = 0; i <= steps; i++) {
      const tx = 14 + i * 7;
      const major = i % 5 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, beamH);
      ctx.lineTo(tx, beamH - (major ? 8 : 4.5));
      ctx.stroke();
    }

    // Knurled thumb screw
    ctx.fillStyle = "#c9a768";
    ctx.beginPath();
    ctx.arc(len * 0.44, -4, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(32,24,10,0.6)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.restore();
  }

  function drawSizingRings(cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    const rings = [
      { r: 30, ox: -8, oy: -4, label: "15" },
      { r: 24, ox: 20, oy: 18, label: "13" },
      { r: 19, ox: -16, oy: 34, label: "11" }
    ];
    rings.forEach((rg) => {
      ctx.save();
      ctx.translate(rg.ox, rg.oy);
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      const grad = ctx.createLinearGradient(-rg.r, -rg.r, rg.r, rg.r);
      grad.addColorStop(0, "#7f8694");
      grad.addColorStop(0.35, "#dce2ec");
      grad.addColorStop(0.65, "#8e96a3");
      grad.addColorStop(1, "#4e5563");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowColor = "transparent";

      ctx.fillStyle = "rgba(218, 198, 154, 0.55)";
      ctx.font = "500 8px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rg.label, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawWaxRing(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = "rgba(0,0,0,0.52)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;

    // Green Ferris-style carving wax ring blank
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r * 1.25);
    grad.addColorStop(0, "#2d8f6e");
    grad.addColorStop(0.55, "#15543f");
    grad.addColorStop(1, "#0b2d21");

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2, true);
    ctx.fillStyle = grad;
    ctx.fill("evenodd");

    // Carved seat crown flat on top
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#3ba982";
    ctx.fillRect(-r * 0.32, -r * 1.06, r * 0.64, r * 0.36);
    ctx.strokeStyle = "rgba(120, 230, 185, 0.25)";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-r * 0.32, -r * 1.06, r * 0.64, r * 0.36);
    ctx.restore();
  }

  function drawEmptySetting(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 8;
    ctx.strokeStyle = "#d49a89";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowColor = "transparent";
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      ctx.fillStyle = "#f0c2b2";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFacetedGem(cx, cy, r, type, cut, hovered, t) {
    const pal = GEM_PALETTES[type] || GEM_PALETTES.sapphire;
    ctx.save();
    ctx.translate(cx, cy);

    // Caustic glow projected onto charcoal velvet
    const glowR = r * (hovered ? 2.55 : 2.05);
    const caustic = ctx.createRadialGradient(r * 0.25, r * 0.28, r * 0.1, r * 0.25, r * 0.28, glowR);
    caustic.addColorStop(0, pal.caustic);
    caustic.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = caustic;
    ctx.beginPath();
    ctx.arc(r * 0.25, r * 0.28, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp drop shadow
    ctx.shadowColor = "rgba(0,0,0,0.68)";
    ctx.shadowBlur = hovered ? 16 : 10;
    ctx.shadowOffsetY = hovered ? 7 : 5;

    // Outer silhouette
    ctx.beginPath();
    if (cut === "emerald") {
      const w = r * 0.88;
      const h = r * 1.12;
      const c = r * 0.30;
      ctx.moveTo(-w + c, -h);
      ctx.lineTo(w - c, -h);
      ctx.lineTo(w, -h + c);
      ctx.lineTo(w, h - c);
      ctx.lineTo(w - c, h);
      ctx.lineTo(-w + c, h);
      ctx.lineTo(-w, h - c);
      ctx.lineTo(-w, -h + c);
      ctx.closePath();
    } else if (cut === "cushion") {
      const w = r * 1.02;
      const h = r * 0.96;
      const k = r * 0.36;
      ctx.moveTo(-w + k, -h);
      ctx.quadraticCurveTo(0, -h * 1.1, w - k, -h);
      ctx.quadraticCurveTo(w * 1.1, -h + k, w, 0);
      ctx.quadraticCurveTo(w * 1.1, h - k, w - k, h);
      ctx.quadraticCurveTo(0, h * 1.1, -w + k, h);
      ctx.quadraticCurveTo(-w * 1.1, h - k, -w, 0);
      ctx.quadraticCurveTo(-w * 1.1, -h + k, -w + k, -h);
      ctx.closePath();
    } else if (cut === "oval") {
      ctx.ellipse(0, 0, r * 0.86, r * 1.12, 0, 0, Math.PI * 2);
    } else {
      const sides = 12;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
    }

    const baseGrad = ctx.createLinearGradient(-r, -r, r, r);
    baseGrad.addColorStop(0, pal.bright);
    baseGrad.addColorStop(0.45, pal.mid);
    baseGrad.addColorStop(1, pal.deep);
    ctx.fillStyle = baseGrad;
    ctx.fill();

    ctx.shadowColor = "transparent";
    ctx.save();
    ctx.clip();

    // Pointer-reactive facet luminance angle
    const pdx = (pointer.x - cx / width) * 1.6;
    const pdy = (pointer.y - cy / height) * 1.6;
    const shift = Math.sin(t * 0.0012 + cx) * 0.12 + pdx * 0.35 + pdy * 0.25;

    // Crown radial facets
    const facets = cut === "emerald" ? 8 : 10;
    for (let i = 0; i < facets; i++) {
      const a1 = (i / facets) * Math.PI * 2 + shift * 0.18;
      const a2 = ((i + 1) / facets) * Math.PI * 2 + shift * 0.18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a1) * r * 1.3, Math.sin(a1) * r * 1.3);
      ctx.lineTo(Math.cos(a2) * r * 1.3, Math.sin(a2) * r * 1.3);
      ctx.closePath();
      const lum = Math.cos(a1 - 0.8 + shift);
      if (lum > 0.25) {
        ctx.fillStyle = "rgba(255,255,255," + (lum * (hovered ? 0.42 : 0.24)).toFixed(3) + ")";
      } else {
        ctx.fillStyle = "rgba(0,0,0," + (Math.abs(lum) * 0.28).toFixed(3) + ")";
      }
      ctx.fill();
    }

    // Center table facet
    const tr = r * 0.50;
    ctx.beginPath();
    if (cut === "emerald") {
      ctx.rect(-tr * 0.82, -tr * 1.06, tr * 1.64, tr * 2.12);
    } else if (cut === "oval") {
      ctx.ellipse(0, 0, tr * 0.82, tr * 1.05, 0, 0, Math.PI * 2);
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        if (i === 0) ctx.moveTo(Math.cos(a) * tr, Math.sin(a) * tr);
        else ctx.lineTo(Math.cos(a) * tr, Math.sin(a) * tr);
      }
      ctx.closePath();
    }
    const tableGrad = ctx.createLinearGradient(-tr, -tr, tr, tr);
    tableGrad.addColorStop(0, "rgba(255,255,255," + (hovered ? 0.52 : 0.34) + ")");
    tableGrad.addColorStop(0.5, "rgba(255,255,255,0.06)");
    tableGrad.addColorStop(1, pal.deep);
    ctx.fillStyle = tableGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255," + (hovered ? 0.72 : 0.42) + ")";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Subtle spectral dispersion micro-glints
    const dispAlpha = (hovered ? 0.42 : 0.16) * sparkleScale;
    ctx.fillStyle = "rgba(130, 210, 255, " + dispAlpha.toFixed(2) + ")";
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.22, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 195, 225, " + (dispAlpha * 0.8).toFixed(2) + ")";
    ctx.beginPath();
    ctx.arc(r * 0.24, r * 0.2, r * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Crisp rim outline
    ctx.strokeStyle = hovered ? pal.spec : pal.rim;
    ctx.globalAlpha = hovered ? 0.92 : 0.52;
    ctx.lineWidth = hovered ? 1.25 : 0.75;
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function drawLooseGem(cx, cy, r, type, cut, hovered, t) {
    drawFacetedGem(cx, cy, r, type, cut, hovered, t);
  }

  function drawParcelItem(it, hovered, t) {
    ctx.save();
    ctx.translate(it.cx, it.cy);
    ctx.rotate(it.rot);
    if (hovered) ctx.scale(1.035, 1.035);

    const w = it.w;
    const h = it.h;
    const x = -w / 2;
    const y = -h / 2;

    // Velvet recessed slot shadow under paper
    ctx.shadowColor = hovered ? "rgba(218, 192, 134, 0.35)" : "rgba(0,0,0,0.62)";
    ctx.shadowBlur = hovered ? 24 : 18;
    ctx.shadowOffsetY = hovered ? 11 : 8;

    // Translucent folded white diamond parcel paper (钻包纸)
    const paper = ctx.createLinearGradient(x, y, x + w, y + h);
    paper.addColorStop(0, hovered ? "#fcfaf5" : "#f5f1e8");
    paper.addColorStop(0.55, hovered ? "#f3eee3" : "#e9e3d7");
    paper.addColorStop(1, "#ddd5c5");
    roundedRect(x, y, w, h, 3);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Crisp inner triangle flap crease
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(0, y + h * 0.44);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fillStyle = hovered ? "rgba(255,255,255,0.62)" : "rgba(255,255,255,0.42)";
    ctx.fill();
    ctx.strokeStyle = "rgba(110, 96, 74, 0.24)";
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Inner parcel side folds
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w * 0.22, y + h * 0.30);
    ctx.moveTo(x + w, y + h);
    ctx.lineTo(x + w * 0.78, y + h * 0.30);
    ctx.strokeStyle = "rgba(110, 96, 74, 0.14)";
    ctx.stroke();

    // Faint gold border rule on paper
    roundedRect(x + 5, y + 5, w - 10, h - 10, 1.5);
    ctx.strokeStyle = hovered ? "rgba(168, 128, 62, 0.55)" : "rgba(148, 122, 82, 0.22)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Subtle handwritten-like lot code & carat rating (zero clutter, pure authentic parcel marking)
    ctx.fillStyle = "#4b4338";
    ctx.font = "600 " + (isMobile ? 8.5 : 9.5) + "px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(it.lot, x + 10, y + h - 30);

    ctx.fillStyle = "#26211b";
    ctx.font = "600 " + (isMobile ? 9.5 : 10.5) + "px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(it.carat, x + 10, y + h - 18);

    // Subtle truncated Chinese parcel title mark
    const maxChars = isMobile ? 4 : 5;
    const shortTitle = (it.title || "").length > maxChars
      ? (it.title || "").slice(0, maxChars) + "…"
      : (it.title || "");
    ctx.fillStyle = "#5c5346";
    ctx.font = "500 " + (isMobile ? 9.5 : 10.5) + "px 'Noto Serif CJK SC', 'Songti SC', serif";
    ctx.fillText(shortTitle, x + 10, y + h * 0.44);

    // Small translucent wax/paper seal dot
    ctx.fillStyle = hovered ? "#c9a45f" : "rgba(176, 146, 92, 0.55)";
    ctx.beginPath();
    ctx.arc(0, y + h * 0.44, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Resting faceted gemstone nestled on the parcel paper corner!
    const gemR = isMobile ? 15 : Math.min(24, w * 0.165);
    drawFacetedGem(w * 0.25, -h * 0.04, gemR, it.gemType, it.cut, hovered, t);

    ctx.restore();
  }

  function drawArchivesItem(it, hovered) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.58)";
    ctx.shadowBlur = hovered ? 22 : 16;
    ctx.shadowOffsetY = 8;

    roundedRect(it.x, it.y, it.w, it.h, 6);
    ctx.fillStyle = hovered ? "#252830" : "#1c1f26";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = hovered ? "rgba(218, 186, 120, 0.72)" : "rgba(182, 152, 98, 0.30)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const rows = isMobile ? 2 : Math.min(3, Math.max(2, years.length));
    const slotH = (it.h - 20 - (rows - 1) * 6) / rows;
    for (let i = 0; i < rows; i++) {
      const sy = it.y + 10 + i * (slotH + 6);
      roundedRect(it.x + 10, sy, it.w - 20, slotH, 3);
      ctx.fillStyle = "#14161b";
      ctx.fill();
      ctx.strokeStyle = "rgba(212, 178, 114, 0.18)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Tiny brass drawer pull
      const py = sy + slotH / 2;
      ctx.fillStyle = hovered ? "#e3c584" : "#b89558";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(it.x + it.w - 42, py - 2.2, 20, 4.4, 2) : ctx.rect(it.x + it.w - 42, py - 2.2, 20, 4.4);
      ctx.fill();

      // Year stamp
      ctx.fillStyle = "#d9c293";
      ctx.font = "500 " + (isMobile ? 10.5 : 11.5) + "px ui-monospace, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(years[i] || String(2026 - i), it.x + 18, py);
    }
    ctx.restore();
  }

  function drawBadgesItem(it, hovered, t) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.48)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    roundedRect(it.x, it.y, it.w, it.h, 8);
    ctx.fillStyle = hovered ? "rgba(38, 42, 50, 0.94)" : "rgba(26, 29, 36, 0.88)";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = hovered ? "rgba(218, 186, 120, 0.65)" : "rgba(182, 152, 98, 0.22)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    const list = [
      { key: "sapphire", label: "蓝宝" },
      { key: "emerald", label: "祖母绿" },
      { key: "morganite", label: "摩根" },
      { key: "citrine", label: "黄晶" }
    ];
    const step = it.w / list.length;
    list.forEach((b, i) => {
      const cx = it.x + step * (i + 0.5);
      const cy = it.y + it.h * 0.40;
      const r = isMobile ? 8.5 : 10.5;
      // Brass bezel ring
      ctx.strokeStyle = "#c9a86c";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2.5, 0, Math.PI * 2);
      ctx.stroke();
      drawFacetedGem(cx, cy, r, b.key, "round", hovered, t);
      ctx.fillStyle = "rgba(232, 224, 206, 0.82)";
      ctx.font = "500 " + (isMobile ? 9 : 10) + "px 'Noto Sans CJK SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.label, cx, it.y + it.h * 0.78);
    });
    ctx.restore();
  }

  function drawCategoriesItem(it, hovered) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.48)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    roundedRect(it.x, it.y, it.w, it.h, 8);
    ctx.fillStyle = hovered ? "#252932" : "#1c1f26";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = hovered ? "rgba(218, 186, 120, 0.65)" : "rgba(182, 152, 98, 0.24)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 3 recessed velvet wells
    const count = 3;
    const pad = 10;
    const gap = 7;
    const cw = (it.w - pad * 2 - gap * (count - 1)) / count;
    const ch = it.h - 26;
    for (let i = 0; i < count; i++) {
      const rx = it.x + pad + i * (cw + gap);
      roundedRect(rx, it.y + 8, cw, ch, 4);
      ctx.fillStyle = "#121418";
      ctx.fill();
      ctx.strokeStyle = "rgba(212, 178, 114, 0.16)";
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(222, 206, 170, 0.82)";
    ctx.font = "500 9.5px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("分盘 · " + (payload.categoriesCount || 0), it.x + it.w / 2, it.y + it.h - 10);
    ctx.restore();
  }

  function drawLoupeItem(it, hovered) {
    ctx.save();
    const cx = it.x + it.w * 0.56;
    const cy = it.y + it.h * 0.48;
    const lensR = Math.min(it.w, it.h) * (isMobile ? 0.30 : 0.29);

    ctx.translate(cx, cy);
    ctx.rotate(-0.42);
    if (hovered) ctx.scale(1.04, 1.04);

    // Shadow
    ctx.shadowColor = "rgba(0,0,0,0.68)";
    ctx.shadowBlur = hovered ? 28 : 20;
    ctx.shadowOffsetY = 12;

    // Hinged matte-black / chrome teardrop housing
    ctx.beginPath();
    ctx.moveTo(-lensR * 0.65, -lensR * 0.88);
    ctx.lineTo(-lensR * 1.95, -lensR * 0.32);
    ctx.arc(-lensR * 1.95, 0, lensR * 0.36, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(-lensR * 0.65, lensR * 0.88);
    ctx.closePath();
    const bodyGrad = ctx.createLinearGradient(-lensR * 2, -lensR, 0, lensR);
    bodyGrad.addColorStop(0, "#4b5260");
    bodyGrad.addColorStop(0.5, "#1f2229");
    bodyGrad.addColorStop(1, "#0d0e12");
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = hovered ? "#e2c58a" : "rgba(210, 218, 232, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Pivot pin
    ctx.fillStyle = "#c9a86c";
    ctx.beginPath();
    ctx.arc(-lensR * 1.92, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Chrome bezel ring
    const chrome = ctx.createLinearGradient(-lensR, -lensR, lensR, lensR);
    chrome.addColorStop(0, "#f2f5fa");
    chrome.addColorStop(0.32, "#7f8794");
    chrome.addColorStop(0.6, "#eef2f8");
    chrome.addColorStop(1, "#4e5563");
    ctx.fillStyle = chrome;
    ctx.beginPath();
    ctx.arc(0, 0, lensR + 7, 0, Math.PI * 2);
    ctx.fill();

    // Triplet optical glass interior
    const glass = ctx.createRadialGradient(-lensR * 0.3, -lensR * 0.3, 4, 0, 0, lensR);
    glass.addColorStop(0, hovered ? "rgba(205, 235, 255, 0.42)" : "rgba(180, 215, 240, 0.24)");
    glass.addColorStop(0.65, "rgba(28, 42, 48, 0.56)");
    glass.addColorStop(1, "rgba(10, 22, 20, 0.85)");
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(0, 0, lensR, 0, Math.PI * 2);
    ctx.fill();

    // Curved lens glare arc
    ctx.strokeStyle = "rgba(255,255,255," + (hovered ? 0.65 : 0.38) + ")";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, lensR * 0.72, -2.55, -1.65);
    ctx.stroke();

    // Subtle engraved "10×" on housing
    ctx.fillStyle = "rgba(224, 202, 152, 0.78)";
    ctx.font = "600 9px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("10×", -lensR * 1.38, 0);

    ctx.restore();
  }

  function drawMemosItem(it, hovered) {
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.rotate(-0.045);
    if (hovered) ctx.scale(1.03, 1.03);
    const w = it.w;
    const h = it.h;
    const x = -w / 2;
    const y = -h / 2;

    // Back stacked slip
    ctx.fillStyle = "#d9d1c0";
    ctx.fillRect(x + 5, y + 6, w, h);

    // Front memo slip
    ctx.shadowColor = "rgba(0,0,0,0.52)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = hovered ? "#fcf8ee" : "#f2ece0";
    ctx.fillRect(x, y, w, h);
    ctx.shadowColor = "transparent";

    // Ruled slip lines
    ctx.strokeStyle = "rgba(120, 104, 78, 0.18)";
    ctx.lineWidth = 0.8;
    for (let ly = y + 26; ly < y + h - 10; ly += 14) {
      ctx.beginPath();
      ctx.moveTo(x + 12, ly);
      ctx.lineTo(x + w - 12, ly);
      ctx.stroke();
    }

    // Brass clip at top
    ctx.fillStyle = "#c9a86c";
    roundedRect(-16, y - 5, 32, 11, 2);
    ctx.fill();
    ctx.strokeStyle = "#7a5e2f";
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.fillStyle = "#3a3228";
    ctx.font = "600 10px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("随记 · " + memosCount, x + 12, y + 18);

    ctx.restore();
  }

  function drawHallmarkItem(it, hovered) {
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.rotate(0.028);
    if (hovered) ctx.scale(1.03, 1.03);
    const w = it.w;
    const h = it.h;
    const x = -w / 2;
    const y = -h / 2;

    ctx.shadowColor = "rgba(0,0,0,0.58)";
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 7;
    roundedRect(x, y, w, h, 4);
    ctx.fillStyle = hovered ? "#2a2d35" : "#21242b";
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.strokeStyle = hovered ? "#e4c887" : "rgba(201, 168, 108, 0.52)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner foil border
    roundedRect(x + 5, y + 5, w - 10, h - 10, 2);
    ctx.strokeStyle = "rgba(201, 168, 108, 0.28)";
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Hallmark stamp lozenge
    ctx.fillStyle = "#d9bb7c";
    ctx.font = "600 11px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Au750", 0, -9);

    ctx.fillStyle = "rgba(235, 224, 198, 0.85)";
    ctx.font = "500 10.5px 'Noto Serif CJK SC', serif";
    ctx.fillText("工坊名录", 0, 11);

    ctx.restore();
  }

  function drawPlaqueItem(it, hovered) {
    ctx.save();
    ctx.shadowColor = hovered ? "rgba(222, 190, 120, 0.34)" : "rgba(0,0,0,0.58)";
    ctx.shadowBlur = hovered ? 22 : 16;
    ctx.shadowOffsetY = 7;

    // Brushed champagne-gold bench plaque
    const gold = ctx.createLinearGradient(it.x, it.y, it.x + it.w, it.y + it.h);
    gold.addColorStop(0, hovered ? "#c8a35c" : "#ad8948");
    gold.addColorStop(0.32, hovered ? "#f0d79c" : "#e1c484");
    gold.addColorStop(0.65, hovered ? "#b8924f" : "#9c7a3d");
    gold.addColorStop(1, hovered ? "#e4c98b" : "#cfb06d");
    roundedRect(it.x, it.y, it.w, it.h, 5);
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Subtle inset border
    roundedRect(it.x + 5, it.y + 5, it.w - 10, it.h - 10, 3);
    ctx.strokeStyle = "rgba(58, 42, 18, 0.42)";
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Corner brass rivets
    const rivets = [
      [it.x + 11, it.y + 11],
      [it.x + it.w - 11, it.y + 11],
      [it.x + 11, it.y + it.h - 11],
      [it.x + it.w - 11, it.y + it.h - 11]
    ];
    rivets.forEach(([rx, ry]) => {
      ctx.fillStyle = "rgba(58, 42, 18, 0.58)";
      ctx.beginPath();
      ctx.arc(rx, ry, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#2b1f0c";
    ctx.font = "700 " + (isMobile ? 14 : 16) + "px 'Noto Serif CJK SC', 'Songti SC', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(siteTitle, it.x + it.w / 2, it.y + it.h * 0.42);

    ctx.fillStyle = "rgba(48, 34, 14, 0.78)";
    ctx.font = "600 9px ui-monospace, Menlo, monospace";
    ctx.fillText(hallmark, it.x + it.w / 2, it.y + it.h * 0.70);

    ctx.restore();
  }

  function drawSketchbookItem(it, hovered) {
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.rotate(-0.025);
    if (hovered) ctx.scale(1.03, 1.03);
    const w = it.w;
    const h = it.h;
    const x = -w / 2;
    const y = -h / 2;

    // Dark linen book cover
    ctx.shadowColor = "rgba(0,0,0,0.62)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 9;
    roundedRect(x - 4, y - 4, w + 8, h + 8, 4);
    ctx.fillStyle = "#23262e";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Open cream cotton pages
    const pageGrad = ctx.createLinearGradient(x, y, x + w, y);
    pageGrad.addColorStop(0, "#ede6d6");
    pageGrad.addColorStop(0.47, "#faf6ee");
    pageGrad.addColorStop(0.50, "#cfc5b2");
    pageGrad.addColorStop(0.53, "#faf6ee");
    pageGrad.addColorStop(1, "#e8e0cf");
    ctx.fillStyle = pageGrad;
    ctx.fillRect(x, y, w, h);

    // Subtle millimeter grid
    ctx.strokeStyle = "rgba(120, 108, 86, 0.14)";
    ctx.lineWidth = 0.6;
    const g = 12;
    for (let gx = x + g; gx < x + w; gx += g) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 6);
      ctx.lineTo(gx, y + h - 6);
      ctx.stroke();
    }
    for (let gy = y + g; gy < y + h; gy += g) {
      ctx.beginPath();
      ctx.moveTo(x + 6, gy);
      ctx.lineTo(x + w - 6, gy);
      ctx.stroke();
    }

    // Center spine crease
    ctx.strokeStyle = "rgba(80, 68, 48, 0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(0, y + h);
    ctx.stroke();

    // Hand-drawn ring elevation diagram on left page
    ctx.strokeStyle = "rgba(72, 62, 48, 0.65)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-w * 0.25, h * 0.04, Math.min(w, h) * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-w * 0.25, h * 0.04, Math.min(w, h) * 0.125, 0, Math.PI * 2);
    ctx.stroke();
    // Crown diamond sketch on top of ring
    const dx = -w * 0.25;
    const dy = h * 0.04 - Math.min(w, h) * 0.215;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 7);
    ctx.lineTo(dx + 8, dy);
    ctx.lineTo(dx, dy + 6);
    ctx.lineTo(dx - 8, dy);
    ctx.closePath();
    ctx.stroke();

    // Right page bespoke label
    ctx.fillStyle = "#3a3228";
    ctx.font = "600 " + (isMobile ? 10 : 11) + "px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("定制委托", w * 0.25, -10);
    ctx.fillStyle = "#7a684e";
    ctx.font = "500 8.5px ui-monospace, Menlo, monospace";
    ctx.fillText("BESPOKE", w * 0.25, 10);

    ctx.restore();
  }

  function drawSparkles(t) {
    sparkles.forEach((s) => {
      const activeHover = hoveredItem && hoveredItem.id === s.itemId;
      const pulse = Math.pow(Math.max(0, Math.sin(t * 0.0018 * s.speed + s.phase)), 8);
      const alpha = (activeHover ? 0.72 + pulse * 0.28 : pulse * 0.65) * sparkleScale;
      if (alpha < 0.04) return;
      const len = (activeHover ? 14 : 9) * (0.7 + pulse * 0.6);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.moveTo(0, -len);
      ctx.lineTo(0, len);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, activeHover ? 2 : 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function hitTest(px, py) {
    // Reverse order so foreground items win
    for (let i = hitItems.length - 1; i >= 0; i--) {
      const it = hitItems[i];
      if (px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h) {
        return it;
      }
    }
    return null;
  }

  function updateTooltip(it, px, py) {
    if (!tooltipEl || !tooltipTitle || !tooltipMeta) return;
    if (!it) {
      tooltipEl.classList.remove("is-visible");
      canvas.style.cursor = "default";
      return;
    }
    tooltipTitle.textContent = it.title;
    tooltipMeta.textContent = it.meta || "";
    const left = Math.min(width - 260, Math.max(14, px + 16));
    const top = Math.min(height - 76, Math.max(14, py - 56));
    tooltipEl.style.left = left + "px";
    tooltipEl.style.top = top + "px";
    tooltipEl.classList.add("is-visible");
    canvas.style.cursor = "pointer";
  }

  function render(now) {
    const t = now - startTime;
    pointer.x += (pointer.tx - pointer.x) * 0.12;
    pointer.y += (pointer.ty - pointer.y) * 0.12;

    drawBackground(t);
    drawDecorativeTools();

    hitItems.forEach((it) => {
      const hovered = hoveredItem && hoveredItem.id === it.id;
      if (it.kind === "archives") drawArchivesItem(it, hovered);
      else if (it.kind === "badges") drawBadgesItem(it, hovered, t);
      else if (it.kind === "categories") drawCategoriesItem(it, hovered);
      else if (it.kind === "loupe") drawLoupeItem(it, hovered);
      else if (it.kind === "parcel") drawParcelItem(it, hovered, t);
      else if (it.kind === "memos") drawMemosItem(it, hovered);
      else if (it.kind === "hallmark") drawHallmarkItem(it, hovered);
      else if (it.kind === "plaque") drawPlaqueItem(it, hovered);
      else if (it.kind === "sketchbook") drawSketchbookItem(it, hovered);
    });

    drawSparkles(t);
    rafId = requestAnimationFrame(render);
  }

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    pointer.tx = px / width;
    pointer.ty = py / height;
    pointer.active = true;
    const hit = hitTest(px, py);
    hoveredItem = hit;
    updateTooltip(hit, px, py);
  });

  canvas.addEventListener("pointerleave", () => {
    hoveredItem = null;
    updateTooltip(null, 0, 0);
  });

  canvas.addEventListener("click", (e) => {
    const overlay = document.getElementById("loupe-blueprint");
    if (overlay && overlay.classList.contains("is-open")) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hit = hitTest(px, py);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  window.addEventListener("resize", resize);
  resize();
  rafId = requestAnimationFrame(render);
})();
