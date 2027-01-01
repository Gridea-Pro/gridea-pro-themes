/* ============================================================================
   palette-studio.js — 2× Supersampled Procedural Canvas 2D PBR Material Engine
   Zero external CDN. Renders overhead studio taboret, varnished walnut palette,
   impasto oil pigment mounds, pinned mini canvas studies, steel palette knife,
   brass-ferruled brushes, turpentine glass jar, porcelain dish & studio props.
   ============================================================================ */
(function () {
  "use strict";

  var canvas = document.getElementById("palette-stage");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var hitLayer = document.getElementById("studio-hit-layer");
  var tooltip = document.getElementById("studio-tooltip");
  var tooltipDot = tooltip ? tooltip.querySelector(".studio-tooltip-dot") : null;
  var tooltipTitle = tooltip ? tooltip.querySelector(".studio-tooltip-title") : null;
  var tooltipTag = tooltip ? tooltip.querySelector(".studio-tooltip-tag") : null;

  var dataEl = document.getElementById("palette-studio-data");
  var DATA = { posts: [], years: [], studioLabel: "知予画室" };
  if (dataEl) {
    try { DATA = JSON.parse(dataEl.textContent || "{}"); } catch (e) {}
  }

  var DEFAULT_POSTS = [
    { title: "群青与生赭：北窗冷暖色稿", url: (document.documentElement.dataset.postList || "/post/"), tag: "色稿", color: "#20448c" },
    { title: "厚涂肌理与调色刀压痕练习", url: (document.documentElement.dataset.postList || "/post/"), tag: "厚涂", color: "#c88b26" },
    { title: "亚麻画布打底：兔皮胶与白垩", url: (document.documentElement.dataset.postList || "/post/"), tag: "底料", color: "#8e3b1f" },
    { title: "翡翠绿罩染下的午后器物", url: (document.documentElement.dataset.postList || "/post/"), tag: "罩染", color: "#1e6e58" },
    { title: "古画修复中的清漆层清理笔记", url: (document.documentElement.dataset.postList || "/post/"), tag: "修复", color: "#b84028" },
    { title: "钛白与铅白的遮盖力对比", url: (document.documentElement.dataset.postList || "/post/"), tag: "颜料", color: "#3d5e99" }
  ];

  var SWATCH_COLORS = ["#20448c", "#c88b26", "#8e3b1f", "#1e6e58", "#b84028", "#4d6fa8"];
  var posts = (Array.isArray(DATA.posts) && DATA.posts.length > 0 ? DATA.posts : DEFAULT_POSTS)
    .slice(0, 6)
    .map(function (p, i) {
      return {
        title: p.title || DEFAULT_POSTS[i % DEFAULT_POSTS.length].title,
        url: p.url || (document.documentElement.dataset.postList || "/post/"),
        tag: p.tag || "油画笔记",
        color: p.color || SWATCH_COLORS[i % SWATCH_COLORS.length],
        study: i % 6
      };
    });

  var years = (Array.isArray(DATA.years) && DATA.years.length > 0 ? DATA.years : ["2026", "2025", "2024"]).slice(0, 3);
  var studioLabel = DATA.studioLabel || "知予画室";

  var state = {
    w: 1200,
    h: 800,
    dpr: 2,
    isMobile: false,
    dark: document.documentElement.getAttribute("data-theme") === "dark",
    pointerX: 0.38,
    pointerY: 0.28,
    targetPX: 0.38,
    targetPY: 0.28,
    hoverId: null,
    time: 0,
    layout: null,
    bgCanvas: null,
    rafId: null
  };

  function seedRand(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function roundedRectPath(c, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function paletteShapePath(c, cx, cy, rx, ry) {
    c.beginPath();
    c.moveTo(cx - rx * 0.96, cy + ry * 0.08);
    c.bezierCurveTo(cx - rx * 1.06, cy - ry * 0.62, cx - rx * 0.32, cy - ry * 1.02, cx + rx * 0.28, cy - ry * 0.90);
    c.bezierCurveTo(cx + rx * 0.88, cy - ry * 0.78, cx + rx * 1.08, cy - ry * 0.16, cx + rx * 0.92, cy + ry * 0.42);
    c.bezierCurveTo(cx + rx * 0.78, cy + ry * 0.94, cx + rx * 0.20, cy + ry * 1.04, cx - rx * 0.22, cy + ry * 0.82);
    c.bezierCurveTo(cx - rx * 0.44, cy + ry * 0.70, cx - rx * 0.38, cy + ry * 0.38, cx - rx * 0.64, cy + ry * 0.42);
    c.bezierCurveTo(cx - rx * 0.86, cy + ry * 0.45, cx - rx * 0.92, cy + ry * 0.30, cx - rx * 0.96, cy + ry * 0.08);
    c.closePath();
  }

  /* Build cached high-resolution raw-linen & oak studio taboret backdrop */
  function buildBackdropCache() {
    var off = document.createElement("canvas");
    off.width = Math.round(state.w * state.dpr);
    off.height = Math.round(state.h * state.dpr);
    var c = off.getContext("2d");
    c.scale(state.dpr, state.dpr);

    var w = state.w, h = state.h;
    var dark = state.dark;

    // Base oak / linen gradient
    var bg = c.createRadialGradient(w * 0.22, h * 0.14, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.9);
    if (dark) {
      bg.addColorStop(0, "#2f2419");
      bg.addColorStop(0.45, "#1e1712");
      bg.addColorStop(1, "#120d0a");
    } else {
      bg.addColorStop(0, "#f2e9da");
      bg.addColorStop(0.48, "#e6d8c2");
      bg.addColorStop(1, "#cbb99d");
    }
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Subtle oak taboret horizontal plank seams
    var plankH = state.isMobile ? 120 : 148;
    for (var py = plankH; py < h; py += plankH) {
      c.fillStyle = dark ? "rgba(0,0,0,0.28)" : "rgba(92,62,36,0.085)";
      c.fillRect(0, py, w, 1.5);
      c.fillStyle = dark ? "rgba(255,220,170,0.04)" : "rgba(255,250,240,0.34)";
      c.fillRect(0, py + 1.5, w, 1);
    }

    // Fine woodgrain streaks
    var rand = seedRand(dark ? 881 : 407);
    c.save();
    for (var i = 0; i < (state.isMobile ? 70 : 140); i++) {
      var gy = rand() * h;
      var ga = (dark ? 0.032 : 0.04) * (0.4 + rand() * 0.9);
      c.strokeStyle = dark ? "rgba(205,162,108," + ga + ")" : "rgba(118,82,48," + ga + ")";
      c.lineWidth = 0.6 + rand() * 1.4;
      c.beginPath();
      c.moveTo(0, gy);
      c.bezierCurveTo(w * 0.3, gy + (rand() - 0.5) * 14, w * 0.7, gy + (rand() - 0.5) * 14, w, gy + (rand() - 0.5) * 8);
      c.stroke();
    }
    c.restore();

    // Unprimed Belgian linen drop-cloth texture subtly overlaying the taboret
    c.save();
    c.globalAlpha = dark ? 0.045 : 0.065;
    c.fillStyle = dark ? "#e9d4b5" : "#7c5e3f";
    for (var lx = 0; lx < w; lx += 5) {
      if ((lx / 5) % 2 === 0) c.fillRect(lx, 0, 1, h);
    }
    for (var ly = 0; ly < h; ly += 5) {
      if ((ly / 5) % 2 === 1) c.fillRect(0, ly, w, 1);
    }
    c.restore();

    // North-window soft diagonal light falloff
    var light = c.createLinearGradient(0, 0, w * 0.78, h * 0.85);
    if (dark) {
      light.addColorStop(0, "rgba(242,190,108,0.12)");
      light.addColorStop(0.5, "rgba(242,190,108,0.02)");
      light.addColorStop(1, "rgba(0,0,0,0.34)");
    } else {
      light.addColorStop(0, "rgba(255,252,242,0.38)");
      light.addColorStop(0.55, "rgba(255,248,232,0.05)");
      light.addColorStop(1, "rgba(74,48,26,0.16)");
    }
    c.fillStyle = light;
    c.fillRect(0, 0, w, h);

    // Subtle linen cloth border sewn edge on desk top
    var pad = state.isMobile ? 12 : 22;
    c.save();
    c.strokeStyle = dark ? "rgba(220,185,130,0.08)" : "rgba(95,66,40,0.11)";
    c.lineWidth = 1;
    c.setLineDash([6, 6]);
    roundedRectPath(c, pad, pad, w - pad * 2, h - pad * 2, 10);
    c.stroke();
    c.restore();

    state.bgCanvas = off;
  }

  /* Compute responsive coordinates for desktop (1200x800+) and portrait mobile (390x844) */
  function computeLayout() {
    var w = state.w, h = state.h;
    var mobile = w <= 768 || h > w * 1.15;
    state.isMobile = mobile;

    var L = { hotspots: [], studies: [], pigments: [], palette: {}, knife: {}, brushes: [], jar: {}, dish: {}, books: {}, memos: [], tickets: {}, plaque: {}, guestbook: {} };

    if (mobile) {
      // Portrait 390x844 balanced overhead studio layout with >=44px touch targets
      L.palette = { cx: w * 0.5, cy: h * 0.455, rx: Math.min(w * 0.43, 174), ry: Math.min(h * 0.165, 136) };

      var sw = Math.min(w * 0.275, 110);
      var sh = Math.round(sw * 0.78);
      var studyCoords = [
        { x: w * 0.18, y: h * 0.125, r: -0.05 },
        { x: w * 0.50, y: h * 0.105, r: 0.03 },
        { x: w * 0.82, y: h * 0.130, r: 0.06 },
        { x: w * 0.18, y: h * 0.255, r: 0.04 },
        { x: w * 0.50, y: h * 0.240, r: -0.03 },
        { x: w * 0.82, y: h * 0.260, r: -0.05 }
      ];
      posts.forEach(function (p, i) {
        var sc = studyCoords[i % studyCoords.length];
        L.studies.push({ id: "post-" + i, x: sc.x, y: sc.y, w: sw, h: sh, r: sc.r, post: p });
        L.hotspots.push({ id: "post-" + i, x: sc.x - sw / 2 - 4, y: sc.y - sh / 2 - 4, w: sw + 8, h: sh + 8, url: p.url, title: p.title, tag: p.tag, color: p.color });
      });

      // Pigment mounds hugging the walnut palette rim
      var pgSpecs = [
        { name: "群青", color: "#20448c", hi: "#628ae0", url: "/tags/", ax: -0.58, ay: -0.45, mr: 17 },
        { name: "赭石", color: "#c88b26", hi: "#f1c76e", url: "/tags/", ax: -0.15, ay: -0.62, mr: 17 },
        { name: "熟褐", color: "#8e3b1f", hi: "#c76c47", url: "/categories/", ax: 0.28, ay: -0.56, mr: 16 },
        { name: "翡翠", color: "#1e6e58", hi: "#4fa88d", url: "/categories/", ax: 0.63, ay: -0.22, mr: 17 },
        { name: "钛白", color: "#f2eee6", hi: "#ffffff", url: "/tags/", ax: 0.52, ay: 0.36, mr: 19 }
      ];
      pgSpecs.forEach(function (ps, i) {
        var px = L.palette.cx + L.palette.rx * ps.ax;
        var py = L.palette.cy + L.palette.ry * ps.ay;
        L.pigments.push({ id: "pg-" + i, x: px, y: py, r: ps.mr, name: ps.name, color: ps.color, hi: ps.hi, url: ps.url });
        L.hotspots.push({ id: "pg-" + i, x: px - 24, y: py - 24, w: 48, h: 48, url: ps.url, title: ps.name + " · 颜料索引", tag: i < 2 || i === 4 ? "标签" : "分类", color: ps.color });
      });

      L.knife = { x: L.palette.cx + L.palette.rx * 0.08, y: L.palette.cy + L.palette.ry * 0.20, angle: -0.55, scale: 0.72 };
      L.jar = { x: w * 0.14, y: h * 0.67, r: 22 };
      L.dish = { x: w * 0.86, y: h * 0.66, r: 20 };
      L.brushes = [
        { x: w * 0.30, y: h * 0.67, angle: -0.18, len: 132, color: "#20448c" },
        { x: w * 0.38, y: h * 0.69, angle: -0.10, len: 122, color: "#c88b26" }
      ];

      // Lower studio props row — crisp & tappable
      L.books = { x: w * 0.24, y: h * 0.77, w: 128, h: 52, r: -0.04 };
      L.hotspots.push({ id: "archives", x: L.books.x - 66, y: L.books.y - 28, w: 132, h: 56, url: "/archives/", title: "亚麻速写本 · 归档", tag: "归档", color: "#8e3b1f" });

      L.memos = [
        { x: w * 0.69, y: h * 0.75, w: 112, h: 48, r: 0.04, text: "群青 2 : 钛白 1" }
      ];
      L.hotspots.push({ id: "memos", x: w * 0.69 - 58, y: h * 0.75 - 26, w: 116, h: 52, url: "/memos/", title: "调色便签 · 随记", tag: "随记", color: "#c88b26" });

      L.tickets = { x: w * 0.21, y: h * 0.875, w: 122, h: 48, r: -0.025 };
      L.hotspots.push({ id: "links", x: L.tickets.x - 60, y: L.tickets.y - 26, w: 120, h: 52, url: "/links/", title: "展览票根 · 友链", tag: "友链", color: "#1e6e58" });

      L.plaque = { x: w * 0.54, y: h * 0.875, w: 96, h: 44, r: 0 };
      L.hotspots.push({ id: "about", x: L.plaque.x - 49, y: L.plaque.y - 24, w: 98, h: 48, url: "/about/", title: studioLabel + " · 关于", tag: "铭牌", color: "#b58d42" });

      L.guestbook = { x: w * 0.81, y: h * 0.875, w: 96, h: 52, r: 0.03 };
      L.hotspots.push({ id: "guestbook", x: L.guestbook.x - 49, y: L.guestbook.y - 28, w: 98, h: 56, url: "/guestbook/", title: "访客留痕本 · 留言", tag: "留言板", color: "#20448c" });

    } else {
      // Desktop widescreen — expressive overhead studio taboret
      L.palette = { cx: w * 0.48, cy: h * 0.53, rx: Math.min(w * 0.245, 315), ry: Math.min(h * 0.275, 222) };

      var swD = Math.min(w * 0.132, 166);
      var shD = Math.round(swD * 0.72);
      var studyDesktop = [
        { x: w * 0.145, y: h * 0.195, r: -0.055 },
        { x: w * 0.345, y: h * 0.145, r: 0.035 },
        { x: w * 0.585, y: h * 0.140, r: -0.025 },
        { x: w * 0.805, y: h * 0.185, r: 0.055 },
        { x: w * 0.845, y: h * 0.445, r: -0.04 },
        { x: w * 0.125, y: h * 0.495, r: 0.045 }
      ];
      posts.forEach(function (p, i) {
        var sd = studyDesktop[i % studyDesktop.length];
        L.studies.push({ id: "post-" + i, x: sd.x, y: sd.y, w: swD, h: shD, r: sd.r, post: p });
        L.hotspots.push({ id: "post-" + i, x: sd.x - swD / 2, y: sd.y - shD / 2, w: swD, h: shD, url: p.url, title: p.title, tag: p.tag, color: p.color });
      });

      var pgDesk = [
        { name: "群青", color: "#20448c", hi: "#6c94ea", url: "/tags/", ax: -0.60, ay: -0.44, mr: 26 },
        { name: "赭石", color: "#c88b26", hi: "#f3cb72", url: "/tags/", ax: -0.22, ay: -0.62, mr: 25 },
        { name: "熟褐", color: "#8e3b1f", hi: "#cd724b", url: "/categories/", ax: 0.22, ay: -0.60, mr: 24 },
        { name: "翡翠", color: "#1e6e58", hi: "#52b194", url: "/categories/", ax: 0.58, ay: -0.28, mr: 25 },
        { name: "朱砂", color: "#b84028", hi: "#e87860", url: "/tags/", ax: 0.65, ay: 0.14, mr: 21 },
        { name: "钛白", color: "#f3efe7", hi: "#ffffff", url: "/tags/", ax: 0.44, ay: 0.50, mr: 28 }
      ];
      pgDesk.forEach(function (ps, i) {
        var px = L.palette.cx + L.palette.rx * ps.ax;
        var py = L.palette.cy + L.palette.ry * ps.ay;
        L.pigments.push({ id: "pg-" + i, x: px, y: py, r: ps.mr, name: ps.name, color: ps.color, hi: ps.hi, url: ps.url });
        L.hotspots.push({ id: "pg-" + i, x: px - ps.mr - 6, y: py - ps.mr - 6, w: ps.mr * 2 + 12, h: ps.mr * 2 + 12, url: ps.url, title: ps.name + " · 颜料索引", tag: (i === 2 || i === 3) ? "分类" : "标签", color: ps.color });
      });

      L.knife = { x: L.palette.cx + L.palette.rx * 0.04, y: L.palette.cy + L.palette.ry * 0.24, angle: -0.46, scale: 1.05 };
      L.jar = { x: w * 0.725, y: h * 0.305, r: 32 };
      L.dish = { x: w * 0.255, y: h * 0.345, r: 28 };
      L.brushes = [
        { x: w * 0.215, y: h * 0.68, angle: -0.58, len: 196, color: "#20448c" },
        { x: w * 0.242, y: h * 0.70, angle: -0.48, len: 184, color: "#c88b26" }
      ];

      L.books = { x: w * 0.145, y: h * 0.805, w: 178, h: 78, r: -0.04 };
      L.hotspots.push({ id: "archives", x: L.books.x - 92, y: L.books.y - 42, w: 184, h: 84, url: "/archives/", title: "亚麻速写本 · 年份归档", tag: "归档", color: "#8e3b1f" });

      L.memos = [
        { x: w * 0.365, y: h * 0.855, w: 146, h: 68, r: 0.04, text: "群青 2 : 钛白 1" },
        { x: w * 0.455, y: h * 0.895, w: 120, h: 52, r: -0.06, text: "生赭 + 熟褐" }
      ];
      L.hotspots.push({ id: "memos", x: w * 0.365 - 76, y: h * 0.855 - 38, w: 204, h: 90, url: "/memos/", title: "调色便签 · 随记", tag: "随记", color: "#c88b26" });

      L.tickets = { x: w * 0.84, y: h * 0.675, w: 158, h: 68, r: 0.045 };
      L.hotspots.push({ id: "links", x: L.tickets.x - 82, y: L.tickets.y - 36, w: 164, h: 72, url: "/links/", title: "展览票根 · 邻舍友链", tag: "友链", color: "#1e6e58" });

      L.plaque = { x: w * 0.615, y: h * 0.875, w: 148, h: 58, r: -0.015 };
      L.hotspots.push({ id: "about", x: L.plaque.x - 76, y: L.plaque.y - 31, w: 152, h: 62, url: "/about/", title: studioLabel + " · 关于铭牌", tag: "关于", color: "#b58d42" });

      L.guestbook = { x: w * 0.815, y: h * 0.855, w: 166, h: 92, r: -0.025 };
      L.hotspots.push({ id: "guestbook", x: L.guestbook.x - 86, y: L.guestbook.y - 48, w: 172, h: 96, url: "/guestbook/", title: "棉浆访客留痕本 · 留言板", tag: "留言板", color: "#20448c" });
    }

    state.layout = L;
    syncHotspots();
  }

  function syncHotspots() {
    if (!hitLayer || !state.layout) return;
    hitLayer.innerHTML = "";
    state.layout.hotspots.forEach(function (hs) {
      var a = document.createElement("a");
      a.className = "studio-hotspot";
      a.href = hs.url;
      a.setAttribute("aria-label", hs.title);
      a.dataset.id = hs.id;
      a.style.left = Math.round(hs.x) + "px";
      a.style.top = Math.round(hs.y) + "px";
      a.style.width = Math.round(hs.w) + "px";
      a.style.height = Math.round(hs.h) + "px";

      a.addEventListener("pointerenter", function () {
        state.hoverId = hs.id;
        showTooltip(hs);
      });
      a.addEventListener("pointerleave", function () {
        if (state.hoverId === hs.id) {
          state.hoverId = null;
          hideTooltip();
        }
      });
      a.addEventListener("focus", function () {
        state.hoverId = hs.id;
        showTooltip(hs);
      });
      a.addEventListener("blur", function () {
        if (state.hoverId === hs.id) {
          state.hoverId = null;
          hideTooltip();
        }
      });
      hitLayer.appendChild(a);
    });
  }

  function showTooltip(hs) {
    if (!tooltip) return;
    if (tooltipDot) tooltipDot.style.background = hs.color || "#c88b26";
    if (tooltipTitle) tooltipTitle.textContent = hs.title;
    if (tooltipTag) tooltipTag.textContent = hs.tag;
    var tx = hs.x + hs.w / 2;
    var ty = hs.y;
    tx = Math.max(120, Math.min(state.w - 120, tx));
    ty = Math.max(76, ty);
    tooltip.style.left = tx + "px";
    tooltip.style.top = ty + "px";
    tooltip.classList.add("is-visible");
  }

  function hideTooltip() {
    if (tooltip) tooltip.classList.remove("is-visible");
  }

  /* Procedural mini oil-painting study artwork */
  function drawMiniPainting(c, x, y, w, h, variant, accent) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();

    if (variant === 0) {
      // Ultramarine coastal horizon
      var s0 = c.createLinearGradient(x, y, x, y + h);
      s0.addColorStop(0, "#d7e2ec"); s0.addColorStop(0.52, "#8aa7c9");
      s0.addColorStop(0.55, "#20448c"); s0.addColorStop(1, "#142a57");
      c.fillStyle = s0; c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(244,238,225,0.7)";
      c.fillRect(x + w * 0.1, y + h * 0.56, w * 0.45, 2.5);
      c.fillRect(x + w * 0.35, y + h * 0.65, w * 0.3, 2);
      c.fillStyle = "#c88b26";
      c.beginPath(); c.arc(x + w * 0.72, y + h * 0.30, h * 0.11, 0, Math.PI * 2); c.fill();
    } else if (variant === 1) {
      // Ochre field & distant ridge
      var s1 = c.createLinearGradient(x, y, x, y + h);
      s1.addColorStop(0, "#efe4cd"); s1.addColorStop(0.45, "#d8b46e");
      s1.addColorStop(0.46, "#c88b26"); s1.addColorStop(1, "#7c4c15");
      c.fillStyle = s1; c.fillRect(x, y, w, h);
      c.fillStyle = "#8e3b1f";
      c.beginPath(); c.moveTo(x, y + h * 0.62); c.quadraticCurveTo(x + w * 0.4, y + h * 0.38, x + w, y + h * 0.58); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
    } else if (variant === 2) {
      // Terracotta vessel still-life
      c.fillStyle = "#e8ddd0"; c.fillRect(x, y, w, h);
      c.fillStyle = "#6e5138"; c.fillRect(x, y + h * 0.66, w, h * 0.34);
      c.fillStyle = "#8e3b1f";
      c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.54, w * 0.17, h * 0.24, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#c88b26";
      c.beginPath(); c.ellipse(x + w * 0.71, y + h * 0.66, w * 0.08, h * 0.09, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(255,248,236,0.55)";
      c.beginPath(); c.ellipse(x + w * 0.44, y + h * 0.46, w * 0.04, h * 0.1, -0.2, 0, Math.PI * 2); c.fill();
    } else if (variant === 3) {
      // Viridian botanical mist
      var s3 = c.createLinearGradient(x, y, x + w, y + h);
      s3.addColorStop(0, "#d9e3dc"); s3.addColorStop(0.6, "#3b8c74"); s3.addColorStop(1, "#164d3d");
      c.fillStyle = s3; c.fillRect(x, y, w, h);
      c.strokeStyle = "#f2eee6"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x + w * 0.22, y + h); c.quadraticCurveTo(x + w * 0.45, y + h * 0.45, x + w * 0.72, y + h * 0.18); c.stroke();
      c.fillStyle = "#c88b26";
      c.beginPath(); c.ellipse(x + w * 0.58, y + h * 0.42, w * 0.11, h * 0.06, -0.5, 0, Math.PI * 2); c.fill();
    } else if (variant === 4) {
      // Vermilion abstract impasto study
      c.fillStyle = "#dfd4c3"; c.fillRect(x, y, w, h);
      c.fillStyle = "#b84028"; c.fillRect(x + w * 0.12, y + h * 0.14, w * 0.52, h * 0.44);
      c.fillStyle = "#20448c"; c.fillRect(x + w * 0.46, y + h * 0.38, w * 0.42, h * 0.46);
      c.fillStyle = "#f5f1e8"; c.fillRect(x + w * 0.24, y + h * 0.52, w * 0.34, h * 0.22);
    } else {
      // Twilight indigo & ochre study
      var s5 = c.createLinearGradient(x, y, x, y + h);
      s5.addColorStop(0, "#1d2e56"); s5.addColorStop(0.62, "#4263a2"); s5.addColorStop(1, "#c88b26");
      c.fillStyle = s5; c.fillRect(x, y, w, h);
      c.fillStyle = "#f4efe4";
      c.beginPath(); c.arc(x + w * 0.28, y + h * 0.28, h * 0.09, 0, Math.PI * 2); c.fill();
    }

    // Painterly impasto ridge texture overlay
    c.strokeStyle = "rgba(255,252,245,0.22)";
    c.lineWidth = 1.4;
    for (var i = 0; i < 6; i++) {
      var by = y + (i + 0.5) * (h / 6);
      c.beginPath();
      c.moveTo(x + w * 0.08, by);
      c.lineTo(x + w * 0.90, by + (i % 2 === 0 ? 3 : -3));
      c.stroke();
    }
    if (accent) {
      c.fillStyle = accent;
      c.globalAlpha = 0.12;
      c.fillRect(x, y, w, h);
    }
    c.restore();
  }

  /* Render varnished walnut palette with realistic oil smears & specular warmth */
  function drawWalnutPalette(c, P) {
    c.save();
    // Soft deep studio drop shadow
    c.save();
    c.shadowColor = state.dark ? "rgba(0,0,0,0.68)" : "rgba(42,24,10,0.34)";
    c.shadowBlur = state.isMobile ? 26 : 44;
    c.shadowOffsetX = 10;
    c.shadowOffsetY = 18;
    paletteShapePath(c, P.cx, P.cy, P.rx, P.ry);
    c.fillStyle = state.dark ? "#4b2b15" : "#6c3f1f";
    c.fill();
    c.restore();

    // Clip to palette silhouette
    c.save();
    paletteShapePath(c, P.cx, P.cy, P.rx, P.ry);
    c.clip();

    // Base rich walnut gradient
    var wg = c.createRadialGradient(
      P.cx - P.rx * 0.35 + (state.pointerX - 0.5) * 40,
      P.cy - P.ry * 0.35 + (state.pointerY - 0.5) * 30,
      14, P.cx, P.cy, Math.max(P.rx, P.ry) * 1.25
    );
    if (state.dark) {
      wg.addColorStop(0, "#754422");
      wg.addColorStop(0.55, "#4a2914");
      wg.addColorStop(1, "#2a160a");
    } else {
      wg.addColorStop(0, "#9b6439");
      wg.addColorStop(0.52, "#6d3f1f");
      wg.addColorStop(1, "#442510");
    }
    c.fillStyle = wg;
    c.fillRect(P.cx - P.rx * 1.2, P.cy - P.ry * 1.2, P.rx * 2.4, P.ry * 2.4);

    // Curved walnut grain lines
    var rand = seedRand(919);
    for (var i = 0; i < 42; i++) {
      var gy = P.cy - P.ry + (i / 42) * P.ry * 2;
      c.strokeStyle = i % 3 === 0 ? "rgba(28,14,5,0.28)" : "rgba(224,168,110,0.10)";
      c.lineWidth = 0.9 + rand() * 1.8;
      c.beginPath();
      c.moveTo(P.cx - P.rx * 1.1, gy);
      c.bezierCurveTo(
        P.cx - P.rx * 0.3, gy + Math.sin(i * 0.38) * 18,
        P.cx + P.rx * 0.3, gy - Math.cos(i * 0.31) * 16,
        P.cx + P.rx * 1.1, gy + 6
      );
      c.stroke();
    }

    // Painterly smeared mixed-oil washes in the central mixing well
    var smears = [
      { x: -0.18, y: 0.08, rx: 0.34, ry: 0.16, rot: -0.22, col: "rgba(32,68,140,0.42)" },
      { x: -0.02, y: 0.14, rx: 0.28, ry: 0.15, rot: 0.18, col: "rgba(200,139,38,0.46)" },
      { x: 0.16, y: 0.06, rx: 0.25, ry: 0.13, rot: -0.30, col: "rgba(30,110,88,0.40)" },
      { x: 0.06, y: 0.22, rx: 0.24, ry: 0.10, rot: 0.12, col: "rgba(244,240,232,0.48)" },
      { x: -0.28, y: -0.10, rx: 0.22, ry: 0.09, rot: 0.34, col: "rgba(142,59,31,0.38)" }
    ];
    smears.forEach(function (sm) {
      c.save();
      c.translate(P.cx + P.rx * sm.x, P.cy + P.ry * sm.y);
      c.rotate(sm.rot);
      c.fillStyle = sm.col;
      c.beginPath();
      c.ellipse(0, 0, P.rx * sm.rx, P.ry * sm.ry, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });

    // Clear dammar varnish north-light specular reflection reacting to pointer
    var sx = P.cx + (state.pointerX - 0.5) * P.rx * 0.9;
    var sy = P.cy + (state.pointerY - 0.5) * P.ry * 0.7;
    var sheen = c.createRadialGradient(sx, sy, 8, sx, sy, P.rx * 0.75);
    sheen.addColorStop(0, state.dark ? "rgba(255,220,155,0.22)" : "rgba(255,250,238,0.28)");
    sheen.addColorStop(0.5, state.dark ? "rgba(255,205,130,0.06)" : "rgba(255,246,225,0.08)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sheen;
    c.fillRect(P.cx - P.rx * 1.2, P.cy - P.ry * 1.2, P.rx * 2.4, P.ry * 2.4);

    c.restore();

    // Beveled edge rim highlight
    paletteShapePath(c, P.cx, P.cy, P.rx, P.ry);
    c.lineWidth = 2;
    c.strokeStyle = state.dark ? "rgba(225,180,120,0.25)" : "rgba(255,232,196,0.42)";
    c.stroke();

    // Thumb hole (punches through to show linen backdrop color underneath)
    var tx = P.cx - P.rx * 0.60, ty = P.cy + P.ry * 0.20;
    var trx = P.rx * 0.14, tryy = P.ry * 0.17;
    c.save();
    c.beginPath();
    c.ellipse(tx, ty, trx, tryy, 0.28, 0, Math.PI * 2);
    c.fillStyle = state.dark ? "#1b140f" : "#dfd1bc";
    c.fill();
    c.lineWidth = 3.5;
    c.strokeStyle = state.dark ? "#2c170b" : "#3f2210";
    c.stroke();
    c.restore();

    c.restore();
  }

  /* Render glistening impasto oil pigment mound */
  function drawPigmentMound(c, pg) {
    var hovered = state.hoverId === pg.id;
    var r = pg.r * (hovered ? 1.12 : 1);
    c.save();
    c.translate(pg.x, pg.y);

    // Contact shadow
    c.fillStyle = "rgba(18,8,2,0.42)";
    c.beginPath();
    c.ellipse(3, 5, r * 1.06, r * 0.80, -0.15, 0, Math.PI * 2);
    c.fill();

    // Organic mound body
    c.beginPath();
    c.moveTo(-r, 0);
    c.bezierCurveTo(-r, -r * 0.82, -r * 0.2, -r * 0.92, r * 0.35, -r * 0.72);
    c.bezierCurveTo(r * 0.96, -r * 0.50, r * 1.1, r * 0.34, r * 0.45, r * 0.74);
    c.bezierCurveTo(-r * 0.2, r * 0.92, -r, r * 0.65, -r, 0);
    c.closePath();

    var grad = c.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.1, 0, 0, r * 1.15);
    grad.addColorStop(0, pg.hi);
    grad.addColorStop(0.55, pg.color);
    grad.addColorStop(1, "rgba(15,10,8,0.88)");
    c.fillStyle = grad;
    c.fill();

    // Wet oil glossy ridge highlight
    c.strokeStyle = hovered ? "rgba(255,255,255,0.88)" : "rgba(255,252,245,0.58)";
    c.lineWidth = r * 0.14;
    c.lineCap = "round";
    c.beginPath();
    c.arc(-r * 0.08, -r * 0.06, r * 0.46, Math.PI * 1.05, Math.PI * 1.62);
    c.stroke();

    c.restore();
  }

  /* Pinned mini oil-study canvas scrap (post) */
  function drawStudy(c, st) {
    var hovered = state.hoverId === st.id;
    c.save();
    c.translate(st.x, st.y + (hovered ? -4 : 0));
    c.rotate(st.r);

    // Shadow
    c.save();
    c.shadowColor = state.dark ? "rgba(0,0,0,0.62)" : "rgba(44,26,12,0.26)";
    c.shadowBlur = hovered ? 26 : 16;
    c.shadowOffsetX = 4;
    c.shadowOffsetY = hovered ? 12 : 7;
    c.fillStyle = state.dark ? "#e8dfd0" : "#f6f0e4";
    roundedRectPath(c, -st.w / 2, -st.h / 2, st.w, st.h, 3);
    c.fill();
    c.restore();

    // Inner oil study painting
    var m = Math.max(5, Math.round(st.w * 0.055));
    drawMiniPainting(c, -st.w / 2 + m, -st.h / 2 + m, st.w - m * 2, st.h - m * 2.2, st.post.study, hovered ? st.post.color : null);

    // Subtle crisp brass thumbtack pin at top center
    c.beginPath();
    c.arc(0, -st.h / 2 + 4, state.isMobile ? 3.5 : 4.6, 0, Math.PI * 2);
    var tg = c.createRadialGradient(-1.2, -st.h / 2 + 2.6, 0.5, 0, -st.h / 2 + 4, 5);
    tg.addColorStop(0, "#f2d68d");
    tg.addColorStop(0.7, "#b58d42");
    tg.addColorStop(1, "#6f4e1a");
    c.fillStyle = tg;
    c.fill();

    // On mobile portrait, render tiny pigment corner dot for effortless recognition
    if (state.isMobile) {
      c.fillStyle = st.post.color;
      c.beginPath();
      c.arc(-st.w / 2 + 9, st.h / 2 - 7, 3, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  /* Steel palette knife reflecting north light */
  function drawPaletteKnife(c, K) {
    c.save();
    c.translate(K.x, K.y);
    c.rotate(K.angle);
    c.scale(K.scale, K.scale);

    // Drop shadow
    c.save();
    c.shadowColor = "rgba(20,10,4,0.42)";
    c.shadowBlur = 12;
    c.shadowOffsetX = 4;
    c.shadowOffsetY = 6;

    // Turned walnut handle
    c.fillStyle = "#3f2211";
    c.beginPath();
    c.moveTo(46, -5);
    c.quadraticCurveTo(108, -11, 128, -6);
    c.quadraticCurveTo(138, 0, 128, 6);
    c.quadraticCurveTo(108, 11, 46, 5);
    c.closePath();
    c.fill();
    c.restore();

    // Brass ferrule collar
    var fg = c.createLinearGradient(34, -6, 34, 6);
    fg.addColorStop(0, "#f2d488");
    fg.addColorStop(0.5, "#b3873a");
    fg.addColorStop(1, "#6b4b16");
    c.fillStyle = fg;
    c.fillRect(32, -5.5, 16, 11);

    // Diamond-trowel steel blade
    var bg = c.createLinearGradient(-74, -12, 30, 12);
    bg.addColorStop(0, "#eef2f4");
    bg.addColorStop(0.45, "#a6afb6");
    bg.addColorStop(0.65, "#dce2e6");
    bg.addColorStop(1, "#7b848c");
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(32, -2.5);
    c.lineTo(14, -12);
    c.lineTo(-76, -1);
    c.lineTo(-76, 1.5);
    c.lineTo(14, 12);
    c.lineTo(32, 2.5);
    c.closePath();
    c.fill();

    // Dab of titanium white + ochre on tip
    c.fillStyle = "#f5f1e8";
    c.beginPath();
    c.ellipse(-56, -2, 16, 6, -0.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(200,139,38,0.65)";
    c.beginPath();
    c.ellipse(-44, 2, 10, 4, 0.15, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }

  /* Hog-bristle brush with gleaming brass ferrule */
  function drawBrush(c, B) {
    c.save();
    c.translate(B.x, B.y);
    c.rotate(B.angle);

    c.save();
    c.shadowColor = "rgba(20,10,4,0.34)";
    c.shadowBlur = 10;
    c.shadowOffsetX = 3;
    c.shadowOffsetY = 5;
    // Lacquer wood handle
    c.fillStyle = "#5b3218";
    c.beginPath();
    c.moveTo(0, -4.5);
    c.lineTo(B.len, -2.6);
    c.lineTo(B.len, 2.6);
    c.lineTo(0, 4.5);
    c.closePath();
    c.fill();
    c.restore();

    // Spun-brass ferrule
    var fg = c.createLinearGradient(-28, -5, -28, 5);
    fg.addColorStop(0, "#f2d68d");
    fg.addColorStop(0.55, "#b5893d");
    fg.addColorStop(1, "#6f4f1c");
    c.fillStyle = fg;
    c.fillRect(-26, -5.2, 27, 10.4);

    // Hog bristles
    c.fillStyle = "#d9c6a3";
    c.fillRect(-46, -5.5, 20, 11);
    // Dipped pigment tip
    c.fillStyle = B.color;
    c.fillRect(-48, -5.5, 8, 11);

    c.restore();
  }

  /* Clear turpentine glass jar with amber-blue caustic glint */
  function drawTurpentineJar(c, J) {
    c.save();
    c.translate(J.x, J.y);

    c.fillStyle = "rgba(28,16,6,0.28)";
    c.beginPath();
    c.arc(5, 8, J.r * 1.04, 0, Math.PI * 2);
    c.fill();

    // Glass wall
    var gg = c.createRadialGradient(-J.r * 0.3, -J.r * 0.3, 4, 0, 0, J.r);
    gg.addColorStop(0, "rgba(245,250,252,0.52)");
    gg.addColorStop(0.65, "rgba(218,194,142,0.34)");
    gg.addColorStop(1, "rgba(116,96,62,0.48)");
    c.fillStyle = gg;
    c.beginPath();
    c.arc(0, 0, J.r, 0, Math.PI * 2);
    c.fill();

    // Inner mouth ring
    c.strokeStyle = "rgba(255,255,255,0.68)";
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 0, J.r * 0.72, 0, Math.PI * 2);
    c.stroke();

    // North-light shimmer arc
    c.strokeStyle = "rgba(255,255,255,0.82)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, J.r * 0.86, Math.PI * 1.05, Math.PI * 1.48);
    c.stroke();

    c.restore();
  }

  /* Glazed porcelain water dish */
  function drawPorcelainDish(c, D) {
    c.save();
    c.translate(D.x, D.y);
    c.fillStyle = "rgba(28,16,6,0.24)";
    c.beginPath();
    c.arc(4, 6, D.r * 1.04, 0, Math.PI * 2);
    c.fill();

    var dg = c.createRadialGradient(-D.r * 0.3, -D.r * 0.3, 3, 0, 0, D.r);
    dg.addColorStop(0, "#ffffff");
    dg.addColorStop(0.76, "#e8e3da");
    dg.addColorStop(1, "#bdb4a6");
    c.fillStyle = dg;
    c.beginPath();
    c.arc(0, 0, D.r, 0, Math.PI * 2);
    c.fill();

    // Subtle tinted medium pool
    c.fillStyle = state.dark ? "rgba(82,130,180,0.42)" : "rgba(70,118,166,0.22)";
    c.beginPath();
    c.arc(0, 0, D.r * 0.64, 0, Math.PI * 2);
    c.fill();

    // Shimmer pulse
    var pulse = 0.55 + 0.25 * Math.sin(state.time * 1.4);
    c.strokeStyle = "rgba(255,255,255," + pulse + ")";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(-D.r * 0.14, -D.r * 0.14, D.r * 0.38, Math.PI * 1.1, Math.PI * 1.55);
    c.stroke();
    c.restore();
  }

  /* Stacked linen sketchbook spines by year -> /archives/ */
  function drawSketchbookStack(c, B) {
    var hovered = state.hoverId === "archives";
    c.save();
    c.translate(B.x, B.y + (hovered ? -4 : 0));
    c.rotate(B.r);
    var spineColors = ["#5d3a24", "#3b564a", "#3a4968"];
    var bh = B.h / 3;
    for (var i = 0; i < 3; i++) {
      var y = -B.h / 2 + i * bh;
      c.save();
      c.shadowColor = "rgba(26,14,6,0.32)";
      c.shadowBlur = hovered ? 16 : 9;
      c.shadowOffsetY = 4;
      c.fillStyle = spineColors[i];
      roundedRectPath(c, -B.w / 2 + i * 3, y, B.w - i * 6, bh - 2, 3);
      c.fill();
      c.restore();

      // Brass foil year stamp
      c.fillStyle = "#e8cb84";
      c.font = "600 " + (state.isMobile ? 11 : 13) + "px 'Noto Serif CJK SC', Georgia, serif";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(years[i] || String(2026 - i), -B.w / 2 + 12 + i * 3, y + bh / 2 - 1);

      // Subtle ruled cloth ribs
      c.fillStyle = "rgba(255,235,190,0.28)";
      c.fillRect(B.w / 2 - 28 - i * 3, y + 3, 2, bh - 8);
    }
    // Red-ochre ribbon bookmark peeking out
    c.fillStyle = "#b84028";
    c.fillRect(B.w * 0.16, B.h / 2 - 3, 7, 14);
    c.restore();
  }

  /* Masking-tape color-mix memo slips -> /memos/ */
  function drawMemos(c, memos) {
    var hovered = state.hoverId === "memos";
    memos.forEach(function (M) {
      c.save();
      c.translate(M.x, M.y + (hovered ? -3 : 0));
      c.rotate(M.r);
      c.save();
      c.shadowColor = "rgba(32,18,8,0.22)";
      c.shadowBlur = 10;
      c.shadowOffsetY = 4;
      c.fillStyle = state.dark ? "#e8dfc9" : "#f7f1e3";
      roundedRectPath(c, -M.w / 2, -M.h / 2, M.w, M.h, 2);
      c.fill();
      c.restore();

      // Masking tape strip
      c.fillStyle = "rgba(228,212,176,0.82)";
      c.fillRect(-20, -M.h / 2 - 5, 40, 10);

      // Painted ratio bar
      c.fillStyle = "#20448c";
      c.fillRect(-M.w / 2 + 10, -M.h / 2 + 14, (M.w - 20) * 0.48, 5);
      c.fillStyle = "#c88b26";
      c.fillRect(-M.w / 2 + 10 + (M.w - 20) * 0.48, -M.h / 2 + 14, (M.w - 20) * 0.30, 5);
      c.fillStyle = "#f3efe7";
      c.fillRect(-M.w / 2 + 10 + (M.w - 20) * 0.78, -M.h / 2 + 14, (M.w - 20) * 0.22, 5);

      c.fillStyle = "#3a2c20";
      c.font = "500 " + (state.isMobile ? 10.5 : 12) + "px 'Noto Sans CJK SC', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(M.text, 0, 8);
      c.restore();
    });
  }

  /* Neighboring gallery/studio exhibition ticket stubs -> /links/ */
  function drawTickets(c, T) {
    var hovered = state.hoverId === "links";
    c.save();
    c.translate(T.x, T.y + (hovered ? -3 : 0));
    c.rotate(T.r);

    c.save();
    c.shadowColor = "rgba(32,18,8,0.24)";
    c.shadowBlur = 12;
    c.shadowOffsetY = 5;
    c.fillStyle = state.dark ? "#dfd4be" : "#f4ecdc";
    roundedRectPath(c, -T.w / 2, -T.h / 2, T.w, T.h, 4);
    c.fill();
    c.restore();

    // Dashed stub perforation
    c.strokeStyle = "rgba(92,62,36,0.38)";
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(-T.w * 0.16, -T.h / 2 + 4);
    c.lineTo(-T.w * 0.16, T.h / 2 - 4);
    c.stroke();
    c.setLineDash([]);

    // Small stamp color bar
    c.fillStyle = "#1e6e58";
    c.fillRect(-T.w / 2 + 8, -T.h / 2 + 10, 6, T.h - 20);

    c.fillStyle = "#2b1f16";
    c.font = "700 " + (state.isMobile ? 11.5 : 13.5) + "px 'Noto Serif CJK SC', Georgia, serif";
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText("展览票根", -T.w * 0.10, -6);
    c.font = "500 " + (state.isMobile ? 8.5 : 11) + "px 'Noto Sans CJK SC', sans-serif";
    c.fillStyle = "#6c5643";
    c.fillText(state.isMobile ? "邻舍 · 友链" : "GALLERY · 友链", -T.w * 0.10, 12);
    c.restore();
  }

  /* Engraved brass easel signature plate -> /about/ */
  function drawBrassPlaque(c, P) {
    var hovered = state.hoverId === "about";
    c.save();
    c.translate(P.x, P.y + (hovered ? -3 : 0));
    c.rotate(P.r);
    c.save();
    c.shadowColor = "rgba(28,16,4,0.34)";
    c.shadowBlur = hovered ? 18 : 11;
    c.shadowOffsetY = 5;
    var bg = c.createLinearGradient(-P.w / 2, -P.h / 2, P.w / 2, P.h / 2);
    bg.addColorStop(0, "#e5c87e");
    bg.addColorStop(0.45, "#bd9342");
    bg.addColorStop(1, "#846121");
    c.fillStyle = bg;
    roundedRectPath(c, -P.w / 2, -P.h / 2, P.w, P.h, 4);
    c.fill();
    c.restore();

    c.strokeStyle = "#5c4113";
    c.lineWidth = 1.2;
    roundedRectPath(c, -P.w / 2 + 4, -P.h / 2 + 4, P.w - 8, P.h - 8, 2);
    c.stroke();

    // Engraved studio name
    c.fillStyle = "#26180a";
    c.font = "700 " + (state.isMobile ? 12.5 : 15) + "px 'Noto Serif CJK SC', Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(studioLabel, 0, -4);
    c.font = "500 " + (state.isMobile ? 9 : 10) + "px 'Noto Mono CJK SC', monospace";
    c.fillStyle = "rgba(38,24,10,0.72)";
    c.fillText("ABOUT · 关于", 0, 12);

    // Corner brass screws
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pt) {
      c.fillStyle = "#614515";
      c.beginPath();
      c.arc(pt[0] * (P.w / 2 - 9), pt[1] * (P.h / 2 - 9), 2, 0, Math.PI * 2);
      c.fill();
    });
    c.restore();
  }

  /* Open cotton-rag gallery visitor book -> /guestbook/ */
  function drawGuestbook(c, G) {
    var hovered = state.hoverId === "guestbook";
    c.save();
    c.translate(G.x, G.y + (hovered ? -3 : 0));
    c.rotate(G.r);

    c.save();
    c.shadowColor = "rgba(28,16,6,0.32)";
    c.shadowBlur = hovered ? 18 : 12;
    c.shadowOffsetY = 5;
    c.fillStyle = "#5b3b24";
    roundedRectPath(c, -G.w / 2 - 3, -G.h / 2 - 3, G.w + 6, G.h + 6, 4);
    c.fill();
    c.restore();

    // Cotton-rag pages
    c.fillStyle = "#f7f1e5";
    roundedRectPath(c, -G.w / 2, -G.h / 2, G.w, G.h, 2);
    c.fill();

    // Center gutter shadow
    var gut = c.createLinearGradient(-10, 0, 10, 0);
    gut.addColorStop(0, "rgba(74,48,28,0)");
    gut.addColorStop(0.5, "rgba(74,48,28,0.22)");
    gut.addColorStop(1, "rgba(74,48,28,0)");
    c.fillStyle = gut;
    c.fillRect(-10, -G.h / 2, 20, G.h);

    // Faint pencil signature lines
    c.strokeStyle = "rgba(92,70,48,0.22)";
    c.lineWidth = 1;
    for (var i = 1; i <= 4; i++) {
      var ly = -G.h / 2 + i * (G.h / 5);
      c.beginPath();
      c.moveTo(-G.w / 2 + 10, ly);
      c.lineTo(-10, ly);
      c.moveTo(10, ly);
      c.lineTo(G.w / 2 - 10, ly);
      c.stroke();
    }

    c.fillStyle = "#2b1f16";
    c.font = "700 " + (state.isMobile ? 10 : 11.5) + "px 'Noto Serif CJK SC', Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("留痕", -G.w * 0.26, -G.h * 0.14);
    c.fillText("留言", G.w * 0.26, -G.h * 0.14);
    c.restore();
  }

  function renderFrame(ts) {
    state.time = (ts || 0) * 0.001;
    state.pointerX += (state.targetPX - state.pointerX) * 0.08;
    state.pointerY += (state.targetPY - state.pointerY) * 0.08;

    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    if (state.bgCanvas) {
      ctx.drawImage(state.bgCanvas, 0, 0, state.w, state.h);
    }

    var L = state.layout;
    if (L) {
      // Studio vessels & brushes under/around the walnut palette
      drawTurpentineJar(ctx, L.jar);
      drawPorcelainDish(ctx, L.dish);
      L.brushes.forEach(function (b) { drawBrush(ctx, b); });

      // Central varnished walnut palette + impasto mounds + knife
      drawWalnutPalette(ctx, L.palette);
      L.pigments.forEach(function (pg) { drawPigmentMound(ctx, pg); });
      drawPaletteKnife(ctx, L.knife);

      // Pinned mini oil-study canvas scraps (posts)
      L.studies.forEach(function (st) { drawStudy(ctx, st); });

      // Studio navigation artifacts
      drawSketchbookStack(ctx, L.books);
      drawMemos(ctx, L.memos);
      drawTickets(ctx, L.tickets);
      drawBrassPlaque(ctx, L.plaque);
      drawGuestbook(ctx, L.guestbook);
    }

    ctx.restore();
    state.rafId = window.requestAnimationFrame(renderFrame);
  }

  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5);
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    canvas.style.width = state.w + "px";
    canvas.style.height = state.h + "px";
    buildBackdropCache();
    computeLayout();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) {
    state.targetPX = e.clientX / Math.max(state.w, 1);
    state.targetPY = e.clientY / Math.max(state.h, 1);
  });

  // React instantly to light/dark toggle
  var mo = new MutationObserver(function () {
    var nextDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (nextDark !== state.dark) {
      state.dark = nextDark;
      buildBackdropCache();
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  resize();
  state.rafId = window.requestAnimationFrame(renderFrame);
})();
