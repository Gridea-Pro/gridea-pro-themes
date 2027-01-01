/* ==========================================================================
   cockpit-panel.js — Procedural Canvas 2D PBR-style Instrument Panel Engine
   Zero external CDN. Renders brushed matte anodized aluminum, recessed glass
   bezel dials, radar sweep, brass toggle switches, ATC flight-progress strips,
   NOTAM sticky note, flight-log binder tabs, and riveted aluminum tail-plate.
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("cockpit-canvas");
  var hitLayer = document.getElementById("cockpit-hit-layer");
  var pill = document.getElementById("cockpit-pill");
  if (!canvas || !hitLayer) return;

  var ctx = canvas.getContext("2d");
  var data = window.COCKPIT_DATA || {
    callsign: "B-2026",
    homeIcao: "ZBAA",
    stationFreq: "118.700 MHz",
    radarSweep: true,
    posts: [],
    archives: [],
    memos: [],
    tags: [],
    categories: [],
    links: [],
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

  var W = window.innerWidth;
  var H = window.innerHeight;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var grainCanvas = null;
  var layout = null;
  var hoveredId = null;
  var pointer = { x: W / 2, y: H / 2, active: false };
  var anim = {
    pitch: 0,
    roll: 0,
    altAngle: -Math.PI / 3,
    spdAngle: -Math.PI * 0.72,
    hdgAngle: 0,
    radarAngle: 0.4
  };
  var rafId = null;
  var lastTime = performance.now();

  function isLight() {
    return document.documentElement.getAttribute("data-theme") === "light";
  }

  function palette() {
    if (isLight()) {
      return {
        bg: "#dedad0",
        bgEdge: "#c9c4b6",
        panel: "#e6e2d8",
        panelDark: "#c5bfb0",
        seam: "rgba(30, 36, 42, 0.22)",
        seamHi: "rgba(255, 255, 255, 0.65)",
        bezelOuter: "#9d9789",
        bezelMid: "#cfc9bb",
        bezelInner: "#6e695e",
        dialFace: "#1c2227",
        dialFace2: "#12161a",
        radarFace: "#122620",
        radarRing: "rgba(61, 232, 155, 0.28)",
        radarSweep: "rgba(61, 232, 155, 0.36)",
        amber: "#ffb347",
        amberUi: "#a95c00",
        emerald: "#3de89b",
        emeraldUi: "#0c7a50",
        alert: "#ef6347",
        sky: "#62b7de",
        brassHi: "#e2bf73",
        brassMid: "#b38333",
        brassLo: "#6f4e18",
        stripBg: "#faf7ef",
        stripAlt: "#eee9dc",
        stripInk: "#1a2026",
        stripMuted: "#55606b",
        stripRule: "rgba(28, 60, 96, 0.22)",
        notamBg: "#f5e8a4",
        notamInk: "#221f12",
        notamMuted: "#5a5330",
        plateHi: "#d8d5cc",
        plateLo: "#b5b1a6",
        plateInk: "#1a2127",
        textLight: "#ece8df",
        textMuted: "#9aa5b0",
        labelInk: "#2c343b"
      };
    }
    return {
      bg: "#121519",
      bgEdge: "#0b0d10",
      panel: "#191e23",
      panelDark: "#0e1114",
      seam: "rgba(0, 0, 0, 0.62)",
      seamHi: "rgba(255, 255, 255, 0.06)",
      bezelOuter: "#3b424a",
      bezelMid: "#262c33",
      bezelInner: "#0f1215",
      dialFace: "#111519",
      dialFace2: "#090b0d",
      radarFace: "#081410",
      radarRing: "rgba(61, 232, 155, 0.22)",
      radarSweep: "rgba(61, 232, 155, 0.32)",
      amber: "#ffb347",
      amberUi: "#ffb347",
      emerald: "#3de89b",
      emeraldUi: "#3de89b",
      alert: "#ef6347",
      sky: "#52a3cc",
      brassHi: "#edd086",
      brassMid: "#c29443",
      brassLo: "#6a4c18",
      stripBg: "#e8e0cf",
      stripAlt: "#dcd2be",
      stripInk: "#1b2127",
      stripMuted: "#4f5963",
      stripRule: "rgba(35, 62, 92, 0.24)",
      notamBg: "#eee09f",
      notamInk: "#201e12",
      notamMuted: "#5c5432",
      plateHi: "#353c45",
      plateLo: "#1d2228",
      plateInk: "#ece9e2",
      textLight: "#ece8df",
      textMuted: "#8c96a0",
      labelInk: "#9ba5ae"
    };
  }

  function buildGrainTexture() {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var g = c.getContext("2d");
    var light = isLight();
    g.clearRect(0, 0, 256, 256);

    // Brushed horizontal aluminum micro-streaks
    for (var y = 0; y < 256; y++) {
      var a = (Math.sin(y * 12.9898) * 43758.5453) % 1;
      var frac = Math.abs(a);
      var alpha = light ? frac * 0.032 : frac * 0.038;
      g.fillStyle = frac > 0.5
        ? "rgba(255,255,255," + alpha.toFixed(4) + ")"
        : "rgba(0,0,0," + (alpha * 1.15).toFixed(4) + ")";
      g.fillRect(0, y, 256, 1);
    }
    // Fine anodized mineral speckle
    for (var i = 0; i < 1600; i++) {
      var sx = Math.random() * 256;
      var sy = Math.random() * 256;
      var sa = Math.random() * (light ? 0.035 : 0.045);
      g.fillStyle = Math.random() > 0.5
        ? "rgba(255,255,255," + sa.toFixed(3) + ")"
        : "rgba(0,0,0," + sa.toFixed(3) + ")";
      g.fillRect(sx, sy, 1, 1);
    }
    grainCanvas = c;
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

  function drawFastener(x, y, r, p) {
    ctx.save();
    ctx.translate(x, y);
    // Recess shadow
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
    ctx.fillStyle = isLight() ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.65)";
    ctx.fill();

    // Hex head
    var grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, isLight() ? "#c7c2b6" : "#565e66");
    grad.addColorStop(1, isLight() ? "#6f6a5f" : "#1f2429");
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI / 3) * i - Math.PI / 6;
      var px = Math.cos(ang) * r;
      var py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = isLight() ? "rgba(0,0,0,0.3)" : "rgba(0,0,0,0.7)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Inner Phillips slot
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, 0);
    ctx.lineTo(r * 0.45, 0);
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(0, r * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  function drawBezel(cx, cy, r, p, active) {
    ctx.save();
    // Outer mount plate square shadow
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r * 1.07, 0, Math.PI * 2);
    ctx.fillStyle = isLight() ? "rgba(25,22,18,0.22)" : "rgba(0,0,0,0.62)";
    ctx.fill();

    // Brushed metallic outer ring
    var rg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rg.addColorStop(0, active ? p.amber : p.bezelOuter);
    rg.addColorStop(0.5, p.bezelMid);
    rg.addColorStop(1, p.bezelInner);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = rg;
    ctx.fill();

    // Inner recessed step
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = "#080a0c";
    ctx.fill();

    // Corner screws on instrument bezel flange
    var off = r * 0.88;
    var sr = Math.max(2.6, r * 0.048);
    drawFastener(cx - off, cy - off, sr, p);
    drawFastener(cx + off, cy - off, sr, p);
    drawFastener(cx - off, cy + off, sr, p);
    drawFastener(cx + off, cy + off, sr, p);
    ctx.restore();
  }

  function drawGlassSheen(cx, cy, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.clip();
    var gg = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.4, cy + r * 0.4);
    gg.addColorStop(0, "rgba(255,255,255,0.10)");
    gg.addColorStop(0.32, "rgba(255,255,255,0.03)");
    gg.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = gg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  }

  function drawAirspeedDial(d, p, active) {
    var cx = d.x, cy = d.y, r = d.r;
    drawBezel(cx, cy, r, p, active);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    var fg = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.05, cx, cy, r * 0.92);
    fg.addColorStop(0, p.dialFace);
    fg.addColorStop(1, p.dialFace2);
    ctx.fillStyle = fg;
    ctx.fill();

    // Green/Amber/Red speed arcs
    ctx.lineWidth = Math.max(3, r * 0.055);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.80, -Math.PI * 0.55, Math.PI * 0.52);
    ctx.strokeStyle = p.emerald;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.80, Math.PI * 0.52, Math.PI * 0.86);
    ctx.strokeStyle = p.amber;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.80, Math.PI * 0.86, Math.PI * 0.95);
    ctx.strokeStyle = p.alert;
    ctx.stroke();

    // Ticks
    var numTicks = 24;
    for (var i = 0; i <= numTicks; i++) {
      var a = -Math.PI * 0.72 + (i / numTicks) * (Math.PI * 1.68);
      var major = i % 4 === 0;
      var inner = r * (major ? 0.65 : 0.72);
      var outer = r * 0.84;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.strokeStyle = major ? p.textLight : "rgba(232,228,218,0.45)";
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.stroke();

      if (major && r >= 52) {
        var val = 40 + (i / 4) * 40;
        ctx.fillStyle = p.amber;
        ctx.font = "600 " + Math.round(r * 0.125) + "px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(val), cx + Math.cos(a) * r * 0.50, cy + Math.sin(a) * r * 0.50);
      }
    }

    // Label
    ctx.fillStyle = p.textMuted;
    ctx.font = "600 " + Math.max(8, Math.round(r * 0.105)) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("AIRSPEED", cx, cy - r * 0.24);
    ctx.fillText("KTS", cx, cy + r * 0.34);

    // Needle
    ctx.translate(cx, cy);
    ctx.rotate(anim.spdAngle);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, 0);
    ctx.lineTo(r * 0.72, 0);
    ctx.strokeStyle = p.textLight;
    ctx.lineWidth = Math.max(2.2, r * 0.036);
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, r * 0.08), 0, Math.PI * 2);
    ctx.fillStyle = p.brassMid;
    ctx.fill();
    ctx.restore();

    drawGlassSheen(cx, cy, r);
  }

  function drawHorizonDial(d, p, active) {
    var cx = d.x, cy = d.y, r = d.r;
    drawBezel(cx, cy, r, p, active);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.90, 0, Math.PI * 2);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(anim.roll);
    var pitchPx = anim.pitch * r * 0.025;

    // Sky half
    var skyG = ctx.createLinearGradient(0, -r, 0, pitchPx);
    skyG.addColorStop(0, "#1c4a6b");
    skyG.addColorStop(1, "#357ca3");
    ctx.fillStyle = skyG;
    ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 1.4 + pitchPx);

    // Ground half
    var gndG = ctx.createLinearGradient(0, pitchPx, 0, r);
    gndG.addColorStop(0, "#6d4828");
    gndG.addColorStop(1, "#312113");
    ctx.fillStyle = gndG;
    ctx.fillRect(-r * 1.4, pitchPx, r * 2.8, r * 1.6);

    // Horizon line
    ctx.strokeStyle = "#f7f3ea";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, pitchPx);
    ctx.lineTo(r * 1.2, pitchPx);
    ctx.stroke();

    // Pitch ladder
    ctx.strokeStyle = "rgba(255, 250, 238, 0.72)";
    ctx.lineWidth = 1.2;
    for (var pl = -2; pl <= 2; pl++) {
      if (pl === 0) continue;
      var py = pitchPx + pl * r * 0.16;
      var hw = Math.abs(pl) === 1 ? r * 0.22 : r * 0.34;
      ctx.beginPath();
      ctx.moveTo(-hw, py);
      ctx.lineTo(hw, py);
      ctx.stroke();
    }
    ctx.restore();

    // Fixed amber aircraft wings reference
    ctx.save();
    ctx.strokeStyle = p.amber;
    ctx.lineWidth = Math.max(2.6, r * 0.044);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy);
    ctx.lineTo(cx - r * 0.16, cy);
    ctx.lineTo(cx - r * 0.10, cy + r * 0.09);
    ctx.moveTo(cx + r * 0.42, cy);
    ctx.lineTo(cx + r * 0.16, cy);
    ctx.lineTo(cx + r * 0.10, cy + r * 0.09);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(3, r * 0.042), 0, Math.PI * 2);
    ctx.fillStyle = p.amber;
    ctx.fill();

    // Top bank triangle
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.86);
    ctx.lineTo(cx - 5, cy - r * 0.76);
    ctx.lineTo(cx + 5, cy - r * 0.76);
    ctx.closePath();
    ctx.fillStyle = p.amber;
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "600 " + Math.max(7.5, Math.round(r * 0.095)) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("ATTITUDE", cx, cy + r * 0.62);
    ctx.restore();

    drawGlassSheen(cx, cy, r);
  }

  function drawAltimeterDial(d, p, active) {
    var cx = d.x, cy = d.y, r = d.r;
    drawBezel(cx, cy, r, p, active);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    var fg = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.05, cx, cy, r * 0.92);
    fg.addColorStop(0, p.dialFace);
    fg.addColorStop(1, p.dialFace2);
    ctx.fillStyle = fg;
    ctx.fill();

    // 0-9 altimeter numbers
    for (var i = 0; i < 50; i++) {
      var a = -Math.PI / 2 + (i / 50) * Math.PI * 2;
      var major = i % 5 === 0;
      var inner = r * (major ? 0.69 : 0.76);
      var outer = r * 0.86;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.strokeStyle = major ? p.textLight : "rgba(232,228,218,0.4)";
      ctx.lineWidth = major ? 1.8 : 0.9;
      ctx.stroke();

      if (major && r >= 52) {
        var digit = i / 5;
        ctx.fillStyle = p.emerald;
        ctx.font = "600 " + Math.round(r * 0.145) + "px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(digit), cx + Math.cos(a) * r * 0.54, cy + Math.sin(a) * r * 0.54);
      }
    }

    // Kollsman window
    if (r >= 46) {
      var kw = r * 0.42, kh = r * 0.18;
      roundRect(ctx, cx + r * 0.20, cy - kh / 2, kw, kh, 3);
      ctx.fillStyle = "#0a0d10";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,179,71,0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = p.amber;
      ctx.font = "700 " + Math.round(r * 0.105) + "px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("1013", cx + r * 0.20 + kw / 2, cy);
    }

    ctx.fillStyle = p.textMuted;
    ctx.font = "600 " + Math.max(8, Math.round(r * 0.10)) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("ALT · FL", cx, cy - r * 0.24);

    // 1000ft stub hand
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(anim.altAngle * 0.12 - 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.44, 0);
    ctx.strokeStyle = p.amber;
    ctx.lineWidth = Math.max(3, r * 0.055);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // 100ft long hand
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(anim.altAngle);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, 0);
    ctx.lineTo(r * 0.72, 0);
    ctx.strokeStyle = p.textLight;
    ctx.lineWidth = Math.max(2, r * 0.032);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(4, r * 0.08), 0, Math.PI * 2);
    ctx.fillStyle = p.brassMid;
    ctx.fill();
    ctx.restore();

    drawGlassSheen(cx, cy, r);
  }

  function drawRadarCompass(d, p, active) {
    var cx = d.x, cy = d.y, r = d.r;
    drawBezel(cx, cy, r, p, active);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.clip();

    // Phosphor dark emerald radar face
    var rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 0.92);
    rg.addColorStop(0, isLight() ? "#17372e" : "#0b1f18");
    rg.addColorStop(1, p.radarFace);
    ctx.fillStyle = rg;
    ctx.fill();

    // Range rings
    ctx.strokeStyle = p.radarRing;
    ctx.lineWidth = 1;
    [0.32, 0.56, 0.78].forEach(function (frac) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.85, cy);
    ctx.lineTo(cx + r * 0.85, cy);
    ctx.moveTo(cx, cy - r * 0.85);
    ctx.lineTo(cx, cy + r * 0.85);
    ctx.stroke();

    // Sweeping phosphor arc
    if (data.radarSweep !== false) {
      var sweepStart = anim.radarAngle - 0.85;
      for (var s = 0; s < 14; s++) {
        var fracA = s / 14;
        var a0 = sweepStart + fracA * 0.85;
        var a1 = a0 + 0.08;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r * 0.88, a0, a1);
        ctx.closePath();
        ctx.fillStyle = "rgba(61, 232, 155, " + (fracA * 0.16).toFixed(3) + ")";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(anim.radarAngle) * r * 0.88, cy + Math.sin(anim.radarAngle) * r * 0.88);
      ctx.strokeStyle = "rgba(116, 255, 192, 0.78)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Compass rose cardinal labels
    ctx.fillStyle = p.amber;
    ctx.font = "700 " + Math.max(9, Math.round(r * 0.11)) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", cx, cy - r * 0.76);
    ctx.fillText("S", cx, cy + r * 0.76);
    ctx.fillText("E", cx + r * 0.76, cy);
    ctx.fillText("W", cx - r * 0.76, cy);

    // Waypoint blips for posts
    var waypoints = layout.waypoints || [];
    waypoints.forEach(function (wp) {
      var isHov = hoveredId === wp.id;
      var pulse = isHov ? 1.45 : 1 + Math.sin(anim.radarAngle * 2 + wp.seed) * 0.2;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, (isHov ? 5.2 : 3.6) * pulse, 0, Math.PI * 2);
      ctx.fillStyle = isHov ? p.amber : p.emerald;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(wp.x, wp.y, isHov ? 10 : 7, 0, Math.PI * 2);
      ctx.strokeStyle = isHov ? "rgba(255,179,71,0.75)" : "rgba(61,232,155,0.42)";
      ctx.lineWidth = 1;
      ctx.stroke();

      if (r >= 76) {
        ctx.fillStyle = isHov ? p.amber : "rgba(200,248,225,0.82)";
        ctx.font = "600 " + Math.max(8, Math.round(r * 0.085)) + "px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.fillText(wp.code, wp.x + 8, wp.y - 6);
      }
    });

    // Center ICAO label
    ctx.fillStyle = "rgba(255,179,71,0.85)";
    ctx.font = "700 " + Math.max(8.5, Math.round(r * 0.09)) + "px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(data.homeIcao || "ZBAA", cx, cy + r * 0.16);

    ctx.restore();
    drawGlassSheen(cx, cy, r);
  }

  function drawFlightStrip(item, p, active) {
    var x = item.x, y = item.y, w = item.w, h = item.h;
    ctx.save();

    // Holder shadow
    roundRect(ctx, x, y + 3, w, h, 4);
    ctx.fillStyle = isLight() ? "rgba(25,22,18,0.18)" : "rgba(0,0,0,0.55)";
    ctx.fill();

    // Paper card stock
    roundRect(ctx, x, y, w, h, 3);
    ctx.fillStyle = active ? "#fff8e8" : p.stripBg;
    ctx.fill();
    ctx.strokeStyle = active ? p.amber : "rgba(0,0,0,0.34)";
    ctx.lineWidth = active ? 1.8 : 1;
    ctx.stroke();

    // Left colored bay strip
    ctx.fillStyle = item.color || p.amber;
    ctx.fillRect(x, y, 6, h);

    // Subtle ATC blue divider rules
    var bayW = Math.min(68, w * 0.27);
    ctx.strokeStyle = p.stripRule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + bayW, y + 4);
    ctx.lineTo(x + bayW, y + h - 4);
    ctx.stroke();

    // Horizontal ruled tint on left bay
    ctx.fillStyle = p.stripAlt;
    ctx.fillRect(x + 6, y + 1, bayW - 6, h - 2);

    // Callsign
    ctx.fillStyle = p.stripInk;
    ctx.font = "700 " + (h < 50 ? 10 : 11) + "px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(item.code, x + 11, y + h * 0.36);

    ctx.fillStyle = p.stripMuted;
    ctx.font = "500 " + (h < 50 ? 8.5 : 9.5) + "px ui-monospace, monospace";
    ctx.fillText(item.dateShort || "FL320", x + 11, y + h * 0.68);

    // Title (clipped cleanly)
    var tx = x + bayW + 10;
    var maxW = w - bayW - 22;
    ctx.fillStyle = p.stripInk;
    ctx.font = "600 " + (h < 50 ? 11.5 : 12.5) + "px 'Noto Sans CJK SC', system-ui, sans-serif";
    var title = item.title || "未命名航路";
    while (title.length > 4 && ctx.measureText(title).width > maxW) {
      title = title.slice(0, -1);
    }
    if (title !== item.title) title = title.slice(0, -1) + "…";
    ctx.fillText(title, tx, y + h * 0.39);

    ctx.fillStyle = p.stripMuted;
    ctx.font = "500 9.5px ui-monospace, monospace";
    ctx.fillText(item.meta || "DCT · ENROUTE", tx, y + h * 0.72);

    // Active LED dot at right edge
    ctx.beginPath();
    ctx.arc(x + w - 10, y + 11, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = active ? p.emerald : "rgba(40,48,56,0.32)";
    ctx.fill();
    if (active) {
      ctx.beginPath();
      ctx.arc(x + w - 10, y + 11, 6, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(61,232,155,0.28)";
      ctx.fill();
    }

    ctx.restore();
  }

  function drawToggleSwitch(sw, p, active) {
    var x = sw.x, y = sw.y, w = sw.w, h = sw.h;
    var cx = x + w / 2;
    ctx.save();

    // Recessed dark switch bay
    roundRect(ctx, x, y, w, h, 5);
    ctx.fillStyle = isLight() ? "#c7c1b3" : "#111519";
    ctx.fill();
    ctx.strokeStyle = active ? p.amber : (isLight() ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.12)");
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();

    // Glowing indicator LED
    ctx.beginPath();
    ctx.arc(cx, y + 11, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? p.emerald : sw.color;
    ctx.fill();
    if (active) {
      ctx.beginPath();
      ctx.arc(cx, y + 11, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(61,232,155,0.30)";
      ctx.fill();
    }

    // Brass hex nut collar
    var ny = y + h * 0.48;
    ctx.beginPath();
    ctx.arc(cx, ny, Math.min(11, w * 0.22), 0, Math.PI * 2);
    var ng = ctx.createLinearGradient(cx - 10, ny - 10, cx + 10, ny + 10);
    ng.addColorStop(0, p.brassHi);
    ng.addColorStop(0.5, p.brassMid);
    ng.addColorStop(1, p.brassLo);
    ctx.fillStyle = ng;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Toggle bat lever (tilts on hover)
    var tilt = active ? -6 : 6;
    ctx.beginPath();
    ctx.moveTo(cx, ny);
    ctx.lineTo(cx, ny + tilt * 1.4);
    ctx.strokeStyle = p.brassHi;
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.stroke();

    // Colored anodized switch cap
    ctx.beginPath();
    ctx.arc(cx, ny + tilt * 1.7, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = sw.color;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Engraved label (single crisp Chinese character)
    ctx.fillStyle = active ? p.amberUi : (isLight() ? "#252c33" : "#d9d4c8");
    ctx.font = "700 12px 'Noto Sans CJK SC', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sw.shortLabel, cx, y + h - 12);

    ctx.restore();
  }

  function drawBinderTabs(box, p, active) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    ctx.save();
    // Pocket backing
    roundRect(ctx, x, y, w, h, 5);
    ctx.fillStyle = isLight() ? "#cfc9bc" : "#12161a";
    ctx.fill();
    ctx.strokeStyle = active ? p.amber : p.seam;
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();

    var years = (data.archives && data.archives.length > 0)
      ? data.archives.slice(0, 4).map(function (a) { return String(a.year || a.Year || "2026"); })
      : ["2026", "2025", "2024"];

    var count = years.length;
    var tabH = Math.min(28, (h - 22) / count);
    years.forEach(function (yr, idx) {
      var ty = y + 10 + idx * (tabH + 4);
      var tw = w - 22 - (idx % 2) * 8;
      roundRect(ctx, x + 10, ty, tw, tabH, 3);
      ctx.fillStyle = idx === 0 ? p.brassMid : (isLight() ? "#b89f6d" : "#2b323a");
      ctx.fill();
      ctx.strokeStyle = active ? p.amber : "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = idx === 0 ? "#171a1d" : (isLight() ? "#1b2025" : "#d8d4ca");
      ctx.font = "700 10.5px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("LOG " + yr, x + 18, ty + tabH / 2);
    });

    ctx.restore();
  }

  function drawNotamSticky(note, p, active) {
    var x = note.x, y = note.y, w = note.w, h = note.h;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(active ? 0 : -0.028);

    // Drop shadow
    ctx.fillStyle = isLight() ? "rgba(25,22,18,0.22)" : "rgba(0,0,0,0.52)";
    ctx.fillRect(-w / 2 + 2, -h / 2 + 5, w, h);

    // Sticky note paper
    ctx.fillStyle = p.notamBg;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = active ? p.amber : "rgba(34,30,18,0.28)";
    ctx.lineWidth = active ? 1.8 : 1;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    // Metal paperclip at top
    ctx.strokeStyle = "#8a949e";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-10, -h / 2 - 7, 20, 14, 6);
    ctx.stroke();

    ctx.fillStyle = p.notamMuted;
    ctx.font = "700 9.5px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("NOTAM · SQUAWK", -w / 2 + 10, -h / 2 + 18);

    ctx.strokeStyle = "rgba(34,30,18,0.22)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 10, -h / 2 + 24);
    ctx.lineTo(w / 2 - 10, -h / 2 + 24);
    ctx.stroke();
    ctx.setLineDash([]);

    var txt = (data.memos && data.memos[0] && data.memos[0].text)
      ? data.memos[0].text
      : "风向 020 / 12kt，能见度良好，准许滑行。";
    ctx.fillStyle = p.notamInk;
    ctx.font = "500 11px 'Noto Sans CJK SC', system-ui, sans-serif";
    var maxLineW = w - 20;
    var lines = [];
    var cur = "";
    for (var ci = 0; ci < txt.length; ci++) {
      var ch = txt[ci];
      if (ctx.measureText(cur + ch).width > maxLineW) {
        lines.push(cur);
        cur = ch;
        if (lines.length === 2) break;
      } else {
        cur += ch;
      }
    }
    if (cur && lines.length < 2) lines.push(cur);
    if (lines.length === 2 && lines.join("").length < txt.length) {
      while (lines[1].length > 2 && ctx.measureText(lines[1] + "…").width > maxLineW) {
        lines[1] = lines[1].slice(0, -1);
      }
      lines[1] = lines[1] + "…";
    }
    ctx.fillText(lines[0] || "", -w / 2 + 10, -h / 2 + 40);
    if (lines[1]) ctx.fillText(lines[1], -w / 2 + 10, -h / 2 + 58);
    ctx.restore();
  }

  function drawTailPlate(plate, p, active) {
    var x = plate.x, y = plate.y, w = plate.w, h = plate.h;
    ctx.save();
    roundRect(ctx, x, y + 3, w, h, 6);
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.fill();

    var pg = ctx.createLinearGradient(x, y, x + w, y + h);
    pg.addColorStop(0, p.plateHi);
    pg.addColorStop(1, p.plateLo);
    roundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = active ? p.amber : "rgba(220,226,232,0.34)";
    ctx.lineWidth = active ? 1.8 : 1.2;
    ctx.stroke();

    // 4 Corner rivets
    drawFastener(x + 9, y + 9, 2.8, p);
    drawFastener(x + w - 9, y + 9, 2.8, p);
    drawFastener(x + 9, y + h - 9, 2.8, p);
    drawFastener(x + w - 9, y + h - 9, 2.8, p);

    ctx.fillStyle = p.amberUi;
    ctx.font = "700 9.5px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("TAIL PLATE · ABOUT", x + w / 2, y + h * 0.34);

    ctx.fillStyle = p.plateInk;
    ctx.font = "700 " + Math.min(19, Math.round(h * 0.32)) + "px ui-monospace, monospace";
    ctx.fillText(data.callsign || "B-2026", x + w / 2, y + h * 0.68);
    ctx.restore();
  }

  function drawDebriefSheet(box, p, active) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    ctx.save();
    roundRect(ctx, x, y + 3, w, h, 4);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();

    roundRect(ctx, x, y, w, h, 4);
    ctx.fillStyle = active ? "#fff8e8" : p.stripBg;
    ctx.fill();
    ctx.strokeStyle = active ? p.emerald : "rgba(0,0,0,0.32)";
    ctx.lineWidth = active ? 1.8 : 1;
    ctx.stroke();

    // Header band
    ctx.fillStyle = p.emeraldUi;
    ctx.fillRect(x, y, w, 5);

    ctx.fillStyle = p.stripInk;
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("CREW DEBRIEF", x + w / 2, y + h * 0.36);

    ctx.strokeStyle = p.stripRule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + h * 0.56);
    ctx.lineTo(x + w - 14, y + h * 0.56);
    ctx.moveTo(x + 14, y + h * 0.74);
    ctx.lineTo(x + w - 14, y + h * 0.74);
    ctx.stroke();

    ctx.restore();
  }

  function drawTowerRail(box, p, active) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    ctx.save();
    roundRect(ctx, x, y, w, h, 4);
    ctx.fillStyle = isLight() ? "#d2ccc0" : "#12161a";
    ctx.fill();
    ctx.strokeStyle = active ? p.emerald : p.seam;
    ctx.lineWidth = active ? 1.6 : 1;
    ctx.stroke();

    ctx.fillStyle = p.amberUi;
    ctx.font = "700 9.5px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("TOWER RELAY", x + 10, y + 16);

    var sampleLinks = (data.links && data.links.length > 0)
      ? data.links.slice(0, 3)
      : [{ name: "北京进近" }, { name: "上海区调" }, { name: "广州塔台" }];

    sampleLinks.forEach(function (lk, i) {
      var ly = y + 26 + i * 24;
      if (ly + 18 > y + h - 4) return;
      roundRect(ctx, x + 8, ly, w - 16, 19, 2);
      ctx.fillStyle = p.stripBg;
      ctx.fill();
      ctx.fillStyle = p.brassMid;
      ctx.fillRect(x + 8, ly, 4, 19);

      ctx.fillStyle = p.stripInk;
      ctx.font = "600 10px 'Noto Sans CJK SC', system-ui, sans-serif";
      ctx.textBaseline = "middle";
      var tName = lk.name || "TWR";
      var maxTw = w - 34;
      while (tName.length > 2 && ctx.measureText(tName).width > maxTw) {
        tName = tName.slice(0, -1);
      }
      if (tName !== (lk.name || "TWR")) tName += "…";
      ctx.fillText(tName, x + 17, ly + 10);
    });
    ctx.restore();
  }

  function computeLayout() {
    var mobile = W < 768;
    var items = [];
    var dials = [];
    var waypoints = [];
    var strips = [];
    var switches = [];
    var posts = data.posts || [];
    var stripColors = ["#ffb347", "#3de89b", "#6cc5e8", "#ef6347"];

    if (mobile) {
      // Portrait 390×844 balanced zero-overlap stack
      var pad = 16;
      var innerW = W - pad * 2;
      var rBig = Math.min(72, Math.floor((innerW - 22) / 4));
      var topY = 26 + rBig;

      dials.push({ id: "dial-horizon", type: "horizon", x: pad + rBig + 4, y: topY, r: rBig });
      dials.push({ id: "dial-radar", type: "radar", x: W - pad - rBig - 4, y: topY, r: rBig });

      // Waypoints inside radar
      var wpPosts = posts.slice(0, 4);
      var wpAngles = [-0.65, 0.55, 2.25, -2.15];
      wpPosts.forEach(function (post, idx) {
        var ang = wpAngles[idx % wpAngles.length];
        var dist = rBig * (idx % 2 === 0 ? 0.44 : 0.62);
        waypoints.push({
          id: "wp-" + idx,
          code: "W" + (idx + 1),
          title: post.title,
          url: post.url,
          x: (W - pad - rBig - 4) + Math.cos(ang) * dist,
          y: topY + Math.sin(ang) * dist,
          seed: idx * 1.7
        });
      });

      // Row 2: Mini Airspeed + Altimeter + 4 Frequency Switches
      var row2Y = topY + rBig + 20;
      var swGap = 8;
      var swW = Math.floor((innerW - swGap * 3) / 4);
      var swDefs = [
        { id: "sw-kong", shortLabel: "空", label: "空域分类", url: data.urls.categories, color: "#ffb347" },
        { id: "sw-hang", shortLabel: "航", label: "航线标签", url: data.urls.tags, color: "#3de89b" },
        { id: "sw-ye", shortLabel: "夜", label: "夜航归档", url: data.urls.archives, color: "#6cc5e8" },
        { id: "sw-xun", shortLabel: "巡", label: "巡航总览", url: data.urls.blog, color: "#ef6347" }
      ];
      swDefs.forEach(function (s, idx) {
        var sx = pad + idx * (swW + swGap);
        var swObj = {
          id: s.id, kind: "switch", x: sx, y: row2Y, w: swW, h: 72,
          shortLabel: s.shortLabel, code: "FREQ · " + (118 + idx) + ".5", title: s.label,
          url: s.url, color: s.color
        };
        switches.push(swObj);
        items.push(swObj);
      });

      // Row 3: Paper ATC Flight-Progress Strips (readable, >= 54px tall)
      var stripY = row2Y + 88;
      var maxStrips = Math.min(4, Math.max(1, Math.floor((H - stripY - 190) / 62)));
      var stripSrc = posts.length > 0 ? posts.slice(0, maxStrips) : [
        { title: "欢迎登机 · 仪表盘主题", url: data.urls.blog, dateShort: "FL320", code: "B-2026" }
      ];
      stripSrc.forEach(function (post, idx) {
        var st = {
          id: "strip-" + idx,
          kind: "strip",
          x: pad,
          y: stripY + idx * 62,
          w: innerW,
          h: 54,
          code: post.code || ("CA-" + (101 + idx)),
          dateShort: post.dateShort || "FL320",
          title: post.title,
          meta: "ATC · " + (post.category || "ENROUTE"),
          url: post.url,
          color: stripColors[idx % stripColors.length]
        };
        strips.push(st);
        items.push(st);
      });

      // Bottom utility object bay (2×2 + bottom clearance for lamp & caution dot)
      var utilY = stripY + stripSrc.length * 62 + 12;
      var halfW = Math.floor((innerW - 10) / 2);
      var rowH = 60;

      var tailPlate = {
        id: "plate-about", kind: "plate",
        x: pad, y: utilY, w: halfW, h: rowH,
        code: "ID · " + (data.callsign || "B-2026"), title: "机尾铭牌 · 关于", url: data.urls.about
      };
      var debrief = {
        id: "debrief-guestbook", kind: "debrief",
        x: pad + halfW + 10, y: utilY, w: halfW, h: rowH,
        code: "DEBRIEF", title: "复盘日志 · 留言板", url: data.urls.guestbook
      };
      var notam = {
        id: "notam-memos", kind: "notam",
        x: pad, y: utilY + rowH + 12, w: halfW, h: 66,
        code: "NOTAM", title: "航行通告 · 随记", url: data.urls.memos
      };
      var tower = {
        id: "tower-links", kind: "tower",
        x: pad + halfW + 10, y: utilY + rowH + 12, w: halfW, h: 66,
        code: "TOWER", title: "邻近塔台 · 友链", url: data.urls.links
      };
      items.push(tailPlate, debrief, notam, tower);

      return {
        mobile: true,
        dials: dials,
        waypoints: waypoints,
        strips: strips,
        switches: switches,
        binder: null,
        notam: notam,
        plate: tailPlate,
        debrief: debrief,
        tower: tower,
        items: items
      };
    }

    // Desktop landscape overhead cockpit panel (1200×800 and up)
    var padX = Math.max(24, Math.floor(W * 0.03));
    var padY = Math.max(22, Math.floor(H * 0.036));
    var colGap = Math.max(18, Math.floor(W * 0.022));

    var leftW = Math.min(238, Math.max(190, Math.floor(W * 0.195)));
    var rightW = Math.min(318, Math.max(250, Math.floor(W * 0.265)));
    var centerX = padX + leftW + colGap;
    var centerW = W - centerX - rightW - colGap - padX;

    // CENTER: 3 upper primary flight dials + large lower ADF radar + tail-plate/debrief
    var rSmall = Math.min(92, Math.floor((centerW - 44) / 6.2), Math.floor(H * 0.135));
    var rHoriz = Math.min(106, Math.round(rSmall * 1.14));
    var topRowY = padY + rHoriz + 22;

    var spdX = centerX + centerW * 0.175;
    var horX = centerX + centerW * 0.50;
    var altX = centerX + centerW * 0.825;

    dials.push({ id: "dial-spd", type: "spd", x: spdX, y: topRowY, r: rSmall });
    dials.push({ id: "dial-horizon", type: "horizon", x: horX, y: topRowY, r: rHoriz });
    dials.push({ id: "dial-alt", type: "alt", x: altX, y: topRowY, r: rSmall });

    var rRadar = Math.min(150, Math.floor((H - (topRowY + rHoriz) - padY - 56) / 2), Math.floor(centerW * 0.29));
    var radarX = centerX + centerW * 0.34;
    var radarY = topRowY + rHoriz + 28 + rRadar;
    dials.push({ id: "dial-radar", type: "radar", x: radarX, y: radarY, r: rRadar });

    // Radar waypoints linked to real posts
    var wpSrc = posts.slice(0, 5);
    var angles = [-0.85, 0.35, 1.55, 2.55, -2.15];
    wpSrc.forEach(function (post, idx) {
      var ang = angles[idx % angles.length];
      var dist = rRadar * (idx % 2 === 0 ? 0.42 : 0.63);
      var wx = radarX + Math.cos(ang) * dist;
      var wy = radarY + Math.sin(ang) * dist;
      waypoints.push({
        id: "wp-" + idx,
        code: "WP" + (idx + 1),
        title: post.title,
        url: post.url,
        x: wx,
        y: wy,
        seed: idx * 2.1
      });
      items.push({
        id: "wp-" + idx,
        kind: "waypoint",
        x: wx - 22,
        y: wy - 22,
        w: 44,
        h: 44,
        code: "WP" + (idx + 1) + " · " + (post.dateShort || "NAV"),
        title: post.title,
        url: post.url
      });
    });

    // Right side of lower center: Tail-plate (About) & Debrief Sheet (Guestbook)
    var plateX = radarX + rRadar + Math.max(24, centerW * 0.055);
    var plateW = Math.min(200, Math.max(145, centerX + centerW - plateX - 6));
    var plateY = radarY - rRadar + 18;
    var tailPlate = {
      id: "plate-about", kind: "plate",
      x: plateX, y: plateY, w: plateW, h: 86,
      code: "AIRCRAFT · " + (data.callsign || "B-2026"), title: "机尾铭牌 · 关于", url: data.urls.about
    };
    var debrief = {
      id: "debrief-guestbook", kind: "debrief",
      x: plateX, y: plateY + 108, w: plateW, h: 78,
      code: "CREW DEBRIEF", title: "复盘日志 · 留言板", url: data.urls.guestbook
    };
    items.push(tailPlate, debrief);

    // LEFT BAY: Binder tabs (archives) + 4 frequency switches (tags/categories) + Tower rail (links)
    var binder = {
      id: "binder-archives", kind: "binder",
      x: padX, y: padY + 16, w: leftW, h: 152,
      code: "FLIGHT LOG", title: "飞行记录本 · 归档", url: data.urls.archives
    };
    items.push(binder);

    var swTop = binder.y + binder.h + 24;
    var swCols = 2;
    var swGapX = 12, swGapY = 12;
    var swW = Math.floor((leftW - swGapX) / swCols);
    var swH = 82;
    var desktopSw = [
      { id: "sw-kong", shortLabel: "空", label: "空域分类 · Categories", url: data.urls.categories, color: "#ffb347" },
      { id: "sw-hang", shortLabel: "航", label: "航线标签 · Tags", url: data.urls.tags, color: "#3de89b" },
      { id: "sw-ye", shortLabel: "夜", label: "夜航归档 · Archives", url: data.urls.archives, color: "#6cc5e8" },
      { id: "sw-xun", shortLabel: "巡", label: "巡航总览 · Blog", url: data.urls.blog, color: "#ef6347" }
    ];
    desktopSw.forEach(function (s, idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      var obj = {
        id: s.id, kind: "switch",
        x: padX + col * (swW + swGapX),
        y: swTop + row * (swH + swGapY),
        w: swW, h: swH,
        shortLabel: s.shortLabel,
        code: "FREQ · 11" + (8 + idx) + ".5 MHz",
        title: s.label,
        url: s.url,
        color: s.color
      };
      switches.push(obj);
      items.push(obj);
    });

    var towerY = swTop + swH * 2 + swGapY + 26;
    var towerH = Math.max(96, H - towerY - padY - 56);
    var tower = {
      id: "tower-links", kind: "tower",
      x: padX, y: towerY, w: leftW, h: Math.min(130, towerH),
      code: "TOWER RELAY", title: "邻近塔台 · 友链", url: data.urls.links
    };
    items.push(tower);

    // RIGHT BAY: ATC Flight-Progress Strip Rack (posts) + Clipped NOTAM Sticky (memos)
    var rightX = W - padX - rightW;
    var stripStartY = padY + 22;
    var stripH = 66;
    var stripGap = 13;
    var srcPosts = posts.length > 0 ? posts.slice(0, 5) : [
      { title: "仪表盘主题就绪 · 点击查阅总览", url: data.urls.blog, dateShort: "FL320", code: "CA-101" }
    ];
    var maxDesktopStrips = Math.min(srcPosts.length, Math.max(3, Math.floor((H - stripStartY - 172) / (stripH + stripGap))));
    srcPosts.slice(0, maxDesktopStrips).forEach(function (post, idx) {
      var st = {
        id: "strip-" + idx,
        kind: "strip",
        x: rightX,
        y: stripStartY + idx * (stripH + stripGap),
        w: rightW,
        h: stripH,
        code: post.code || ("CA-" + (201 + idx)),
        dateShort: post.dateShort || "FL320",
        title: post.title,
        meta: "DCT · " + (post.category || "ENROUTE"),
        url: post.url,
        color: stripColors[idx % stripColors.length]
      };
      strips.push(st);
      items.push(st);
    });

    var notamW = Math.min(238, rightW - 14);
    var notamH = 92;
    var notam = {
      id: "notam-memos", kind: "notam",
      x: rightX + (rightW - notamW),
      y: H - padY - notamH - 52,
      w: notamW, h: notamH,
      code: "NOTAM · MEMOS", title: "航行通告 · 随记", url: data.urls.memos
    };
    items.push(notam);

    return {
      mobile: false,
      dials: dials,
      waypoints: waypoints,
      strips: strips,
      switches: switches,
      binder: binder,
      notam: notam,
      plate: tailPlate,
      debrief: debrief,
      tower: tower,
      items: items
    };
  }

  function showPill(item) {
    if (!pill || !item) return;
    pill.querySelector(".cockpit-pill__code-text").textContent = item.code || "NAV";
    pill.querySelector(".cockpit-pill__title").textContent = item.title || "";
    var px = Math.min(Math.max(item.x + item.w / 2, 110), W - 110);
    var py = Math.max(item.y, 68);
    pill.style.left = px + "px";
    pill.style.top = py + "px";
    pill.classList.add("is-visible");
  }

  function hidePill() {
    if (pill) pill.classList.remove("is-visible");
  }

  function syncHitLayer() {
    hitLayer.innerHTML = "";
    if (!layout) return;
    layout.items.forEach(function (item) {
      var a = document.createElement("a");
      a.className = "cockpit-hit";
      a.href = item.url || "#";
      a.setAttribute("aria-label", (item.code ? item.code + " — " : "") + (item.title || ""));
      a.style.left = item.x + "px";
      a.style.top = item.y + "px";
      a.style.width = Math.max(44, item.w) + "px";
      a.style.height = Math.max(44, item.h) + "px";

      a.addEventListener("pointerenter", function () {
        hoveredId = item.id;
        showPill(item);
      });
      a.addEventListener("pointerleave", function () {
        if (hoveredId === item.id) hoveredId = null;
        hidePill();
      });
      a.addEventListener("focus", function () {
        hoveredId = item.id;
        showPill(item);
      });
      a.addEventListener("blur", function () {
        if (hoveredId === item.id) hoveredId = null;
        hidePill();
      });
      hitLayer.appendChild(a);
    });
  }

  function renderPanelBackground(p) {
    // Radial vignette anodized aluminum surface
    var bg = ctx.createRadialGradient(W * 0.5, H * 0.36, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    bg.addColorStop(0, p.panel);
    bg.addColorStop(1, p.bgEdge);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (grainCanvas) {
      var pat = ctx.createPattern(grainCanvas, "repeat");
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle outer chassis bevel frame
    var m = layout.mobile ? 6 : 12;
    ctx.strokeStyle = p.seam;
    ctx.lineWidth = 2;
    roundRect(ctx, m, m, W - m * 2, H - m * 2, 10);
    ctx.stroke();

    ctx.strokeStyle = p.seamHi;
    ctx.lineWidth = 1;
    roundRect(ctx, m + 2, m + 2, W - m * 2 - 4, H - m * 2 - 4, 8);
    ctx.stroke();

    // Vertical machined panel seams on desktop
    if (!layout.mobile) {
      var seam1 = layout.binder.x + layout.binder.w + Math.max(9, Math.floor(W * 0.011));
      var seam2 = layout.strips[0].x - Math.max(9, Math.floor(W * 0.011));
      [seam1, seam2].forEach(function (sx) {
        ctx.strokeStyle = p.seam;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, 14);
        ctx.lineTo(sx, H - 14);
        ctx.stroke();

        ctx.strokeStyle = p.seamHi;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx + 1.5, 14);
        ctx.lineTo(sx + 1.5, H - 14);
        ctx.stroke();
      });

      // Subtle engraved bay headers (pure physical hardware stencils, NOT menu text)
      ctx.fillStyle = p.labelInk;
      ctx.font = "700 9.5px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText("FLIGHT LOG / FREQ", layout.binder.x, layout.binder.y - 8);
      ctx.fillText("ATC STRIP RACK", layout.strips[0].x, layout.strips[0].y - 10);
    }

    // Perimeter hex fasteners
    var fr = 4.5;
    drawFastener(m + 14, m + 14, fr, p);
    drawFastener(W - m - 14, m + 14, fr, p);
    drawFastener(m + 14, H - m - 14, fr, p);
    drawFastener(W - m - 14, H - m - 14, fr, p);
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Gentle living instrument needle physics + pointer hover response
    var nx = (pointer.x - W / 2) / Math.max(1, W / 2);
    var ny = (pointer.y - H / 2) / Math.max(1, H / 2);
    var targetRoll = pointer.active ? nx * 0.14 : Math.sin(now * 0.0005) * 0.035;
    var targetPitch = pointer.active ? -ny * 4.5 : Math.cos(now * 0.0006) * 1.1;
    var targetSpd = -Math.PI * 0.42 + (pointer.active ? nx * 0.55 : Math.sin(now * 0.0008) * 0.08);
    var targetAlt = -Math.PI * 0.25 + (pointer.active ? -ny * 0.7 : Math.cos(now * 0.00045) * 0.09);

    anim.roll += (targetRoll - anim.roll) * 0.08;
    anim.pitch += (targetPitch - anim.pitch) * 0.08;
    anim.spdAngle += (targetSpd - anim.spdAngle) * 0.07;
    anim.altAngle += (targetAlt - anim.altAngle) * 0.07;
    anim.radarAngle = (anim.radarAngle + dt * 0.72) % (Math.PI * 2);

    var p = palette();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    renderPanelBackground(p);

    // Draw recessed circular dials
    layout.dials.forEach(function (d) {
      var active = hoveredId && hoveredId.indexOf("wp-") === 0 && d.type === "radar";
      if (d.type === "spd") drawAirspeedDial(d, p, active);
      else if (d.type === "horizon") drawHorizonDial(d, p, active);
      else if (d.type === "alt") drawAltimeterDial(d, p, active);
      else if (d.type === "radar") drawRadarCompass(d, p, active);
    });

    // Draw physical bays & objects
    if (layout.binder) drawBinderTabs(layout.binder, p, hoveredId === layout.binder.id);
    layout.switches.forEach(function (sw) { drawToggleSwitch(sw, p, hoveredId === sw.id); });
    if (layout.tower) drawTowerRail(layout.tower, p, hoveredId === layout.tower.id);
    layout.strips.forEach(function (st) { drawFlightStrip(st, p, hoveredId === st.id); });
    if (layout.notam) drawNotamSticky(layout.notam, p, hoveredId === layout.notam.id);
    if (layout.plate) drawTailPlate(layout.plate, p, hoveredId === layout.plate.id);
    if (layout.debrief) drawDebriefSheet(layout.debrief, p, hoveredId === layout.debrief.id);

    rafId = requestAnimationFrame(frame);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    layout = computeLayout();
    syncHitLayer();
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });
  window.addEventListener("pointerleave", function () {
    pointer.active = false;
  });

  // Re-bake grain when theme flips
  var mo = new MutationObserver(function () {
    buildGrainTexture();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  buildGrainTexture();
  resize();
  rafId = requestAnimationFrame(frame);
})();
