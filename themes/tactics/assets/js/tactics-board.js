/* =========================================================================
   Tactics · 《棋盘与战术板》 — Procedural Canvas 2D PBR Material Engine
   Zero external CDN · High-DPI responsive desktop + portrait mobile (390×844)
   ========================================================================= */
(function () {
  "use strict";

  var canvas = document.getElementById("tactics-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var dataEl = document.getElementById("tactics-data");
  var DATA = { posts: [], title: "棋盘与战术板", subtitle: "落子无悔 · 复盘有迹", coachNote: "", clockEnabled: true };
  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || "{}");
      if (parsed && typeof parsed === "object") {
        DATA = Object.assign(DATA, parsed);
      }
    } catch (e) { /* keep defaults */ }
  }

  var pill = document.getElementById("board-pill");
  var pillCode = pill ? pill.querySelector(".board-pill__code") : null;
  var pillTitle = pill ? pill.querySelector(".board-pill__title") : null;

  var W = window.innerWidth;
  var H = window.innerHeight;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var isMobile = W <= 768;

  // Deterministic pseudo-random for crisp wood grain & stone flecks
  function seeded(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // Offscreen procedural wood-grain tile builder
  function createWoodTile(baseHex, grainHex, hiHex, w, h, seed, vertical) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var g = c.getContext("2d");
    g.fillStyle = baseHex;
    g.fillRect(0, 0, w, h);

    var rng = seeded(seed);
    var count = vertical ? 54 : 68;
    for (var i = 0; i < count; i++) {
      g.beginPath();
      var alpha = 0.045 + rng() * 0.11;
      g.strokeStyle = i % 3 === 0 ? hiHex : grainHex;
      g.globalAlpha = alpha;
      g.lineWidth = 0.7 + rng() * 1.6;
      if (vertical) {
        var x = rng() * w;
        g.moveTo(x, 0);
        var cp1 = x + (rng() - 0.5) * 14;
        var cp2 = x + (rng() - 0.5) * 14;
        g.bezierCurveTo(cp1, h * 0.33, cp2, h * 0.66, x + (rng() - 0.5) * 6, h);
      } else {
        var y = rng() * h;
        g.moveTo(0, y);
        var cy1 = y + (rng() - 0.5) * 10;
        var cy2 = y + (rng() - 0.5) * 10;
        g.bezierCurveTo(w * 0.33, cy1, w * 0.66, cy2, w, y + (rng() - 0.5) * 5);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    // Fine pore noise
    for (var p = 0; p < 160; p++) {
      g.fillStyle = rng() > 0.5 ? grainHex : hiHex;
      g.globalAlpha = 0.03 + rng() * 0.05;
      g.fillRect(rng() * w, rng() * h, vertical ? 1 : 4 + rng() * 10, vertical ? 4 + rng() * 10 : 1);
    }
    g.globalAlpha = 1;
    return c;
  }

  var walnutTile = null;
  var mapleTile = null;
  var rosewoodTile = null;
  var deskTile = null;
  var walnutPat = null;
  var maplePat = null;
  var rosewoodPat = null;
  var deskPat = null;

  function ensurePatterns() {
    if (walnutTile) return;
    deskTile = createWoodTile("#2c1c12", "#170d07", "#4f3422", 256, 256, 101, false);
    walnutTile = createWoodTile("#52331f", "#2c190d", "#7a4e32", 256, 256, 202, false);
    mapleTile = createWoodTile("#ebd9bc", "#cfb48c", "#f9f1e2", 160, 160, 303, false);
    rosewoodTile = createWoodTile("#7b4628", "#4e2813", "#9b603c", 160, 160, 404, false);
    deskPat = ctx.createPattern(deskTile, "repeat");
    walnutPat = ctx.createPattern(walnutTile, "repeat");
    maplePat = ctx.createPattern(mapleTile, "repeat");
    rosewoodPat = ctx.createPattern(rosewoodTile, "repeat");
  }

  // Tactical square coordinates (col 0..7 = a..h, row 0..7 = 8..1)
  var POST_SLOTS = [
    { col: 4, row: 4, toCol: 5, toRow: 2, piece: "N", side: "light", code: "12. Nxf7!" },
    { col: 2, row: 4, toCol: 5, toRow: 1, piece: "B", side: "light", code: "9. Bc4" },
    { col: 3, row: 3, toCol: 3, toRow: 1, piece: "Q", side: "dark",  code: "15. Qd7" },
    { col: 1, row: 2, toCol: 2, toRow: 4, piece: "N", side: "dark",  code: "18... Nc6" },
    { col: 6, row: 5, toCol: 4, toRow: 5, piece: "R", side: "light", code: "24. Re3" },
    { col: 5, row: 2, toCol: 3, toRow: 2, piece: "go-dark", side: "dark", code: "黑 37 · 点三三" },
    { col: 2, row: 5, toCol: 4, toRow: 4, piece: "P", side: "light", code: "7. c4" },
    { col: 6, row: 1, toCol: 5, toRow: 2, piece: "go-light", side: "light", code: "白 42 · 飞压" },
    { col: 0, row: 5, toCol: 0, toRow: 3, piece: "R", side: "dark", code: "31... Ra5" },
    { col: 4, row: 6, toCol: 4, toRow: 4, piece: "K", side: "light", code: "44. Ke2" }
  ];

  // Ambient decorative stones/pieces that aren't post hotspots
  var DECOR_PIECES = [
    { col: 7, row: 0, piece: "R", side: "dark" },
    { col: 6, row: 0, piece: "K", side: "dark" },
    { col: 0, row: 1, piece: "P", side: "dark" },
    { col: 7, row: 2, piece: "go-dark", side: "dark" },
    { col: 1, row: 6, piece: "go-light", side: "light" },
    { col: 7, row: 6, piece: "P", side: "light" },
    { col: 5, row: 6, piece: "P", side: "light" },
    { col: 3, row: 7, piece: "R", side: "light" }
  ];

  var PHASE_TOKENS = [
    { label: "开局", color: "#2f5568", rim: "#8eb4c8", url: "/tags/" },
    { label: "中局", color: "#a94432", rim: "#e09a8c", url: "/tags/" },
    { label: "残局", color: "#3f6148", rim: "#94bc9e", url: "/categories/" },
    { label: "复盘", color: "#9c7737", rim: "#e2c37c", url: "/categories/" }
  ];

  var hitRegions = [];
  var hoveredRegion = null;
  var layout = {};

  function computeLayout() {
    isMobile = W <= 768;
    var pad = isMobile ? 12 : 26;

    if (isMobile) {
      // Portrait 390×844 layout: Clock top -> Board center -> Props bottom
      var clockH = 66;
      var boardSize = Math.min(W - pad * 2 - 12, H - clockH - 220);
      boardSize = Math.max(248, Math.floor(boardSize / 8) * 8);
      var bx = Math.round((W - boardSize) / 2);
      var frame = 14;
      var by = Math.round(clockH + 22 + frame);
      if (by + boardSize + frame + 150 > H) {
        by = Math.round(clockH + 14 + frame);
      }

      layout = {
        mobile: true,
        boardX: bx,
        boardY: by,
        boardSize: boardSize,
        cell: boardSize / 8,
        frame: frame,
        clock: { x: bx - frame, y: 12, w: boardSize + frame * 2, h: clockH - 8 },
        scoresheet: { x: bx - frame, y: by + boardSize + frame + 14, w: Math.round((boardSize + frame * 2) * 0.48), h: 86 },
        memo: { x: bx - frame + Math.round((boardSize + frame * 2) * 0.52), y: by + boardSize + frame + 14, w: Math.round((boardSize + frame * 2) * 0.48), h: 66 },
        guestbook: { x: bx - frame + Math.round((boardSize + frame * 2) * 0.52), y: by + boardSize + frame + 86, w: Math.round((boardSize + frame * 2) * 0.36), h: 48 },
        pennants: { x: bx - frame, y: by + boardSize + frame + 108, w: Math.round((boardSize + frame * 2) * 0.48), h: 38 },
        plaque: { x: Math.round(W / 2 - 78), y: by + boardSize + 1, w: 156, h: 13 },
        trayY: by + boardSize + frame + 162,
        trayX: bx - frame,
        trayW: boardSize + frame * 2
      };
    } else {
      // Desktop widescreen overhead coaching table
      var availH = H - pad * 2 - 20;
      var availW = W - pad * 2;
      var sideColW = Math.min(220, Math.max(150, Math.floor(availW * 0.19)));
      var maxBoard = Math.min(availH - 44, availW - sideColW * 2 - 84, 640);
      var boardSz = Math.max(360, Math.floor(maxBoard / 8) * 8);
      var fr = Math.max(22, Math.round(boardSz * 0.045));
      var boardX = Math.round((W - boardSz) / 2);
      var boardY = Math.round((H - boardSz) / 2);

      var leftX = Math.max(22, boardX - fr - sideColW - 26);
      var rightX = boardX + boardSz + fr + 26;
      var rightW = Math.min(sideColW, W - rightX - 22);

      layout = {
        mobile: false,
        boardX: boardX,
        boardY: boardY,
        boardSize: boardSz,
        cell: boardSz / 8,
        frame: fr,
        memo: { x: leftX, y: boardY - fr + 4, w: Math.min(sideColW, boardX - fr - leftX - 18), h: 112 },
        scoresheet: { x: leftX, y: boardY + Math.round(boardSz * 0.24), w: Math.min(sideColW, boardX - fr - leftX - 18), h: 196 },
        pennants: { x: leftX, y: boardY + boardSz - 74, w: Math.min(sideColW, boardX - fr - leftX - 18), h: 78 },
        clock: { x: rightX, y: boardY - fr + 6, w: Math.max(140, rightW), h: Math.min(220, Math.round(boardSz * 0.42)) },
        trayX: rightX,
        trayY: boardY + Math.round(boardSz * 0.44),
        trayW: Math.max(140, rightW),
        guestbook: { x: rightX, y: boardY + boardSz - 118, w: Math.max(136, rightW - 8), h: 112 },
        plaque: { x: Math.round(boardX + boardSz / 2 - 96), y: boardY + boardSz + Math.round(fr * 0.16), w: 192, h: Math.max(16, Math.round(fr * 0.68)) }
      };
    }
  }

  function roundRect(x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawDesk() {
    ensurePatterns();
    ctx.fillStyle = deskPat;
    ctx.fillRect(0, 0, W, H);

    // Warm overhead studio vignette & gentle diagonal window light
    var light = ctx.createRadialGradient(W * 0.34, H * 0.24, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    light.addColorStop(0, "rgba(255, 232, 194, 0.15)");
    light.addColorStop(0.55, "rgba(255, 224, 178, 0.02)");
    light.addColorStop(1, "rgba(10, 5, 2, 0.52)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
  }

  function drawBoard() {
    var bx = layout.boardX;
    var by = layout.boardY;
    var bs = layout.boardSize;
    var fr = layout.frame;
    var cell = layout.cell;

    // Grounded drop shadow of walnut board
    ctx.save();
    ctx.shadowColor = "rgba(8, 4, 2, 0.65)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 12;
    ctx.shadowOffsetY = 18;
    roundRect(bx - fr, by - fr, bs + fr * 2, bs + fr * 2, 5);
    ctx.fillStyle = "#2b190f";
    ctx.fill();
    ctx.restore();

    // Walnut outer frame
    roundRect(bx - fr, by - fr, bs + fr * 2, bs + fr * 2, 5);
    ctx.fillStyle = walnutPat;
    ctx.fill();

    // Bevel sheen & inner dark groove
    ctx.strokeStyle = "rgba(255, 226, 178, 0.22)";
    ctx.lineWidth = 1.5;
    roundRect(bx - fr + 1, by - fr + 1, bs + fr * 2 - 2, bs + fr * 2 - 2, 4);
    ctx.stroke();

    ctx.strokeStyle = "rgba(18, 10, 5, 0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 1, by - 1, bs + 2, bs + 2);

    // Subtle brass corner rivets
    var pinOff = Math.max(6, Math.round(fr * 0.36));
    var pins = [
      [bx - fr + pinOff, by - fr + pinOff],
      [bx + bs + fr - pinOff, by - fr + pinOff],
      [bx - fr + pinOff, by + bs + fr - pinOff],
      [bx + bs + fr - pinOff, by + bs + fr - pinOff]
    ];
    pins.forEach(function (pt) {
      var pg = ctx.createRadialGradient(pt[0] - 1, pt[1] - 1, 0.5, pt[0], pt[1], 3.2);
      pg.addColorStop(0, "#f2d692");
      pg.addColorStop(1, "#7b5820");
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], isMobile ? 2 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = pg;
      ctx.fill();
    });

    // Inlaid 8×8 maple & rosewood squares
    for (var r = 0; r < 8; r++) {
      for (var c = 0; c < 8; c++) {
        var sx = bx + c * cell;
        var sy = by + r * cell;
        var isLight = (r + c) % 2 === 0;
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, sy, cell, cell);
        ctx.clip();
        var ox = (c * 29 + r * 17) % 60;
        var oy = (r * 31 + c * 11) % 60;
        ctx.translate(sx - ox, sy - oy);
        ctx.fillStyle = isLight ? maplePat : rosewoodPat;
        ctx.fillRect(ox, oy, cell + 1, cell + 1);
        ctx.restore();
      }
    }

    // Subtle hairline inlay grid
    ctx.strokeStyle = "rgba(42, 24, 12, 0.22)";
    ctx.lineWidth = 0.7;
    for (var i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + i * cell, by);
      ctx.lineTo(bx + i * cell, by + bs);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, by + i * cell);
      ctx.lineTo(bx + bs, by + i * cell);
      ctx.stroke();
    }

    // Fine algebraic coordinates (a–h, 1–8)
    var files = ["a", "b", "c", "d", "e", "f", "g", "h"];
    ctx.font = (isMobile ? "500 8.5px " : "600 10.5px ") + "SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillStyle = "rgba(236, 214, 174, 0.72)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var fi = 0; fi < 8; fi++) {
      ctx.fillText(files[fi], bx + fi * cell + cell / 2, by - fr * 0.45);
      if (!isMobile) {
        ctx.fillText(String(8 - fi), bx - fr * 0.48, by + fi * cell + cell / 2);
      } else {
        ctx.fillText(String(8 - fi), bx - fr * 0.48, by + fi * cell + cell / 2);
      }
    }

    // Subtle diagonal brass-inlaid border inside the frame
    ctx.strokeStyle = "rgba(218, 178, 98, 0.38)";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 3, by - 3, bs + 6, bs + 6);
  }

  function drawChalkArrow(c1, r1, c2, r2, highlighted, color) {
    var cell = layout.cell;
    var x1 = layout.boardX + (c1 + 0.5) * cell;
    var y1 = layout.boardY + (r1 + 0.5) * cell;
    var x2 = layout.boardX + (c2 + 0.5) * cell;
    var y2 = layout.boardY + (r2 + 0.5) * cell;

    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    var curve = (highlighted ? 16 : 12) * ((c1 + r1) % 2 === 0 ? 1 : -1);
    var mx = (x1 + x2) / 2 + nx * curve;
    var my = (y1 + y2) / 2 + ny * curve;

    // Shorten tip slightly so arrowhead lands cleanly inside target square
    var ang = Math.atan2(y2 - my, x2 - mx);
    var ex = x2 - Math.cos(ang) * (cell * 0.24);
    var ey = y2 - Math.sin(ang) * (cell * 0.24);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.strokeStyle = highlighted ? (color || "rgba(255, 232, 166, 0.96)") : "rgba(250, 240, 214, 0.44)";
    ctx.lineWidth = highlighted ? 3.2 : 1.9;
    ctx.setLineDash(highlighted ? [7, 4] : [5, 5]);
    ctx.lineCap = "round";
    if (highlighted) {
      ctx.shadowColor = "rgba(240, 198, 102, 0.72)";
      ctx.shadowBlur = 10;
    }
    ctx.stroke();

    // Arrowhead
    ctx.setLineDash([]);
    var head = highlighted ? 10 : 7.5;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(ang) * 4, ey + Math.sin(ang) * 4);
    ctx.lineTo(ex - head * Math.cos(ang - 0.52), ey - head * Math.sin(ang - 0.52));
    ctx.lineTo(ex - head * Math.cos(ang + 0.52), ey - head * Math.sin(ang + 0.52));
    ctx.closePath();
    ctx.fillStyle = highlighted ? (color || "rgba(255, 232, 166, 0.98)") : "rgba(250, 240, 214, 0.52)";
    ctx.fill();
    ctx.restore();

    // Target square chalk ring on hover
    if (highlighted) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 224, 148, 0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(x2, y2, cell * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPieceGlyph(type, x, y, r, isLight) {
    var fg = isLight ? "#3a2515" : "#e8d8ba";
    ctx.save();
    ctx.fillStyle = fg;
    ctx.strokeStyle = fg;
    ctx.lineWidth = Math.max(1.2, r * 0.085);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    var s = r * 0.46;

    if (type === "K") {
      // Top-down turned cross crown
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.95); ctx.lineTo(x, y + s * 0.95);
      ctx.moveTo(x - s * 0.72, y); ctx.lineTo(x + s * 0.72, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
    } else if (type === "Q") {
      for (var i = 0; i < 8; i++) {
        var a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * s * 0.76, y + Math.sin(a) * s * 0.76, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, s * 0.46, 0, Math.PI * 2);
      ctx.stroke();
    } else if (type === "R") {
      var o = s * 0.52;
      ctx.strokeRect(x - o, y - o, o * 2, o * 2);
      ctx.beginPath();
      ctx.moveTo(x - o, y - o); ctx.lineTo(x + o, y + o);
      ctx.moveTo(x + o, y - o); ctx.lineTo(x - o, y + o);
      ctx.stroke();
    } else if (type === "B") {
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.56, s * 0.74, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - s * 0.4, y + s * 0.4);
      ctx.lineTo(x + s * 0.42, y - s * 0.42);
      ctx.stroke();
    } else if (type === "N") {
      ctx.beginPath();
      ctx.moveTo(x - s * 0.55, y + s * 0.6);
      ctx.lineTo(x - s * 0.35, y - s * 0.55);
      ctx.lineTo(x + s * 0.45, y - s * 0.3);
      ctx.lineTo(x + s * 0.6, y + s * 0.15);
      ctx.lineTo(x + s * 0.1, y + s * 0.2);
      ctx.lineTo(x + s * 0.4, y + s * 0.6);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Pawn finial
      ctx.beginPath();
      ctx.arc(x, y, s * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPiece(col, row, pieceType, side, isInteractive, isHover) {
    var cell = layout.cell;
    var cx = layout.boardX + (col + 0.5) * cell;
    var cy = layout.boardY + (row + 0.5) * cell;
    var isGo = pieceType.indexOf("go-") === 0;
    var r = cell * (isGo ? 0.35 : 0.37);
    if (isHover) {
      cy -= 2;
      r *= 1.06;
    }

    // Directional shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + (isHover ? 8 : 6), cy + (isHover ? 11 : 8.5), r * 1.01, 0, Math.PI * 2);
    ctx.fillStyle = isHover ? "rgba(12, 6, 2, 0.44)" : "rgba(12, 6, 2, 0.38)";
    ctx.shadowColor = "rgba(12, 6, 2, 0.38)";
    ctx.shadowBlur = isHover ? 12 : 7;
    ctx.fill();
    ctx.restore();

    if (isGo) {
      var darkStone = pieceType === "go-dark";
      var gg = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.32, r * 0.08, cx, cy, r);
      if (darkStone) {
        gg.addColorStop(0, "#4e5359");
        gg.addColorStop(0.35, "#25292d");
        gg.addColorStop(1, "#0f1113");
      } else {
        gg.addColorStop(0, "#fffdf8");
        gg.addColorStop(0.65, "#ece6d8");
        gg.addColorStop(1, "#b8ae99");
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = gg;
      ctx.fill();
      if (isInteractive) {
        ctx.strokeStyle = isHover ? "#e5be6d" : (darkStone ? "rgba(229,190,109,0.52)" : "rgba(156,119,55,0.48)");
        ctx.lineWidth = isHover ? 2.2 : 1.3;
        ctx.stroke();
      }
      return;
    }

    // Turned boxwood (light) or ebony (dark) wooden chess disc
    var isLight = side === "light";
    var bg = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.3, r * 0.1, cx, cy, r);
    if (isLight) {
      bg.addColorStop(0, "#fbf0d7");
      bg.addColorStop(0.65, "#e0c28f");
      bg.addColorStop(1, "#a68049");
    } else {
      bg.addColorStop(0, "#5c4a3d");
      bg.addColorStop(0.55, "#2b211a");
      bg.addColorStop(1, "#120d09");
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    // Concentric lathe turning rings
    ctx.strokeStyle = isLight ? "rgba(92, 58, 24, 0.28)" : "rgba(232, 206, 158, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    if (isInteractive) {
      ctx.strokeStyle = isHover ? "#f0cf80" : "rgba(229, 190, 109, 0.56)";
      ctx.lineWidth = isHover ? 2.4 : 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawPieceGlyph(pieceType, cx, cy, r, isLight);
  }

  function drawAnalogClock() {
    var ck = layout.clock;
    var now = new Date();
    var sec = DATA.clockEnabled !== false ? now.getSeconds() + now.getMilliseconds() / 1000 : 12;
    var min = DATA.clockEnabled !== false ? now.getMinutes() + sec / 60 : 42;

    ctx.save();
    ctx.shadowColor = "rgba(8, 4, 2, 0.55)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 9;
    roundRect(ck.x, ck.y, ck.w, ck.h, 6);
    ctx.fillStyle = "#3a2315";
    ctx.fill();
    ctx.restore();

    roundRect(ck.x, ck.y, ck.w, ck.h, 6);
    ctx.fillStyle = walnutPat;
    ctx.fill();
    ctx.strokeStyle = "rgba(218, 178, 98, 0.52)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Twin brass rocker plungers along top edge
    var plW = Math.min(30, ck.w * 0.2);
    [ck.x + ck.w * 0.28 - plW / 2, ck.x + ck.w * 0.72 - plW / 2].forEach(function (px, idx) {
      var pg = ctx.createLinearGradient(px, ck.y - 6, px, ck.y + 2);
      pg.addColorStop(0, "#e9cc84");
      pg.addColorStop(1, "#7b581e");
      roundRect(px, ck.y - (idx === 0 ? 6 : 3), plW, idx === 0 ? 6 : 4, 2);
      ctx.fillStyle = pg;
      ctx.fill();
    });

    // Twin cream analog clock dials
    var dialR = layout.mobile
      ? Math.min(ck.h * 0.36, ck.w * 0.14)
      : Math.min(ck.w * 0.22, ck.h * 0.28);
    var cy = layout.mobile ? ck.y + ck.h * 0.52 : ck.y + ck.h * 0.52;
    var centers = [
      { x: ck.x + ck.w * 0.3, y: cy, offset: 0 },
      { x: ck.x + ck.w * 0.7, y: cy, offset: -18 }
    ];

    centers.forEach(function (d, idx) {
      // Brass bezel
      ctx.beginPath();
      ctx.arc(d.x, d.y, dialR + 3, 0, Math.PI * 2);
      ctx.fillStyle = "#b58b40";
      ctx.fill();

      // Ivory face
      var fg = ctx.createRadialGradient(d.x - dialR * 0.2, d.y - dialR * 0.2, 2, d.x, d.y, dialR);
      fg.addColorStop(0, "#fdf9ef");
      fg.addColorStop(1, "#dfd2b7");
      ctx.beginPath();
      ctx.arc(d.x, d.y, dialR, 0, Math.PI * 2);
      ctx.fillStyle = fg;
      ctx.fill();

      // Tick marks
      ctx.strokeStyle = "#3a2719";
      for (var t = 0; t < 12; t++) {
        var ta = (t * Math.PI) / 6;
        ctx.lineWidth = t % 3 === 0 ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(d.x + Math.cos(ta) * (dialR * 0.76), d.y + Math.sin(ta) * (dialR * 0.76));
        ctx.lineTo(d.x + Math.cos(ta) * (dialR * 0.90), d.y + Math.sin(ta) * (dialR * 0.90));
        ctx.stroke();
      }

      // Red flag near 12
      ctx.fillStyle = "#a94432";
      ctx.fillRect(d.x - dialR * 0.08, d.y - dialR * 0.72, 3, dialR * 0.28);

      // Hands
      var mAng = ((min + d.offset) / 60) * Math.PI * 2 - Math.PI / 2;
      var sAng = (sec / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = "#241912";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + Math.cos(mAng) * (dialR * 0.62), d.y + Math.sin(mAng) * (dialR * 0.62));
      ctx.stroke();

      if (idx === 0) {
        ctx.strokeStyle = "#a94432";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + Math.cos(sAng) * (dialR * 0.76), d.y + Math.sin(sAng) * (dialR * 0.76));
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(d.x, d.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#9c7737";
      ctx.fill();
    });

    if (!layout.mobile) {
      ctx.font = "500 9.5px SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = "rgba(232, 206, 158, 0.75)";
      ctx.textAlign = "center";
      ctx.fillText("CHRONO · 05+03", ck.x + ck.w / 2, ck.y + ck.h - 14);
    }
  }

  function drawScoresheet() {
    var sc = layout.scoresheet;
    var isHover = hoveredRegion && hoveredRegion.id === "archives";

    ctx.save();
    ctx.translate(sc.x + sc.w / 2, sc.y + sc.h / 2);
    ctx.rotate(layout.mobile ? -0.015 : -0.032);
    ctx.shadowColor = "rgba(8, 4, 2, 0.45)";
    ctx.shadowBlur = isHover ? 20 : 14;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 7;
    roundRect(-sc.w / 2, -sc.h / 2, sc.w, sc.h, 3);
    ctx.fillStyle = isHover ? "#fffbf2" : "#f6efe0";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(sc.x + sc.w / 2, sc.y + sc.h / 2);
    ctx.rotate(layout.mobile ? -0.015 : -0.032);
    // Leather binder strip at top
    ctx.fillStyle = "#3f2617";
    ctx.fillRect(-sc.w / 2, -sc.h / 2, sc.w, layout.mobile ? 12 : 16);
    // Brass clip
    ctx.fillStyle = "#c59b4d";
    roundRect(-18, -sc.h / 2 - 4, 36, 9, 2);
    ctx.fill();

    // Ruled ledger lines
    ctx.strokeStyle = "rgba(124, 92, 62, 0.24)";
    ctx.lineWidth = 0.8;
    var lineStart = -sc.h / 2 + (layout.mobile ? 26 : 34);
    var lineStep = layout.mobile ? 13 : 16;
    for (var ly = lineStart; ly < sc.h / 2 - 10; ly += lineStep) {
      ctx.beginPath();
      ctx.moveTo(-sc.w / 2 + 12, ly);
      ctx.lineTo(sc.w / 2 - 12, ly);
      ctx.stroke();
    }
    // Center column rule
    ctx.beginPath();
    ctx.moveTo(0, lineStart - 6);
    ctx.lineTo(0, sc.h / 2 - 10);
    ctx.stroke();

    // Crisp micro notation header
    ctx.fillStyle = "#4d301e";
    ctx.font = (layout.mobile ? "600 9.5px " : "600 11px ") + "Noto Serif SC, Songti SC, serif";
    ctx.textAlign = "left";
    ctx.fillText("年表记谱", -sc.w / 2 + 12, lineStart - 9);
    ctx.font = "500 8.5px SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = "#8a6b4e";
    var sampleMoves = ["1. e4 c5", "2. Nf3 d6", "3. d4 cxd4", "4. Nxd4 Nf6", "5. Nc3 a6"];
    for (var m = 0; m < sampleMoves.length; m++) {
      var my = lineStart + m * lineStep + 9;
      if (my > sc.h / 2 - 10) break;
      ctx.fillText(sampleMoves[m], -sc.w / 2 + 12, my);
    }
    ctx.restore();

    hitRegions.push({
      id: "archives",
      type: "rect",
      x: sc.x, y: sc.y, w: sc.w, h: sc.h,
      url: "/archives/",
      code: "ARCHIVES",
      title: "年表记谱 · 归档"
    });
  }

  function drawMemoSlip() {
    var m = layout.memo;
    var isHover = hoveredRegion && hoveredRegion.id === "memos";

    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    ctx.rotate(layout.mobile ? 0.02 : 0.028);
    ctx.shadowColor = "rgba(8, 4, 2, 0.42)";
    ctx.shadowBlur = isHover ? 18 : 12;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    roundRect(-m.w / 2, -m.h / 2, m.w, m.h, 2);
    ctx.fillStyle = isHover ? "#fffdf7" : "#f4f0e4";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(m.x + m.w / 2, m.y + m.h / 2);
    ctx.rotate(layout.mobile ? 0.02 : 0.028);
    // Dry-erase accent edge
    ctx.fillStyle = "#2f5568";
    ctx.fillRect(-m.w / 2, -m.h / 2, m.w, 4);
    // Tiny brass bulldog clip
    ctx.fillStyle = "#b99148";
    roundRect(-12, -m.h / 2 - 5, 24, 9, 2);
    ctx.fill();

    ctx.fillStyle = "#2d231b";
    ctx.font = (layout.mobile ? "600 9.5px " : "600 11px ") + "Noto Serif SC, Songti SC, serif";
    ctx.textAlign = "left";
    ctx.fillText("场边随记", -m.w / 2 + 11, -m.h / 2 + 22);

    ctx.fillStyle = "#5c4a3a";
    ctx.font = (layout.mobile ? "400 8.5px " : "400 10.5px ") + "Noto Sans SC, PingFang SC, sans-serif";
    var note = DATA.coachNote || "先算清对方的应对，再落子。";
    if (note.length > 18) note = note.slice(0, 17) + "…";
    ctx.fillText(note, -m.w / 2 + 11, -m.h / 2 + (layout.mobile ? 40 : 46));
    if (!layout.mobile) {
      ctx.strokeStyle = "rgba(169, 68, 50, 0.4)";
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(-m.w / 2 + 11, m.h / 2 - 22);
      ctx.lineTo(m.w / 2 - 14, m.h / 2 - 22);
      ctx.stroke();
    }
    ctx.restore();

    hitRegions.push({
      id: "memos",
      type: "rect",
      x: m.x, y: m.y, w: m.w, h: m.h,
      url: "/memos/",
      code: "MEMOS",
      title: "场边白板短签 · 随记"
    });
  }

  function drawPhaseTokens() {
    var tx = layout.trayX;
    var ty = layout.trayY;
    var tw = layout.trayW;
    var count = PHASE_TOKENS.length;
    var gap = layout.mobile ? (tw - 32) / count : tw / 2;

    if (!layout.mobile) {
      // Small carved walnut token tray bar
      ctx.save();
      roundRect(tx, ty - 14, tw, 118, 5);
      ctx.fillStyle = "rgba(24, 14, 8, 0.48)";
      ctx.fill();
      ctx.strokeStyle = "rgba(218, 178, 98, 0.25)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    PHASE_TOKENS.forEach(function (tk, i) {
      var cx, cy, r;
      if (layout.mobile) {
        cx = tx + 24 + i * gap + gap * 0.25;
        cy = ty;
        r = 14;
      } else {
        cx = tx + (i % 2 === 0 ? tw * 0.29 : tw * 0.71);
        cy = ty + (i < 2 ? 20 : 72);
        r = 18;
      }
      var id = "phase-" + i;
      var isHover = hoveredRegion && hoveredRegion.id === id;
      var rr = isHover ? r + 2 : r;

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 7;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.fillStyle = tk.color;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.strokeStyle = isHover ? "#f7e2a6" : tk.rim;
      ctx.lineWidth = isHover ? 2 : 1.2;
      ctx.stroke();

      ctx.font = (layout.mobile ? "600 9px " : "600 10.5px ") + "Noto Serif SC, Songti SC, serif";
      ctx.fillStyle = "#f9f1e2";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tk.label, cx, cy);

      hitRegions.push({
        id: id,
        type: "circle",
        cx: cx, cy: cy, r: Math.max(22, rr + 6),
        url: tk.url,
        code: i < 2 ? "TAGS" : "CATEGORY",
        title: tk.label + (i < 2 ? " · 阶段标签" : " · 研习分类")
      });
    });
  }

  function drawPennants() {
    var p = layout.pennants;
    var isHover = hoveredRegion && hoveredRegion.id === "links";
    var cols = ["#a94432", "#2f5568", "#9c7737"];
    var pw = layout.mobile ? 44 : 48;
    var ph = layout.mobile ? 28 : 34;

    cols.forEach(function (col, i) {
      var px = p.x + i * (pw - 4);
      var py = p.y + (layout.mobile ? 4 : i * 16);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + pw, py + ph / 2);
      ctx.lineTo(px, py + ph);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      if (isHover) {
        ctx.strokeStyle = "#f4dca0";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    });

    hitRegions.push({
      id: "links",
      type: "rect",
      x: p.x, y: p.y, w: p.w, h: p.h,
      url: "/links/",
      code: "LINKS",
      title: "对弈友部 · 友链"
    });
  }

  function drawPlaque() {
    var pl = layout.plaque;
    var isHover = hoveredRegion && hoveredRegion.id === "about";

    ctx.save();
    var pg = ctx.createLinearGradient(pl.x, pl.y, pl.x + pl.w, pl.y + pl.h);
    pg.addColorStop(0, isHover ? "#efd28b" : "#d8b468");
    pg.addColorStop(0.5, isHover ? "#c99f48" : "#ab8438");
    pg.addColorStop(1, isHover ? "#efd28b" : "#d2aa5c");
    roundRect(pl.x, pl.y, pl.w, pl.h, 2);
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 36, 12, 0.7)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.fillStyle = "#2c1b0e";
    ctx.font = (layout.mobile ? "600 8px " : "700 9.5px ") + "Noto Serif SC, Songti SC, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(DATA.title || "棋盘与战术板", pl.x + pl.w / 2, pl.y + pl.h / 2 + 0.5);
    ctx.restore();

    hitRegions.push({
      id: "about",
      type: "rect",
      x: pl.x - 10, y: pl.y - 12, w: pl.w + 20, h: Math.max(44, pl.h + 24),
      url: "/about/",
      code: "ABOUT",
      title: "黄铜铭牌 · 关于"
    });
  }

  function drawGuestbook() {
    var gb = layout.guestbook;
    var isHover = hoveredRegion && hoveredRegion.id === "guestbook";

    ctx.save();
    ctx.translate(gb.x + gb.w / 2, gb.y + gb.h / 2);
    ctx.rotate(layout.mobile ? -0.02 : 0.04);
    ctx.shadowColor = "rgba(8, 4, 2, 0.44)";
    ctx.shadowBlur = isHover ? 18 : 12;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    roundRect(-gb.w / 2, -gb.h / 2, gb.w, gb.h, 3);
    ctx.fillStyle = isHover ? "#fffbf2" : "#f5ecda";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(gb.x + gb.w / 2, gb.y + gb.h / 2);
    ctx.rotate(layout.mobile ? -0.02 : 0.04);
    ctx.fillStyle = "#3a2617";
    ctx.font = (layout.mobile ? "600 9.5px " : "600 11px ") + "Noto Serif SC, Songti SC, serif";
    ctx.textAlign = "left";
    ctx.fillText("复盘签簿", -gb.w / 2 + 12, -gb.h / 2 + (layout.mobile ? 18 : 26));
    ctx.strokeStyle = "rgba(124, 92, 62, 0.28)";
    ctx.lineWidth = 0.8;
    for (var gy = -gb.h / 2 + (layout.mobile ? 30 : 44); gy < gb.h / 2 - 10; gy += (layout.mobile ? 10 : 18)) {
      ctx.beginPath();
      ctx.moveTo(-gb.w / 2 + 12, gy);
      ctx.lineTo(gb.w / 2 - 12, gy);
      ctx.stroke();
    }
    ctx.restore();

    hitRegions.push({
      id: "guestbook",
      type: "rect",
      x: gb.x, y: gb.y, w: gb.w, h: gb.h,
      url: "/guestbook/",
      code: "GUESTBOOK",
      title: "赛后签簿 · 留言板"
    });
  }

  function render() {
    hitRegions = [];
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawDesk();
    drawBoard();

    // Subtle decorative non-link pieces
    DECOR_PIECES.forEach(function (dp) {
      drawPiece(dp.col, dp.row, dp.piece, dp.side, false, false);
    });

    // Draw faint chalk dashed arrows first (highlighted one drawn on top later)
    var posts = Array.isArray(DATA.posts) ? DATA.posts : [];
    var activeSlots = POST_SLOTS.slice(0, Math.max(posts.length, 6));
    activeSlots.forEach(function (sl, i) {
      var id = "post-" + i;
      if (!hoveredRegion || hoveredRegion.id !== id) {
        drawChalkArrow(sl.col, sl.row, sl.toCol, sl.toRow, false);
      }
    });

    // Highlight hovered post's arrow path strongly
    activeSlots.forEach(function (sl, i) {
      var id = "post-" + i;
      if (hoveredRegion && hoveredRegion.id === id) {
        drawChalkArrow(sl.col, sl.row, sl.toCol, sl.toRow, true, "#f6d47d");
      }
    });

    // Draw post pieces & register ≥44px tap hit targets
    activeSlots.forEach(function (sl, i) {
      var post = posts[i];
      var id = "post-" + i;
      var isHover = hoveredRegion && hoveredRegion.id === id;
      drawPiece(sl.col, sl.row, sl.piece, sl.side, Boolean(post), isHover);
      if (post) {
        var cx = layout.boardX + (sl.col + 0.5) * layout.cell;
        var cy = layout.boardY + (sl.row + 0.5) * layout.cell;
        hitRegions.push({
          id: id,
          type: "circle",
          cx: cx,
          cy: cy,
          r: Math.max(22, layout.cell * 0.48),
          url: post.link || (document.documentElement.dataset.postList || "/post/"),
          code: sl.code,
          title: post.title || "未命名棋谱"
        });
      }
    });

    drawAnalogClock();
    drawMemoSlip();
    drawScoresheet();
    drawPhaseTokens();
    drawPennants();
    drawGuestbook();
    drawPlaque();
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    computeLayout();
    render();
  }

  function hitTest(px, py) {
    for (var i = hitRegions.length - 1; i >= 0; i--) {
      var rg = hitRegions[i];
      if (rg.type === "circle") {
        if (Math.hypot(px - rg.cx, py - rg.cy) <= rg.r) return rg;
      } else {
        if (px >= rg.x && px <= rg.x + rg.w && py >= rg.y && py <= rg.y + rg.h) return rg;
      }
    }
    return null;
  }

  function updatePill(rg, px, py) {
    if (!pill) return;
    if (!rg) {
      pill.classList.remove("is-visible");
      return;
    }
    if (pillCode) pillCode.textContent = rg.code || "";
    if (pillTitle) pillTitle.textContent = rg.title || "";
    var left = rg.type === "circle" ? rg.cx : rg.x + rg.w / 2;
    var top = rg.type === "circle" ? rg.cy - rg.r * 0.6 : rg.y;
    left = Math.max(120, Math.min(W - 120, left));
    top = Math.max(48, top);
    pill.style.left = left + "px";
    pill.style.top = top + "px";
    pill.classList.add("is-visible");
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    var px = e.clientX - rect.left;
    var py = e.clientY - rect.top;
    var hit = hitTest(px, py);
    var prevId = hoveredRegion ? hoveredRegion.id : null;
    var nextId = hit ? hit.id : null;
    if (prevId !== nextId) {
      hoveredRegion = hit;
      canvas.style.cursor = hit ? "pointer" : "default";
      updatePill(hit, px, py);
      render();
    }
  });

  canvas.addEventListener("pointerleave", function () {
    if (hoveredRegion) {
      hoveredRegion = null;
      canvas.style.cursor = "default";
      updatePill(null);
      render();
    }
  });

  canvas.addEventListener("click", function (e) {
    var bp = document.getElementById("blueprint-overlay");
    if (bp && bp.classList.contains("is-open")) return;
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
    if (hit && hit.url) {
      window.location.href = hit.url;
    }
  });

  window.addEventListener("resize", resize);
  resize();

  // Gentle 1s analog clock tick
  if (DATA.clockEnabled !== false) {
    setInterval(function () {
      if (!document.hidden) render();
    }, 1000);
  }
})();
