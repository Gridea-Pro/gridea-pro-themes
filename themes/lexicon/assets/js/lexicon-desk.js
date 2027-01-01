(function () {
  "use strict";

  var canvas = document.getElementById("lexicon-desk-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var data = window.__LEXICON_DATA__ || {};
  var posts = Array.isArray(data.posts) ? data.posts : [];
  var archiveYears = Array.isArray(data.archiveYears) ? data.archiveYears : [];
  var blotterTone = data.blotterTone === "slate" ? "slate" : "burgundy";
  var editionLabel = data.editionLabel || "第壹编 · 校样台";
  var siteTitle = data.siteTitle || "辞书";

  // Fallback sample entries strictly for visual desk texture when site is empty
  var sampleSlipLabels = [
    { head: "词源考辨", sub: "ETYMOLOGY", url: (document.documentElement.dataset.postList || "/post/") },
    { head: "译笔札记", sub: "TRANSLATION", url: (document.documentElement.dataset.postList || "/post/") },
    { head: "语料注疏", sub: "CORPUS", url: (document.documentElement.dataset.postList || "/post/") },
    { head: "校样异文", sub: "COLLATION", url: (document.documentElement.dataset.postList || "/post/") }
  ];

  var pill = document.getElementById("lexicon-hover-pill");
  var pillTitle = document.getElementById("lexicon-hover-title");
  var pillMeta = document.getElementById("lexicon-hover-meta");

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 1200;
  var H = 800;
  var isMobile = false;

  var pointer = { x: -999, y: -999, active: false };
  var hoveredId = null;
  var hoverAnim = {}; // id -> 0..1
  var hitRegions = []; // { id, kind, x, y, w, h, rot, url, title, meta }
  var rafId = 0;

  // Offscreen cached noise texture for tactile paper/cloth grain
  var grainCanvas = document.createElement("canvas");
  grainCanvas.width = 256;
  grainCanvas.height = 256;
  var gctx = grainCanvas.getContext("2d");
  (function buildGrain() {
    var img = gctx.createImageData(256, 256);
    var d = img.data;
    var seed = 4219;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.floor(rand() * 255);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 16;
    }
    gctx.putImageData(img, 0, 0);
  })();
  var grainPattern = null;

  // Offscreen woven cloth pattern
  var clothCanvas = document.createElement("canvas");
  clothCanvas.width = 48;
  clothCanvas.height = 48;
  var cctx = clothCanvas.getContext("2d");
  (function buildCloth() {
    cctx.clearRect(0, 0, 48, 48);
    for (var y = 0; y < 48; y += 2) {
      cctx.fillStyle = y % 4 === 0 ? "rgba(255,244,230,0.025)" : "rgba(0,0,0,0.045)";
      cctx.fillRect(0, y, 48, 1);
    }
    for (var x = 0; x < 48; x += 2) {
      cctx.fillStyle = x % 4 === 0 ? "rgba(255,244,230,0.02)" : "rgba(0,0,0,0.035)";
      cctx.fillRect(x, 0, 1, 48);
    }
  })();
  var clothPattern = null;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    isMobile = W < 768;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grainPattern = ctx.createPattern(grainCanvas, "repeat");
    clothPattern = ctx.createPattern(clothCanvas, "repeat");
    buildRegions();
    render();
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function roundRectPath(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function drawPin(c, x, y, metal) {
    // Shadow
    c.save();
    c.fillStyle = "rgba(28,14,12,0.28)";
    c.beginPath();
    c.ellipse(x + 2.5, y + 3.2, 5.2, 4.4, 0.2, 0, Math.PI * 2);
    c.fill();
    // Brass or steel pin head
    var grad = c.createRadialGradient(x - 1.5, y - 1.5, 0.6, x, y, 5.6);
    if (metal === "steel") {
      grad.addColorStop(0, "#f3f5f8");
      grad.addColorStop(0.55, "#9ea6b2");
      grad.addColorStop(1, "#4a515c");
    } else {
      grad.addColorStop(0, "#f5e1a4");
      grad.addColorStop(0.5, "#c49c4f");
      grad.addColorStop(1, "#6f5120");
    }
    c.fillStyle = grad;
    c.beginPath();
    c.arc(x, y, 4.8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.45)";
    c.lineWidth = 0.7;
    c.stroke();
    c.restore();
  }

  function truncateText(text, maxLen) {
    if (!text) return "";
    return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
  }

  function getLayout() {
    if (isMobile) {
      var padX = 18;
      var bookW = W - padX * 2;
      var bookH = Math.min(H * 0.50, 440);
      var bookX = padX;
      var bookY = Math.max(94, H * 0.145);
      return {
        bookX: bookX,
        bookY: bookY,
        bookW: bookW,
        bookH: bookH,
        gutterX: bookX + bookW / 2,
        pageW: bookW / 2
      };
    } else {
      var bw = Math.min(W * 0.72, 940);
      var bh = Math.min(H * 0.69, bw * 0.64);
      var bx = (W - bw) / 2;
      var by = Math.max(H * 0.155, (H - bh) / 2 + 12);
      return {
        bookX: bx,
        bookY: by,
        bookW: bw,
        bookH: bh,
        gutterX: bx + bw / 2,
        pageW: bw / 2
      };
    }
  }

  function buildRegions() {
    hitRegions = [];
    var L = getLayout();

    if (isMobile) {
      // Top spines strip -> archives
      hitRegions.push({
        id: "archives",
        kind: "spines",
        x: L.bookX,
        y: 18,
        w: Math.max(150, L.bookW * 0.58),
        h: 58,
        rot: 0,
        url: "/archives/",
        title: "编年卷帙 · 归档",
        meta: "ARCHIVES"
      });

      // Top right margin gloss slip -> memos
      hitRegions.push({
        id: "memos",
        kind: "gloss",
        x: L.bookX + L.bookW - 116,
        y: 22,
        w: 112,
        h: 54,
        rot: 0.04,
        url: "/memos/",
        title: "页边批注 · 随记",
        meta: "MEMOS"
      });

      // Thumb index / silk ribbon tabs -> tags & categories
      var tabW = 54;
      var tabH = 44;
      hitRegions.push({
        id: "cat-1",
        kind: "tab",
        x: L.bookX + L.bookW - 22,
        y: L.bookY + 28,
        w: 44,
        h: 48,
        rot: 0,
        url: "/categories/",
        title: "词源 · 译笔",
        meta: "CATEGORIES"
      });
      hitRegions.push({
        id: "tag-1",
        kind: "tab",
        x: L.bookX + L.bookW - 22,
        y: L.bookY + 96,
        w: 44,
        h: 48,
        rot: 0,
        url: "/tags/",
        title: "语料 · 札记",
        meta: "TAGS"
      });
      // Center silk ribbon -> tags
      hitRegions.push({
        id: "ribbon-tags",
        kind: "ribbon",
        x: L.gutterX - 24,
        y: L.bookY + L.bookH - 22,
        w: 48,
        h: 56,
        rot: 0,
        url: "/tags/",
        title: "丝带索引 · 标签谱系",
        meta: "TAGS"
      });

      // 4 pinned citation slips arranged cleanly inside mobile spread
      var slipW = Math.min(138, L.pageW - 18);
      var slipH = 74;
      var mCoords = [
        { x: L.bookX + 10, y: L.bookY + 56, rot: -0.045 },
        { x: L.gutterX + 10, y: L.bookY + 62, rot: 0.038 },
        { x: L.bookX + 14, y: L.bookY + 186, rot: 0.032 },
        { x: L.gutterX + 8, y: L.bookY + 194, rot: -0.04 }
      ];
      for (var i = 0; i < 4; i++) {
        var p = posts[i];
        var fallback = sampleSlipLabels[i];
        hitRegions.push({
          id: "slip-" + i,
          kind: "slip",
          x: mCoords[i].x,
          y: mCoords[i].y,
          w: slipW,
          h: slipH,
          rot: mCoords[i].rot,
          index: i,
          url: p ? p.url : fallback.url,
          title: p ? p.title : fallback.head,
          meta: p ? (p.date || "词条") : fallback.sub,
          metal: i % 2 === 0 ? "brass" : "steel"
        });
      }

      // Bottom row of tactile objects (all >= 44px height)
      var botY = Math.min(H - 154, L.bookY + L.bookH + 42);
      var colW = (W - 44) / 2;

      hitRegions.push({
        id: "about",
        kind: "plate",
        x: 16,
        y: botY,
        w: colW,
        h: 52,
        rot: 0,
        url: "/about/",
        title: "黄铜版权铭牌 · 关于",
        meta: "ABOUT"
      });

      hitRegions.push({
        id: "guestbook",
        kind: "ledger",
        x: 28 + colW,
        y: botY,
        w: colW,
        h: 52,
        rot: 0.02,
        url: "/guestbook/",
        title: "勘误与读者札记册",
        meta: "GUESTBOOK"
      });

      hitRegions.push({
        id: "links",
        kind: "refs",
        x: 16,
        y: botY + 64,
        w: Math.max(150, colW + 18),
        h: 48,
        rot: -0.02,
        url: "/links/",
        title: "参引辞书与译友卡",
        meta: "LINKS"
      });

      return;
    }

    // ---------- DESKTOP LAYOUT ----------
    // Chronological cloth-bound edition spines (top-left) -> archives
    hitRegions.push({
      id: "archives",
      kind: "spines",
      x: Math.max(24, L.bookX - 24),
      y: Math.max(20, L.bookY - 82),
      w: Math.min(310, L.bookW * 0.36),
      h: 64,
      rot: -0.012,
      url: "/archives/",
      title: "编年布面卷帙 · 归档",
      meta: "ARCHIVES"
    });

    // Small margin gloss sticky slips (top-right above spread) -> memos
    hitRegions.push({
      id: "memos",
      kind: "gloss",
      x: Math.min(W - 180, L.bookX + L.bookW - 150),
      y: Math.max(20, L.bookY - 76),
      w: 148,
      h: 58,
      rot: 0.045,
      url: "/memos/",
      title: "页边批注便签 · 随记",
      meta: "MEMOS"
    });

    // Side referenced dictionary & fellow-translator slips (right of book) -> links
    hitRegions.push({
      id: "links",
      kind: "refs",
      x: Math.min(W - 134, L.bookX + L.bookW + 44),
      y: L.bookY + L.bookH * 0.14,
      w: Math.min(118, W - (L.bookX + L.bookW + 52)),
      h: 158,
      rot: 0.06,
      url: "/links/",
      title: "参引辞书与译友",
      meta: "LINKS"
    });
    // Clamp width safely on narrower desktop viewports
    var linksR = hitRegions[hitRegions.length - 1];
    if (linksR.w < 78) {
      linksR.x = W - 118;
      linksR.w = 96;
      linksR.y = L.bookY + 28;
    }

    // Silk ribbon bookmark (draping down from gutter) -> tags
    hitRegions.push({
      id: "ribbon-tags",
      kind: "ribbon",
      x: L.gutterX - 24,
      y: L.bookY + L.bookH - 12,
      w: 48,
      h: Math.max(66, Math.min(92, H - (L.bookY + L.bookH) + 8)),
      rot: 0,
      url: "/tags/",
      title: "丝带书签 · 标签谱系",
      meta: "TAGS"
    });

    // Fore-edge thumb-index tabs (right page edge) -> categories & tags
    var tabLabels = [
      { id: "cat-etym", label: "词源", url: "/categories/", title: "词源分类", meta: "CATEGORIES" },
      { id: "cat-trans", label: "译笔", url: "/categories/", title: "译笔分类", meta: "CATEGORIES" },
      { id: "tag-corp", label: "语料", url: "/tags/", title: "语料标签", meta: "TAGS" },
      { id: "tag-note", label: "札记", url: "/tags/", title: "札记标签", meta: "TAGS" }
    ];
    for (var t = 0; t < tabLabels.length; t++) {
      var th = Math.min(64, (L.bookH - 96) / 4);
      var ty = L.bookY + 42 + t * (th + 10);
      hitRegions.push({
        id: tabLabels[t].id,
        kind: "tab",
        label: tabLabels[t].label,
        x: L.bookX + L.bookW - 6,
        y: ty,
        w: 44,
        h: th,
        rot: 0,
        url: tabLabels[t].url,
        title: tabLabels[t].title,
        meta: tabLabels[t].meta
      });
    }

    // Engraved brass colophon desk plate (bottom-left) -> about
    hitRegions.push({
      id: "about",
      kind: "plate",
      x: Math.max(24, L.bookX - 28),
      y: Math.min(H - 68, L.bookY + L.bookH + 14),
      w: 196,
      h: 48,
      rot: -0.006,
      url: "/about/",
      title: "黄铜版权铭牌 · 关于",
      meta: "ABOUT"
    });

    // Open editorial errata & reader-notes ledger (bottom-right) -> guestbook
    hitRegions.push({
      id: "guestbook",
      kind: "ledger",
      x: Math.min(W - 210, L.bookX + L.bookW - 166),
      y: Math.min(H - 72, L.bookY + L.bookH + 10),
      w: 186,
      h: 54,
      rot: 0.028,
      url: "/guestbook/",
      title: "勘误与读者札记册",
      meta: "GUESTBOOK"
    });

    // Pinned etymology & translation citation slips (up to 6 on desktop)
    var maxSlips = Math.min(Math.max(posts.length, 4), 6);
    var dSlipW = Math.min(182, L.pageW * 0.44);
    var dSlipH = Math.min(102, L.bookH * 0.22);
    var slots = [
      { x: L.bookX + L.pageW * 0.12, y: L.bookY + L.bookH * 0.17, rot: -0.055, metal: "brass" },
      { x: L.gutterX + L.pageW * 0.11, y: L.bookY + L.bookH * 0.14, rot: 0.042, metal: "steel" },
      { x: L.bookX + L.pageW * 0.44, y: L.bookY + L.bookH * 0.42, rot: 0.036, metal: "brass" },
      { x: L.gutterX + L.pageW * 0.42, y: L.bookY + L.bookH * 0.44, rot: -0.048, metal: "brass" },
      { x: L.bookX + L.pageW * 0.11, y: L.bookY + L.bookH * 0.67, rot: -0.028, metal: "steel" },
      { x: L.gutterX + L.pageW * 0.13, y: L.bookY + L.bookH * 0.69, rot: 0.05, metal: "brass" }
    ];
    for (var s = 0; s < maxSlips; s++) {
      var post = posts[s];
      var fb = sampleSlipLabels[s % sampleSlipLabels.length];
      hitRegions.push({
        id: "slip-" + s,
        kind: "slip",
        x: slots[s].x,
        y: slots[s].y,
        w: dSlipW,
        h: dSlipH,
        rot: slots[s].rot,
        metal: slots[s].metal,
        index: s,
        url: post ? post.url : fb.url,
        title: post ? post.title : fb.head,
        meta: post ? (post.category || post.date || "词条引文") : fb.sub
      });
    }
  }

  function findHit(mx, my) {
    // Check in reverse order so top slips win
    for (var i = hitRegions.length - 1; i >= 0; i--) {
      var r = hitRegions[i];
      var cx = r.x + r.w / 2;
      var cy = r.y + r.h / 2;
      var dx = mx - cx;
      var dy = my - cy;
      var cos = Math.cos(-r.rot);
      var sin = Math.sin(-r.rot);
      var lx = dx * cos - dy * sin;
      var ly = dx * sin + dy * cos;
      if (Math.abs(lx) <= r.w / 2 + 4 && Math.abs(ly) <= r.h / 2 + 4) {
        return r;
      }
    }
    return null;
  }

  // ---------- DRAWING LAYERS ----------
  function drawBlotter() {
    var grad = ctx.createRadialGradient(
      W * 0.34, H * 0.22, Math.min(W, H) * 0.06,
      W * 0.5, H * 0.52, Math.max(W, H) * 0.85
    );
    if (blotterTone === "slate") {
      grad.addColorStop(0, "#384653");
      grad.addColorStop(0.55, "#232c35");
      grad.addColorStop(1, "#12171d");
    } else {
      grad.addColorStop(0, "#4b1f27");
      grad.addColorStop(0.52, "#2f1318");
      grad.addColorStop(1, "#16080b");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Woven cloth texture
    if (clothPattern) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = clothPattern;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Stitched desk blotter border frame
    var m = isMobile ? 8 : 16;
    ctx.save();
    ctx.strokeStyle = "rgba(212, 178, 114, 0.22)";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    roundRectPath(ctx, m, m, W - m * 2, H - m * 2, 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // Faint inner framing line
    ctx.strokeStyle = "rgba(255, 240, 220, 0.06)";
    roundRectPath(ctx, m + 5, m + 5, W - (m + 5) * 2, H - (m + 5) * 2, 8);
    ctx.stroke();

    // Small brass corner brackets on desktop
    if (!isMobile) {
      var corners = [
        [m, m, 1, 1],
        [W - m, m, -1, 1],
        [m, H - m, 1, -1],
        [W - m, H - m, -1, -1]
      ];
      ctx.strokeStyle = "rgba(196, 156, 79, 0.42)";
      ctx.lineWidth = 2;
      for (var c = 0; c < corners.length; c++) {
        var cx = corners[c][0], cy = corners[c][1], sx = corners[c][2], sy = corners[c][3];
        ctx.beginPath();
        ctx.moveTo(cx + sx * 22, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + sy * 22);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawEditionSpines(r, lift) {
    ctx.save();
    var tx = r.x + r.w / 2;
    var ty = r.y + r.h / 2 - lift * 3;
    ctx.translate(tx, ty);
    ctx.rotate(r.rot);
    var hw = r.w / 2;
    var hh = r.h / 2;

    // Ground shadow
    ctx.fillStyle = "rgba(10,3,5,0.48)";
    roundRectPath(ctx, -hw + 4, -hh + 6, r.w, r.h, 5);
    ctx.fill();

    // 4-5 horizontal stacked cloth-bound dictionary spines
    var yrs = archiveYears.length ? archiveYears.slice(0, 4) : ["2026", "2025", "2024", "2023"];
    var tones = ["#5b1b24", "#23364b", "#3c2a1e", "#2b3b30"];
    var segW = r.w / yrs.length;

    for (var i = 0; i < yrs.length; i++) {
      var sx = -hw + i * segW;
      var sw = segW - 2;
      var g = ctx.createLinearGradient(sx, -hh, sx, hh);
      g.addColorStop(0, tones[i % tones.length]);
      g.addColorStop(0.5, i % 2 === 0 ? "#6d232d" : "#2e445c");
      g.addColorStop(1, "#1a0b0e");
      ctx.fillStyle = g;
      roundRectPath(ctx, sx, -hh, sw, r.h, 4);
      ctx.fill();

      // Gold foil spine bands
      ctx.fillStyle = "rgba(214, 179, 108, 0.72)";
      ctx.fillRect(sx + 2, -hh + 8, sw - 4, 1.8);
      ctx.fillRect(sx + 2, hh - 10, sw - 4, 1.8);

      // Year stamp
      ctx.fillStyle = "#f2dfad";
      ctx.font = (isMobile ? "600 10px" : "600 11px") + " 'Noto Serif CJK SC', Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(yrs[i]), sx + sw / 2, 0);
    }

    if (lift > 0.05) {
      ctx.strokeStyle = "rgba(229, 194, 122, " + (0.35 + lift * 0.45) + ")";
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, -hw, -hh, r.w, r.h, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlossSlip(r, lift) {
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - lift * 4);
    ctx.rotate(r.rot - lift * 0.02);
    var hw = r.w / 2, hh = r.h / 2;

    ctx.fillStyle = "rgba(15,5,7," + (0.28 + lift * 0.14) + ")";
    roundRectPath(ctx, -hw + 3, -hh + 5 + lift * 3, r.w, r.h, 2);
    ctx.fill();

    // Pale ochre-cream sticky slip
    var g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, "#f9ecc6");
    g.addColorStop(1, "#efdca7");
    ctx.fillStyle = g;
    ctx.fillRect(-hw, -hh, r.w, r.h);

    // Subtle red top tape strip
    ctx.fillStyle = "rgba(179,38,46,0.18)";
    ctx.fillRect(-hw, -hh, r.w, 10);

    ctx.fillStyle = "#5c3b20";
    ctx.font = "600 11px 'Noto Serif CJK SC', Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("页边批注", -hw + 10, -hh + 26);

    ctx.fillStyle = "rgba(92,59,32,0.58)";
    ctx.fillRect(-hw + 10, -hh + 34, r.w - 26, 1.2);
    ctx.fillRect(-hw + 10, -hh + 42, r.w - 38, 1.2);

    drawPin(ctx, hw - 14, -hh + 9, "brass");
    ctx.restore();
  }

  function drawThumbTab(r, lift) {
    ctx.save();
    ctx.translate(r.x + r.w / 2 + lift * 4, r.y + r.h / 2);
    var hw = r.w / 2, hh = r.h / 2;

    ctx.fillStyle = "rgba(25,8,10,0.32)";
    roundRectPath(ctx, -hw + 2, -hh + 2, r.w, r.h, 6);
    ctx.fill();

    var isCrimson = r.id.indexOf("cat") === 0;
    var g = ctx.createLinearGradient(-hw, 0, hw, 0);
    if (isCrimson) {
      g.addColorStop(0, "#8f212a");
      g.addColorStop(1, "#621319");
    } else {
      g.addColorStop(0, "#243b61");
      g.addColorStop(1, "#182843");
    }
    ctx.fillStyle = g;
    roundRectPath(ctx, -hw, -hh, r.w, r.h, 5);
    ctx.fill();

    ctx.fillStyle = "#f4e6c4";
    ctx.font = "600 11px 'Noto Serif CJK SC', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var label = r.label || "词";
    if (label.length === 2) {
      ctx.fillText(label[0], 4, -8);
      ctx.fillText(label[1], 4, 8);
    } else {
      ctx.fillText(label, 4, 0);
    }
    ctx.restore();
  }

  function drawOpenDictionary(L) {
    var x = L.bookX, y = L.bookY, w = L.bookW, h = L.bookH;
    var gx = L.gutterX, pw = L.pageW;

    // Deep table drop shadow
    ctx.save();
    ctx.shadowColor = "rgba(8, 2, 4, 0.62)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = "#2b1014";
    roundRectPath(ctx, x - 12, y - 9, w + 24, h + 18, 6);
    ctx.fill();
    ctx.restore();

    // Outer leather cover boards peeking around pages
    ctx.save();
    ctx.fillStyle = "#3a151b";
    roundRectPath(ctx, x - 12, y - 9, w + 24, h + 18, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(212,174,104,0.34)";
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, x - 9, y - 6, w + 18, h + 12, 5);
    ctx.stroke();

    // Stacked page edges (gilt cream layers)
    for (var l = 3; l >= 1; l--) {
      ctx.fillStyle = l === 1 ? "#e6d8bd" : (l === 2 ? "#d6c4a4" : "#c5b08e");
      ctx.fillRect(x - l * 2.2, y + l * 0.8, w + l * 4.4, h + l * 1.4);
    }

    // Left page curvature shading
    var leftGrad = ctx.createLinearGradient(x, 0, gx, 0);
    leftGrad.addColorStop(0, "#ede4cf");
    leftGrad.addColorStop(0.08, "#f8f3e6");
    leftGrad.addColorStop(0.72, "#fbf8ef");
    leftGrad.addColorStop(0.92, "#efe7d3");
    leftGrad.addColorStop(1, "#cec0a3");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(x, y, pw, h);

    // Right page curvature shading
    var rightGrad = ctx.createLinearGradient(gx, 0, x + w, 0);
    rightGrad.addColorStop(0, "#cabba0");
    rightGrad.addColorStop(0.08, "#f0e8d5");
    rightGrad.addColorStop(0.28, "#fbf8ef");
    rightGrad.addColorStop(0.92, "#f7f1e3");
    rightGrad.addColorStop(1, "#e7dcc4");
    ctx.fillStyle = rightGrad;
    ctx.fillRect(gx, y, pw, h);

    // Subtle paper grain overlay
    if (grainPattern) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = grainPattern;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // Draw delicate twin-column typographic texture on both pages
    drawPageContent(x, y, pw, h, "left");
    drawPageContent(gx, y, pw, h, "right");

    // Gutter vertical crease highlight & shadow
    ctx.fillStyle = "rgba(52, 34, 22, 0.28)";
    ctx.fillRect(gx - 0.8, y, 1.6, h);

    var gutterGlow = ctx.createLinearGradient(gx - 22, 0, gx + 22, 0);
    gutterGlow.addColorStop(0, "rgba(40,22,12,0)");
    gutterGlow.addColorStop(0.5, "rgba(40,22,12,0.16)");
    gutterGlow.addColorStop(1, "rgba(40,22,12,0)");
    ctx.fillStyle = gutterGlow;
    ctx.fillRect(gx - 22, y, 44, h);

    // Editorial crimson & indigo proof marks across open pages
    drawProofMarks(x, y, w, h, gx, pw);

    ctx.restore();
  }

  function drawPageContent(px, py, pw, ph, side) {
    var padX = isMobile ? 12 : 28;
    var padTop = isMobile ? 22 : 34;
    var padBot = isMobile ? 20 : 28;
    var innerW = pw - padX * 2;
    var colGap = isMobile ? 10 : 18;
    var colW = (innerW - colGap) / 2;

    // Running header
    ctx.save();
    ctx.fillStyle = "rgba(74, 56, 40, 0.62)";
    ctx.font = (isMobile ? "500 8px" : "500 10px") + " 'Noto Serif CJK SC', Georgia, serif";
    ctx.textAlign = side === "left" ? "left" : "right";
    var runText = side === "left" ? (siteTitle + " · " + editionLabel) : "LEXICON · FOLIO II";
    ctx.fillText(runText, side === "left" ? px + padX : px + pw - padX, py + (isMobile ? 14 : 21));

    // Running header hairline
    ctx.strokeStyle = "rgba(105, 82, 58, 0.24)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(px + padX, py + padTop - 7);
    ctx.lineTo(px + pw - padX, py + padTop - 7);
    ctx.stroke();

    // Central twin-column divider rule
    var midCol = px + padX + colW + colGap / 2;
    ctx.strokeStyle = "rgba(105, 82, 58, 0.16)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(midCol, py + padTop + 2);
    ctx.lineTo(midCol, py + ph - padBot);
    ctx.stroke();

    // Reverse-page faint bleed-through lines (Bible paper authenticity)
    ctx.fillStyle = "rgba(120, 102, 82, 0.045)";
    for (var b = py + padTop + 8; b < py + ph - padBot - 6; b += 11) {
      ctx.fillRect(px + padX + 2, b, colW - 8, 2);
      ctx.fillRect(midCol + colGap / 2 + 2, b + 3, colW - 12, 2);
    }

    // Crisp dictionary headword & definition lines
    var headwordsLeft = ["【词源】", "【训诂】", "【译笔】", "【对勘】", "【音韵】", "【异文】", "【释义】"];
    var headwordsRight = ["【语料】", "【互文】", "【注疏】", "【转译】", "【考辨】", "【校勘】", "【引申】"];
    var words = side === "left" ? headwordsLeft : headwordsRight;

    var lineStep = isMobile ? 6.5 : 8.2;
    var rowCount = 0;

    for (var col = 0; col < 2; col++) {
      var cx = px + padX + col * (colW + colGap);
      var cy = py + padTop + 10;
      var lineIdx = 0;
      while (cy < py + ph - padBot - 8) {
        if (lineIdx % 6 === 0) {
          // Dictionary headword
          ctx.fillStyle = "rgba(42, 30, 22, 0.78)";
          ctx.font = (isMobile ? "700 7.5px" : "700 9.5px") + " 'Noto Serif CJK SC', Georgia, serif";
          ctx.textAlign = "left";
          ctx.fillText(words[(rowCount + col * 2) % words.length], cx, cy);
          ctx.fillStyle = "rgba(105, 82, 60, 0.34)";
          ctx.fillRect(cx + (isMobile ? 28 : 36), cy - 3.5, Math.max(10, colW - (isMobile ? 34 : 44)), 2.2);
          rowCount++;
        } else {
          var lenFactor = 0.62 + ((lineIdx * 37 + col * 19 + (side === "right" ? 11 : 0)) % 36) / 100;
          ctx.fillStyle = lineIdx % 3 === 0 ? "rgba(74, 58, 44, 0.28)" : "rgba(74, 58, 44, 0.20)";
          ctx.fillRect(cx, cy - 2.5, colW * lenFactor, isMobile ? 1.5 : 2.0);
        }
        cy += lineStep;
        lineIdx++;
      }
    }

    // Folio page number
    ctx.fillStyle = "rgba(86, 66, 48, 0.54)";
    ctx.font = (isMobile ? "500 8px" : "500 10px") + " Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(side === "left" ? "124" : "125", px + pw / 2, py + ph - (isMobile ? 7 : 12));
    ctx.restore();
  }

  function drawProofMarks(x, y, w, h, gx, pw) {
    ctx.save();
    // Crimson editorial pencil marks
    ctx.strokeStyle = "rgba(179, 38, 46, 0.72)";
    ctx.fillStyle = "rgba(179, 38, 46, 0.78)";
    ctx.lineWidth = 1.4;

    // Circled headword on left page
    ctx.beginPath();
    ctx.ellipse(x + pw * 0.27, y + h * 0.41, isMobile ? 18 : 26, isMobile ? 7 : 10, -0.06, 0, Math.PI * 2);
    ctx.stroke();

    // Margin vertical bracket & "stet" mark on left edge
    ctx.beginPath();
    ctx.moveTo(x + (isMobile ? 5 : 13), y + h * 0.50);
    ctx.lineTo(x + (isMobile ? 9 : 17), y + h * 0.50);
    ctx.lineTo(x + (isMobile ? 9 : 17), y + h * 0.62);
    ctx.lineTo(x + (isMobile ? 5 : 13), y + h * 0.62);
    ctx.stroke();
    if (!isMobile) {
      ctx.font = "italic 600 10px Georgia, serif";
      ctx.fillText("stet", x + 6, y + h * 0.475);
    }

    // Insertion caret ^ on right page
    ctx.beginPath();
    ctx.moveTo(gx + pw * 0.24 - 6, y + h * 0.34 + 6);
    ctx.lineTo(gx + pw * 0.24, y + h * 0.34 - 2);
    ctx.lineTo(gx + pw * 0.24 + 6, y + h * 0.34 + 6);
    ctx.stroke();

    // Double underline on right page
    ctx.beginPath();
    ctx.moveTo(gx + pw * 0.56, y + h * 0.63);
    ctx.lineTo(gx + pw * 0.78, y + h * 0.63);
    ctx.moveTo(gx + pw * 0.56, y + h * 0.63 + 3);
    ctx.lineTo(gx + pw * 0.78, y + h * 0.63 + 3);
    ctx.stroke();

    // Indigo scholar cross-reference mark
    ctx.strokeStyle = "rgba(37, 61, 100, 0.58)";
    ctx.fillStyle = "rgba(37, 61, 100, 0.68)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(gx + pw * 0.22, y + h * 0.60);
    ctx.quadraticCurveTo(gx + pw * 0.29, y + h * 0.58, gx + pw * 0.35, y + h * 0.60);
    ctx.stroke();
    if (!isMobile) {
      ctx.font = "italic 500 9.5px Georgia, serif";
      ctx.fillText("cf. fol. 88", gx + pw * 0.20, y + h * 0.635);
    }
    ctx.restore();
  }

  function drawSilkRibbon(r, lift) {
    ctx.save();
    var rx = r.x + r.w / 2;
    var topY = getLayout().bookY - 4;
    var botY = r.y + r.h + lift * 6;
    var rw = 16;

    // Shadow under ribbon
    ctx.fillStyle = "rgba(12, 3, 5, 0.35)";
    ctx.beginPath();
    ctx.moveTo(rx - rw / 2 + 4, topY + 2);
    ctx.lineTo(rx + rw / 2 + 4, topY + 2);
    ctx.lineTo(rx + rw / 2 + 4, botY + 2);
    ctx.lineTo(rx + 4, botY - 12);
    ctx.lineTo(rx - rw / 2 + 4, botY + 2);
    ctx.closePath();
    ctx.fill();

    // Silk oxblood ribbon gradient with woven center sheen
    var g = ctx.createLinearGradient(rx - rw / 2, 0, rx + rw / 2, 0);
    g.addColorStop(0, "#4f1018");
    g.addColorStop(0.32, "#8c202c");
    g.addColorStop(0.5, "#a62a37");
    g.addColorStop(0.7, "#7b1a25");
    g.addColorStop(1, "#430d14");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(rx - rw / 2, topY);
    ctx.lineTo(rx + rw / 2, topY);
    ctx.lineTo(rx + rw / 2, botY);
    ctx.lineTo(rx, botY - 13);
    ctx.lineTo(rx - rw / 2, botY);
    ctx.closePath();
    ctx.fill();

    // Gold stitched edges
    ctx.strokeStyle = "rgba(218, 184, 118, 0.38)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(rx - rw / 2 + 2.2, topY);
    ctx.lineTo(rx - rw / 2 + 2.2, botY - 3);
    ctx.moveTo(rx + rw / 2 - 2.2, topY);
    ctx.lineTo(rx + rw / 2 - 2.2, botY - 3);
    ctx.stroke();

    ctx.restore();
  }

  function drawCitationSlip(r, lift) {
    ctx.save();
    var cx = r.x + r.w / 2;
    var cy = r.y + r.h / 2 - lift * 6;
    ctx.translate(cx, cy);
    ctx.rotate(r.rot * (1 - lift * 0.45));
    var hw = r.w / 2, hh = r.h / 2;

    // Soft layered drop shadow (expands as slip lifts)
    ctx.save();
    ctx.shadowColor = "rgba(22, 10, 8, " + (0.22 + lift * 0.16) + ")";
    ctx.shadowBlur = 10 + lift * 14;
    ctx.shadowOffsetX = 2 + lift * 2;
    ctx.shadowOffsetY = 4 + lift * 8;
    ctx.fillStyle = "#fdfbf5";
    ctx.fillRect(-hw, -hh, r.w, r.h);
    ctx.restore();

    // Crisp cotton index slip border
    ctx.strokeStyle = lift > 0.1 ? "rgba(179, 38, 46, 0.55)" : "rgba(110, 92, 72, 0.28)";
    ctx.lineWidth = lift > 0.1 ? 1.2 : 0.9;
    ctx.strokeRect(-hw, -hh, r.w, r.h);

    // Classic library index-card crimson top rule + faint pale-blue body rules
    ctx.strokeStyle = "rgba(179, 38, 46, 0.52)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-hw + 8, -hh + (isMobile ? 20 : 25));
    ctx.lineTo(hw - 8, -hh + (isMobile ? 20 : 25));
    ctx.stroke();

    ctx.strokeStyle = "rgba(62, 92, 134, 0.16)";
    ctx.lineWidth = 0.7;
    var ruleStart = -hh + (isMobile ? 33 : 42);
    for (var ry = ruleStart; ry < hh - 8; ry += (isMobile ? 12 : 16)) {
      ctx.beginPath();
      ctx.moveTo(-hw + 8, ry);
      ctx.lineTo(hw - 8, ry);
      ctx.stroke();
    }

    // Classification code
    ctx.fillStyle = "#a3242c";
    ctx.font = (isMobile ? "600 8px" : "600 9.5px") + " 'Noto Sans Mono CJK SC', ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("MS-0" + ((r.index || 0) + 1), -hw + 10, -hh + (isMobile ? 15 : 18));

    // Slip headword / title
    ctx.fillStyle = "#221a16";
    ctx.font = (isMobile ? "600 10.5px" : "600 12px") + " 'Noto Serif CJK SC', Georgia, serif";
    var maxChars = isMobile ? 8 : 11;
    ctx.fillText(truncateText(r.title, maxChars), -hw + 10, -hh + (isMobile ? 36 : 46));

    // Sub meta
    ctx.fillStyle = "rgba(74, 58, 46, 0.72)";
    ctx.font = (isMobile ? "400 8.5px" : "400 10px") + " 'Noto Serif CJK SC', Georgia, serif";
    ctx.fillText(truncateText(r.meta, isMobile ? 10 : 14), -hw + 10, -hh + (isMobile ? 54 : 68));

    // Brass or steel push-pin at top center
    drawPin(ctx, 0, -hh + 8, r.metal || "brass");
    ctx.restore();
  }

  function drawRefSlips(r, lift) {
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - lift * 3);
    ctx.rotate(r.rot);
    var hw = r.w / 2, hh = r.h / 2;

    // Back stacked card
    ctx.fillStyle = "#e8dfc9";
    ctx.fillRect(-hw + 4, -hh + 5, r.w, r.h);

    // Front card
    ctx.fillStyle = "#faf6ea";
    ctx.fillRect(-hw, -hh, r.w, r.h);
    ctx.strokeStyle = lift > 0.1 ? "rgba(179, 38, 46, 0.55)" : "rgba(110, 92, 72, 0.34)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-hw, -hh, r.w, r.h);

    ctx.fillStyle = "#253d64";
    ctx.font = (isMobile ? "600 10px" : "600 11px") + " 'Noto Serif CJK SC', Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("参引书目", -hw + 10, -hh + 22);

    ctx.fillStyle = "rgba(37, 61, 100, 0.25)";
    ctx.fillRect(-hw + 10, -hh + 28, r.w - 20, 1);

    ctx.fillStyle = "rgba(58, 46, 36, 0.65)";
    var step = isMobile ? 9 : 14;
    for (var y = -hh + 40; y < hh - 10; y += step) {
      ctx.fillRect(-hw + 10, y, r.w - 24, 1.8);
    }

    drawPin(ctx, hw - 14, -hh + 10, "steel");
    ctx.restore();
  }

  function drawBrassPlate(r, lift) {
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - lift * 2);
    ctx.rotate(r.rot);
    var hw = r.w / 2, hh = r.h / 2;

    // Shadow
    ctx.fillStyle = "rgba(8, 2, 4, 0.45)";
    roundRectPath(ctx, -hw + 2, -hh + 4, r.w, r.h, 4);
    ctx.fill();

    // Brushed brass plate
    var g = ctx.createLinearGradient(-hw, -hh, hw, hh);
    g.addColorStop(0, "#d9ba74");
    g.addColorStop(0.42, "#b89347");
    g.addColorStop(0.75, "#9c7833");
    g.addColorStop(1, "#c8a45a");
    ctx.fillStyle = g;
    roundRectPath(ctx, -hw, -hh, r.w, r.h, 4);
    ctx.fill();

    // Engraved inner border
    ctx.strokeStyle = "rgba(48, 32, 12, 0.48)";
    ctx.lineWidth = 1;
    roundRectPath(ctx, -hw + 5, -hh + 5, r.w - 10, r.h - 10, 2);
    ctx.stroke();

    // Corner rivets
    var rv = [[-hw + 9, -hh + 9], [hw - 9, -hh + 9], [-hw + 9, hh - 9], [hw - 9, hh - 9]];
    ctx.fillStyle = "#5c4119";
    for (var i = 0; i < rv.length; i++) {
      ctx.beginPath();
      ctx.arc(rv[i][0], rv[i][1], 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#2b1c0a";
    ctx.font = (isMobile ? "700 11px" : "700 12.5px") + " 'Noto Serif CJK SC', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(truncateText(siteTitle, 6) + " · 版权铭牌", 0, -2);

    ctx.fillStyle = "rgba(43, 28, 10, 0.68)";
    ctx.font = "600 8px ui-monospace, monospace";
    ctx.fillText("COLOPHON · ABOUT", 0, 11);
    ctx.restore();
  }

  function drawErrataLedger(r, lift) {
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2 - lift * 3);
    ctx.rotate(r.rot);
    var hw = r.w / 2, hh = r.h / 2;

    ctx.fillStyle = "rgba(10, 3, 5, 0.40)";
    roundRectPath(ctx, -hw + 3, -hh + 5, r.w, r.h, 3);
    ctx.fill();

    ctx.fillStyle = "#faf5e8";
    ctx.fillRect(-hw, -hh, r.w, r.h);

    // Crimson vertical ledger margin line
    ctx.strokeStyle = "rgba(179, 38, 46, 0.56)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-hw + 22, -hh);
    ctx.lineTo(-hw + 22, hh);
    ctx.stroke();

    // Horizontal ruled ledger lines
    ctx.strokeStyle = "rgba(92, 74, 58, 0.2)";
    ctx.lineWidth = 0.7;
    for (var y = -hh + 16; y < hh - 6; y += 10) {
      ctx.beginPath();
      ctx.moveTo(-hw + 6, y);
      ctx.lineTo(hw - 6, y);
      ctx.stroke();
    }

    ctx.fillStyle = "#33221a";
    ctx.font = (isMobile ? "600 10.5px" : "600 11.5px") + " 'Noto Serif CJK SC', Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("勘误 · 留言册", -hw + 28, -hh + 24);

    ctx.fillStyle = "#9c222a";
    ctx.font = "600 8px ui-monospace, monospace";
    ctx.fillText("ERRATA & NOTES", -hw + 28, -hh + 38);
    ctx.restore();
  }

  function drawMagnifierBar(L) {
    if (isMobile) return; // keep mobile clean & uncluttered
    ctx.save();
    var pxOff = pointer.active ? (pointer.x - W / 2) * 0.012 : 0;
    var pyOff = pointer.active ? (pointer.y - H / 2) * 0.008 : 0;
    var bx = L.bookX + L.pageW * 0.26 + pxOff;
    var by = L.bookY + L.bookH * 0.57 + pyOff;
    var barW = Math.min(250, L.pageW * 0.64);
    var barH = 26;

    ctx.translate(bx, by);
    ctx.rotate(-0.08);

    // Shadow
    ctx.fillStyle = "rgba(38, 22, 12, 0.18)";
    roundRectPath(ctx, -barW / 2 + 2, -barH / 2 + 8, barW, barH, 10);
    ctx.fill();

    // Optical glass body
    var g = ctx.createLinearGradient(0, -barH / 2, 0, barH / 2);
    g.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    g.addColorStop(0.28, "rgba(244, 240, 228, 0.18)");
    g.addColorStop(0.75, "rgba(218, 206, 182, 0.16)");
    g.addColorStop(1, "rgba(255, 255, 255, 0.44)");
    ctx.fillStyle = g;
    roundRectPath(ctx, -barW / 2, -barH / 2, barW, barH, 6);
    ctx.fill();

    // Glass rim + red reading guideline
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = "rgba(179, 38, 46, 0.36)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-barW / 2 + 16, 0);
    ctx.lineTo(barW / 2 - 16, 0);
    ctx.stroke();

    // Machined brass end-caps
    var brassG = ctx.createLinearGradient(0, -barH / 2, 0, barH / 2);
    brassG.addColorStop(0, "#e5ca87");
    brassG.addColorStop(0.5, "#b38c3e");
    brassG.addColorStop(1, "#6b4f1d");
    ctx.fillStyle = brassG;
    roundRectPath(ctx, -barW / 2 - 4, -barH / 2 - 1, 16, barH + 2, 4);
    ctx.fill();
    roundRectPath(ctx, barW / 2 - 12, -barH / 2 - 1, 16, barH + 2, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawReadingLampGlow() {
    ctx.save();
    var glow = ctx.createRadialGradient(
      W * 0.28, H * 0.14, 10,
      W * 0.42, H * 0.35, Math.max(W, H) * 0.86
    );
    glow.addColorStop(0, "rgba(255, 236, 192, 0.18)");
    glow.addColorStop(0.45, "rgba(255, 224, 168, 0.06)");
    glow.addColorStop(1, "rgba(12, 4, 6, 0.24)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function render() {
    var L = getLayout();
    drawBlotter();

    // Background desk objects behind book
    for (var i = 0; i < hitRegions.length; i++) {
      var r = hitRegions[i];
      var lift = hoverAnim[r.id] || 0;
      if (r.kind === "spines") drawEditionSpines(r, lift);
      else if (r.kind === "gloss") drawGlossSlip(r, lift);
      else if (r.kind === "refs") drawRefSlips(r, lift);
      else if (r.kind === "tab") drawThumbTab(r, lift);
    }

    drawOpenDictionary(L);

    // Center silk ribbon & foreground objects
    for (var j = 0; j < hitRegions.length; j++) {
      var r2 = hitRegions[j];
      var lift2 = hoverAnim[r2.id] || 0;
      if (r2.kind === "ribbon") drawSilkRibbon(r2, lift2);
      else if (r2.kind === "plate") drawBrassPlate(r2, lift2);
      else if (r2.kind === "ledger") drawErrataLedger(r2, lift2);
    }

    drawMagnifierBar(L);

    // Pinned citation slips rendered last so they stay crisp above the spread
    for (var k = 0; k < hitRegions.length; k++) {
      var r3 = hitRegions[k];
      if (r3.kind === "slip") drawCitationSlip(r3, hoverAnim[r3.id] || 0);
    }

    drawReadingLampGlow();
  }

  function tick() {
    var needsMore = false;
    for (var i = 0; i < hitRegions.length; i++) {
      var id = hitRegions[i].id;
      var target = hoveredId === id ? 1 : 0;
      var cur = hoverAnim[id] || 0;
      var next = lerp(cur, target, 0.2);
      if (Math.abs(next - target) > 0.008) {
        hoverAnim[id] = next;
        needsMore = true;
      } else {
        hoverAnim[id] = target;
      }
    }
    render();
    if (needsMore) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function scheduleTick() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function updatePill(hit) {
    if (!pill || !pillTitle || !pillMeta) return;
    if (hit) {
      pillTitle.textContent = hit.title;
      pillMeta.textContent = hit.meta;
      pill.classList.add("is-visible");
      pill.setAttribute("aria-hidden", "false");
    } else {
      pill.classList.remove("is-visible");
      pill.setAttribute("aria-hidden", "true");
    }
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
    var hit = findHit(pointer.x, pointer.y);
    var nextId = hit ? hit.id : null;
    if (nextId !== hoveredId) {
      hoveredId = nextId;
      canvas.style.cursor = hit ? "pointer" : "default";
      updatePill(hit);
    }
    scheduleTick();
  });

  canvas.addEventListener("pointerleave", function () {
    pointer.active = false;
    hoveredId = null;
    canvas.style.cursor = "default";
    updatePill(null);
    scheduleTick();
  });

  canvas.addEventListener("click", function (e) {
    var rect = canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;
    var hit = findHit(mx, my);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  // Expose hit regions for automated QA inspection
  window.LEXICON_DESK = {
    getHitRegions: function () { return hitRegions.slice(); },
    rerender: function () { resize(); }
  };

  window.addEventListener("resize", resize);
  resize();
})();
