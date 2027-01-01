/* ==========================================================================
   Docket Desk — Procedural Canvas 2D PBR-Style Overhead Legal Desk Engine
   Zero external CDN · High-DPI 2x supersampling · Desktop & Portrait Mobile
   ========================================================================== */
(function () {
  "use strict";

  const canvas = document.getElementById("docket-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });

  const pill = document.getElementById("docket-pill");
  const pillCode = document.getElementById("docket-pill-code");
  const pillTitle = document.getElementById("docket-pill-title");
  const blueprint = document.getElementById("docket-blueprint");
  const sealTrigger = document.getElementById("docket-seal-trigger");
  const bpClose = document.getElementById("docket-bp-close");

  const data = window.DOCKET_DATA || {};
  const posts = Array.isArray(data.posts) ? data.posts : [];
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const archives = Array.isArray(data.archives) ? data.archives : [];
  const siteTitle = data.title || "知予卷宗室";
  const chambersSub = data.subtitle || "DOCKET · ZY";
  const lampWarmth = Math.max(0.6, Math.min(1.25, parseFloat(data.lampWarmth) || 1.0));

  const FONT_SERIF = '"Noto Serif CJK SC","Noto Serif SC","Songti SC","Georgia",serif';
  const FONT_SANS = '"Noto Sans CJK SC","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
  const FONT_MONO = '"Noto Sans Mono CJK SC","SFMono-Regular","Consolas",monospace';

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let isMobile = false;

  let deskTexture = null;
  let objects = [];
  let hoveredId = null;
  let animProgress = {};
  let rafId = null;
  let needsRedraw = true;

  // Seeded PRNG for deterministic PBR leather/baize texture
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildBaizeTexture(width, height) {
    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(width));
    off.height = Math.max(1, Math.round(height));
    const g = off.getContext("2d");

    // Base rich library green baize gradient
    const baseGrad = g.createRadialGradient(
      off.width * 0.22,
      off.height * 0.16,
      off.width * 0.04,
      off.width * 0.52,
      off.height * 0.54,
      Math.max(off.width, off.height) * 0.88
    );
    baseGrad.addColorStop(0, "#244737");
    baseGrad.addColorStop(0.32, "#193528");
    baseGrad.addColorStop(0.68, "#11241b");
    baseGrad.addColorStop(1, "#09150f");
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, off.width, off.height);

    // Fine procedural felt / pebbled leather grain tile
    const tile = document.createElement("canvas");
    tile.width = 160;
    tile.height = 160;
    const tg = tile.getContext("2d");
    const rand = mulberry32(202607);
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 160;
      const y = rand() * 160;
      const r = rand() * 1.4 + 0.4;
      const light = rand() > 0.48;
      tg.fillStyle = light
        ? "rgba(180, 210, 185, 0.032)"
        : "rgba(0, 8, 4, 0.085)";
      tg.fillRect(x, y, r, r);
    }
    // Subtle cross-woven baize nap lines
    tg.strokeStyle = "rgba(255, 255, 240, 0.015)";
    tg.lineWidth = 0.7;
    for (let y = 0; y < 160; y += 4) {
      tg.beginPath();
      tg.moveTo(0, y);
      tg.lineTo(160, y);
      tg.stroke();
    }
    const pattern = g.createPattern(tile, "repeat");
    if (pattern) {
      g.fillStyle = pattern;
      g.fillRect(0, 0, off.width, off.height);
    }

    // Gold-tooled inlaid blotter border
    const pad = Math.min(off.width, off.height) * (isMobile ? 0.035 : 0.038);
    g.save();
    g.strokeStyle = "rgba(201, 164, 92, 0.46)";
    g.lineWidth = 1.6;
    g.strokeRect(pad, pad, off.width - pad * 2, off.height - pad * 2);

    g.strokeStyle = "rgba(201, 164, 92, 0.24)";
    g.lineWidth = 0.9;
    g.strokeRect(pad + 6, pad + 6, off.width - (pad + 6) * 2, off.height - (pad + 6) * 2);

    // Subtle leather stitching ticks inside edge
    g.setLineDash([4, 5]);
    g.strokeStyle = "rgba(228, 203, 142, 0.20)";
    g.lineWidth = 0.8;
    g.strokeRect(pad - 4, pad - 4, off.width - (pad - 4) * 2, off.height - (pad - 4) * 2);
    g.setLineDash([]);

    // Ornate corner brass/gold filigree triangles
    const corners = [
      [pad, pad, 1, 1],
      [off.width - pad, pad, -1, 1],
      [pad, off.height - pad, 1, -1],
      [off.width - pad, off.height - pad, -1, -1],
    ];
    const arm = Math.max(18, Math.min(34, off.width * 0.032));
    corners.forEach(([cx, cy, sx, sy]) => {
      g.save();
      g.translate(cx, cy);
      g.scale(sx, sy);
      g.strokeStyle = "rgba(228, 203, 142, 0.58)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(0, arm);
      g.lineTo(arm, 0);
      g.stroke();

      g.fillStyle = "rgba(201, 164, 92, 0.48)";
      g.beginPath();
      g.moveTo(4, 4);
      g.lineTo(13, 4);
      g.lineTo(4, 13);
      g.closePath();
      g.fill();

      g.strokeStyle = "rgba(228, 203, 142, 0.36)";
      g.lineWidth = 0.8;
      g.beginPath();
      g.arc(arm * 0.45, arm * 0.45, 2.2, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    });
    g.restore();

    // Warm banker's lamp directional pool (top-left)
    const lampX = off.width * (isMobile ? 0.18 : 0.16);
    const lampY = off.height * 0.12;
    const lampGrad = g.createRadialGradient(
      lampX,
      lampY,
      10,
      lampX + off.width * 0.14,
      lampY + off.height * 0.14,
      Math.max(off.width, off.height) * 0.72
    );
    lampGrad.addColorStop(0, `rgba(255, 224, 148, ${0.26 * lampWarmth})`);
    lampGrad.addColorStop(0.28, `rgba(235, 194, 108, ${0.11 * lampWarmth})`);
    lampGrad.addColorStop(0.62, "rgba(0, 0, 0, 0)");
    lampGrad.addColorStop(1, "rgba(4, 10, 7, 0.42)");
    g.fillStyle = lampGrad;
    g.fillRect(0, 0, off.width, off.height);

    // Subtle dark emerald banker's lamp shade silhouette edge peeking at upper-left
    g.save();
    g.translate(off.width * (isMobile ? -0.03 : 0.01), off.height * -0.02);
    g.rotate(isMobile ? -0.35 : -0.42);
    const shadeGrad = g.createLinearGradient(-40, 0, 140, 90);
    shadeGrad.addColorStop(0, "#0b2e1e");
    shadeGrad.addColorStop(0.55, "#195a3d");
    shadeGrad.addColorStop(1, "#0d3523");
    g.fillStyle = shadeGrad;
    g.shadowColor = "rgba(0,0,0,0.6)";
    g.shadowBlur = 24;
    g.shadowOffsetX = 10;
    g.shadowOffsetY = 12;
    roundRect(g, -20, -14, isMobile ? 120 : 190, isMobile ? 54 : 74, 22);
    g.fill();
    g.shadowColor = "transparent";
    g.strokeStyle = "#c9a45c";
    g.lineWidth = 2.4;
    g.stroke();
    // Brass finial knob
    const brassKnob = g.createRadialGradient(isMobile ? 42 : 76, 12, 1, isMobile ? 42 : 76, 14, 9);
    brassKnob.addColorStop(0, "#f5e3b0");
    brassKnob.addColorStop(0.6, "#b68f41");
    brassKnob.addColorStop(1, "#624715");
    g.fillStyle = brassKnob;
    g.beginPath();
    g.arc(isMobile ? 42 : 76, 14, 7.5, 0, Math.PI * 2);
    g.fill();
    g.restore();

    return off;
  }

  function roundRect(g, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  function wrapLines(g, text, maxWidth, maxLines) {
    const str = String(text || "");
    const lines = [];
    let current = "";
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const test = current + ch;
      if (g.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines - 1) break;
      } else {
        current = test;
      }
    }
    const restStart = lines.join("").length;
    if (lines.length < maxLines) {
      let tail = str.slice(restStart);
      if (g.measureText(tail).width > maxWidth) {
        while (tail.length > 1 && g.measureText(tail + "…").width > maxWidth) {
          tail = tail.slice(0, -1);
        }
        tail += "…";
      }
      if (tail) lines.push(tail);
    }
    return lines;
  }

  function pickPost(idx, fallbackTitle, fallbackSlug) {
    const p = posts[idx];
    if (p) {
      return {
        title: p.title || fallbackTitle,
        url: p.link || `/post/${p.slug || fallbackSlug}/`,
        date: p.date || "2026-06-18",
        category: p.category || "法理",
      };
    }
    return {
      title: fallbackTitle,
      url: `/post/${fallbackSlug}/`,
      date: "2026-06-18",
      category: "法理",
    };
  }

  function buildSceneObjects() {
    objects = [];
    const years = archives.length
      ? archives.slice(0, 3).map((a) => String(a.Year || "2026"))
      : ["2026", "2025", "2024"];

    const catLabels = categories.length
      ? categories.slice(0, 4).map((c) => c.name)
      : ["法理", "判例", "笔录", "备忘"];
    while (catLabels.length < 4) {
      const defaults = ["法理", "判例", "笔录", "备忘"];
      catLabels.push(defaults[catLabels.length]);
    }

    if (isMobile) {
      // Portrait 390×844 layout: carefully balanced vertical framing, hit targets >= 44px, zero overlap
      const bw = Math.min(156, W * 0.40);
      const bh = bw * 1.22;

      // Top row: Archive box + Memo slip
      objects.push({
        id: "archives",
        type: "archiveBox",
        x: W * 0.27,
        y: H * 0.145,
        w: Math.min(162, W * 0.42),
        h: 76,
        rot: -0.04,
        code: "ARCHIVES",
        label: "年度归档盒",
        url: "/archives/",
        years,
      });

      objects.push({
        id: "memos",
        type: "memoSlip",
        x: W * 0.75,
        y: H * 0.15,
        w: Math.min(146, W * 0.37),
        h: 92,
        rot: 0.06,
        code: "MEMOS",
        label: "法律批注便签",
        url: "/memos/",
      });

      // Center hero: 2 ribbon-tied legal brief folios
      const p0 = pickPost(0, "档案与程序正义笔记", "brief-01");
      const p1 = pickPost(1, "判例索引与证据链条", "brief-02");
      const p2 = pickPost(2, "书斋卷宗编号方法", "brief-03");

      objects.push({
        id: "post-0",
        type: "briefFolio",
        x: W * 0.275,
        y: H * 0.375,
        w: bw,
        h: bh,
        rot: -0.04,
        code: "NO. 01",
        label: p0.title,
        date: p0.date,
        category: p0.category,
        url: p0.url,
        ribbon: true,
      });

      objects.push({
        id: "post-1",
        type: "briefFolio",
        x: W * 0.73,
        y: H * 0.39,
        w: bw * 0.96,
        h: bh * 0.96,
        rot: 0.035,
        code: "NO. 02",
        label: p1.title,
        date: p1.date,
        category: p1.category,
        url: p1.url,
        ribbon: false,
      });

      // Lower mid row: 3rd brief + Manila folder categories
      objects.push({
        id: "post-2",
        type: "briefFolio",
        x: W * 0.29,
        y: H * 0.62,
        w: bw * 0.92,
        h: bh * 0.9,
        rot: 0.025,
        code: "NO. 03",
        label: p2.title,
        date: p2.date,
        category: p2.category,
        url: p2.url,
        ribbon: true,
      });

      objects.push({
        id: "categories",
        type: "manilaStack",
        x: W * 0.73,
        y: H * 0.635,
        w: Math.min(158, W * 0.40),
        h: 122,
        rot: -0.02,
        code: "DIVIDERS",
        label: "分类卷宗隔页",
        url: "/categories/",
        tabs: catLabels,
      });

      // Bottom utility row: Wax seal tags, Registry book, Counsel directory
      objects.push({
        id: "tags",
        type: "exhibitSeals",
        x: W * 0.21,
        y: H * 0.805,
        w: 96,
        h: 66,
        rot: 0,
        code: "EXHIBITS",
        label: "火漆与证物标签",
        url: "/tags/",
      });

      objects.push({
        id: "guestbook",
        type: "registryBook",
        x: W * 0.54,
        y: H * 0.81,
        w: 118,
        h: 72,
        rot: -0.02,
        code: "REGISTRY",
        label: "来访登记簿",
        url: "/guestbook/",
      });

      objects.push({
        id: "links",
        type: "counselCards",
        x: W * 0.84,
        y: H * 0.805,
        w: 84,
        h: 72,
        rot: 0.03,
        code: "COUNSEL",
        label: "顾问名录",
        url: "/links/",
      });

      // Brass nameplate centered near bottom edge
      objects.push({
        id: "about",
        type: "brassPlate",
        x: W * 0.46,
        y: H * 0.925,
        w: Math.min(200, W * 0.56),
        h: 48,
        rot: 0,
        code: "CHAMBERS",
        label: `${siteTitle} · 关于`,
        url: "/about/",
      });
    } else {
      // Desktop 100vw × 100vh overhead legal desk composition
      const scale = Math.min(W / 1200, H / 800, 1.32);
      const bw = 188 * scale;
      const bh = 238 * scale;

      // 1. Upper-left: Chronological Stamped Archive Boxes
      objects.push({
        id: "archives",
        type: "archiveBox",
        x: W * 0.145,
        y: H * 0.24,
        w: 186 * scale,
        h: 108 * scale,
        rot: -0.05,
        code: "ARCHIVES",
        label: "按年盖章档案盒",
        url: "/archives/",
        years,
      });

      // 2. Lower-left: Yellow Legal Margin-Note Slips
      objects.push({
        id: "memos",
        type: "memoSlip",
        x: W * 0.14,
        y: H * 0.585,
        w: 162 * scale,
        h: 124 * scale,
        rot: 0.06,
        code: "MEMOS",
        label: "黄色批注便签",
        url: "/memos/",
      });

      // 3. Bottom-left: Side Counsel Directory Reference Cards
      objects.push({
        id: "links",
        type: "counselCards",
        x: W * 0.155,
        y: H * 0.835,
        w: 158 * scale,
        h: 92 * scale,
        rot: -0.03,
        code: "COUNSEL",
        label: "顾问名录与友链",
        url: "/links/",
      });

      // 4. Center Hero: Ribbon-tied Legal Brief Stacks & Tabbed Folios (4 distinct articles)
      const p0 = pickPost(0, "程序正义与案卷归档实务", "brief-01");
      const p1 = pickPost(1, "典型判例检索与证物编号", "brief-02");
      const p2 = pickPost(2, "契约解释中的文义边界", "brief-03");
      const p3 = pickPost(3, "书斋法理读书札记", "brief-04");

      objects.push({
        id: "post-0",
        type: "briefFolio",
        x: W * 0.36,
        y: H * 0.37,
        w: bw,
        h: bh,
        rot: -0.07,
        code: "NO. 01",
        label: p0.title,
        date: p0.date,
        category: p0.category,
        url: p0.url,
        ribbon: true,
      });

      objects.push({
        id: "post-1",
        type: "briefFolio",
        x: W * 0.555,
        y: H * 0.33,
        w: bw * 0.96,
        h: bh * 0.96,
        rot: 0.045,
        code: "NO. 02",
        label: p1.title,
        date: p1.date,
        category: p1.category,
        url: p1.url,
        ribbon: false,
      });

      objects.push({
        id: "post-2",
        type: "briefFolio",
        x: W * 0.44,
        y: H * 0.69,
        w: bw * 0.9,
        h: bh * 0.86,
        rot: 0.03,
        code: "NO. 03",
        label: p2.title,
        date: p2.date,
        category: p2.category,
        url: p2.url,
        ribbon: true,
      });

      objects.push({
        id: "post-3",
        type: "briefFolio",
        x: W * 0.655,
        y: H * 0.635,
        w: bw * 0.88,
        h: bh * 0.84,
        rot: -0.045,
        code: "NO. 04",
        label: p3.title,
        date: p3.date,
        category: p3.category,
        url: p3.url,
        ribbon: false,
      });

      // 5. Upper-right: Topical Manila Folder Dividers (法理 / 判例 / 笔录 / 备忘)
      objects.push({
        id: "categories",
        type: "manilaStack",
        x: W * 0.835,
        y: H * 0.30,
        w: 210 * scale,
        h: 170 * scale,
        rot: 0.035,
        code: "DIVIDERS",
        label: "法理 · 判例 · 笔录 · 备忘",
        url: "/categories/",
        tabs: catLabels,
      });

      // 6. Mid-right: Colored Wax Seals & Exhibit Stickers
      objects.push({
        id: "tags",
        type: "exhibitSeals",
        x: W * 0.83,
        y: H * 0.60,
        w: 158 * scale,
        h: 96 * scale,
        rot: -0.02,
        code: "EXHIBITS",
        label: "火漆与证物标签",
        url: "/tags/",
      });

      // 7. Bottom-right: Open Registry Appearance Book
      objects.push({
        id: "guestbook",
        type: "registryBook",
        x: W * 0.835,
        y: H * 0.81,
        w: 168 * scale,
        h: 102 * scale,
        rot: -0.035,
        code: "REGISTRY",
        label: "来访登记簿（留言）",
        url: "/guestbook/",
      });

      // 8. Top-center: Engraved Brass Desk Nameplate
      objects.push({
        id: "about",
        type: "brassPlate",
        x: W * 0.45,
        y: H * 0.095,
        w: 238 * scale,
        h: 56 * scale,
        rot: 0,
        code: "CHAMBERS",
        label: `${siteTitle} · 关于`,
        url: "/about/",
      });
    }
  }

  // ----- Individual Tactile Object Renderers -----

  function drawBriefFolio(g, obj, lift) {
    const { w, h, code, label, date, category, ribbon } = obj;
    const hw = w / 2;
    const hh = h / 2;

    // Grounded stacked shadow
    g.save();
    g.shadowColor = `rgba(3, 8, 5, ${0.46 + lift * 0.14})`;
    g.shadowBlur = 18 + lift * 16;
    g.shadowOffsetX = 8 + lift * 5;
    g.shadowOffsetY = 10 + lift * 8;

    // Slightly offset underlying sheet (stack depth)
    g.fillStyle = "#dfd4be";
    roundRect(g, -hw + 5, -hh + 5, w, h, 2);
    g.fill();
    g.shadowColor = "transparent";

    g.fillStyle = "#e8dec9";
    roundRect(g, -hw + 2.5, -hh + 2.5, w, h, 2);
    g.fill();

    // Top cream cotton legal brief sheet
    const paperGrad = g.createLinearGradient(-hw, -hh, hw, hh);
    paperGrad.addColorStop(0, "#f8f3e8");
    paperGrad.addColorStop(0.65, "#f2ead8");
    paperGrad.addColorStop(1, "#e6dac2");
    g.fillStyle = paperGrad;
    roundRect(g, -hw, -hh, w, h, 2);
    g.fill();
    g.strokeStyle = "#c8ba9d";
    g.lineWidth = 1;
    g.stroke();

    // Left vertical red double margin ruling
    const mx = -hw + Math.max(14, w * 0.11);
    g.strokeStyle = "rgba(143, 33, 33, 0.24)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(mx, -hh + 10);
    g.lineTo(mx, hh - 10);
    g.moveTo(mx + 3, -hh + 10);
    g.lineTo(mx + 3, hh - 10);
    g.stroke();

    // Horizontal ruled docket header block
    g.strokeStyle = "rgba(30, 26, 21, 0.24)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(mx + 8, -hh + 34);
    g.lineTo(hw - 12, -hh + 34);
    g.stroke();

    // Case number stamp
    g.fillStyle = "#8f2121";
    g.font = `700 ${Math.max(9, Math.round(w * 0.056))}px ${FONT_MONO}`;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(code, mx + 9, -hh + 21);

    // Category tag top-right
    g.fillStyle = "#5c503e";
    g.font = `600 ${Math.max(9, Math.round(w * 0.052))}px ${FONT_SANS}`;
    g.textAlign = "right";
    g.fillText(category || "法理", hw - 12, -hh + 21);

    // Brief title wrapped neatly
    const titleSize = Math.max(12, Math.round(w * 0.082));
    g.fillStyle = "#1d1914";
    g.font = `700 ${titleSize}px ${FONT_SERIF}`;
    g.textAlign = "left";
    g.textBaseline = "top";
    const lines = wrapLines(g, label, w - (mx + hw) - 20, 3);
    lines.forEach((ln, i) => {
      g.fillText(ln, mx + 9, -hh + 44 + i * (titleSize * 1.42));
    });

    // Subtle faux typescript body lines
    const lineStartY = -hh + 48 + lines.length * (titleSize * 1.42) + 8;
    g.strokeStyle = "rgba(45, 40, 32, 0.14)";
    g.lineWidth = 1.2;
    for (let y = lineStartY; y < hh - 32; y += 9) {
      const rw = (hw - mx - 24) * (y % 18 === 0 ? 0.86 : 0.96);
      g.beginPath();
      g.moveTo(mx + 9, y);
      g.lineTo(mx + 9 + rw, y);
      g.stroke();
    }

    // Bottom filing date stamp
    g.fillStyle = "#766956";
    g.font = `500 ${Math.max(8.5, Math.round(w * 0.048))}px ${FONT_MONO}`;
    g.textAlign = "right";
    g.textBaseline = "bottom";
    g.fillText(date || "2026", hw - 12, hh - 11);

    // Subtle red cotton twill ribbon & bow tie on ribboned briefs (below title band for 100% legibility)
    if (ribbon) {
      const rx = -hw + Math.max(14, w * 0.11) + 2;
      const ry = hh * 0.42;
      // Left margin vertical ribbon strap tucked along binding edge (never crosses title!)
      g.fillStyle = "rgba(138, 28, 28, 0.92)";
      g.fillRect(rx - 3.5, -hh, 7, h);
      // Horizontal ribbon strap across lower body
      g.fillRect(-hw, ry - 3.5, w, 7);
      // Highlight twill seam
      g.strokeStyle = "rgba(255, 196, 180, 0.25)";
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(rx - 1.5, -hh);
      g.lineTo(rx - 1.5, hh);
      g.moveTo(-hw, ry - 1.5);
      g.lineTo(hw, ry - 1.5);
      g.stroke();

      // Tied cotton bow knot
      g.fillStyle = "#781717";
      g.beginPath();
      g.ellipse(rx - 9, ry - 2, 10, 5, -0.35, 0, Math.PI * 2);
      g.ellipse(rx + 9, ry - 2, 10, 5, 0.35, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#a32929";
      g.beginPath();
      g.arc(rx, ry, 5.2, 0, Math.PI * 2);
      g.fill();
    } else {
      // Tabbed manila top edge corner stamp
      g.fillStyle = "#8f2121";
      g.globalAlpha = 0.78;
      g.strokeStyle = "#8f2121";
      g.lineWidth = 1.2;
      g.strokeRect(mx + 8, hh - 28, 42, 16);
      g.font = `700 8.5px ${FONT_MONO}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("FILED", mx + 29, hh - 20);
      g.globalAlpha = 1;
    }

    g.restore();
  }

  function drawArchiveBox(g, obj, lift) {
    const { w, h, years } = obj;
    const hw = w / 2;
    const hh = h / 2;
    g.save();
    g.shadowColor = `rgba(3,8,5,${0.5 + lift * 0.14})`;
    g.shadowBlur = 18 + lift * 12;
    g.shadowOffsetX = 6 + lift * 4;
    g.shadowOffsetY = 9 + lift * 5;

    // Stacked olive/buckram archival boxes
    const boxGrad = g.createLinearGradient(-hw, -hh, hw, hh);
    boxGrad.addColorStop(0, "#313e33");
    boxGrad.addColorStop(1, "#1e2820");
    g.fillStyle = boxGrad;
    roundRect(g, -hw, -hh, w, h, 3);
    g.fill();
    g.shadowColor = "transparent";

    g.strokeStyle = "#5c6654";
    g.lineWidth = 1.2;
    g.stroke();

    // Lid seam
    g.strokeStyle = "rgba(201, 164, 92, 0.35)";
    g.beginPath();
    g.moveTo(-hw + 6, -hh + h * 0.24);
    g.lineTo(hw - 6, -hh + h * 0.24);
    g.stroke();

    // Brass card frame holding year range
    const fw = w * 0.72;
    const fh = Math.min(34, h * 0.36);
    g.fillStyle = "#c9a45c";
    roundRect(g, -fw / 2, -fh / 2 + 4, fw, fh, 2);
    g.fill();
    g.fillStyle = "#f4eee1";
    g.fillRect(-fw / 2 + 3, -fh / 2 + 7, fw - 6, fh - 6);

    g.fillStyle = "#1e1a15";
    g.font = `700 ${Math.max(10, Math.round(w * 0.072))}px ${FONT_MONO}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const spanText = years.length > 1 ? `${years[years.length - 1]}–${years[0]}` : years[0];
    g.fillText(spanText, 0, 4);

    // Small stamped header label
    g.fillStyle = "#e4cb8e";
    g.font = `600 ${Math.max(8.5, Math.round(w * 0.055))}px ${FONT_SANS}`;
    g.fillText("归档卷宗盒", 0, -hh + h * 0.13);

    g.fillStyle = "#b5baa9";
    g.font = `500 ${Math.max(8, Math.round(w * 0.048))}px ${FONT_MONO}`;
    g.fillText("ARCHIVES", 0, hh - 11);

    g.restore();
  }

  function drawMemoSlip(g, obj, lift) {
    const { w, h } = obj;
    const hw = w / 2;
    const hh = h / 2;
    g.save();
    g.shadowColor = `rgba(3,8,5,${0.42 + lift * 0.14})`;
    g.shadowBlur = 14 + lift * 10;
    g.shadowOffsetX = 5 + lift * 4;
    g.shadowOffsetY = 7 + lift * 5;

    const grad = g.createLinearGradient(-hw, -hh, hw, hh);
    grad.addColorStop(0, "#f5e8a6");
    grad.addColorStop(1, "#e2cf7e");
    g.fillStyle = grad;
    roundRect(g, -hw, -hh, w, h, 2);
    g.fill();
    g.shadowColor = "transparent";

    g.strokeStyle = "#cbb463";
    g.lineWidth = 1;
    g.stroke();

    // Legal pad horizontal ruling
    g.strokeStyle = "rgba(110, 92, 35, 0.24)";
    g.lineWidth = 0.8;
    for (let y = -hh + 24; y < hh - 8; y += 14) {
      g.beginPath();
      g.moveTo(-hw + 8, y);
      g.lineTo(hw - 8, y);
      g.stroke();
    }
    // Red margin line
    g.strokeStyle = "rgba(143, 33, 33, 0.34)";
    g.beginPath();
    g.moveTo(-hw + 20, -hh + 6);
    g.lineTo(-hw + 20, hh - 6);
    g.stroke();

    // Crimson pushpin
    g.fillStyle = "#9b2626";
    g.beginPath();
    g.arc(0, -hh + 10, 4.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,220,210,0.45)";
    g.beginPath();
    g.arc(-1.4, -hh + 8.6, 1.5, 0, Math.PI * 2);
    g.fill();

    // Margin note text
    g.fillStyle = "#332914";
    g.font = `700 ${Math.max(10.5, Math.round(w * 0.088))}px ${FONT_SERIF}`;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("批注 · 随记", -hw + 26, -hh + 30);
    g.font = `500 ${Math.max(9, Math.round(w * 0.068))}px ${FONT_SANS}`;
    g.fillStyle = "#56451e";
    g.fillText("核对附注与", -hw + 26, -hh + 48);
    g.fillText("庭外备忘条", -hw + 26, -hh + 64);

    g.restore();
  }

  function drawManilaStack(g, obj, lift) {
    const { w, h, tabs } = obj;
    const hw = w / 2;
    const hh = h / 2;
    g.save();
    g.shadowColor = `rgba(3,8,5,${0.46 + lift * 0.14})`;
    g.shadowBlur = 18 + lift * 12;
    g.shadowOffsetX = 6 + lift * 4;
    g.shadowOffsetY = 9 + lift * 6;

    const colors = ["#c8ab76", "#d2b682", "#dbc191", "#e2cb9f"];
    const step = (h * 0.14);
    for (let i = 0; i < 4; i++) {
      const yOff = -hh + i * step;
      const tabW = w * 0.24;
      const tabX = -hw + i * (w * 0.22);

      // Folder body
      g.fillStyle = colors[i];
      roundRect(g, -hw, yOff + 14, w, h - i * step - 14, 2);
      g.fill();
      g.shadowColor = "transparent";
      g.strokeStyle = "#9d804c";
      g.lineWidth = 0.9;
      g.stroke();

      // Manila protruding index tab
      g.fillStyle = colors[i];
      roundRect(g, tabX, yOff, tabW, 18, 3);
      g.fill();
      g.stroke();

      g.fillStyle = i === 0 ? "#8f2121" : "#3a2d18";
      g.font = `700 ${Math.max(8.5, Math.round(w * 0.056))}px ${FONT_SANS}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(tabs[i] || "法理", tabX + tabW / 2, yOff + 9);
    }

    // Center label on front folder
    g.fillStyle = "#4b3819";
    g.font = `700 ${Math.max(11, Math.round(w * 0.082))}px ${FONT_SERIF}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("分类隔页夹", 0, hh * 0.34);
    g.font = `500 ${Math.max(8.5, Math.round(w * 0.048))}px ${FONT_MONO}`;
    g.fillStyle = "#6c5328";
    g.fillText("CATEGORIES", 0, hh * 0.56);

    g.restore();
  }

  function drawWaxSeal(g, x, y, r, topCol, botCol, txt) {
    g.save();
    g.translate(x, y);
    g.shadowColor = "rgba(0,0,0,0.42)";
    g.shadowBlur = 7;
    g.shadowOffsetX = 2;
    g.shadowOffsetY = 3;

    // Slightly organic scalloped wax rim
    g.beginPath();
    const pts = 16;
    for (let i = 0; i <= pts; i++) {
      const ang = (i / pts) * Math.PI * 2;
      const rad = r + Math.sin(ang * 3.0) * 1.4 + Math.cos(ang * 5.0) * 0.9;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    const sg = g.createRadialGradient(-r * 0.28, -r * 0.28, 2, 0, 0, r * 1.1);
    sg.addColorStop(0, topCol);
    sg.addColorStop(1, botCol);
    g.fillStyle = sg;
    g.fill();
    g.shadowColor = "transparent";

    g.strokeStyle = "rgba(255, 232, 200, 0.25)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = "rgba(248, 236, 212, 0.92)";
    g.font = `700 ${Math.max(8, Math.round(r * 0.54))}px ${FONT_MONO}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(txt, 0, 1);
    g.restore();
  }

  function drawExhibitSeals(g, obj, lift) {
    const { w } = obj;
    const r = Math.max(15, Math.min(24, w * 0.15));
    g.save();
    const s = 1 + lift * 0.05;
    g.scale(s, s);
    drawWaxSeal(g, -r * 1.65, -r * 0.35, r, "#bd3939", "#6e1313", "甲");
    drawWaxSeal(g, 0, r * 0.22, r * 0.94, "#3b6794", "#1b334c", "乙");
    drawWaxSeal(g, r * 1.62, -r * 0.28, r * 0.92, "#3f7459", "#1e3d2d", "丙");
    drawWaxSeal(g, r * 0.25, -r * 1.25, r * 0.72, "#bd892d", "#724e11", "证");
    g.restore();
  }

  function drawBrassPlate(g, obj, lift) {
    const { w, h } = obj;
    const hw = w / 2;
    const hh = h / 2;
    g.save();
    g.shadowColor = `rgba(0,0,0,${0.48 + lift * 0.12})`;
    g.shadowBlur = 14 + lift * 8;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 6;

    const grad = g.createLinearGradient(-hw, -hh, hw, hh);
    grad.addColorStop(0, "#e6ca86");
    grad.addColorStop(0.45, "#c59f50");
    grad.addColorStop(0.75, "#e0c27a");
    grad.addColorStop(1, "#9a742b");
    g.fillStyle = grad;
    roundRect(g, -hw, -hh, w, h, 3);
    g.fill();
    g.shadowColor = "transparent";

    g.strokeStyle = "#6d501b";
    g.lineWidth = 1.6;
    g.stroke();

    // Inner engraved bevel line
    g.strokeStyle = "rgba(62, 42, 10, 0.45)";
    g.lineWidth = 0.8;
    g.strokeRect(-hw + 4, -hh + 4, w - 8, h - 8);

    // 4 brass screws
    const screws = [
      [-hw + 9, -hh + 9],
      [hw - 9, -hh + 9],
      [-hw + 9, hh - 9],
      [hw - 9, hh - 9],
    ];
    screws.forEach(([sx, sy]) => {
      g.fillStyle = "#5f4416";
      g.beginPath();
      g.arc(sx, sy, 2.4, 0, Math.PI * 2);
      g.fill();
    });

    // Engraved serif title
    g.fillStyle = "#221809";
    g.font = `700 ${Math.max(13, Math.round(h * 0.36))}px ${FONT_SERIF}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(siteTitle, 0, -hh * 0.14);

    g.fillStyle = "rgba(42, 29, 10, 0.78)";
    g.font = `600 ${Math.max(8, Math.round(h * 0.17))}px ${FONT_MONO}`;
    g.fillText(chambersSub, 0, hh * 0.38);

    g.restore();
  }

  function drawRegistryBook(g, obj, lift) {
    const { w, h } = obj;
    const hw = w / 2;
    const hh = h / 2;
    g.save();
    g.shadowColor = `rgba(0,0,0,${0.48 + lift * 0.12})`;
    g.shadowBlur = 16 + lift * 10;
    g.shadowOffsetX = 5;
    g.shadowOffsetY = 8;

    // Dark burgundy leather cover
    g.fillStyle = "#4d181c";
    roundRect(g, -hw, -hh, w, h, 3);
    g.fill();
    g.shadowColor = "transparent";

    // Left & right open linen pages
    g.fillStyle = "#f2ead9";
    g.fillRect(-hw + 5, -hh + 4, hw - 6, h - 8);
    g.fillStyle = "#ece2ce";
    g.fillRect(1, -hh + 4, hw - 6, h - 8);

    // Center gutter crease
    g.strokeStyle = "rgba(30,22,12,0.38)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, -hh + 4);
    g.lineTo(0, hh - 4);
    g.stroke();

    // Ruled ledger entries
    g.strokeStyle = "rgba(45, 40, 32, 0.2)";
    g.lineWidth = 0.8;
    for (let y = -hh + 20; y < hh - 10; y += 9) {
      g.beginPath();
      g.moveTo(-hw + 11, y);
      g.lineTo(-6, y);
      g.moveTo(6, y);
      g.lineTo(hw - 11, y);
      g.stroke();
    }

    // Crimson silk bookmark ribbon
    g.fillStyle = "#8f2121";
    g.fillRect(-2, -hh + 2, 4, h + 6);

    g.fillStyle = "#2b1f15";
    g.font = `700 ${Math.max(8.5, Math.round(w * 0.068))}px ${FONT_SERIF}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("登记簿", -hw * 0.5, -hh + 13);
    g.fillText("留言", hw * 0.5, -hh + 13);

    g.restore();
  }

  function drawCounselCards(g, obj, lift) {
    const { w, h } = obj;
    const hw = w / 2;
    const hh = h / 2;
    g.save();
    g.shadowColor = `rgba(0,0,0,${0.44 + lift * 0.12})`;
    g.shadowBlur = 14 + lift * 10;
    g.shadowOffsetX = 4;
    g.shadowOffsetY = 7;

    // Stacked ivory reference cards with tabbed edge
    g.fillStyle = "#dfd5c0";
    roundRect(g, -hw + 4, -hh + 4, w - 4, h - 4, 2);
    g.fill();
    g.shadowColor = "transparent";

    g.fillStyle = "#f5efe2";
    roundRect(g, -hw, -hh, w, h, 2);
    g.fill();
    g.strokeStyle = "#b9aa8b";
    g.lineWidth = 1;
    g.stroke();

    // Blue/red index card top rule
    g.strokeStyle = "#8f2121";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-hw + 8, -hh + 20);
    g.lineTo(hw - 8, -hh + 20);
    g.stroke();

    g.fillStyle = "#284b6e";
    g.font = `700 ${Math.max(9.5, Math.round(w * 0.088))}px ${FONT_SERIF}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("顾问名录", 0, 2);

    g.fillStyle = "#766956";
    g.font = `500 ${Math.max(8, Math.round(w * 0.055))}px ${FONT_MONO}`;
    g.fillText("LINKS", 0, hh - 13);

    g.restore();
  }

  // ----- Non-Interactive Decorative Props (Fountain Pen & Brass Paperweight) -----
  function drawProps(g) {
    if (isMobile) {
      // Compact pen accent near top center between archive box & memo
      g.save();
      g.translate(W * 0.50, H * 0.245);
      g.rotate(-0.18);
      drawFountainPen(g, 0.72);
      g.restore();
      return;
    }

    const scale = Math.min(W / 1200, H / 800, 1.28);

    // Heavy circular brass paperweight near upper-right edge
    g.save();
    g.translate(W * 0.71, H * 0.14);
    g.shadowColor = "rgba(0,0,0,0.48)";
    g.shadowBlur = 14;
    g.shadowOffsetX = 5;
    g.shadowOffsetY = 7;
    const pr = 25 * scale;
    const pg = g.createRadialGradient(-pr * 0.3, -pr * 0.3, 3, 0, 0, pr);
    pg.addColorStop(0, "#f5e3b0");
    pg.addColorStop(0.55, "#c59f50");
    pg.addColorStop(1, "#6f511c");
    g.fillStyle = pg;
    g.beginPath();
    g.arc(0, 0, pr, 0, Math.PI * 2);
    g.fill();
    g.shadowColor = "transparent";
    g.strokeStyle = "rgba(80, 56, 16, 0.55)";
    g.lineWidth = 1.1;
    g.beginPath();
    g.arc(0, 0, pr * 0.72, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    // Tortoiseshell fountain pen angled beside hero briefs
    g.save();
    g.translate(W * 0.28, H * 0.78);
    g.rotate(-0.56);
    drawFountainPen(g, scale);
    g.restore();
  }

  function drawFountainPen(g, scale) {
    const len = 158 * scale;
    const rad = 5.4 * scale;
    g.save();
    g.shadowColor = "rgba(0,0,0,0.5)";
    g.shadowBlur = 10;
    g.shadowOffsetX = 4;
    g.shadowOffsetY = 6;

    // Tortoiseshell barrel
    const bg = g.createLinearGradient(-len / 2, -rad, -len / 2, rad);
    bg.addColorStop(0, "#5e361c");
    bg.addColorStop(0.35, "#2b160a");
    bg.addColorStop(0.65, "#78411c");
    bg.addColorStop(1, "#1e0f07");
    g.fillStyle = bg;
    roundRect(g, -len / 2, -rad, len * 0.76, rad * 2, rad);
    g.fill();
    g.shadowColor = "transparent";

    // Gold band
    g.fillStyle = "#d9b76c";
    g.fillRect(len * 0.22, -rad, 7 * scale, rad * 2);

    // Tapered gold nib
    g.fillStyle = "#e3c57c";
    g.beginPath();
    g.moveTo(len * 0.26, -rad * 0.78);
    g.lineTo(len * 0.5, 0);
    g.lineTo(len * 0.26, rad * 0.78);
    g.closePath();
    g.fill();

    // Ink slit
    g.strokeStyle = "#1b140d";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(len * 0.34, 0);
    g.lineTo(len * 0.5, 0);
    g.stroke();

    // Pocket clip on cap end
    g.fillStyle = "#d6b467";
    roundRect(g, -len / 2 + 8 * scale, -rad * 0.25, 34 * scale, 2.2 * scale, 1);
    g.fill();
    g.restore();
  }

  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (deskTexture) {
      ctx.drawImage(deskTexture, 0, 0, W, H);
    }

    drawProps(ctx);

    let activeAnimating = false;
    objects.forEach((obj) => {
      const target = hoveredId === obj.id ? 1 : 0;
      const cur = animProgress[obj.id] || 0;
      const next = cur + (target - cur) * 0.2;
      if (Math.abs(target - next) > 0.005) {
        animProgress[obj.id] = next;
        activeAnimating = true;
      } else {
        animProgress[obj.id] = target;
      }

      const lift = animProgress[obj.id];
      ctx.save();
      ctx.translate(obj.x, obj.y - lift * 7);
      ctx.rotate(obj.rot * (1 - lift * 0.35));
      ctx.scale(1 + lift * 0.028, 1 + lift * 0.028);

      switch (obj.type) {
        case "briefFolio":
          drawBriefFolio(ctx, obj, lift);
          break;
        case "archiveBox":
          drawArchiveBox(ctx, obj, lift);
          break;
        case "memoSlip":
          drawMemoSlip(ctx, obj, lift);
          break;
        case "manilaStack":
          drawManilaStack(ctx, obj, lift);
          break;
        case "exhibitSeals":
          drawExhibitSeals(ctx, obj, lift);
          break;
        case "brassPlate":
          drawBrassPlate(ctx, obj, lift);
          break;
        case "registryBook":
          drawRegistryBook(ctx, obj, lift);
          break;
        case "counselCards":
          drawCounselCards(ctx, obj, lift);
          break;
      }
      ctx.restore();
    });

    if (activeAnimating) {
      rafId = window.requestAnimationFrame(render);
    } else {
      rafId = null;
      needsRedraw = false;
    }
  }

  function scheduleRender() {
    needsRedraw = true;
    if (!rafId) {
      rafId = window.requestAnimationFrame(render);
    }
  }

  function hitTest(mx, my) {
    // Reverse order so top-most drawn object wins
    for (let i = objects.length - 1; i >= 0; i--) {
      const obj = objects[i];
      const dx = mx - obj.x;
      const dy = my - obj.y;
      const cos = Math.cos(-obj.rot);
      const sin = Math.sin(-obj.rot);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const hw = Math.max(obj.w / 2, 22);
      const hh = Math.max(obj.h / 2, 22);
      if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) {
        return obj;
      }
    }
    return null;
  }

  function showPill(obj, mx, my) {
    if (!pill || !obj) {
      if (pill) pill.classList.remove("is-visible");
      return;
    }
    pillCode.textContent = obj.code;
    pillTitle.textContent = obj.label;
    const px = Math.max(110, Math.min(W - 110, mx));
    const py = Math.max(54, my - 12);
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    isMobile = W <= 768 || H > W * 1.15;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    deskTexture = buildBaizeTexture(W * DPR, H * DPR);
    buildSceneObjects();
    scheduleRender();
  }

  canvas.addEventListener("pointermove", function (e) {
    if (blueprint && blueprint.classList.contains("is-open")) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = hitTest(mx, my);
    const nextId = hit ? hit.id : null;
    if (nextId !== hoveredId) {
      hoveredId = nextId;
      canvas.style.cursor = hit ? "pointer" : "default";
      scheduleRender();
    }
    if (hit && e.pointerType !== "touch") {
      showPill(hit, mx, my);
    } else if (!hit) {
      showPill(null);
    }
  });

  canvas.addEventListener("pointerleave", function () {
    hoveredId = null;
    showPill(null);
    canvas.style.cursor = "default";
    scheduleRender();
  });

  canvas.addEventListener("click", function (e) {
    if (blueprint && blueprint.classList.contains("is-open")) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = hitTest(mx, my);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  // Blueprint overlay controls
  function toggleBlueprint(force) {
    if (!blueprint) return;
    const willOpen = typeof force === "boolean" ? force : !blueprint.classList.contains("is-open");
    blueprint.classList.toggle("is-open", willOpen);
    blueprint.setAttribute("aria-hidden", willOpen ? "false" : "true");
    if (willOpen) {
      showPill(null);
      const input = document.getElementById("docket-bp-search");
      if (input) setTimeout(() => input.focus(), 60);
    }
  }

  if (sealTrigger) sealTrigger.addEventListener("click", () => toggleBlueprint());
  if (bpClose) bpClose.addEventListener("click", () => toggleBlueprint(false));
  if (blueprint) {
    blueprint.addEventListener("click", function (e) {
      if (e.target === blueprint) toggleBlueprint(false);
    });
  }

  document.addEventListener("keydown", function (e) {
    const tag = (e.target && e.target.tagName) || "";
    const inInput = tag === "INPUT" || tag === "TEXTAREA";
    if (e.key === "Escape" && blueprint && blueprint.classList.contains("is-open")) {
      toggleBlueprint(false);
      return;
    }
    if (!inInput && (e.key === "m" || e.key === "M" || e.key === " ")) {
      e.preventDefault();
      toggleBlueprint();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      toggleBlueprint(true);
    }
  });

  // Instant search inside blueprint
  const searchInput = document.getElementById("docket-bp-search");
  const searchResults = document.getElementById("docket-bp-results");
  if (searchInput && searchResults) {
    searchInput.addEventListener("input", function () {
      const q = this.value.trim().toLowerCase();
      searchResults.innerHTML = "";
      if (!q) {
        searchResults.classList.remove("has-results");
        return;
      }
      const matched = posts.filter((p) => {
        const hay = `${p.title || ""} ${p.category || ""} ${p.date || ""}`.toLowerCase();
        return hay.includes(q);
      });
      if (matched.length === 0) {
        searchResults.innerHTML = '<li style="padding:8px 10px;color:#bfb59e;font-size:13px;">未检索到匹配案卷</li>';
      } else {
        matched.slice(0, 6).forEach((p) => {
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = p.link || `/post/${p.slug}/`;
          a.innerHTML = `<span>${p.title}</span><span class="bp-date">${p.date || ""}</span>`;
          li.appendChild(a);
          searchResults.appendChild(li);
        });
      }
      searchResults.classList.add("has-results");
    });
  }

  window.addEventListener("resize", resize);
  resize();
})();
