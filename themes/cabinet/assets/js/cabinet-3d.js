/* ==========================================================================
   Cabinet (《珍奇柜》) — Tactile Overhead Three.js 0.158.0 PBR Scene
   Author: 陈知予 (Chloe) · Zero External CDN
   ========================================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('cabinet-canvas');
  var fallbackEl = document.getElementById('cabinet-fallback');
  var tooltipEl = document.getElementById('specimen-tooltip');
  var tooltipCode = document.getElementById('tooltip-code');
  var tooltipTitle = document.getElementById('tooltip-title');
  var tooltipSub = document.getElementById('tooltip-sub');

  var postsData = [];
  try {
    var rawPosts = document.getElementById('cabinet-posts-data');
    if (rawPosts && rawPosts.textContent.trim()) {
      postsData = JSON.parse(rawPosts.textContent);
    }
  } catch (e) {
    postsData = [];
  }

  function showFallback() {
    if (canvas) canvas.style.display = 'none';
    if (fallbackEl) fallbackEl.hidden = false;
  }

  if (!canvas || typeof window.THREE === 'undefined') {
    showFallback();
    return;
  }

  // Verify WebGL availability gracefully
  var testGl = null;
  try {
    testGl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  } catch (e) {
    testGl = null;
  }
  if (!testGl) {
    showFallback();
    return;
  }

  var THREE = window.THREE;

  /* ------------------------------------------------------------------------
     Deterministic PRNG for procedural grain & botanical details
     ------------------------------------------------------------------------ */
  function mulberry32(seed) {
    return function () {
      var t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------------
     Procedural High-Res PBR Canvas Texture Generators
     ------------------------------------------------------------------------ */
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function toTexture(c, isColor, repeatX, repeatY) {
    var tex = new THREE.CanvasTexture(c);
    if (isColor && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (isColor && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // 1. Rich Oiled Walnut Wood Grain (Color + Bump + Roughness)
  function createWalnutTextures(seed, baseHex, darkHex, warmHex, rx, ry) {
    var w = 512, h = 512;
    var cColor = makeCanvas(w, h);
    var cBump = makeCanvas(w, h);
    var cRough = makeCanvas(w, h);
    var ctx = cColor.getContext('2d');
    var btx = cBump.getContext('2d');
    var rtx = cRough.getContext('2d');
    var rng = mulberry32(seed || 42);

    // Base oiled walnut tone
    ctx.fillStyle = baseHex || '#422716';
    ctx.fillRect(0, 0, w, h);
    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, w, h);
    rtx.fillStyle = '#757575';
    rtx.fillRect(0, 0, w, h);

    // Broad warm/dark sapwood bands
    for (var i = 0; i < 42; i++) {
      var yBase = (i / 42) * h;
      var grad = ctx.createLinearGradient(0, yBase - 30, 0, yBase + 30);
      var warm = rng() > 0.45;
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, warm ? (warmHex || 'rgba(116,69,36,0.34)') : (darkHex || 'rgba(26,13,6,0.42)'));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, yBase - 30, w, 60);
    }

    // Organic flowing walnut grain lines
    var knotX = w * (0.28 + rng() * 0.44);
    var knotY = h * (0.25 + rng() * 0.5);
    var knotR = 45 + rng() * 35;

    for (var g = 0; g < 180; g++) {
      var y0 = (g / 340) * h + (rng() - 0.5) * 4;
      var amp = 4 + rng() * 14;
      var freq = 0.004 + rng() * 0.009;
      var phase = rng() * Math.PI * 2;
      var lw = 0.6 + rng() * 2.4;
      var isDark = rng() > 0.25;

      ctx.beginPath();
      btx.beginPath();
      rtx.beginPath();
      for (var x = 0; x <= w; x += 16) {
        var dx = x - knotX;
        var dy0 = y0 - knotY;
        var dist = Math.sqrt(dx * dx * 0.18 + dy0 * dy0);
        var deflect = dist < knotR * 2.6 ? Math.sin((1 - dist / (knotR * 2.6)) * Math.PI) * (dy0 > 0 ? 18 : -18) : 0;
        var y = y0 + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 2.1 + phase) * (amp * 0.35) + deflect;
        if (x === 0) {
          ctx.moveTo(x, y);
          btx.moveTo(x, y);
          rtx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
          btx.lineTo(x, y);
          rtx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = isDark ? 'rgba(20, 10, 4, ' + (0.12 + rng() * 0.28).toFixed(2) + ')' : 'rgba(138, 86, 46, ' + (0.08 + rng() * 0.18).toFixed(2) + ')';
      ctx.lineWidth = lw;
      ctx.stroke();

      btx.strokeStyle = isDark ? 'rgba(40,40,40,0.38)' : 'rgba(190,190,190,0.22)';
      btx.lineWidth = lw;
      btx.stroke();

      rtx.strokeStyle = isDark ? 'rgba(150,150,150,0.3)' : 'rgba(70,70,70,0.25)';
      rtx.lineWidth = lw;
      rtx.stroke();
    }

    // Subtle knot rings
    for (var k = 1; k <= 7; k++) {
      ctx.beginPath();
      ctx.ellipse(knotX, knotY, k * 14, k * 5.2, 0.06, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(18, 9, 4, ' + (0.28 - k * 0.03).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Fine wood pores
    for (var p = 0; p < 700; p++) {
      var px = rng() * w;
      var py = rng() * h;
      var plen = 6 + rng() * 20;
      ctx.fillStyle = 'rgba(12,6,3,0.18)';
      ctx.fillRect(px, py, plen, 1.1);
      btx.fillStyle = 'rgba(20,20,20,0.45)';
      btx.fillRect(px, py, plen, 1.1);
    }

    // Soft satin oil sheen patch
    var sheen = ctx.createRadialGradient(w * 0.3, h * 0.25, 20, w * 0.45, h * 0.45, w * 0.72);
    sheen.addColorStop(0, 'rgba(255,212,155,0.11)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    return {
      map: toTexture(cColor, true, rx, ry),
      bumpMap: toTexture(cBump, false, rx, ry),
      roughnessMap: toTexture(cRough, false, rx, ry)
    };
  }

  // 2. Brushed Tarnished Brass
  function createBrassTextures(seed) {
    var w = 512, h = 512;
    var cColor = makeCanvas(w, h);
    var cRough = makeCanvas(w, h);
    var ctx = cColor.getContext('2d');
    var rtx = cRough.getContext('2d');
    var rng = mulberry32(seed || 77);

    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#d2aa56');
    grad.addColorStop(0.5, '#b88d3c');
    grad.addColorStop(1, '#8c6626');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    rtx.fillStyle = '#555555';
    rtx.fillRect(0, 0, w, h);

    for (var i = 0; i < 650; i++) {
      var y = rng() * h;
      var a = 0.04 + rng() * 0.14;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,232,175,' + a.toFixed(2) + ')' : 'rgba(65,44,12,' + a.toFixed(2) + ')';
      ctx.fillRect(0, y, w, 1 + rng() * 1.2);
      rtx.fillStyle = rng() > 0.5 ? 'rgba(130,130,130,0.2)' : 'rgba(40,40,40,0.22)';
      rtx.fillRect(0, y, w, 1);
    }

    return {
      map: toTexture(cColor, true, 1, 1),
      roughnessMap: toTexture(cRough, false, 1, 1)
    };
  }

  // 3. Green Felt / Baize Drawer Liner
  function createFeltTextures(baseColor, rx, ry) {
    var w = 512, h = 512;
    var cColor = makeCanvas(w, h);
    var cBump = makeCanvas(w, h);
    var ctx = cColor.getContext('2d');
    var btx = cBump.getContext('2d');
    var rng = mulberry32(101);

    ctx.fillStyle = baseColor || '#1e3e2f';
    ctx.fillRect(0, 0, w, h);
    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, w, h);

    for (var i = 0; i < 5500; i++) {
      var x = rng() * w;
      var y = rng() * h;
      var v = rng();
      ctx.fillStyle = v > 0.5 ? 'rgba(66,112,85,0.20)' : 'rgba(12,26,18,0.24)';
      ctx.fillRect(x, y, 2, 1.5);
      var bv = Math.floor(70 + v * 120);
      btx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
      btx.fillRect(x, y, 1.5, 1.5);
    }

    // Subtle soft dark edge vignette for recessed drawer feeling
    var vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.65);
    vig.addColorStop(0, 'rgba(255,255,255,0.04)');
    vig.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    return {
      map: toTexture(cColor, true, rx || 1, ry || 1),
      bumpMap: toTexture(cBump, false, rx || 1, ry || 1)
    };
  }

  // 4. Aged Cotton Parchment Specimen Card with Real Chinese Typography
  function createSpecimenCardTexture(post, idx) {
    var w = 512, h = 360;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    var rng = mulberry32(200 + idx * 31);

    // Parchment paper base
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f5ebd6');
    grad.addColorStop(0.55, '#ede0c2');
    grad.addColorStop(1, '#dfcda7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Cotton fibers
    for (var i = 0; i < 1800; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(130,98,55,0.06)' : 'rgba(255,250,235,0.12)';
      ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1);
    }

    // Double hairline naturalist border
    ctx.strokeStyle = 'rgba(72, 48, 28, 0.52)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(72, 48, 28, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Catalog number header
    ctx.fillStyle = '#7a4b25';
    ctx.font = '600 18px "Noto Sans Mono CJK SC", monospace';
    ctx.fillText('SPECIMEN NO.0' + (idx + 1), 42, 62);

    // Date on right
    var dateText = (post && post.date ? String(post.date) : '2026-12').slice(0, 10);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6c5239';
    ctx.font = '16px "Noto Sans Mono CJK SC", monospace';
    ctx.fillText(dateText, w - 42, 62);
    ctx.textAlign = 'left';

    // Divider line
    ctx.beginPath();
    ctx.moveTo(42, 78);
    ctx.lineTo(w - 42, 78);
    ctx.strokeStyle = 'rgba(110, 74, 38, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Post Title wrapped neatly
    var title = (post && post.title) ? post.title : '雨天午后的慢读练习';
    ctx.fillStyle = '#26180f';
    ctx.font = '600 32px "Noto Serif CJK SC", "Songti SC", serif';
    var maxW = w - 84;
    var lines = [];
    var cur = '';
    for (var ch = 0; ch < title.length; ch++) {
      var test = cur + title[ch];
      if (ctx.measureText(test).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = title[ch];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    lines.slice(0, 2).forEach(function (ln, li) {
      ctx.fillText(ln, 42, 134 + li * 48);
    });

    // Subtle botanical line sketch corner ornament
    ctx.strokeStyle = 'rgba(46, 86, 62, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w - 110, h - 55);
    ctx.quadraticCurveTo(w - 75, h - 105, w - 52, h - 135);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w - 76, h - 104, 14, 6, -0.7, 0, Math.PI * 2);
    ctx.ellipse(w - 92, h - 82, 11, 5, 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Faint ruled lines below title
    for (var r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(42, 240 + r * 26);
      ctx.lineTo(w - 140, 240 + r * 26);
      ctx.strokeStyle = 'rgba(92, 66, 38, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Small stamp footer
    ctx.fillStyle = '#8b3a2b';
    ctx.font = '600 17px "Noto Serif CJK SC", serif';
    ctx.fillText('知予札记', 42, h - 46);

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 5. Morocco Leather Ledger Cover Texture
  function createLeatherTexture() {
    var w = 512, h = 640;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    var rng = mulberry32(303);

    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#5a2b20');
    g.addColorStop(0.5, '#472018');
    g.addColorStop(1, '#31150f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Fine pebble leather grain
    for (var i = 0; i < 2500; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(130,68,50,0.14)' : 'rgba(15,6,4,0.22)';
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, 1 + rng() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold tooled borders
    ctx.strokeStyle = '#d3a956';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, w - 68, h - 68);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    // Gold-embossed Chinese title
    ctx.fillStyle = '#e2be70';
    ctx.textAlign = 'center';
    ctx.font = '600 42px "Noto Serif CJK SC", serif';
    ctx.fillText('野外科考', w / 2, 230);
    ctx.fillText('时序日志', w / 2, 290);
    ctx.font = '18px "Noto Sans Mono CJK SC", monospace';
    ctx.fillStyle = 'rgba(226,190,112,0.85)';
    ctx.fillText('ARCHIVES · 2025—2026', w / 2, 360);

    // Small compass emblem
    ctx.strokeStyle = '#d3a956';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, 460, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, 426);
    ctx.lineTo(w / 2 + 12, 460);
    ctx.lineTo(w / 2, 494);
    ctx.lineTo(w / 2 - 12, 460);
    ctx.closePath();
    ctx.fillStyle = '#d3a956';
    ctx.fill();

    return toTexture(c, true, 1, 1);
  }

  // 6. Wax Seal Monogram Texture (`知`)
  function createSealTexture() {
    var w = 256, h = 256;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(110, 100, 18, 128, 128, 124);
    g.addColorStop(0, '#c04e3d');
    g.addColorStop(0.65, '#963125');
    g.addColorStop(1, '#681c14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(245,195,175,0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f2cbb8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 96px "Noto Serif CJK SC", serif';
    ctx.fillText('知', 128, 134);

    return toTexture(c, true, 1, 1);
  }

  // 7. Cork Stopper Texture
  function createCorkTexture() {
    var w = 256, h = 256;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    var rng = mulberry32(404);
    ctx.fillStyle = '#b98d5f';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 1600; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(92,58,32,0.42)' : 'rgba(220,185,138,0.34)';
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 1 + rng() * 3);
    }
    return toTexture(c, true, 1, 1);
  }

  // 8. Etched Copper Taxonomy Tab Texture
  function createCopperTabTexture(label) {
    var w = 256, h = 112;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c87f55');
    g.addColorStop(0.5, '#a8603a');
    g.addColorStop(1, '#7c4123');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,215,180,0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#2d150a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 34px "Noto Serif CJK SC", serif';
    ctx.fillText(label, w / 2, h / 2 + 2);
    return toTexture(c, true, 1, 1);
  }

  // 9. Small Brass Label Holder Plate
  function createBrassPlateTexture(text) {
    var w = 256, h = 80;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#d4ad5b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2e6cb';
    ctx.fillRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#2b1a10';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 30px "Noto Serif CJK SC", serif';
    ctx.fillText(text, w / 2, h / 2 + 2);
    return toTexture(c, true, 1, 1);
  }

  /* ------------------------------------------------------------------------
     Renderer, Scene, Camera, Lighting
     ------------------------------------------------------------------------ */
  var renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a100a');
  scene.fog = new THREE.Fog('#1a100a', 18, 34);

  // Overhead naturalist's inspection angle (fills viewport cleanly with the cabinet)
  var baseCamPos = new THREE.Vector3(0, 10.6, 7.6);
  var baseLookAt = new THREE.Vector3(0, 0.25, 0.15);
  var camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Warm desk-lamp directional lighting
  var hemiLight = new THREE.HemisphereLight(0xe6decb, 0x2a1a10, 0.62);
  scene.add(hemiLight);

  var keyLight = new THREE.DirectionalLight(0xffe0ad, 2.55);
  keyLight.position.set(-7.5, 13.0, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -8.5;
  keyLight.shadow.camera.right = 8.5;
  keyLight.shadow.camera.top = 7.5;
  keyLight.shadow.camera.bottom = -7.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  var lampGlow = new THREE.PointLight(0xffcb78, 1.65, 18, 1.35);
  lampGlow.position.set(-5.2, 4.6, -2.4);
  scene.add(lampGlow);

  var rightFill = new THREE.PointLight(0xffd99e, 1.45, 16, 1.4);
  rightFill.position.set(5.4, 4.2, 1.8);
  scene.add(rightFill);

  var rimLight = new THREE.DirectionalLight(0xb5cbd8, 0.55);
  rimLight.position.set(8.0, 6.5, -5.5);
  scene.add(rimLight);

  /* ------------------------------------------------------------------------
     Shared PBR Materials
     ------------------------------------------------------------------------ */
  var walnutDeskTex = createWalnutTextures(11, '#2b180e', 'rgba(12,6,2,0.5)', 'rgba(84,48,25,0.3)', 2, 2);
  var walnutTex = createWalnutTextures(24, '#4e2e1a', 'rgba(22,11,5,0.45)', 'rgba(130,82,42,0.38)', 1, 1);
  var walnutTrimTex = createWalnutTextures(55, '#3b2112', 'rgba(16,8,3,0.48)', 'rgba(98,58,28,0.35)', 2, 1);
  var brassTex = createBrassTextures(77);
  var feltTex = createFeltTextures('#1d4131', 1, 1);
  var darkFeltTex = createFeltTextures('#163125', 1, 1);
  var leatherTex = createLeatherTexture();
  var corkTex = createCorkTexture();

  var matDesk = new THREE.MeshStandardMaterial({
    map: walnutDeskTex.map,
    bumpMap: walnutDeskTex.bumpMap,
    bumpScale: 0.04,
    roughnessMap: walnutDeskTex.roughnessMap,
    roughness: 0.58,
    metalness: 0.04
  });

  var matWalnut = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    bumpMap: walnutTex.bumpMap,
    bumpScale: 0.03,
    roughnessMap: walnutTex.roughnessMap,
    roughness: 0.44,
    metalness: 0.05
  });

  var matWalnutDark = new THREE.MeshStandardMaterial({
    map: walnutTrimTex.map,
    bumpMap: walnutTrimTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.42,
    metalness: 0.06
  });

  var matEbony = new THREE.MeshStandardMaterial({
    color: 0x1a1513,
    roughness: 0.28,
    metalness: 0.14
  });

  var matBrass = new THREE.MeshStandardMaterial({
    map: brassTex.map,
    roughnessMap: brassTex.roughnessMap,
    color: 0xe3bd6b,
    emissive: 0x1a1204,
    metalness: 0.84,
    roughness: 0.26
  });

  var matBrassDark = new THREE.MeshStandardMaterial({
    color: 0x936e2c,
    metalness: 0.85,
    roughness: 0.4
  });

  var matFelt = new THREE.MeshStandardMaterial({
    map: feltTex.map,
    bumpMap: feltTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.94,
    metalness: 0.0
  });

  var matFeltDark = new THREE.MeshStandardMaterial({
    map: darkFeltTex.map,
    bumpMap: darkFeltTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.95,
    metalness: 0.0
  });

  var matGlass = new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ee,
    transparent: true,
    opacity: 0.24,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.9,
    depthWrite: false
  });

  var matCork = new THREE.MeshStandardMaterial({
    map: corkTex,
    roughness: 0.92,
    metalness: 0.0
  });

  var matParchmentPlain = new THREE.MeshStandardMaterial({
    color: 0xefe2c6,
    roughness: 0.86,
    metalness: 0.0
  });

  var matLeather = new THREE.MeshStandardMaterial({
    map: leatherTex,
    roughness: 0.62,
    metalness: 0.08
  });

  var matLeatherSpine = new THREE.MeshStandardMaterial({
    color: 0x3b1811,
    roughness: 0.64,
    metalness: 0.06
  });

  var matPageBlock = new THREE.MeshStandardMaterial({
    color: 0xeadfc3,
    roughness: 0.88,
    metalness: 0.0
  });

  var matRibbon = new THREE.MeshStandardMaterial({
    color: 0x8b2824,
    roughness: 0.72,
    metalness: 0.05
  });

  var matInk = new THREE.MeshStandardMaterial({
    color: 0x161116,
    roughness: 0.12,
    metalness: 0.2
  });

  /* ------------------------------------------------------------------------
     Interactive Registry
     ------------------------------------------------------------------------ */
  var interactives = [];
  var hoverTargets = [];

  function registerInteractive(group, meta, hoverAnim) {
    group.userData.cabinetMeta = meta;
    group.userData.basePos = group.position.clone();
    group.userData.baseRot = group.rotation.clone();
    group.userData.hoverAmount = 0;
    group.userData.hoverAnim = hoverAnim || { y: 0.14, z: 0.0, rotX: 0 };
    interactives.push(group);
    group.traverse(function (child) {
      if (child.isMesh) {
        child.userData.parentInteractive = group;
        if (!meta.skipShadow) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
        hoverTargets.push(child);
      }
    });
  }

  function addBox(parent, w, h, d, mat, x, y, z, rx, ry, rz) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addBrassCupPull(parent, x, y, z, rotY) {
    var pull = new THREE.Group();
    pull.position.set(x, y, z);
    if (rotY) pull.rotation.y = rotY;
    var plate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.05), matBrass);
    plate.castShadow = true;
    pull.add(plate);
    var cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.18, 20, 1, false, 0, Math.PI),
      matBrass
    );
    cup.rotation.z = Math.PI / 2;
    cup.rotation.x = Math.PI / 2;
    cup.position.set(0, -0.02, 0.08);
    cup.castShadow = true;
    pull.add(cup);
    parent.add(pull);
    return pull;
  }

  function addBrassCornerBracket(parent, x, y, z, sx, sz) {
    var b = new THREE.Group();
    b.position.set(x, y, z);
    addBox(b, 0.42, 0.06, 0.08, matBrass, sx * -0.17, 0, 0);
    addBox(b, 0.08, 0.06, 0.42, matBrass, 0, 0, sz * -0.17);
    var rivet = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), matBrassDark);
    rivet.position.set(sx * -0.07, 0.03, sz * -0.07);
    b.add(rivet);
    parent.add(b);
  }

  /* ------------------------------------------------------------------------
     1. Surrounding Walnut Desk Surface & Main Cabinet Box Frame
     ------------------------------------------------------------------------ */
  var desk = new THREE.Mesh(new THREE.PlaneGeometry(42, 32), matDesk);
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.35;
  desk.receiveShadow = true;
  scene.add(desk);

  var cabinet = new THREE.Group();
  scene.add(cabinet);

  var cabW = 11.4;
  var cabD = 6.9;

  // Outer recessed tray base
  addBox(cabinet, cabW, 0.46, cabD, matWalnutDark, 0, -0.12, 0);
  // Subtle green felt bottom inlay inside side bays
  addBox(cabinet, cabW - 0.8, 0.04, cabD - 0.8, matFeltDark, 0, 0.12, 0);

  // Outer walnut molded walls
  var wallH = 1.02;
  var wallT = 0.38;
  addBox(cabinet, cabW, wallH, wallT, matWalnut, 0, 0.36, -cabD / 2 + wallT / 2); // back
  addBox(cabinet, cabW, 0.72, wallT, matWalnut, 0, 0.21, cabD / 2 - wallT / 2);   // front lip
  addBox(cabinet, wallT, wallH, cabD, matWalnut, -cabW / 2 + wallT / 2, 0.36, 0); // left
  addBox(cabinet, wallT, wallH, cabD, matWalnut, cabW / 2 - wallT / 2, 0.36, 0);  // right

  // Brass corner brackets on outer cabinet frame
  addBrassCornerBracket(cabinet, -cabW / 2 + 0.05, 0.72, -cabD / 2 + 0.05, -1, -1);
  addBrassCornerBracket(cabinet, cabW / 2 - 0.05, 0.72, -cabD / 2 + 0.05, 1, -1);
  addBrassCornerBracket(cabinet, -cabW / 2 + 0.05, 0.56, cabD / 2 - 0.05, -1, 1);
  addBrassCornerBracket(cabinet, cabW / 2 - 0.05, 0.56, cabD / 2 - 0.05, 1, 1);

  // Upper molded gallery shelf divider (separates /links/ curiosities row)
  addBox(cabinet, cabW - 0.7, 0.16, 1.48, matWalnut, 0, 0.62, -2.36);
  addBox(cabinet, cabW - 0.7, 0.06, 0.08, matBrass, 0, 0.71, -1.62); // front brass gallery lip

  // Internal walnut compartment dividers
  addBox(cabinet, 0.18, 0.56, 4.65, matWalnutDark, -2.75, 0.38, 0.74);
  addBox(cabinet, 0.18, 0.56, 4.65, matWalnutDark, 2.55, 0.38, 0.74);
  // Left horizontal divider (separates vials from ledger)
  addBox(cabinet, 2.55, 0.44, 0.16, matWalnutDark, -4.08, 0.32, -0.15);
  // Right horizontal dividers
  addBox(cabinet, 2.75, 0.42, 0.16, matWalnutDark, 4.02, 0.32, -0.2);
  addBox(cabinet, 2.75, 0.42, 0.16, matWalnutDark, 4.02, 0.32, 1.38);

  /* ------------------------------------------------------------------------
     OBJ-01: Central Open Glass-Topped Specimen Drawer → /post/ (+ top posts)
     ------------------------------------------------------------------------ */
  var specimenDrawer = new THREE.Group();
  specimenDrawer.position.set(-0.1, 0.18, 0.78);
  cabinet.add(specimenDrawer);

  // Drawer frame
  addBox(specimenDrawer, 4.92, 0.12, 3.92, matWalnut, 0, 0.06, 0);
  addBox(specimenDrawer, 4.58, 0.05, 3.58, matFelt, 0, 0.14, 0);
  addBox(specimenDrawer, 4.92, 0.34, 0.16, matWalnut, 0, 0.24, -1.88);
  addBox(specimenDrawer, 4.92, 0.34, 0.16, matWalnut, 0, 0.24, 1.88);
  addBox(specimenDrawer, 0.16, 0.34, 3.92, matWalnut, -2.38, 0.24, 0);
  addBox(specimenDrawer, 0.16, 0.34, 3.92, matWalnut, 2.38, 0.24, 0);

  // Brass cup pull on front edge of central drawer
  addBrassCupPull(specimenDrawer, 0, 0.25, 1.98, 0);

  // Faint brass divider lines on green felt bed
  addBox(specimenDrawer, 4.44, 0.015, 0.03, matBrassDark, 0, 0.17, 0.0);
  addBox(specimenDrawer, 0.03, 0.015, 3.44, matBrassDark, 0, 0.17, 0.0);

  registerInteractive(
    specimenDrawer,
    {
      code: 'CAB-01',
      title: '中央标本抽屉 · 文章总览',
      sub: '点击打开全部文章，或直点卡片阅读',
      href: (window.CABINET_BLOG_URL || '/post/')
    },
    { y: 0.08, z: 0.32 }
  );

  // 4 Pinned Parchment Essay Cards (top cards route straight to recent posts!)
  var cardPositions = [
    { x: -1.12, z: -0.84, rot: -0.05 },
    { x: 1.12, z: -0.84, rot: 0.04 },
    { x: -1.12, z: 0.86, rot: 0.03 },
    { x: 1.12, z: 0.86, rot: -0.04 }
  ];

  cardPositions.forEach(function (cp, idx) {
    var post = postsData[idx] || {
      title: ['雨天午后的慢读练习', '书桌与器物：胡桃木与黄铜', '辞掉书店工作那天', '阳台番茄熟了'][idx],
      date: '2026-12-2' + (8 - idx * 3),
      href: (window.CABINET_BLOG_URL || '/post/')
    };
    var cardGroup = new THREE.Group();
    cardGroup.position.set(cp.x, 0.20, cp.z);
    cardGroup.rotation.y = cp.rot;

    var cardMat = new THREE.MeshStandardMaterial({
      map: createSpecimenCardTexture(post, idx),
      roughness: 0.84,
      metalness: 0.02
    });
    var cardMesh = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.028, 1.38), cardMat);
    cardMesh.castShadow = true;
    cardMesh.receiveShadow = true;
    cardGroup.add(cardMesh);

    // Tiny brass dome pin at top center
    var pinStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), matBrassDark);
    pinStem.position.set(0, 0.06, -0.56);
    cardGroup.add(pinStem);
    var pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), matBrass);
    pinHead.position.set(0, 0.13, -0.56);
    pinHead.castShadow = true;
    cardGroup.add(pinHead);

    specimenDrawer.add(cardGroup);
    registerInteractive(
      cardGroup,
      {
        code: 'NO.0' + (idx + 1),
        title: post.title,
        sub: (post.date ? post.date + ' · ' : '') + '点击阅读标本文章',
        href: post.href || (window.CABINET_BLOG_URL || '/post/')
      },
      { y: 0.22, z: 0 }
    );
  });

  // Lifted beveled brass-framed glass cover resting slightly ajar over upper edge
  var glassLid = new THREE.Group();
  glassLid.position.set(0.0, 0.46, -1.80);
  glassLid.rotation.x = -0.18;
  var glassPane = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.04, 0.48), matGlass);
  glassLid.add(glassPane);
  // Thin brass frame edge around glass pane
  addBox(glassLid, 4.72, 0.06, 0.06, matBrass, 0, 0, 0.25);
  addBox(glassLid, 4.72, 0.06, 0.06, matBrass, 0, 0, -0.25);
  addBox(glassLid, 0.06, 0.06, 0.54, matBrass, -2.33, 0, 0);
  addBox(glassLid, 0.06, 0.06, 0.54, matBrass, 2.33, 0, 0);
  specimenDrawer.add(glassLid);

  /* ------------------------------------------------------------------------
     OBJ-02: Leather-Bound Brass-Clasped Field Ledger → /archives/
     ------------------------------------------------------------------------ */
  var ledgerGroup = new THREE.Group();
  ledgerGroup.position.set(-4.08, 0.24, 1.38);
  ledgerGroup.rotation.y = 0.06;
  cabinet.add(ledgerGroup);

  // Back cover
  addBox(ledgerGroup, 2.02, 0.08, 2.52, matLeatherSpine, 0, 0.04, 0);
  // Cream page block
  addBox(ledgerGroup, 1.9, 0.34, 2.38, matPageBlock, 0.03, 0.25, 0);
  // Front leather cover
  addBox(ledgerGroup, 2.02, 0.09, 2.52, matLeather, 0, 0.46, 0);
  // Spine ribs
  for (var rib = -2; rib <= 2; rib++) {
    addBox(ledgerGroup, 0.14, 0.54, 0.1, matLeatherSpine, -1.0, 0.25, rib * 0.46);
    addBox(ledgerGroup, 0.04, 0.54, 0.05, matBrass, -1.06, 0.25, rib * 0.46);
  }
  // Twin brass clasps on right fore-edge
  [-0.65, 0.65].forEach(function (cz) {
    addBox(ledgerGroup, 0.26, 0.08, 0.22, matBrass, 0.94, 0.52, cz);
    addBox(ledgerGroup, 0.07, 0.44, 0.16, matBrass, 1.03, 0.3, cz);
    var stud = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), matBrassDark);
    stud.position.set(0.86, 0.56, cz);
    ledgerGroup.add(stud);
  });
  // Burgundy silk bookmark ribbon peeking out bottom
  addBox(ledgerGroup, 0.14, 0.025, 0.55, matRibbon, 0.2, 0.12, 1.38, 0.08, 0.12, 0);

  registerInteractive(
    ledgerGroup,
    {
      code: 'CAB-02',
      title: '野外科考日志 · 时序归档',
      sub: '按年份装订的文章总账',
      href: '/archives/'
    },
    { y: 0.24, z: 0.12 }
  );

  /* ------------------------------------------------------------------------
     OBJ-03: Cluster of Tiny Corked Glass Vials with Rolled Paper Slips → /memos/
     ------------------------------------------------------------------------ */
  var vialsGroup = new THREE.Group();
  vialsGroup.position.set(-4.08, 0.18, -0.88);
  cabinet.add(vialsGroup);

  // Small stepped wooden rack
  addBox(vialsGroup, 2.15, 0.22, 0.92, matWalnut, 0, 0.11, -0.04);
  addBox(vialsGroup, 2.15, 0.06, 0.92, matBrassDark, 0, 0.23, -0.04);

  var vialOffsets = [
    { x: -0.78, h: 0.88, z: -0.14 },
    { x: -0.39, h: 0.72, z: 0.08 },
    { x: 0.0, h: 0.96, z: -0.12 },
    { x: 0.39, h: 0.78, z: 0.09 },
    { x: 0.78, h: 0.84, z: -0.10 }
  ];
  vialOffsets.forEach(function (v, vi) {
    var vial = new THREE.Group();
    vial.position.set(v.x, 0.26, v.z);
    vial.rotation.z = (vi % 2 === 0 ? 1 : -1) * 0.03;

    // Rolled parchment note inside glass vial
    var slip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, v.h * 0.62, 12),
      matParchmentPlain
    );
    slip.position.y = v.h * 0.35;
    slip.rotation.z = 0.08;
    vial.add(slip);

    // Outer glass body
    var body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, v.h, 18),
      matGlass
    );
    body.position.y = v.h / 2;
    vial.add(body);

    // Glass shoulder & neck
    var neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.14, 0.16, 16),
      matGlass
    );
    neck.position.y = v.h + 0.06;
    vial.add(neck);

    // Cork stopper
    var cork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.085, 0.2, 14),
      matCork
    );
    cork.position.y = v.h + 0.18;
    cork.castShadow = true;
    vial.add(cork);

    // Brass rim ring on bottle neck
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.016, 8, 18),
      matBrass
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = v.h + 0.08;
    vial.add(ring);

    vialsGroup.add(vial);
  });

  registerInteractive(
    vialsGroup,
    {
      code: 'CAB-03',
      title: '软木塞玻璃药瓶 · 瓶笺随记',
      sub: '收纳日常碎片与即兴念头',
      href: '/memos/'
    },
    { y: 0.22, z: 0 }
  );

  /* ------------------------------------------------------------------------
     OBJ-04: Brass Tray of Pinned Tags / Engraved Copper Markers → /tags/
     ------------------------------------------------------------------------ */
  var tagsTrayGroup = new THREE.Group();
  tagsTrayGroup.position.set(4.02, 0.18, 0.6);
  cabinet.add(tagsTrayGroup);

  // Brass rimmed dish
  addBox(tagsTrayGroup, 2.24, 0.08, 1.24, matBrassDark, 0, 0.04, 0);
  addBox(tagsTrayGroup, 2.02, 0.06, 1.02, matFeltDark, 0, 0.08, 0);
  addBox(tagsTrayGroup, 2.24, 0.2, 0.08, matBrass, 0, 0.12, -0.58);
  addBox(tagsTrayGroup, 2.24, 0.2, 0.08, matBrass, 0, 0.12, 0.58);
  addBox(tagsTrayGroup, 0.08, 0.2, 1.24, matBrass, -1.08, 0.12, 0);
  addBox(tagsTrayGroup, 0.08, 0.2, 1.24, matBrass, 1.08, 0.12, 0);

  // 4 engraved copper taxonomy tabs
  var tabLabels = ['生活', '慢读', '器物', '诗记'];
  tabLabels.forEach(function (lbl, ti) {
    var tabMat = new THREE.MeshStandardMaterial({
      map: createCopperTabTexture(lbl),
      metalness: 0.72,
      roughness: 0.34
    });
    var tab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.34), tabMat);
    var col = ti % 2;
    var row = Math.floor(ti / 2);
    tab.position.set(-0.46 + col * 0.92, 0.15 + ti * 0.015, -0.22 + row * 0.44);
    tab.rotation.y = (ti % 2 === 0 ? -0.1 : 0.09);
    tab.castShadow = true;
    tagsTrayGroup.add(tab);

    var pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), matBrass);
    pin.position.set(tab.position.x - 0.28, tab.position.y + 0.03, tab.position.z);
    tagsTrayGroup.add(pin);
  });

  registerInteractive(
    tagsTrayGroup,
    {
      code: 'CAB-04',
      title: '红铜标签托盘 · 标签索引',
      sub: '按主题铜牌检索馆藏内容',
      href: '/tags/'
    },
    { y: 0.22, z: 0.08 }
  );

  /* ------------------------------------------------------------------------
     OBJ-05: Stacked Wooden Index Compartments → /categories/
     ------------------------------------------------------------------------ */
  var catGroup = new THREE.Group();
  catGroup.position.set(4.02, 0.18, -0.92);
  cabinet.add(catGroup);

  var catLabels = ['随笔', '器物', '游记'];
  for (var d = 0; d < 3; d++) {
    var drawerBox = new THREE.Group();
    drawerBox.position.set(0, d * 0.27 + 0.13, d === 1 ? 0.14 : 0);
    addBox(drawerBox, 2.26, 0.24, 1.02, matWalnut, 0, 0, 0);
    // Recessed brass label plate on front
    var plateMat = new THREE.MeshStandardMaterial({
      map: createBrassPlateTexture(catLabels[d]),
      roughness: 0.32,
      metalness: 0.65
    });
    var plate = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.17, 0.04), plateMat);
    plate.position.set(0, 0.02, 0.52);
    drawerBox.add(plate);
    if (d === 2) {
      var topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 0.34), plateMat);
      topPlate.position.set(0, 0.135, 0.18);
      drawerBox.add(topPlate);
    }
    // Tiny brass knob pulls on sides
    [-0.74, 0.74].forEach(function (kx) {
      var knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), matBrass);
      knob.position.set(kx, 0.0, 0.54);
      drawerBox.add(knob);
    });
    catGroup.add(drawerBox);
  }

  registerInteractive(
    catGroup,
    {
      code: 'CAB-05',
      title: '胡桃木索引抽屉 · 卷册分类',
      sub: '三层木质分类抽屉格',
      href: '/categories/'
    },
    { y: 0.16, z: 0.22 }
  );

  /* ------------------------------------------------------------------------
     OBJ-06: Row of Polished Brass/Glass Curiosities on Upper Shelf → /links/
     ------------------------------------------------------------------------ */
  var shelfGroup = new THREE.Group();
  shelfGroup.position.set(0, 0.71, -2.36);
  cabinet.add(shelfGroup);

  // Curio 1: Brass astrolabe ring on pedestal
  var astro = new THREE.Group();
  astro.position.set(-3.6, 0, 0);
  astro.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.12, 20), matBrassDark));
  var ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 12, 32), matBrass);
  ring1.position.y = 0.52;
  astro.add(ring1);
  var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 10, 28), matBrass);
  ring2.position.y = 0.52;
  ring2.rotation.y = Math.PI / 3;
  astro.add(ring2);
  shelfGroup.add(astro);

  // Curio 2: Glass cloche dome over golden botanical sprig
  var cloche1 = new THREE.Group();
  cloche1.position.set(-1.3, 0, 0);
  var base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.12, 24), matEbony);
  base1.position.y = 0.06;
  cloche1.add(base1);
  var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.62, 8), matBrass);
  stem.position.y = 0.4;
  stem.rotation.z = 0.12;
  cloche1.add(stem);
  var orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matBrass);
  orb.position.set(-0.04, 0.72, 0);
  cloche1.add(orb);
  var dome1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.78, 24, 1, true), matGlass);
  dome1.position.y = 0.5;
  cloche1.add(dome1);
  var cap1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), matGlass);
  cap1.position.y = 0.89;
  cloche1.add(cap1);
  shelfGroup.add(cloche1);

  // Curio 3: Brass miniature globe finial
  var globeG = new THREE.Group();
  globeG.position.set(1.2, 0, 0);
  var gBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.16, 20), matWalnutDark);
  gBase.position.y = 0.08;
  globeG.add(gBase);
  var gSphere = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), matFelt);
  gSphere.position.y = 0.58;
  globeG.add(gSphere);
  var gMeridian = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 10, 28), matBrass);
  gMeridian.position.y = 0.58;
  gMeridian.rotation.z = 0.35;
  globeG.add(gMeridian);
  shelfGroup.add(globeG);

  // Curio 4: Brass bell & crystal prism
  var bellG = new THREE.Group();
  bellG.position.set(3.55, 0, 0);
  var bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.38, 0.58, 20), matBrass);
  bellBody.position.y = 0.3;
  bellG.add(bellBody);
  var bellHandle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), matEbony);
  bellHandle.position.y = 0.68;
  bellG.add(bellHandle);
  shelfGroup.add(bellG);

  registerInteractive(
    shelfGroup,
    {
      code: 'CAB-06',
      title: '上层珍品架 · 邻窗友链',
      sub: '玻璃钟罩下的同行收藏家',
      href: '/links/'
    },
    { y: 0.14, z: 0 }
  );

  /* ------------------------------------------------------------------------
     OBJ-07: Round Brass Magnifying Glass Over Monogrammed Wax Seal → /about/
     ------------------------------------------------------------------------ */
  var aboutGroup = new THREE.Group();
  aboutGroup.position.set(2.96, 0.18, 2.02);
  cabinet.add(aboutGroup);

  // Small square parchment card under the seal
  var sealCard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.025, 0.96), matParchmentPlain);
  sealCard.position.set(0.0, 0.02, 0.0);
  sealCard.rotation.y = -0.08;
  aboutGroup.add(sealCard);

  // Cinnabar wax seal stamped with `知`
  var sealMat = new THREE.MeshStandardMaterial({
    map: createSealTexture(),
    roughness: 0.42,
    metalness: 0.05
  });
  var seal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.07, 24), sealMat);
  seal.position.set(0, 0.06, 0);
  seal.rotation.y = -Math.PI / 2;
  seal.castShadow = true;
  aboutGroup.add(seal);

  // Brass magnifying glass resting right above the seal
  var mag = new THREE.Group();
  mag.position.set(0.0, 0.24, 0.02);
  mag.rotation.set(0.08, -0.58, 0.06);
  var magRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 16, 36), matBrass);
  magRim.rotation.x = Math.PI / 2;
  mag.add(magRim);
  var magLens = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 30), matGlass);
  mag.add(magLens);
  var magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.88, 14), matEbony);
  magHandle.rotation.z = Math.PI / 2;
  magHandle.position.set(0.88, 0, 0);
  mag.add(magHandle);
  var magFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.14, 14), matBrass);
  magFerrule.rotation.z = Math.PI / 2;
  magFerrule.position.set(0.48, 0, 0);
  mag.add(magFerrule);
  aboutGroup.add(mag);

  registerInteractive(
    aboutGroup,
    {
      code: 'CAB-07',
      title: '黄铜放大镜与火漆印 · 关于此柜',
      sub: '馆长陈知予与馆藏简介',
      href: '/about/'
    },
    { y: 0.22, z: 0 }
  );

  /* ------------------------------------------------------------------------
     OBJ-08: Inlaid Ebony & Brass Writing Box / Inkwell → /guestbook/
     ------------------------------------------------------------------------ */
  var inkGroup = new THREE.Group();
  inkGroup.position.set(4.56, 0.18, 2.04);
  cabinet.add(inkGroup);

  // Small inlaid ebony box base
  addBox(inkGroup, 1.48, 0.22, 1.06, matEbony, 0, 0.11, 0);
  // Brass inlay border trim
  addBox(inkGroup, 1.5, 0.03, 0.04, matBrass, 0, 0.22, -0.51);
  addBox(inkGroup, 1.5, 0.03, 0.04, matBrass, 0, 0.22, 0.51);
  addBox(inkGroup, 0.04, 0.03, 1.06, matBrass, -0.73, 0.22, 0);
  addBox(inkGroup, 0.04, 0.03, 1.06, matBrass, 0.73, 0.22, 0);

  // Faceted glass inkwell with dark sepia ink
  var bottle = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.48), matGlass);
  bottle.position.set(-0.24, 0.4, 0);
  inkGroup.add(bottle);
  var inkCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), matInk);
  inkCore.position.set(-0.24, 0.35, 0);
  inkGroup.add(inkCore);
  var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.12, 18), matBrass);
  cap.position.set(-0.24, 0.64, 0);
  inkGroup.add(cap);

  // Dip pen with brass nib resting diagonally
  var pen = new THREE.Group();
  pen.position.set(0.18, 0.30, 0.06);
  pen.rotation.set(0, -0.45, Math.PI / 2 - 0.18);
  var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.044, 1.24, 12), matWalnutDark);
  pen.add(shaft);
  var nib = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.2, 8), matBrass);
  nib.position.y = 0.7;
  pen.add(nib);
  inkGroup.add(pen);

  registerInteractive(
    inkGroup,
    {
      code: 'CAB-08',
      title: '乌木镶铜墨盒 · 访客登记',
      sub: '蘸墨留名，进入留言板',
      href: '/guestbook/'
    },
    { y: 0.2, z: 0.08 }
  );

  /* ------------------------------------------------------------------------
     Raycasting, Hover Elevation & Gentle Mouse Parallax
     ------------------------------------------------------------------------ */
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(-10, -10);
  var normMouse = { x: 0, y: 0 };
  var activeObj = null;

  function setTooltip(meta, clientX, clientY) {
    if (!tooltipEl) return;
    if (!meta) {
      tooltipEl.classList.remove('is-visible');
      return;
    }
    tooltipCode.textContent = meta.code || '';
    tooltipTitle.textContent = meta.title || '';
    tooltipSub.textContent = meta.sub || '';
    tooltipEl.classList.add('is-visible');
  }

  function updatePointer(ev) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    normMouse.x = pointer.x;
    normMouse.y = pointer.y;

    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(hoverTargets, false);
    if (hits.length > 0) {
      var found = hits[0].object.userData.parentInteractive;
      if (found && found !== activeObj) {
        activeObj = found;
        canvas.style.cursor = 'pointer';
        setTooltip(found.userData.cabinetMeta, ev.clientX, ev.clientY);
      }
    } else if (activeObj) {
      activeObj = null;
      canvas.style.cursor = 'grab';
      setTooltip(null);
    }
  }

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerleave', function () {
    activeObj = null;
    normMouse.x = 0;
    normMouse.y = 0;
    setTooltip(null);
  });

  canvas.addEventListener('click', function (ev) {
    updatePointer(ev);
    if (activeObj && activeObj.userData.cabinetMeta && activeObj.userData.cabinetMeta.href) {
      window.location.href = activeObj.userData.cabinetMeta.href;
    }
  });

  /* ------------------------------------------------------------------------
     Resize Handling & Animation Loop
     ------------------------------------------------------------------------ */
  function onResize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    camera.aspect = w / h;
    // Slightly widen FOV distance on narrower viewports so full cabinet stays visible
    var fit = w / h < 1.35 ? 1.18 : 1.0;
    baseCamPos.set(0, 10.6 * fit, 7.6 * fit);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);
  onResize();

  var frameCount = 0;
  function renderFrame() {
    frameCount++;
    // Subtle overhead parallax sway
    var targetX = baseCamPos.x + normMouse.x * 0.55;
    var targetY = baseCamPos.y - normMouse.y * 0.25;
    var targetZ = baseCamPos.z + normMouse.y * 0.35;
    camera.position.x += (targetX - camera.position.x) * 0.06;
    camera.position.y += (targetY - camera.position.y) * 0.06;
    camera.position.z += (targetZ - camera.position.z) * 0.06;
    camera.lookAt(baseLookAt);

    // Smooth hover-elevation & drawer-pull animation
    for (var i = 0; i < interactives.length; i++) {
      var obj = interactives[i];
      var isHover = obj === activeObj;
      var goal = isHover ? 1 : 0;
      obj.userData.hoverAmount += (goal - obj.userData.hoverAmount) * 0.14;
      var a = obj.userData.hoverAmount;
      var anim = obj.userData.hoverAnim;
      obj.position.y = obj.userData.basePos.y + anim.y * a;
      obj.position.z = obj.userData.basePos.z + (anim.z || 0) * a;
    }

    renderer.render(scene, camera);
    window.__cabinetFrameCount = frameCount;
    requestAnimationFrame(renderFrame);
  }
  requestAnimationFrame(renderFrame);

  // Expose lightweight render hook for automated 2× screenshot QA
  window.__cabinetDebug = {
    scene: scene,
    camera: camera,
    renderer: renderer,
    setReady: function () {
      camera.position.copy(baseCamPos);
      camera.lookAt(baseLookAt);
      renderer.render(scene, camera);
      return true;
    },
    getObjects: function () {
      return interactives.map(function (o) { return o.userData.cabinetMeta; });
    }
  };
})();
