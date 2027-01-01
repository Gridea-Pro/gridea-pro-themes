(function () {
  "use strict";

  var canvas = document.getElementById("sandtray-canvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var dataEl = document.getElementById("sandtray-data");
  var pill = document.getElementById("tray-pill");
  var pillKicker = document.getElementById("tray-pill-kicker");
  var pillTitle = document.getElementById("tray-pill-title");
  var pillAction = document.getElementById("tray-pill-action");

  var payload = {
    roomName: "沙盘室",
    roomNo: "ROOM 04",
    quadrants: ["梦境", "关系", "观察", "独白"],
    posts: [],
    urls: {
      blog: (document.documentElement.dataset.postList || "/post/"),
      archives: "/archives/",
      memos: "/memos/",
      tags: "/tags/",
      categories: "/categories/",
      links: "/links/",
      about: "/about/",
      guestbook: "/guestbook/"
    }
  };

  if (dataEl) {
    try {
      var parsed = JSON.parse(dataEl.textContent || "{}");
      if (parsed.roomName) payload.roomName = parsed.roomName;
      if (parsed.roomNo) payload.roomNo = parsed.roomNo;
      if (Array.isArray(parsed.quadrants) && parsed.quadrants.length) payload.quadrants = parsed.quadrants;
      if (Array.isArray(parsed.posts)) payload.posts = parsed.posts;
      if (parsed.urls) {
        for (var k in parsed.urls) {
          if (Object.prototype.hasOwnProperty.call(parsed.urls, k) && parsed.urls[k]) {
            payload.urls[k] = parsed.urls[k];
          }
        }
      }
    } catch (e) {}
  }

  var rippleEnabled = canvas.getAttribute("data-ripple") !== "none" &&
    !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var W = 1200;
  var H = 800;
  var isPortrait = false;

  // Offscreen static backdrop cache (room + wood frame + raked sand heightfield)
  var bgCanvas = document.createElement("canvas");
  var bgCtx = bgCanvas.getContext("2d");

  var tray = { x: 0, y: 0, w: 0, h: 0, rail: 34, ix: 0, iy: 0, iw: 0, ih: 0 };
  var items = [];
  var hoveredId = null;
  var activeTouchId = null;
  var ripples = [];
  var rafId = null;

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function seeded(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function getPalette() {
    if (isDark()) {
      return {
        roomTop: "#1f1b17",
        roomBot: "#14110e",
        sunWash: "rgba(214, 178, 122, 0.05)",
        cedarA: "#5f4935",
        cedarB: "#483627",
        cedarC: "#31241a",
        cedarGrain: "rgba(22, 14, 8, 0.24)",
        cedarHi: "rgba(235, 206, 165, 0.14)",
        sandBase: [44, 38, 32],
        sandLight: [68, 59, 49],
        sandShadow: [23, 19, 16],
        sandSpeck: 10,
        divider: "rgba(182, 152, 108, 0.26)",
        quadText: "rgba(216, 198, 170, 0.34)",
        shadowRgb: "8, 6, 4",
        linen: "#322c25",
        linenEdge: "#51473b",
        linenLine: "rgba(220, 205, 182, 0.18)",
        linenText: "#cbbda6",
        brassA: "#b99658",
        brassB: "#94743e",
        brassC: "#6f552b",
        brassInk: "#1d160e",
        bambooA: "#9b8259",
        bambooB: "#6e5a3b",
        sageA: "#6e7a62",
        sageB: "#4e5845",
        stoneHi: "#8f897f",
        stoneMid: "#6a655d",
        stoneLow: "#423e39"
      };
    }
    return {
      roomTop: "#ebe3d5",
      roomBot: "#ddd3c2",
      sunWash: "rgba(255, 249, 234, 0.42)",
      cedarA: "#d3b086",
      cedarB: "#bc966a",
      cedarC: "#96724b",
      cedarGrain: "rgba(104, 72, 38, 0.13)",
      cedarHi: "rgba(255, 244, 224, 0.36)",
      sandBase: [236, 226, 208],
      sandLight: [249, 244, 233],
      sandShadow: [199, 184, 159],
      sandSpeck: 11,
      divider: "rgba(148, 121, 86, 0.32)",
      quadText: "rgba(116, 97, 74, 0.44)",
      shadowRgb: "74, 54, 34",
      linen: "#f7f2e8",
      linenEdge: "#d4c8b4",
      linenLine: "rgba(128, 110, 88, 0.22)",
      linenText: "#5d5245",
      brassA: "#d8b87b",
      brassB: "#c19d5c",
      brassC: "#9d7c42",
      brassInk: "#2e2418",
      bambooA: "#d4ba88",
      bambooB: "#a88d5d",
      sageA: "#95a184",
      sageB: "#6b775d",
      stoneHi: "#b4aea4",
      stoneMid: "#89837a",
      stoneLow: "#5d5952"
    };
  }

  function computeLayout() {
    W = window.innerWidth;
    H = window.innerHeight;
    isPortrait = W < 768;

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    bgCanvas.width = canvas.width;
    bgCanvas.height = canvas.height;

    if (isPortrait) {
      var railP = Math.max(16, Math.round(W * 0.048));
      var padX = Math.max(14, Math.round(W * 0.042));
      var padTop = Math.max(20, Math.round(H * 0.032));
      var padBot = Math.max(28, Math.round(H * 0.045));
      tray = {
        x: padX,
        y: padTop,
        w: W - padX * 2,
        h: H - padTop - padBot,
        rail: railP
      };
    } else {
      var railL = Math.max(26, Math.min(42, Math.round(Math.min(W, H) * 0.044)));
      var maxW = Math.min(W - 76, H * 1.56);
      var maxH = Math.min(H - 68, maxW / 1.48);
      var tw = Math.max(520, Math.round(maxW));
      var th = Math.max(360, Math.round(maxH));
      tray = {
        x: Math.round((W - tw) / 2),
        y: Math.round((H - th) / 2),
        w: tw,
        h: th,
        rail: railL
      };
    }
    tray.ix = tray.x + tray.rail;
    tray.iy = tray.y + tray.rail;
    tray.iw = tray.w - tray.rail * 2;
    tray.ih = tray.h - tray.rail * 2;

    buildItems();
    bakeBackground();
  }

  function buildItems() {
    items = [];
    var posts = payload.posts || [];
    var desktopSlots = [
      { kind: "house",      nx: 0.27, ny: 0.30, rot: -0.10, glaze: "cream" },
      { kind: "arch",       nx: 0.43, ny: 0.24, rot:  0.07, glaze: "clay" },
      { kind: "vessel",     nx: 0.61, ny: 0.28, rot:  0.18, glaze: "celadon" },
      { kind: "pebble-duo", nx: 0.74, ny: 0.35, rot: -0.20, glaze: "river" },
      { kind: "stone-oval", nx: 0.31, ny: 0.52, rot: -0.24, glaze: "river" },
      { kind: "lantern",    nx: 0.50, ny: 0.50, rot:  0.02, glaze: "charcoal" },
      { kind: "bridge",     nx: 0.68, ny: 0.55, rot: -0.14, glaze: "wood" },
      { kind: "bowl",       nx: 0.38, ny: 0.74, rot:  0.10, glaze: "clay" },
      { kind: "tower",      nx: 0.58, ny: 0.73, rot: -0.06, glaze: "cream" },
      { kind: "driftwood",  nx: 0.23, ny: 0.66, rot:  0.28, glaze: "wood" }
    ];

    var portraitSlots = [
      { kind: "house",      nx: 0.27, ny: 0.27, rot: -0.08, glaze: "cream" },
      { kind: "arch",       nx: 0.68, ny: 0.25, rot:  0.06, glaze: "clay" },
      { kind: "vessel",     nx: 0.26, ny: 0.42, rot:  0.14, glaze: "celadon" },
      { kind: "lantern",    nx: 0.52, ny: 0.48, rot:  0.02, glaze: "charcoal" },
      { kind: "stone-oval", nx: 0.75, ny: 0.43, rot: -0.18, glaze: "river" },
      { kind: "bridge",     nx: 0.30, ny: 0.60, rot: -0.12, glaze: "wood" },
      { kind: "tower",      nx: 0.71, ny: 0.62, rot: -0.04, glaze: "cream" },
      { kind: "bowl",       nx: 0.52, ny: 0.71, rot:  0.08, glaze: "clay" }
    ];

    var slots = isPortrait ? portraitSlots : desktopSlots;
    var count = Math.min(posts.length, slots.length);
    for (var i = 0; i < count; i++) {
      var p = posts[i];
      var s = slots[i];
      items.push({
        id: "post-" + i,
        type: "post",
        kind: s.kind,
        glaze: s.glaze,
        rot: s.rot,
        x: tray.ix + tray.iw * s.nx,
        y: tray.iy + tray.ih * s.ny,
        r: isPortrait ? 26 : 30,
        kicker: p.date || "器物记录",
        title: p.title || "未命名记录",
        href: p.url || payload.urls.blog
      });
    }

    // If zero posts exist, render 3 serene placeholder stones linking to blog
    if (count === 0) {
      var defaults = [
        { kind: "stone-oval", nx: 0.34, ny: 0.44, glaze: "river" },
        { kind: "lantern",    nx: 0.50, ny: 0.52, glaze: "charcoal" },
        { kind: "vessel",     nx: 0.66, ny: 0.46, glaze: "celadon" }
      ];
      for (var d = 0; d < defaults.length; d++) {
        items.push({
          id: "empty-" + d,
          type: "post",
          kind: defaults[d].kind,
          glaze: defaults[d].glaze,
          rot: 0,
          x: tray.ix + tray.iw * defaults[d].nx,
          y: tray.iy + tray.ih * defaults[d].ny,
          r: 28,
          kicker: "沙盘器物志",
          title: "进入全部文章",
          href: payload.urls.blog
        });
      }
    }

    // Stacked river stones cairn -> Archives
    items.push({
      id: "cairn",
      type: "cairn",
      x: tray.ix + tray.iw * (isPortrait ? 0.17 : 0.115),
      y: tray.iy + tray.ih * (isPortrait ? 0.125 : 0.19),
      r: isPortrait ? 28 : 34,
      kicker: "年轮叠石 · 归档",
      title: "按年份回看记录",
      href: payload.urls.archives
    });

    // Small linen whisper slips tucked by the upper rim -> Memos
    items.push({
      id: "memos",
      type: "memos",
      x: tray.ix + tray.iw * (isPortrait ? 0.51 : 0.16),
      y: tray.iy + tray.ih * (isPortrait ? 0.085 : 0.875),
      r: isPortrait ? 30 : 38,
      kicker: "檐下短笺 · 随记",
      title: "翻阅零散念头",
      href: payload.urls.memos
    });

    // Colored glass pebbles (青/琥/雾/陶) -> Tags
    items.push({
      id: "tags",
      type: "pebbles",
      x: tray.ix + tray.iw * (isPortrait ? 0.21 : 0.865),
      y: tray.iy + tray.ih * (isPortrait ? 0.86 : 0.78),
      r: isPortrait ? 32 : 42,
      kicker: "色玻璃珠 · 标签",
      title: "青 · 琥 · 雾 · 陶",
      href: payload.urls.tags
    });

    // Quadrant dividers hit zones -> Categories
    var q = payload.quadrants;
    var qPos = [
      { nx: 0.22, ny: 0.085, label: q[0] || "梦境" },
      { nx: 0.78, ny: 0.085, label: q[1] || "关系" },
      { nx: 0.22, ny: 0.935, label: q[2] || "观察" },
      { nx: 0.78, ny: 0.935, label: q[3] || "独白" }
    ];
    if (isPortrait) {
      qPos = [
        { nx: 0.20, ny: 0.76, label: q[0] || "梦境" },
        { nx: 0.80, ny: 0.76, label: q[1] || "关系" }
      ];
    }
    for (var qi = 0; qi < qPos.length; qi++) {
      items.push({
        id: "quad-" + qi,
        type: "quadrant",
        label: qPos[qi].label,
        x: tray.ix + tray.iw * qPos[qi].nx,
        y: tray.iy + tray.ih * qPos[qi].ny,
        r: 26,
        kicker: "四象沙区 · 分类",
        title: qPos[qi].label,
        href: payload.urls.categories
      });
    }

    // Neighboring wooden shelf tags -> Links
    items.push({
      id: "links",
      type: "shelf-tags",
      x: isPortrait ? tray.ix + tray.iw * 0.82 : tray.x + tray.w - tray.rail - 92,
      y: isPortrait ? tray.iy + tray.ih * 0.115 : tray.y + tray.rail * 0.52,
      r: isPortrait ? 28 : 44,
      kicker: "邻室木牌 · 友链",
      title: "拜访相熟的房间",
      href: payload.urls.links
    });

    // Engraved warm brass room plaque -> About (centered on bottom cedar rail)
    items.push({
      id: "about",
      type: "plaque",
      x: tray.x + tray.w / 2,
      y: tray.y + tray.h - tray.rail * 0.50,
      w: isPortrait ? 132 : 176,
      h: isPortrait ? 26 : 30,
      r: isPortrait ? 28 : 34,
      kicker: "房间铭牌 · 关于",
      title: payload.roomName + " · " + payload.roomNo,
      href: payload.urls.about
    });

    // Open soft-linen session reflection notebook -> Guestbook
    items.push({
      id: "guestbook",
      type: "notebook",
      x: isPortrait ? tray.ix + tray.iw * 0.77 : tray.ix + tray.iw * 0.875,
      y: isPortrait ? tray.iy + tray.ih * 0.86 : tray.iy + tray.ih * 0.20,
      r: isPortrait ? 32 : 42,
      kicker: "留痕本 · 留言板",
      title: "留下一句此刻感受",
      href: payload.urls.guestbook
    });
  }

  function bakeBackground() {
    var c = bgCtx;
    var P = getPalette();
    c.save();
    c.scale(DPR, DPR);

    // 1. Studio floor
    var roomGrad = c.createLinearGradient(0, 0, W, H);
    roomGrad.addColorStop(0, P.roomTop);
    roomGrad.addColorStop(1, P.roomBot);
    c.fillStyle = roomGrad;
    c.fillRect(0, 0, W, H);

    // Soft diagonal afternoon sunlight beam across studio floor
    c.save();
    c.translate(W * 0.22, -H * 0.15);
    c.rotate(0.42);
    var beam = c.createLinearGradient(0, 0, 0, H * 1.15);
    beam.addColorStop(0, "rgba(255,255,255,0)");
    beam.addColorStop(0.45, P.sunWash);
    beam.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = beam;
    c.fillRect(0, 0, W * 0.56, H * 1.5);
    c.restore();

    // 2. Outer tray drop shadow
    c.save();
    c.shadowColor = "rgba(" + P.shadowRgb + ", 0.28)";
    c.shadowBlur = isPortrait ? 24 : 44;
    c.shadowOffsetX = isPortrait ? 8 : 14;
    c.shadowOffsetY = isPortrait ? 12 : 20;
    c.fillStyle = P.cedarB;
    roundRect(c, tray.x, tray.y, tray.w, tray.h, 8);
    c.fill();
    c.restore();

    // 3. Pale-cedar mitered wooden frame rails
    drawCedarRail(c, tray.x, tray.y, tray.w, tray.rail, true, P);
    drawCedarRail(c, tray.x, tray.y + tray.h - tray.rail, tray.w, tray.rail, true, P);
    drawCedarRail(c, tray.x, tray.y, tray.rail, tray.h, false, P);
    drawCedarRail(c, tray.x + tray.w - tray.rail, tray.y, tray.rail, tray.h, false, P);

    // Subtle miter corner lines & wooden dowel pegs
    c.strokeStyle = "rgba(62, 42, 22, 0.26)";
    c.lineWidth = 1.2;
    var corners = [
      [tray.x, tray.y, tray.ix, tray.iy],
      [tray.x + tray.w, tray.y, tray.ix + tray.iw, tray.iy],
      [tray.x, tray.y + tray.h, tray.ix, tray.iy + tray.ih],
      [tray.x + tray.w, tray.y + tray.h, tray.ix + tray.iw, tray.iy + tray.ih]
    ];
    for (var ci = 0; ci < corners.length; ci++) {
      c.beginPath();
      c.moveTo(corners[ci][0], corners[ci][1]);
      c.lineTo(corners[ci][2], corners[ci][3]);
      c.stroke();
    }

    // Outer frame bevel highlight
    c.strokeStyle = P.cedarHi;
    c.lineWidth = 1.5;
    roundRect(c, tray.x + 1, tray.y + 1, tray.w - 2, tray.h - 2, 7);
    c.stroke();

    // 4. Procedural PBR-style raked quartz sand heightfield
    bakeRakedSand(c, P);

    // 5. Inner cedar recess shadow (ambient occlusion onto quartz sand)
    var topAO = c.createLinearGradient(0, tray.iy, 0, tray.iy + 26);
    topAO.addColorStop(0, "rgba(" + P.shadowRgb + ", 0.28)");
    topAO.addColorStop(1, "rgba(" + P.shadowRgb + ", 0)");
    c.fillStyle = topAO;
    c.fillRect(tray.ix, tray.iy, tray.iw, 26);

    var leftAO = c.createLinearGradient(tray.ix, 0, tray.ix + 24, 0);
    leftAO.addColorStop(0, "rgba(" + P.shadowRgb + ", 0.22)");
    leftAO.addColorStop(1, "rgba(" + P.shadowRgb + ", 0)");
    c.fillStyle = leftAO;
    c.fillRect(tray.ix, tray.iy, 24, tray.ih);

    var botRim = c.createLinearGradient(0, tray.iy + tray.ih - 12, 0, tray.iy + tray.ih);
    botRim.addColorStop(0, "rgba(255,255,255,0)");
    botRim.addColorStop(1, "rgba(255,248,232,0.16)");
    c.fillStyle = botRim;
    c.fillRect(tray.ix, tray.iy + tray.ih - 12, tray.iw, 12);

    // Subtle inner wall lip
    c.strokeStyle = "rgba(70, 50, 30, 0.34)";
    c.lineWidth = 1.5;
    c.strokeRect(tray.ix, tray.iy, tray.iw, tray.ih);

    // 6. Quiet quadrant bamboo cross-hair markers (very soft!)
    c.save();
    c.strokeStyle = P.divider;
    c.lineWidth = 1;
    c.setLineDash([4, 7]);
    c.beginPath();
    c.moveTo(tray.ix + tray.iw * 0.5, tray.iy + 18);
    c.lineTo(tray.ix + tray.iw * 0.5, tray.iy + tray.ih - 18);
    c.moveTo(tray.ix + 18, tray.iy + tray.ih * 0.5);
    c.lineTo(tray.ix + tray.iw - 18, tray.iy + tray.ih * 0.5);
    c.stroke();
    c.restore();

    // 7. Decorative dried sage sprig resting on top-left corner of cedar rail
    drawSageSprig(c, tray.x + tray.rail * 0.52, tray.y + tray.h * (isPortrait ? 0.34 : 0.42), P);

    // 8. Delicate bamboo sand rake resting peacefully at right rim
    drawBambooRake(c, P);

    c.restore();
  }

  function drawCedarRail(c, x, y, w, h, horizontal, P) {
    var grad = horizontal
      ? c.createLinearGradient(x, y, x, y + h)
      : c.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, P.cedarA);
    grad.addColorStop(0.52, P.cedarB);
    grad.addColorStop(1, P.cedarC);
    c.fillStyle = grad;
    c.fillRect(x, y, w, h);

    // Fine procedural wood grain lines
    c.save();
    c.strokeStyle = P.cedarGrain;
    c.lineWidth = 1;
    var lines = horizontal ? Math.floor(h / 3.4) : Math.floor(w / 3.4);
    for (var i = 0; i < lines; i++) {
      var seed = (x + y) * 0.01 + i * 1.7;
      c.beginPath();
      if (horizontal) {
        var ly = y + (i + 0.5) * (h / lines);
        c.moveTo(x, ly);
        for (var s = 0; s <= 10; s++) {
          var sx = x + (w * s) / 10;
          var wy = ly + Math.sin(seed + s * 0.7) * 1.4;
          c.lineTo(sx, wy);
        }
      } else {
        var lx = x + (i + 0.5) * (w / lines);
        c.moveTo(lx, y);
        for (var s2 = 0; s2 <= 10; s2++) {
          var sy = y + (h * s2) / 10;
          var wx = lx + Math.sin(seed + s2 * 0.7) * 1.4;
          c.lineTo(wx, sy);
        }
      }
      c.stroke();
    }
    c.restore();
  }

  function bakeRakedSand(c, P) {
    var iw = Math.max(1, Math.round(tray.iw));
    var ih = Math.max(1, Math.round(tray.ih));
    var scale = 0.5; // smooth organic sampling
    var sw = Math.max(2, Math.round(iw * scale));
    var sh = Math.max(2, Math.round(ih * scale));

    var tmp = document.createElement("canvas");
    tmp.width = sw;
    tmp.height = sh;
    var tc = tmp.getContext("2d");
    var img = tc.createImageData(sw, sh);
    var d = img.data;

    var cx1 = sw * 0.50;
    var cy1 = sh * 0.50;
    var cx2 = sw * 0.14;
    var cy2 = sh * 0.20;

    var bR = P.sandBase[0], bG = P.sandBase[1], bB = P.sandBase[2];
    var lR = P.sandLight[0], lG = P.sandLight[1], lB = P.sandLight[2];
    var sR = P.sandShadow[0], sG = P.sandShadow[1], sB = P.sandShadow[2];
    var speck = P.sandSpeck;

    function heightAt(x, y) {
      var dx1 = x - cx1;
      var dy1 = y - cy1;
      var r1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);

      var dx2 = x - cx2;
      var dy2 = y - cy2;
      var r2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);

      // Gentle sweeping horizontal quartz waves
      var wavePhase = y * 0.56 + Math.sin(x * 0.032) * 3.1 + Math.cos(x * 0.014 + y * 0.01) * 1.8;
      var hWave = Math.sin(wavePhase) * 0.72;

      // Soft concentric rake rings around central lantern
      var ringWeight1 = Math.exp(-(r1 * r1) / (sw * sh * 0.055));
      var hRing1 = Math.sin(r1 * 0.72) * 1.15 * ringWeight1;

      // Soft concentric rings around cairn
      var ringWeight2 = Math.exp(-(r2 * r2) / (sw * sh * 0.022));
      var hRing2 = Math.sin(r2 * 0.78) * 0.92 * ringWeight2;

      return hWave * (1 - ringWeight1 * 0.85) * (1 - ringWeight2 * 0.85) + hRing1 + hRing2;
    }

    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var hx = heightAt(x + 1, y) - heightAt(x - 1, y);
        var hy = heightAt(x, y + 1) - heightAt(x, y - 1);

        // Afternoon directional light from upper-left (-0.62, -0.60, 0.50)
        var slope = -(hx * 0.42 + hy * 0.58);
        slope = Math.max(-1, Math.min(1, slope));

        var n = (seeded(x * 13.7 + y * 57.3) - 0.5) * speck;
        var r, g, b;
        if (slope >= 0) {
          r = bR + (lR - bR) * slope + n;
          g = bG + (lG - bG) * slope + n;
          b = bB + (lB - bB) * slope + n;
        } else {
          var t = -slope;
          r = bR + (sR - bR) * t + n;
          g = bG + (sG - bG) * t + n;
          b = bB + (sB - bB) * t + n;
        }

        // Subtle warm afternoon vignette towards lower-right
        var vig = (x / sw) * 0.4 + (y / sh) * 0.6;
        r -= vig * 5;
        g -= vig * 6;
        b -= vig * 7;

        var idx = (y * sw + x) * 4;
        d[idx] = Math.max(0, Math.min(255, r));
        d[idx + 1] = Math.max(0, Math.min(255, g));
        d[idx + 2] = Math.max(0, Math.min(255, b));
        d[idx + 3] = 255;
      }
    }

    tc.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(tmp, tray.ix, tray.iy, iw, ih);
  }

  function drawSageSprig(c, x, y, P) {
    c.save();
    c.translate(x, y);
    c.rotate(0.18);
    c.strokeStyle = P.sageB;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, -34);
    c.quadraticCurveTo(4, 0, -2, 36);
    c.stroke();

    var leaves = [
      [-6, -24, -0.7, 9, 4], [7, -18, 0.7, 10, 4],
      [-7, -8, -0.65, 11, 4.5], [8, 0, 0.6, 10, 4.2],
      [-6, 10, -0.6, 9, 4], [6, 18, 0.55, 8, 3.6]
    ];
    for (var i = 0; i < leaves.length; i++) {
      var lf = leaves[i];
      c.save();
      c.translate(lf[0], lf[1]);
      c.rotate(lf[2]);
      c.fillStyle = i % 2 === 0 ? P.sageA : P.sageB;
      c.beginPath();
      c.ellipse(0, 0, lf[3], lf[4], 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawBambooRake(c, P) {
    var rx = tray.x + tray.w - tray.rail * 0.52;
    var ry = tray.y + tray.h * 0.54;
    var len = isPortrait ? 132 : 176;
    c.save();
    c.translate(rx, ry);
    c.rotate(isPortrait ? 0.02 : -0.05);

    // Shadow
    c.fillStyle = "rgba(" + P.shadowRgb + ", 0.24)";
    roundRect(c, 2, -len / 2 + 4, 5, len, 3);
    c.fill();

    // Handle
    var bg = c.createLinearGradient(-3, 0, 4, 0);
    bg.addColorStop(0, P.bambooA);
    bg.addColorStop(1, P.bambooB);
    c.fillStyle = bg;
    roundRect(c, -2.5, -len / 2, 5, len, 3);
    c.fill();

    // Bamboo nodes
    c.strokeStyle = "rgba(80, 62, 34, 0.35)";
    c.lineWidth = 1;
    for (var n = -1; n <= 1; n++) {
      var ny = n * (len * 0.26);
      c.beginPath();
      c.moveTo(-2.5, ny);
      c.lineTo(2.5, ny);
      c.stroke();
    }

    // Rake crossbar & delicate teeth
    var headY = -len / 2 + 8;
    c.fillStyle = P.bambooB;
    roundRect(c, -20, headY - 3, 40, 6, 2);
    c.fill();
    for (var t = -16; t <= 16; t += 6.4) {
      c.fillStyle = P.bambooA;
      c.fillRect(t - 1, headY - 12, 2, 10);
    }
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawShadow(c, x, y, rx, ry, hot, P) {
    c.save();
    c.translate(x + (hot ? 6 : 5), y + (hot ? 8 : 6));
    c.fillStyle = hot
      ? "rgba(138, 92, 46, 0.28)"
      : "rgba(" + P.shadowRgb + ", 0.24)";
    c.beginPath();
    c.ellipse(0, 0, rx * (hot ? 1.12 : 1.0), ry * (hot ? 1.10 : 1.0), 0.14, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawFigurine(item, hot, P) {
    var x = item.x, y = item.y;
    var s = (isPortrait ? 0.88 : 1.0) * (hot ? 1.07 : 1.0);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(item.rot || 0);
    ctx.scale(s, s);

    if (item.kind === "house") {
      drawShadow(ctx, 2, 4, 24, 18, hot, P);
      ctx.fillStyle = "#e6dcc9";
      roundRect(ctx, -18, -12, 36, 26, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(110, 92, 70, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      // Roof ridge
      ctx.fillStyle = "#b77a5a";
      roundRect(ctx, -20, -16, 40, 14, 3);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 240, 224, 0.3)";
      ctx.beginPath();
      ctx.moveTo(-18, -9);
      ctx.lineTo(18, -9);
      ctx.stroke();
    } else if (item.kind === "arch") {
      drawShadow(ctx, 2, 4, 24, 14, hot, P);
      ctx.fillStyle = "#c28666";
      roundRect(ctx, -22, -7, 44, 14, 7);
      ctx.fill();
      ctx.fillStyle = isDark() ? "#28231e" : "#e5d9c4";
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,244,230,0.34)";
      ctx.lineWidth = 1;
      roundRect(ctx, -21, -6, 42, 12, 6);
      ctx.stroke();
    } else if (item.kind === "vessel") {
      drawShadow(ctx, 2, 4, 20, 19, hot, P);
      var vg = ctx.createRadialGradient(-5, -6, 2, 0, 0, 19);
      vg.addColorStop(0, "#b9cbc0");
      vg.addColorStop(0.65, "#8da295");
      vg.addColorStop(1, "#62756a");
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      // Vessel mouth
      ctx.fillStyle = "#48564e";
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(240, 248, 244, 0.48)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.kind === "stone-oval") {
      drawShadow(ctx, 2, 4, 24, 17, hot, P);
      var sg = ctx.createRadialGradient(-6, -6, 2, 0, 0, 23);
      sg.addColorStop(0, P.stoneHi);
      sg.addColorStop(0.62, P.stoneMid);
      sg.addColorStop(1, P.stoneLow);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === "lantern") {
      drawShadow(ctx, 2, 4, 21, 20, hot, P);
      ctx.fillStyle = "#524e47";
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var ang = (Math.PI / 3) * i;
        var px = Math.cos(ang) * 18;
        var py = Math.sin(ang) * 18;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      // Warm inner candle glow
      var lg = ctx.createRadialGradient(0, 0, 1, 0, 0, 9);
      lg.addColorStop(0, hot ? "#ffe2a3" : "#ecc98a");
      lg.addColorStop(1, "rgba(218, 166, 86, 0.15)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === "bridge") {
      drawShadow(ctx, 2, 4, 26, 12, hot, P);
      ctx.fillStyle = P.cedarB;
      roundRect(ctx, -24, -9, 48, 18, 4);
      ctx.fill();
      ctx.strokeStyle = "rgba(82, 58, 32, 0.42)";
      ctx.lineWidth = 1;
      for (var bx = -16; bx <= 16; bx += 8) {
        ctx.beginPath();
        cMove(ctx, bx, -9, bx, 9);
        ctx.stroke();
      }
    } else if (item.kind === "bowl") {
      drawShadow(ctx, 2, 4, 20, 19, hot, P);
      var bg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 18);
      bg.addColorStop(0, "#d19372");
      bg.addColorStop(0.7, "#b47251");
      bg.addColorStop(1, "#854f36");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8c5439";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === "tower") {
      drawShadow(ctx, 2, 4, 18, 17, hot, P);
      ctx.fillStyle = "#d9d0c0";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ebe4d6";
      ctx.beginPath();
      ctx.arc(-1, -1, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b5ab9a";
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === "driftwood") {
      drawShadow(ctx, 2, 4, 28, 10, hot, P);
      ctx.fillStyle = "#9c876e";
      roundRect(ctx, -26, -6, 52, 11, 5);
      ctx.fill();
      ctx.fillStyle = P.sageA;
      ctx.beginPath();
      ctx.ellipse(-9, -4, 6, 3.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(10, 3, 4.5, 2.8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawShadow(ctx, 2, 3, 18, 14, hot, P);
      ctx.fillStyle = P.stoneMid;
      ctx.beginPath();
      ctx.ellipse(-6, -2, 10, 8, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.stoneHi;
      ctx.beginPath();
      ctx.ellipse(9, 4, 8, 6.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function cMove(c, x1, y1, x2, y2) {
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
  }

  function drawCairn(item, hot, P) {
    var x = item.x, y = item.y;
    var s = (isPortrait ? 0.85 : 1.0) * (hot ? 1.07 : 1.0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    drawShadow(ctx, 2, 5, 26, 20, hot, P);

    var stones = [
      { rx: 24, ry: 18, ox: 0, oy: 0, c1: P.stoneMid, c2: P.stoneLow },
      { rx: 17, ry: 13, ox: -2, oy: -4, c1: P.stoneHi, c2: P.stoneMid },
      { rx: 11, ry: 8.5, ox: 1, oy: -7, c1: "#b9b3a9", c2: P.stoneMid },
      { rx: 6, ry: 4.8, ox: -1, oy: -9, c1: "#cdc7bc", c2: P.stoneHi }
    ];
    for (var i = 0; i < stones.length; i++) {
      var st = stones[i];
      var g = ctx.createRadialGradient(st.ox - 3, st.oy - 3, 1, st.ox, st.oy, st.rx);
      g.addColorStop(0, st.c1);
      g.addColorStop(1, st.c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(st.ox, st.oy, st.rx, st.ry, -0.1 + i * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMemosSlips(item, hot, P) {
    var x = item.x, y = item.y;
    var s = (isPortrait ? 0.84 : 1.0) * (hot ? 1.06 : 1.0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Slip 1 (back)
    ctx.save();
    ctx.rotate(-0.14);
    ctx.fillStyle = "rgba(" + P.shadowRgb + ", 0.16)";
    roundRect(ctx, -28, -14, 58, 30, 2);
    ctx.fill();
    ctx.fillStyle = P.linen;
    ctx.strokeStyle = P.linenEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, -31, -17, 58, 30, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Slip 2 (front)
    ctx.save();
    ctx.rotate(0.08);
    ctx.translate(8, 5);
    ctx.fillStyle = "rgba(" + P.shadowRgb + ", 0.18)";
    roundRect(ctx, -27, -13, 56, 28, 2);
    ctx.fill();
    ctx.fillStyle = P.linen;
    ctx.strokeStyle = hot ? P.brassA : P.linenEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, -29, -15, 56, 28, 2);
    ctx.fill();
    ctx.stroke();
    // Delicate lines
    ctx.strokeStyle = P.linenLine;
    ctx.beginPath();
    cMove(ctx, -20, -4, 18, -4);
    cMove(ctx, -20, 3, 12, 3);
    ctx.stroke();
    // Tiny pin dot
    ctx.fillStyle = P.stoneMid;
    ctx.beginPath();
    ctx.arc(0, -10, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawGlassPebbles(item, hot, P) {
    var x = item.x, y = item.y;
    var s = (isPortrait ? 0.85 : 1.0) * (hot ? 1.08 : 1.0);
    var gems = [
      { ox: -16, oy: -8, r: 9.5, col: "#6e9388", hi: "#a8cfc3" }, // 青
      { ox:   6, oy: -12, r: 8.8, col: "#c48a47", hi: "#efd0a2" }, // 琥
      { ox: -4,  oy:  10, r: 9.2, col: "#7b93a4", hi: "#c2d6e4" }, // 雾
      { ox:  17, oy:   7, r: 8.5, col: "#b46b55", hi: "#e8b4a2" }  // 陶
    ];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    for (var i = 0; i < gems.length; i++) {
      var gm = gems[i];
      drawShadow(ctx, gm.ox + 1, gm.oy + 2, gm.r * 1.05, gm.r * 0.88, hot, P);
      var gg = ctx.createRadialGradient(gm.ox - 3, gm.oy - 3, 1, gm.ox, gm.oy, gm.r);
      gg.addColorStop(0, gm.hi);
      gg.addColorStop(0.58, gm.col);
      gg.addColorStop(1, gm.col);
      ctx.globalAlpha = 0.90;
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.ellipse(gm.ox, gm.oy, gm.r * 1.08, gm.r * 0.92, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(gm.ox - gm.r * 0.3, gm.oy - gm.r * 0.3, gm.r * 0.28, gm.r * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawQuadrantLabel(item, hot, P) {
    ctx.save();
    ctx.font = (isPortrait ? "500 12px " : "500 13px ") + '"Noto Serif CJK SC", "Songti SC", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hot ? P.brassB : P.quadText;
    ctx.fillText(item.label, item.x, item.y);
    ctx.restore();
  }

  function drawShelfTags(item, hot, P) {
    var x = item.x, y = item.y;
    var s = hot ? 1.06 : 1.0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    for (var i = -1; i <= 1; i++) {
      var tx = i * 24;
      ctx.fillStyle = "rgba(" + P.shadowRgb + ", 0.22)";
      roundRect(ctx, tx - 9, -7, 20, 16, 2);
      ctx.fill();
      ctx.fillStyle = P.linen;
      ctx.strokeStyle = hot ? P.brassA : P.cedarC;
      ctx.lineWidth = 1;
      roundRect(ctx, tx - 10, -9, 20, 16, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.cedarB;
      ctx.beginPath();
      ctx.arc(tx - 5, -1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBrassPlaque(item, hot, P) {
    var w = item.w, h = item.h;
    ctx.save();
    ctx.translate(item.x, item.y);
    if (hot) ctx.scale(1.04, 1.04);

    ctx.fillStyle = "rgba(" + P.shadowRgb + ", 0.30)";
    roundRect(ctx, -w / 2 + 1, -h / 2 + 2, w, h, 3);
    ctx.fill();

    var bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    bg.addColorStop(0, P.brassA);
    bg.addColorStop(0.5, P.brassB);
    bg.addColorStop(1, P.brassC);
    ctx.fillStyle = bg;
    roundRect(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 50, 20, 0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Brass corner rivets
    ctx.fillStyle = "rgba(44, 32, 14, 0.65)";
    ctx.beginPath();
    ctx.arc(-w / 2 + 8, 0, 2.1, 0, Math.PI * 2);
    ctx.arc(w / 2 - 8, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Engraved room name
    ctx.fillStyle = P.brassInk;
    ctx.font = (isPortrait ? "600 12px " : "600 13px ") + '"Noto Serif CJK SC", "Songti SC", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(payload.roomName, 0, 0.5);
    ctx.restore();
  }

  function drawNotebook(item, hot, P) {
    var x = item.x, y = item.y;
    var s = (isPortrait ? 0.80 : 1.0) * (hot ? 1.06 : 1.0);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    ctx.scale(s, s);

    // Shadow
    ctx.fillStyle = "rgba(" + P.shadowRgb + ", 0.22)";
    roundRect(ctx, -29, -19, 62, 42, 3);
    ctx.fill();

    // Open linen cover
    ctx.fillStyle = P.cedarB;
    roundRect(ctx, -32, -22, 64, 44, 3);
    ctx.fill();

    // Two open soft-linen pages
    ctx.fillStyle = P.linen;
    ctx.strokeStyle = hot ? P.brassA : P.linenEdge;
    ctx.lineWidth = 1;
    ctx.fillRect(-29, -19, 28, 38);
    ctx.fillRect(1, -19, 28, 38);
    ctx.strokeRect(-29, -19, 58, 38);

    // Spine stitch
    ctx.strokeStyle = P.brassB;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    cMove(ctx, 0, -19, 0, 19);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ruled delicate lines
    ctx.strokeStyle = P.linenLine;
    for (var ly = -11; ly <= 12; ly += 6) {
      ctx.beginPath();
      cMove(ctx, -24, ly, -5, ly);
      cMove(ctx, 6, ly, 24, ly);
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderFrame() {
    rafId = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bgCanvas, 0, 0);

    var P = getPalette();
    ctx.save();
    ctx.scale(DPR, DPR);

    // Interactive gentle sand shimmer ripples
    var now = performance.now();
    var alive = [];
    for (var r = 0; r < ripples.length; r++) {
      var rp = ripples[r];
      var age = (now - rp.t0) / 900;
      if (age < 1) {
        var rad = 8 + age * 42;
        var alpha = (1 - age) * (isDark() ? 0.16 : 0.24);
        ctx.strokeStyle = isDark()
          ? "rgba(218, 194, 152, " + alpha + ")"
          : "rgba(176, 152, 118, " + alpha + ")";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        alive.push(rp);
      }
    }
    ripples = alive;

    // Draw interactive objects
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var hot = (it.id === hoveredId || it.id === activeTouchId);
      if (it.type === "post") drawFigurine(it, hot, P);
      else if (it.type === "cairn") drawCairn(it, hot, P);
      else if (it.type === "memos") drawMemosSlips(it, hot, P);
      else if (it.type === "pebbles") drawGlassPebbles(it, hot, P);
      else if (it.type === "quadrant") drawQuadrantLabel(it, hot, P);
      else if (it.type === "shelf-tags") drawShelfTags(it, hot, P);
      else if (it.type === "plaque") drawBrassPlaque(it, hot, P);
      else if (it.type === "notebook") drawNotebook(it, hot, P);
    }

    ctx.restore();

    if (ripples.length > 0) {
      scheduleRender();
    }
  }

  function scheduleRender() {
    if (!rafId) rafId = window.requestAnimationFrame(renderFrame);
  }

  function hitTest(px, py) {
    // Check from top (last drawn) to bottom
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (it.type === "plaque") {
        if (Math.abs(px - it.x) <= Math.max(it.w / 2, 22) && Math.abs(py - it.y) <= Math.max(it.h / 2, 22)) {
          return it;
        }
      } else {
        var dx = px - it.x;
        var dy = py - it.y;
        var hitR = Math.max(it.r || 26, 22);
        if (dx * dx + dy * dy <= hitR * hitR) return it;
      }
    }
    return null;
  }

  function showPill(it, interactive) {
    if (!pill || !it) return;
    pillKicker.textContent = it.kicker || "";
    pillTitle.textContent = it.title || "";
    pillAction.style.display = interactive ? "inline-block" : "none";
    pillAction.href = it.href;
    pill.classList.add("is-visible");
    if (interactive) pill.classList.add("is-interactive");
    else pill.classList.remove("is-interactive");

    var clampedX = Math.max(110, Math.min(W - 110, it.x));
    var clampedY = Math.max(82, it.y - (it.r || 22));
    pill.style.left = clampedX + "px";
    pill.style.top = clampedY + "px";
  }

  function hidePill() {
    if (!pill) return;
    pill.classList.remove("is-visible", "is-interactive");
  }

  var lastRippleTime = 0;
  canvas.addEventListener("pointermove", function (ev) {
    var rect = canvas.getBoundingClientRect();
    var px = ev.clientX - rect.left;
    var py = ev.clientY - rect.top;

    if (rippleEnabled &&
        px > tray.ix + 8 && px < tray.ix + tray.iw - 8 &&
        py > tray.iy + 8 && py < tray.iy + tray.ih - 8) {
      var now = performance.now();
      if (now - lastRippleTime > 120) {
        ripples.push({ x: px, y: py, t0: now });
        if (ripples.length > 8) ripples.shift();
        lastRippleTime = now;
      }
    }

    var hit = hitTest(px, py);
    if (hit) {
      if (hoveredId !== hit.id) {
        hoveredId = hit.id;
        canvas.style.cursor = "pointer";
        showPill(hit, false);
        scheduleRender();
      }
    } else if (hoveredId !== null) {
      hoveredId = null;
      canvas.style.cursor = "default";
      if (!activeTouchId) hidePill();
      scheduleRender();
    } else if (ripples.length > 0) {
      scheduleRender();
    }
  });

  canvas.addEventListener("pointerleave", function () {
    hoveredId = null;
    if (!activeTouchId) hidePill();
    scheduleRender();
  });

  canvas.addEventListener("click", function (ev) {
    var rect = canvas.getBoundingClientRect();
    var px = ev.clientX - rect.left;
    var py = ev.clientY - rect.top;
    var hit = hitTest(px, py);
    if (!hit) {
      activeTouchId = null;
      hidePill();
      scheduleRender();
      return;
    }
    if (isPortrait && activeTouchId !== hit.id) {
      activeTouchId = hit.id;
      showPill(hit, true);
      scheduleRender();
      return;
    }
    if (hit.href) window.location.href = hit.href;
  });

  window.addEventListener("sandtray:themechange", function () {
    bakeBackground();
    scheduleRender();
  });

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      computeLayout();
      scheduleRender();
    }, 90);
  });

  computeLayout();
  scheduleRender();
})();
