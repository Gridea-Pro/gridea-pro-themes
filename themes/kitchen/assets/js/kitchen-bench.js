(function () {
  "use strict";

  var canvas = document.getElementById("kitchen-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var data = window.__KITCHEN_DATA__ || {};
  var posts = Array.isArray(data.posts) ? data.posts : [];
  var categories = Array.isArray(data.categories) ? data.categories : [];
  var tags = Array.isArray(data.tags) ? data.tags : [];
  var archives = Array.isArray(data.archives) ? data.archives : [];
  var links = Array.isArray(data.links) ? data.links : [];
  var memosCount = Number(data.memosCount || 0);
  var siteName = data.siteName || "备菜台";
  var benchSubtitle = data.benchSubtitle || "TEST KITCHEN";
  var flourIntensity = data.flourIntensity || "medium";
  var showWindowShadow = data.showWindowShadow !== false;
  var defaultPrep = data.defaultPrep || "25";

  var pill = document.getElementById("bench-hover-pill");
  var pillKicker = document.getElementById("bench-pill-kicker");
  var pillTitle = document.getElementById("bench-pill-title");
  var pillMeta = document.getElementById("bench-pill-meta");

  // Deterministic PRNG so procedural wood grain, marble veins & flour never flicker
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var state = {
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    isMobile: window.innerWidth <= 768,
    mouseX: -9999,
    mouseY: -9999,
    hoveredId: null,
    items: [],
    hoverAnim: {},
    dirtyStatic: true,
    rafId: null,
    staticCanvas: document.createElement("canvas")
  };

  function getCardTitle(p, idx) {
    return (p && p.title) ? String(p.title) : ("时令食谱 " + String(idx + 1));
  }

  function getCardLink(p) {
    if (p && p.link) return p.link;
    if (p && p.slug) return "/post/" + p.slug + "/";
    return (document.documentElement.dataset.postList || "/post/");
  }

  function getCardPrep(p, idx) {
    if (p && p.readingTime) return String(p.readingTime);
    var presets = ["15 min", "25 min", "40 min", "60 min", "30 min", "20 min"];
    if (defaultPrep && idx === 0) return defaultPrep + " min";
    return presets[idx % presets.length];
  }

  // Layout all interactive items (responsive desktop & portrait 390x844 mobile)
  function computeLayout() {
    var w = state.w;
    var h = state.h;
    var mob = w <= 768;
    state.isMobile = mob;
    var items = [];
    var cardPosts = posts.slice(0, mob ? 4 : 6);
    if (cardPosts.length === 0) {
      cardPosts = [
        { title: "焦糖洋葱酸种欧包", link: (document.documentElement.dataset.postList || "/post/"), readingTime: "45 min", dateFormat: "2026-10-12" },
        { title: "迷迭香盐烤番茄慢炖", link: (document.documentElement.dataset.postList || "/post/"), readingTime: "30 min", dateFormat: "2026-10-08" },
        { title: "榛子黄油玛德琳", link: (document.documentElement.dataset.postList || "/post/"), readingTime: "25 min", dateFormat: "2026-09-29" }
      ];
    }

    if (mob) {
      // Portrait 390x844 carefully balanced layout — every target >= 44px
      // Recipe cards arranged 2x2 on the center dough cloth
      var cw = Math.min(138, w * 0.35);
      var ch = cw * 0.78;
      var cardCoords = [
        { cx: w * 0.31, cy: h * 0.40, rot: -0.055 },
        { cx: w * 0.69, cy: h * 0.39, rot: 0.048 },
        { cx: w * 0.31, cy: h * 0.56, rot: 0.036 },
        { cx: w * 0.69, cy: h * 0.55, rot: -0.042 }
      ];
      cardPosts.forEach(function (p, i) {
        var c = cardCoords[i % cardCoords.length];
        items.push({
          id: "post-" + i,
          kind: "card",
          idx: i,
          cx: c.cx, cy: c.cy,
          w: cw, h: ch,
          rot: c.rot,
          label: getCardTitle(p, i),
          kicker: "食谱卡片 · " + String(i + 1).padStart(2, "0"),
          meta: getCardPrep(p, i) + (p.dateFormat ? " · " + p.dateFormat : ""),
          href: getCardLink(p)
        });
      });

      // Top row: Wooden recipe box (categories), Year ceramic tins (archives), Spice bowls (tags)
      items.push({
        id: "categories",
        kind: "recipeBox",
        cx: w * 0.25, cy: h * 0.145,
        w: Math.max(122, w * 0.32), h: 82,
        rot: -0.035,
        label: "食谱分类盒",
        kicker: "木制隔板",
        meta: (categories.length || 4) + " 个分类 · 前菜 / 主菜 / 烘焙 / 酱料",
        href: "/categories/"
      });

      items.push({
        id: "archives",
        kind: "tins",
        cx: w * 0.75, cy: h * 0.15,
        w: 112, h: 86,
        rot: 0.02,
        label: "年度食谱罐",
        kicker: "陶釉归档",
        meta: (archives.length || 3) + " 个年份罐 · 查看历年",
        href: "/archives/"
      });

      // Mid-upper accent: Prep memos + Spice bowls
      items.push({
        id: "memos",
        kind: "memo",
        cx: w * 0.22, cy: h * 0.268,
        w: 96, h: 68,
        rot: -0.06,
        label: "备菜便签夹",
        kicker: "磁贴备忘",
        meta: (memosCount || 0) + " 条厨房随记",
        href: "/memos/"
      });

      items.push({
        id: "tags",
        kind: "spices",
        cx: w * 0.73, cy: h * 0.272,
        w: 132, h: 72,
        rot: 0,
        label: "风味香料碗",
        kicker: "香草标签",
        meta: (tags.length || 8) + " 种风味标签",
        href: "/tags/"
      });

      // Bottom region: Pantry jars (links), Brass plaque (about), Tasting logbook (guestbook)
      items.push({
        id: "links",
        kind: "jars",
        cx: w * 0.22, cy: h * 0.74,
        w: 112, h: 78,
        rot: -0.03,
        label: "储藏罐友链",
        kicker: "旁侧调味架",
        meta: (links.length || 0) + " 位厨房同好",
        href: "/links/"
      });

      items.push({
        id: "guestbook",
        kind: "logbook",
        cx: w * 0.70, cy: h * 0.74,
        w: Math.max(138, w * 0.36), h: 98,
        rot: 0.04,
        label: "家庭试味手记",
        kicker: "访客留言簿",
        meta: "写下你的火候与试味感想",
        href: "/guestbook/"
      });

      items.push({
        id: "about",
        kind: "plaque",
        cx: w * 0.43, cy: h * 0.89,
        w: Math.max(158, w * 0.44), h: 56,
        rot: -0.015,
        label: "黄铜厨房铭牌",
        kicker: "关于主理人",
        meta: siteName + " · " + benchSubtitle,
        href: "/about/"
      });

    } else {
      // Desktop lush overhead flatlay composition
      var baseW = Math.min(212, Math.max(156, w * 0.145));
      var baseH = baseW * 0.71;
      var slots = [
        { cx: w * 0.34, cy: h * 0.37, rot: -0.065 },
        { cx: w * 0.50, cy: h * 0.34, rot: 0.038 },
        { cx: w * 0.65, cy: h * 0.41, rot: -0.045 },
        { cx: w * 0.37, cy: h * 0.60, rot: 0.052 },
        { cx: w * 0.54, cy: h * 0.58, rot: -0.032 },
        { cx: w * 0.68, cy: h * 0.64, rot: 0.062 }
      ];
      cardPosts.forEach(function (p, i) {
        var s = slots[i % slots.length];
        items.push({
          id: "post-" + i,
          kind: "card",
          idx: i,
          cx: s.cx, cy: s.cy,
          w: baseW, h: baseH,
          rot: s.rot,
          label: getCardTitle(p, i),
          kicker: "食谱卡片 · " + String(i + 1).padStart(2, "0"),
          meta: getCardPrep(p, i) + (p.dateFormat ? " · " + p.dateFormat : ""),
          href: getCardLink(p)
        });
      });

      // Top-left: Wooden recipe box (categories)
      items.push({
        id: "categories",
        kind: "recipeBox",
        cx: w * 0.135, cy: h * 0.21,
        w: Math.max(178, w * 0.145), h: 118,
        rot: -0.06,
        label: "食谱分类盒",
        kicker: "木制隔板索引",
        meta: (categories.length || 4) + " 个分类 · 前菜 / 主菜 / 烘焙 / 酱料",
        href: "/categories/"
      });

      // Mid-left: Magnetic prep memos
      items.push({
        id: "memos",
        kind: "memo",
        cx: w * 0.125, cy: h * 0.47,
        w: 136, h: 102,
        rot: 0.055,
        label: "备菜便签夹",
        kicker: "磁贴备忘",
        meta: (memosCount || 0) + " 条备菜随记",
        href: "/memos/"
      });

      // Bottom-left: Side pantry partner jars (links)
      items.push({
        id: "links",
        kind: "jars",
        cx: w * 0.155, cy: h * 0.77,
        w: 170, h: 112,
        rot: -0.03,
        label: "储藏罐友链",
        kicker: "旁侧调味架",
        meta: (links.length || 0) + " 位同好厨房",
        href: "/links/"
      });

      // Top-right: Stacked ceramic recipe tins (archives)
      items.push({
        id: "archives",
        kind: "tins",
        cx: w * 0.845, cy: h * 0.215,
        w: 162, h: 122,
        rot: 0.025,
        label: "年度食谱罐",
        kicker: "陶釉年份归档",
        meta: (archives.length || 3) + " 个年份罐 · 查看历年",
        href: "/archives/"
      });

      // Mid-right: Ceramic spice bowls (tags)
      items.push({
        id: "tags",
        kind: "spices",
        cx: w * 0.865, cy: h * 0.47,
        w: 184, h: 108,
        rot: 0,
        label: "风味香料碗",
        kicker: "香草标签",
        meta: (tags.length || 8) + " 种风味与技法标签",
        href: "/tags/"
      });

      // Bottom-center-left: Engraved brass oven plaque (about)
      items.push({
        id: "about",
        kind: "plaque",
        cx: w * 0.44, cy: h * 0.875,
        w: Math.max(210, w * 0.175), h: 66,
        rot: -0.012,
        label: "黄铜烤箱铭牌",
        kicker: "关于厨房",
        meta: siteName + " · " + benchSubtitle,
        href: "/about/"
      });

      // Bottom-right: Open stain-kissed family tasting logbook (guestbook)
      items.push({
        id: "guestbook",
        kind: "logbook",
        cx: w * 0.815, cy: h * 0.77,
        w: Math.max(198, w * 0.16), h: 138,
        rot: -0.048,
        label: "家庭试味手记",
        kicker: "访客留言簿",
        meta: "写下你的试味心得与问题",
        href: "/guestbook/"
      });
    }

    state.items = items;
    items.forEach(function (it) {
      if (state.hoverAnim[it.id] === undefined) state.hoverAnim[it.id] = 0;
    });
  }

  // Draw rounded rectangle path helper
  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  // Render static high-resolution material layer (walnut butcher-block + veined marble + flour + linen + decorative props)
  function buildStaticLayer() {
    var w = state.w;
    var h = state.h;
    var dpr = state.dpr;
    var sc = state.staticCanvas;
    sc.width = Math.max(1, Math.floor(w * dpr));
    sc.height = Math.max(1, Math.floor(h * dpr));
    var c = sc.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    var rand = mulberry32(20260606);

    // 1. END-GRAIN WALNUT BUTCHER BLOCK
    var bw = state.isMobile ? 42 : 58;
    var bh = state.isMobile ? 34 : 44;
    var palette = ["#4a2e1c", "#593823", "#3f2617", "#64412a", "#523320", "#462b1a", "#6e472f"];

    c.fillStyle = "#2b1a10";
    c.fillRect(0, 0, w, h);

    var rows = Math.ceil(h / bh) + 1;
    var cols = Math.ceil(w / bw) + 2;
    for (var r = 0; r < rows; r++) {
      var offset = (r % 2 === 0) ? 0 : -bw * 0.5;
      for (var col = 0; col < cols; col++) {
        var bx = col * bw + offset;
        var by = r * bh;
        var base = palette[Math.floor(rand() * palette.length)];
        c.fillStyle = base;
        c.fillRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2);

        // Subtle vertical light variation per block (end-grain oil luster)
        var g = c.createLinearGradient(bx, by, bx + bw, by + bh);
        g.addColorStop(0, "rgba(255,220,180," + (0.04 + rand() * 0.06).toFixed(3) + ")");
        g.addColorStop(0.5, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(20,10,4," + (0.08 + rand() * 0.1).toFixed(3) + ")");
        c.fillStyle = g;
        c.fillRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2);

        // Concentric growth-ring arcs inside each end-grain block
        c.save();
        c.beginPath();
        c.rect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2);
        c.clip();
        var cx = bx + bw * (rand() < 0.5 ? -0.4 + rand() * 0.8 : 0.6 + rand() * 0.8);
        var cy = by + bh * (rand() < 0.5 ? -0.5 + rand() * 0.9 : 0.5 + rand() * 0.9);
        c.strokeStyle = "rgba(32,16,8,0.28)";
        c.lineWidth = 0.8;
        for (var ring = 8; ring < bw * 1.65; ring += 4 + rand() * 3.5) {
          c.beginPath();
          c.arc(cx, cy, ring, 0, Math.PI * 2);
          c.stroke();
        }
        // Fine end-grain wood pores
        c.fillStyle = "rgba(24,11,5,0.22)";
        for (var p = 0; p < 10; p++) {
          c.fillRect(bx + rand() * bw, by + rand() * bh, 1.3, 1.1);
        }
        c.restore();
      }
    }

    // Soft warm vignette over walnut
    var vig = c.createRadialGradient(w * 0.48, h * 0.45, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.82);
    vig.addColorStop(0, "rgba(255,235,205,0.06)");
    vig.addColorStop(0.65, "rgba(0,0,0,0.08)");
    vig.addColorStop(1, "rgba(18,10,5,0.44)");
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);

    // 2. COOL VEINED PASTRY MARBLE SLAB (inlaid on upper-right / center)
    var mx, my, mw, mh;
    if (state.isMobile) {
      mx = w * 0.08; my = h * 0.22; mw = w * 0.84; mh = h * 0.54;
    } else {
      mx = w * 0.24; my = h * 0.07; mw = w * 0.52; mh = h * 0.72;
    }
    c.save();
    c.shadowColor = "rgba(15,8,3,0.48)";
    c.shadowBlur = 28;
    c.shadowOffsetX = 6;
    c.shadowOffsetY = 12;
    roundRectPath(c, mx, my, mw, mh, 12);
    var mGrad = c.createLinearGradient(mx, my, mx + mw, my + mh);
    mGrad.addColorStop(0, "#f2efe9");
    mGrad.addColorStop(0.45, "#e6e2da");
    mGrad.addColorStop(1, "#d8d4cb");
    c.fillStyle = mGrad;
    c.fill();
    c.restore();

    // Marble veins clipped inside slab
    c.save();
    roundRectPath(c, mx, my, mw, mh, 12);
    c.clip();
    // Subtle mineral cloud patches
    for (var mc = 0; mc < 14; mc++) {
      var px = mx + rand() * mw;
      var py = my + rand() * mh;
      var pr = 40 + rand() * 110;
      var pg = c.createRadialGradient(px, py, 0, px, py, pr);
      pg.addColorStop(0, "rgba(158,154,146," + (0.04 + rand() * 0.06).toFixed(3) + ")");
      pg.addColorStop(1, "rgba(158,154,146,0)");
      c.fillStyle = pg;
      c.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
    // Primary & secondary flowing marble veins
    for (var v = 0; v < 9; v++) {
      var vx = mx + rand() * mw * 0.35 - 20;
      var vy = my + rand() * mh;
      c.beginPath();
      c.moveTo(vx, vy);
      var segs = 7;
      for (var s = 0; s < segs; s++) {
        var nx = vx + (mw / segs) * (0.9 + rand() * 0.45);
        var ny = vy + (rand() - 0.56) * 85;
        var cpx = (vx + nx) * 0.5 + (rand() - 0.5) * 30;
        var cpy = (vy + ny) * 0.5 + (rand() - 0.5) * 35;
        c.quadraticCurveTo(cpx, cpy, nx, ny);
        vx = nx; vy = ny;
      }
      c.strokeStyle = v < 4 ? "rgba(116,112,108,0.22)" : "rgba(148,142,134,0.14)";
      c.lineWidth = v < 4 ? (1.2 + rand() * 2.2) : (0.6 + rand() * 1.1);
      c.stroke();
    }
    // Chamfered top-left highlight & bottom-right shadow rim
    c.strokeStyle = "rgba(255,255,255,0.68)";
    c.lineWidth = 2.2;
    roundRectPath(c, mx + 1, my + 1, mw - 2, mh - 2, 11);
    c.stroke();
    c.restore();

    // 3. FLOUR-DUSTED LINEN DOUGH CLOTH
    var cxCloth = w * 0.50;
    var cyCloth = state.isMobile ? h * 0.48 : h * 0.49;
    var cwCloth = state.isMobile ? w * 0.86 : w * 0.48;
    var chCloth = state.isMobile ? h * 0.34 : h * 0.50;
    c.save();
    c.translate(cxCloth, cyCloth);
    c.rotate(state.isMobile ? -0.015 : -0.028);
    c.shadowColor = "rgba(35,22,12,0.22)";
    c.shadowBlur = 18;
    c.shadowOffsetX = 4;
    c.shadowOffsetY = 8;
    roundRectPath(c, -cwCloth / 2, -chCloth / 2, cwCloth, chCloth, 6);
    var lGrad = c.createLinearGradient(-cwCloth / 2, -chCloth / 2, cwCloth / 2, chCloth / 2);
    lGrad.addColorStop(0, "#ede5d5");
    lGrad.addColorStop(0.5, "#e5dac5");
    lGrad.addColorStop(1, "#d9ccb4");
    c.fillStyle = lGrad;
    c.fill();
    c.restore();

    // Linen weave texture & stitched hem
    c.save();
    c.translate(cxCloth, cyCloth);
    c.rotate(state.isMobile ? -0.015 : -0.028);
    roundRectPath(c, -cwCloth / 2, -chCloth / 2, cwCloth, chCloth, 6);
    c.clip();
    // Soft woven lines
    c.strokeStyle = "rgba(130,108,82,0.075)";
    c.lineWidth = 0.8;
    for (var lx = -cwCloth / 2; lx < cwCloth / 2; lx += 5) {
      c.beginPath();
      c.moveTo(lx, -chCloth / 2);
      c.lineTo(lx, chCloth / 2);
      c.stroke();
    }
    for (var ly = -chCloth / 2; ly < chCloth / 2; ly += 5) {
      c.beginPath();
      c.moveTo(-cwCloth / 2, ly);
      c.lineTo(cwCloth / 2, ly);
      c.stroke();
    }
    // Natural fabric fold shading
    var fold = c.createLinearGradient(-cwCloth * 0.4, -chCloth * 0.2, cwCloth * 0.35, chCloth * 0.35);
    fold.addColorStop(0, "rgba(255,252,245,0.16)");
    fold.addColorStop(0.32, "rgba(95,74,50,0.07)");
    fold.addColorStop(0.56, "rgba(255,250,240,0.12)");
    fold.addColorStop(0.78, "rgba(85,64,44,0.08)");
    fold.addColorStop(1, "rgba(255,250,240,0.04)");
    c.fillStyle = fold;
    c.fillRect(-cwCloth / 2, -chCloth / 2, cwCloth, chCloth);

    // Subtle striped linen border (classic baker's couche)
    c.fillStyle = "rgba(148,72,54,0.34)";
    c.fillRect(-cwCloth / 2 + 16, -chCloth / 2, 3, chCloth);
    c.fillRect(-cwCloth / 2 + 22, -chCloth / 2, 1.5, chCloth);
    c.fillRect(cwCloth / 2 - 19, -chCloth / 2, 3, chCloth);
    c.fillRect(cwCloth / 2 - 24, -chCloth / 2, 1.5, chCloth);

    // Dashed stitched hem
    c.strokeStyle = "rgba(118,95,68,0.32)";
    c.setLineDash([4, 4]);
    c.lineWidth = 1;
    roundRectPath(c, -cwCloth / 2 + 8, -chCloth / 2 + 8, cwCloth - 16, chCloth - 16, 3);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // 4. SOFT FLOUR DUSTING (controlled by config flourIntensity)
    var flourMult = flourIntensity === "light" ? 0.55 : (flourIntensity === "rich" ? 1.55 : 1.0);
    var clouds = Math.round(7 * flourMult);
    for (var fc = 0; fc < clouds; fc++) {
      var fx = cxCloth + (rand() - 0.5) * cwCloth * 0.9;
      var fy = cyCloth + (rand() - 0.5) * chCloth * 0.85;
      var fr = 40 + rand() * 88;
      var fg = c.createRadialGradient(fx, fy, 0, fx, fy, fr);
      fg.addColorStop(0, "rgba(253,250,244," + (0.28 * flourMult).toFixed(3) + ")");
      fg.addColorStop(0.5, "rgba(250,246,238," + (0.12 * flourMult).toFixed(3) + ")");
      fg.addColorStop(1, "rgba(250,246,238,0)");
      c.fillStyle = fg;
      c.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    }
    var specks = Math.round(340 * flourMult);
    for (var sp = 0; sp < specks; sp++) {
      var sx = cxCloth + (rand() - 0.5) * cwCloth * 1.15;
      var sy = cyCloth + (rand() - 0.5) * chCloth * 1.1;
      var sr = 0.6 + rand() * 1.9;
      c.fillStyle = "rgba(255,253,248," + (0.22 + rand() * 0.52).toFixed(2) + ")";
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }

    // 5. DECORATIVE WOODEN ROLLING PIN EDGE (top edge)
    if (!state.isMobile) {
      drawRollingPin(c, w * 0.44, 18, 290, 38, -0.06);
      drawBrassSpoons(c, w * 0.31, h * 0.145);
      drawSkilletEdge(c, w * 0.94, h * 0.96, 155);
    } else {
      drawRollingPin(c, w * 0.50, -2, 210, 26, 0.03);
      drawSkilletEdge(c, w * 0.96, h * 0.95, 86);
    }

    // 6. NATURAL DAYLIGHT WINDOW SHADOW (gentle diagonal mullion sunlight from top-left)
    if (showWindowShadow) {
      c.save();
      c.globalCompositeOperation = "soft-light";
      var sun = c.createLinearGradient(0, 0, w * 0.9, h * 0.85);
      sun.addColorStop(0, "rgba(255,244,220,0.34)");
      sun.addColorStop(0.42, "rgba(255,238,200,0.12)");
      sun.addColorStop(0.7, "rgba(20,14,10,0.16)");
      sun.addColorStop(1, "rgba(18,10,6,0.34)");
      c.fillStyle = sun;
      c.fillRect(0, 0, w, h);
      c.restore();

      // Subtle blurred window mullion diagonal bars
      c.save();
      c.fillStyle = "rgba(255,246,225,0.065)";
      c.translate(w * 0.25, h * 0.28);
      c.rotate(-0.46);
      c.fillRect(-w, -18, w * 2.2, 34);
      c.fillRect(-w, 120, w * 2.2, 46);
      c.restore();
    }

    state.dirtyStatic = false;
  }

  function drawRollingPin(c, x, y, len, thick, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.shadowColor = "rgba(20,10,4,0.45)";
    c.shadowBlur = 18;
    c.shadowOffsetY = 8;
    var rg = c.createLinearGradient(0, -thick / 2, 0, thick / 2);
    rg.addColorStop(0, "#d9b489");
    rg.addColorStop(0.32, "#eccfa8");
    rg.addColorStop(0.68, "#b78858");
    rg.addColorStop(1, "#7c5432");
    c.fillStyle = rg;
    roundRectPath(c, -len / 2, -thick / 2, len, thick, thick / 2);
    c.fill();
    // Turned handle shoulders
    c.fillStyle = "#8a5e39";
    c.fillRect(-len / 2 - 42, -thick * 0.26, 44, thick * 0.52);
    c.fillRect(len / 2 - 2, -thick * 0.26, 44, thick * 0.52);
    // Light flour smudge along barrel
    var fg = c.createRadialGradient(-10, 0, 4, -10, 0, 62);
    fg.addColorStop(0, "rgba(255,252,246,0.34)");
    fg.addColorStop(1, "rgba(255,252,246,0)");
    c.fillStyle = fg;
    c.fillRect(-len / 2, -thick / 2, len, thick);
    c.restore();
  }

  function drawBrassSpoons(c, x, y) {
    c.save();
    c.translate(x, y);
    var spoons = [
      { ang: 0.35, len: 68, r: 16 },
      { ang: 0.72, len: 56, r: 12.5 },
      { ang: 1.08, len: 46, r: 9.5 }
    ];
    // Binding ring
    c.strokeStyle = "#c89f54";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 8, 0, Math.PI * 2);
    c.stroke();

    spoons.forEach(function (sp) {
      c.save();
      c.rotate(sp.ang);
      c.shadowColor = "rgba(22,14,6,0.32)";
      c.shadowBlur = 10;
      c.shadowOffsetX = 3;
      c.shadowOffsetY = 5;
      var bg = c.createLinearGradient(0, -4, sp.len, 4);
      bg.addColorStop(0, "#b6883e");
      bg.addColorStop(0.5, "#e2c27a");
      bg.addColorStop(1, "#9a6f2d");
      c.fillStyle = bg;
      roundRectPath(c, 4, -3.2, sp.len, 6.4, 3);
      c.fill();

      // Spoon bowl
      var br = c.createRadialGradient(sp.len + sp.r * 0.45, -sp.r * 0.2, 1, sp.len + sp.r * 0.55, 0, sp.r * 1.15);
      br.addColorStop(0, "#8f6528");
      br.addColorStop(0.55, "#c99f53");
      br.addColorStop(0.88, "#ebd191");
      br.addColorStop(1, "#7b5420");
      c.fillStyle = br;
      c.beginPath();
      c.arc(sp.len + sp.r * 0.55, 0, sp.r, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
    c.restore();
  }

  function drawSkilletEdge(c, cx, cy, r) {
    c.save();
    c.shadowColor = "rgba(0,0,0,0.58)";
    c.shadowBlur = 32;
    c.shadowOffsetX = -8;
    c.shadowOffsetY = -6;
    // Handle stub
    c.save();
    c.translate(cx - r * 0.72, cy - r * 0.72);
    c.rotate(-0.78);
    c.fillStyle = "#222120";
    roundRectPath(c, -95, -16, 105, 32, 10);
    c.fill();
    c.fillStyle = "#4b2e1c";
    c.beginPath();
    c.ellipse(-68, 0, 12, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Heavy iron body
    var ig = c.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
    ig.addColorStop(0, "#2f2e2d");
    ig.addColorStop(0.82, "#1c1b1a");
    ig.addColorStop(0.95, "#3a3735");
    ig.addColorStop(1, "#141312");
    c.fillStyle = ig;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    // Subtle oiled rim highlight
    c.strokeStyle = "rgba(255,235,205,0.16)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, r - 6, Math.PI * 0.9, Math.PI * 1.6);
    c.stroke();
    c.restore();
  }

  // ---- Interactive Prop Renderers ----

  function drawRecipeCard(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 7);
    ctx.rotate(it.rot * (1 - hover * 0.42));
    var scale = 1 + hover * 0.04;
    ctx.scale(scale, scale);

    var hw = it.w / 2;
    var hh = it.h / 2;

    // Grounded shadow
    ctx.save();
    ctx.shadowColor = "rgba(30,18,8," + (0.24 + hover * 0.16).toFixed(2) + ")";
    ctx.shadowBlur = 12 + hover * 16;
    ctx.shadowOffsetX = 3 + hover * 3;
    ctx.shadowOffsetY = 5 + hover * 9;
    roundRectPath(ctx, -hw, -hh, it.w, it.h, 3);
    ctx.fillStyle = "#faf3e4";
    ctx.fill();
    ctx.restore();

    // Subtle paper grain / warm cream border
    ctx.strokeStyle = hover > 0.1 ? "rgba(182,136,62,0.75)" : "rgba(145,120,86,0.28)";
    ctx.lineWidth = hover > 0.1 ? 1.5 : 1;
    roundRectPath(ctx, -hw, -hh, it.w, it.h, 3);
    ctx.stroke();

    // Classic ruled index card lines (crimson header + soft blue rules)
    ctx.strokeStyle = "rgba(190,82,66,0.42)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-hw + 8, -hh + 22);
    ctx.lineTo(hw - 8, -hh + 22);
    ctx.stroke();

    ctx.strokeStyle = "rgba(116,142,166,0.24)";
    ctx.lineWidth = 0.8;
    for (var y = -hh + 38; y < hh - 10; y += 14) {
      ctx.beginPath();
      ctx.moveTo(-hw + 8, y);
      ctx.lineTo(hw - 8, y);
      ctx.stroke();
    }

    // Small oil/tea kiss stain on alternating cards
    if (it.idx % 2 === 1) {
      ctx.fillStyle = "rgba(168,124,62,0.08)";
      ctx.beginPath();
      ctx.arc(hw - 26, hh - 22, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Index number stamp
    ctx.fillStyle = "#a34d34";
    ctx.font = "600 9.5px ui-monospace, 'SFMono-Regular', monospace";
    ctx.textAlign = "left";
    ctx.fillText("NO." + String(it.idx + 1).padStart(2, "0"), -hw + 10, -hh + 15);

    // Prep time tag
    ctx.fillStyle = "#7a634a";
    ctx.font = "500 9px ui-monospace, 'SFMono-Regular', monospace";
    ctx.textAlign = "right";
    ctx.fillText(it.meta.split(" · ")[0], hw - 10, -hh + 15);

    // Title in warm ink CJK serif
    ctx.fillStyle = "#2d2015";
    var fontSize = state.isMobile ? 12.5 : 14;
    ctx.font = "600 " + fontSize + "px 'Songti SC', 'Noto Serif SC', Georgia, serif";
    ctx.textAlign = "left";
    var title = it.label;
    var maxChars = state.isMobile ? 8 : 10;
    if (title.length > maxChars) title = title.slice(0, maxChars) + "…";
    ctx.fillText(title, -hw + 10, -hh + 40);

    // Decorative handwritten ingredient strokes
    ctx.strokeStyle = "rgba(68,52,38,0.34)";
    ctx.lineWidth = 1.1;
    var lineWidths = [0.68, 0.54, 0.62];
    lineWidths.forEach(function (lw, li) {
      var ly = -hh + 56 + li * 14;
      if (ly < hh - 10) {
        ctx.beginPath();
        ctx.moveTo(-hw + 10, ly);
        ctx.lineTo(-hw + 10 + (it.w - 24) * lw, ly);
        ctx.stroke();
      }
    });

    // Brass clip at top edge
    if (it.idx % 3 === 0) {
      ctx.strokeStyle = "#c89f54";
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, -6, -hh - 6, 12, 18, 5);
      ctx.stroke();
    } else {
      // Masking tape corner strip
      ctx.save();
      ctx.translate(hw - 12, -hh + 2);
      ctx.rotate(0.6);
      ctx.fillStyle = "rgba(235,220,185,0.72)";
      ctx.fillRect(-16, -5, 32, 10);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawRecipeBox(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 5);
    ctx.rotate(it.rot * (1 - hover * 0.35));
    var scale = 1 + hover * 0.03;
    ctx.scale(scale, scale);

    var hw = it.w / 2;
    var hh = it.h / 2;

    // Outer walnut box shadow
    ctx.save();
    ctx.shadowColor = "rgba(12,6,2,0.52)";
    ctx.shadowBlur = 18 + hover * 10;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 8 + hover * 4;
    roundRectPath(ctx, -hw, -hh, it.w, it.h, 6);
    ctx.fillStyle = "#3a2214";
    ctx.fill();
    ctx.restore();

    // Inner recessed dark cavity
    roundRectPath(ctx, -hw + 8, -hh + 8, it.w - 16, it.h - 16, 3);
    ctx.fillStyle = "#22130a";
    ctx.fill();

    // Brass corner highlight
    ctx.strokeStyle = hover > 0.1 ? "#dfb86b" : "rgba(196,154,84,0.45)";
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -hw + 2, -hh + 2, it.w - 4, it.h - 4, 5);
    ctx.stroke();

    // Divider tabs (前菜 / 主菜 / 烘焙 / 酱料)
    var tabs = ["前菜", "主菜", "烘焙", "酱料"];
    var colors = ["#f2e6cf", "#e8d8be", "#f5ebd8", "#dfd0b4"];
    tabs.forEach(function (t, i) {
      var ty = -hh + 15 + i * ((it.h - 32) / 4);
      roundRectPath(ctx, -hw + 12, ty, it.w - 24, 22, 2);
      ctx.fillStyle = colors[i];
      ctx.fill();
      ctx.fillStyle = "#4b3320";
      ctx.font = "600 10.5px 'Songti SC', 'Noto Serif SC', serif";
      ctx.textAlign = "left";
      ctx.fillText(t, -hw + 20 + i * 16, ty + 14);
    });

    ctx.restore();
  }

  function drawTins(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 5);
    ctx.rotate(it.rot);
    var scale = 1 + hover * 0.04;
    ctx.scale(scale, scale);

    var yrs = ["2026", "2025", "2024"];
    if (archives.length > 0) {
      yrs = archives.slice(0, 3).map(function (a) { return String(a.Year || a.year || "2026"); });
    }
    var r = state.isMobile ? 25 : 33;
    var offsets = [
      { x: -r * 0.72, y: -r * 0.35, color: "#768a73" }, // sage glaze
      { x: r * 0.76, y: -r * 0.25, color: "#b56a4b" },  // terracotta glaze
      { x: 0, y: r * 0.62, color: "#d6cab4" }           // stoneware cream
    ];
    offsets.forEach(function (o, i) {
      if (!yrs[i] && i > 0) return;
      ctx.save();
      ctx.shadowColor = "rgba(18,10,4,0.44)";
      ctx.shadowBlur = 12 + hover * 8;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Inner lid groove
      ctx.strokeStyle = hover > 0.1 ? "#e8c474" : "rgba(255,248,236,0.42)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r - 4.5, 0, Math.PI * 2);
      ctx.stroke();

      // Brass/label center sticker
      ctx.fillStyle = "#faf3e3";
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3a2518";
      ctx.font = "700 " + (state.isMobile ? 9.5 : 11) + "px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(yrs[i] || "2026", o.x, o.y);
    });
    ctx.restore();
  }

  function drawMemo(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 5);
    ctx.rotate(it.rot * (1 - hover * 0.35));
    var scale = 1 + hover * 0.04;
    ctx.scale(scale, scale);

    var hw = it.w / 2;
    var hh = it.h / 2;

    ctx.save();
    ctx.shadowColor = "rgba(14,8,3,0.42)";
    ctx.shadowBlur = 12 + hover * 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    roundRectPath(ctx, -hw, -hh, it.w, it.h, 2);
    ctx.fillStyle = "#f4df9f";
    ctx.fill();
    ctx.restore();

    // Matte brass magnet dot at top
    ctx.fillStyle = hover > 0.1 ? "#e8c574" : "#b88f46";
    ctx.beginPath();
    ctx.arc(0, -hh + 10, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(70,45,16,0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#4b3518";
    ctx.font = "600 " + (state.isMobile ? 10.5 : 11.5) + "px 'Songti SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("备菜便签", 0, -2);
    ctx.font = "500 9.5px ui-monospace, monospace";
    ctx.fillStyle = "#7a5b2c";
    ctx.fillText((memosCount || 0) + " MEMOS", 0, 16);

    ctx.restore();
  }

  function drawSpices(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 4);
    var scale = 1 + hover * 0.04;
    ctx.scale(scale, scale);

    var r = state.isMobile ? 21 : 27;
    var bowls = [
      { x: -r * 1.45, y: -4, fill: "#b8442a", rim: "#e8dfd1" }, // paprika
      { x: 0, y: 10, fill: "#5a6e43", rim: "#e4d8c5" },          // rosemary/thyme
      { x: r * 1.45, y: -2, fill: "#a8864a", rim: "#dfd6c7" }    // cumin/sesame
    ];
    bowls.forEach(function (b) {
      ctx.save();
      ctx.shadowColor = "rgba(18,10,4,0.42)";
      ctx.shadowBlur = 12 + hover * 8;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = b.rim;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Spice mound inside bowl
      var sg = ctx.createRadialGradient(b.x - 4, b.y - 4, 2, b.x, b.y, r * 0.78);
      sg.addColorStop(0, b.fill);
      sg.addColorStop(1, "rgba(25,14,8,0.68)");
      ctx.fillStyle = b.fill;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 0.76, 0, Math.PI * 2);
      ctx.fill();

      // Tiny highlight ring on ceramic rim
      ctx.strokeStyle = hover > 0.1 ? "#d9b060" : "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r - 1.5, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawJars(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 4);
    ctx.rotate(it.rot);
    var scale = 1 + hover * 0.04;
    ctx.scale(scale, scale);

    var r = state.isMobile ? 22 : 29;
    var jars = [
      { x: -r * 0.9, y: 0, lid: "#7b4b2a" },
      { x: r * 0.9, y: 6, lid: "#94643b" }
    ];
    jars.forEach(function (j, idx) {
      ctx.save();
      ctx.shadowColor = "rgba(12,6,2,0.5)";
      ctx.shadowBlur = 14 + hover * 8;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 6;
      // Glass shoulder
      ctx.fillStyle = "rgba(218,225,214,0.34)";
      ctx.beginPath();
      ctx.arc(j.x, j.y, r + 3, 0, Math.PI * 2);
      ctx.fill();
      // Amber cork/lid
      ctx.fillStyle = j.lid;
      ctx.beginPath();
      ctx.arc(j.x, j.y, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cream kraft pantry label
      ctx.fillStyle = "#f4ebd7";
      roundRectPath(ctx, j.x - 16, j.y - 9, 32, 18, 2);
      ctx.fill();
      ctx.strokeStyle = hover > 0.1 ? "#c99f53" : "rgba(96,68,40,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#4b3320";
      ctx.font = "600 8.5px 'Songti SC', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(idx === 0 ? "友链" : "同好", j.x, j.y);
    });
    ctx.restore();
  }

  function drawPlaque(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 4);
    ctx.rotate(it.rot);
    var scale = 1 + hover * 0.03;
    ctx.scale(scale, scale);

    var hw = it.w / 2;
    var hh = it.h / 2;

    ctx.save();
    ctx.shadowColor = "rgba(10,5,2,0.56)";
    ctx.shadowBlur = 16 + hover * 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 6;
    roundRectPath(ctx, -hw, -hh, it.w, it.h, 5);
    var bg = ctx.createLinearGradient(-hw, -hh, hw, hh);
    bg.addColorStop(0, "#d9b468");
    bg.addColorStop(0.35, "#a97e38");
    bg.addColorStop(0.68, "#e3c47e");
    bg.addColorStop(1, "#8c6528");
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    // Engraved double border
    ctx.strokeStyle = "rgba(48,30,10,0.55)";
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, -hw + 5, -hh + 5, it.w - 10, it.h - 10, 3);
    ctx.stroke();

    // Corner brass screws
    var sc = [[-hw + 11, -hh + 11], [hw - 11, -hh + 11], [-hw + 11, hh - 11], [hw - 11, hh - 11]];
    sc.forEach(function (pt) {
      ctx.fillStyle = "#5c3f18";
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 2.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Engraved lettering
    ctx.fillStyle = "#2b1c0a";
    ctx.font = "700 " + (state.isMobile ? 14 : 16) + "px 'Songti SC', 'Noto Serif SC', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(siteName, 0, -6);
    ctx.font = "600 8.5px ui-monospace, monospace";
    ctx.fillStyle = "#4b3112";
    ctx.fillText("TEST KITCHEN · ABOUT", 0, 12);

    ctx.restore();
  }

  function drawLogbook(it, hover) {
    ctx.save();
    ctx.translate(it.cx, it.cy - hover * 5);
    ctx.rotate(it.rot * (1 - hover * 0.35));
    var scale = 1 + hover * 0.035;
    ctx.scale(scale, scale);

    var hw = it.w / 2;
    var hh = it.h / 2;

    // Hardcover spine & leather border
    ctx.save();
    ctx.shadowColor = "rgba(12,6,2,0.52)";
    ctx.shadowBlur = 18 + hover * 10;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, -hw, -hh, it.w, it.h, 4);
    ctx.fillStyle = "#623c28";
    ctx.fill();
    ctx.restore();

    // Open twin cream pages
    roundRectPath(cOrCtx(), -hw + 5, -hh + 5, it.w - 10, it.h - 10, 2);
    ctx.fillStyle = "#f7f0e0";
    ctx.fill();

    // Center gutter fold shadow
    var spine = ctx.createLinearGradient(-12, 0, 12, 0);
    spine.addColorStop(0, "rgba(70,48,28,0)");
    spine.addColorStop(0.5, "rgba(52,32,16,0.28)");
    spine.addColorStop(1, "rgba(70,48,28,0)");
    ctx.fillStyle = spine;
    ctx.fillRect(-12, -hh + 5, 24, it.h - 10);

    // Subtle tea/coffee ring stain
    ctx.strokeStyle = "rgba(148,96,52,0.24)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hw * 0.45, -hh * 0.25, 16, 0, Math.PI * 2);
    ctx.stroke();

    // Burgundy ribbon bookmark
    ctx.fillStyle = "#8f2f2b";
    ctx.fillRect(-2, hh - 8, 5, 16);

    // Handwritten tasting notes label
    ctx.fillStyle = "#3f2a1c";
    ctx.font = "600 " + (state.isMobile ? 10.5 : 12) + "px 'Songti SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("试味手记", -hw * 0.48, -hh + 26);
    ctx.fillText("留言簿", hw * 0.48, -hh + 26);

    ctx.strokeStyle = "rgba(110,88,62,0.25)";
    ctx.lineWidth = 0.8;
    for (var ly = -hh + 40; ly < hh - 16; ly += 12) {
      ctx.beginPath();
      ctx.moveTo(-hw + 12, ly);
      ctx.lineTo(-8, ly);
      ctx.moveTo(8, ly);
      ctx.lineTo(hw - 12, ly);
      ctx.stroke();
    }

    ctx.restore();
  }

  function cOrCtx() { return ctx; }

  // Hit testing in rotated local space (minimum 44px effective target on mobile)
  function hitTest(px, py) {
    for (var i = state.items.length - 1; i >= 0; i--) {
      var it = state.items[i];
      var dx = px - it.cx;
      var dy = py - it.cy;
      var cos = Math.cos(-it.rot);
      var sin = Math.sin(-it.rot);
      var lx = dx * cos - dy * sin;
      var ly = dx * sin + dy * cos;
      var hitW = Math.max(it.w, state.isMobile ? 48 : it.w) * 0.5;
      var hitH = Math.max(it.h, state.isMobile ? 48 : it.h) * 0.5;
      if (Math.abs(lx) <= hitW && Math.abs(ly) <= hitH) {
        return it;
      }
    }
    return null;
  }

  function updatePill(it) {
    if (!pill) return;
    if (!it || document.body.classList.contains("bp-open")) {
      pill.classList.remove("is-visible");
      return;
    }
    pillKicker.textContent = it.kicker || "";
    pillTitle.textContent = it.label || "";
    pillMeta.textContent = it.meta || "";
    var px = Math.min(Math.max(it.cx, 120), state.w - 120);
    var py = Math.max(54, it.cy - it.h * 0.58 - 18);
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  function drawFrame() {
    if (state.dirtyStatic) buildStaticLayer();

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.clearRect(0, 0, state.w, state.h);
    ctx.drawImage(state.staticCanvas, 0, 0, state.w, state.h);

    var animating = false;
    state.items.forEach(function (it) {
      var target = (state.hoveredId === it.id) ? 1 : 0;
      var cur = state.hoverAnim[it.id] || 0;
      var next = cur + (target - cur) * 0.2;
      if (Math.abs(next - target) > 0.008) {
        animating = true;
      } else {
        next = target;
      }
      state.hoverAnim[it.id] = next;

      switch (it.kind) {
        case "recipeBox": drawRecipeBox(it, next); break;
        case "tins": drawTins(it, next); break;
        case "memo": drawMemo(it, next); break;
        case "spices": drawSpices(it, next); break;
        case "jars": drawJars(it, next); break;
        case "plaque": drawPlaque(it, next); break;
        case "logbook": drawLogbook(it, next); break;
        default: drawRecipeCard(it, next); break;
      }
    });

    if (animating) {
      state.rafId = requestAnimationFrame(drawFrame);
    } else {
      state.rafId = null;
    }
  }

  function scheduleRender() {
    if (!state.rafId) state.rafId = requestAnimationFrame(drawFrame);
  }

  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(state.w * state.dpr));
    canvas.height = Math.max(1, Math.floor(state.h * state.dpr));
    canvas.style.width = state.w + "px";
    canvas.style.height = state.h + "px";
    computeLayout();
    state.dirtyStatic = true;
    scheduleRender();
  }

  canvas.addEventListener("pointermove", function (e) {
    if (document.body.classList.contains("bp-open")) return;
    var rect = canvas.getBoundingClientRect();
    state.mouseX = e.clientX - rect.left;
    state.mouseY = e.clientY - rect.top;
    var hit = hitTest(state.mouseX, state.mouseY);
    var newId = hit ? hit.id : null;
    if (newId !== state.hoveredId) {
      state.hoveredId = newId;
      canvas.style.cursor = hit ? "pointer" : "default";
      updatePill(hit);
      scheduleRender();
    }
  });

  canvas.addEventListener("pointerleave", function () {
    state.hoveredId = null;
    canvas.style.cursor = "default";
    updatePill(null);
    scheduleRender();
  });

  canvas.addEventListener("click", function (e) {
    if (document.body.classList.contains("bp-open")) return;
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.href) {
      window.location.href = hit.href;
    }
  });

  window.addEventListener("resize", resize);
  resize();
})();
