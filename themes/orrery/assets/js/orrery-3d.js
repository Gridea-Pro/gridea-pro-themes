/* ==========================================================================
   浑天仪 · Orrery — Three.js 0.158.0 Tactile Brass Planetary Orrery
   Author: 陈知予 (Chloe) · Zero External CDN · Local PBR Canvas Textures
   ========================================================================== */
(function () {
  'use strict';

  var stage = document.getElementById('orrery-stage');
  var canvas = document.getElementById('orrery-canvas');
  var fallbackEl = document.getElementById('orrery-fallback');
  var tooltip = document.getElementById('orrery-tooltip');
  var ttKicker = document.getElementById('orrery-tt-kicker');
  var ttTitle = document.getElementById('orrery-tt-title');
  var ttMeta = document.getElementById('orrery-tt-meta');

  function showFallback() {
    if (fallbackEl) fallbackEl.classList.add('is-active');
    if (canvas) canvas.style.display = 'none';
  }

  if (typeof THREE === 'undefined' || !canvas) {
    showFallback();
    return;
  }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
  } catch (err) {
    showFallback();
    return;
  }

  var data = window.ORRERY_DATA || {};
  var posts = Array.isArray(data.posts) ? data.posts : [];
  var links = Array.isArray(data.links) ? data.links : [];
  var categories = Array.isArray(data.categories) ? data.categories : [];
  var memosCount = Number(data.memosCount || 5);
  var tagsCount = Number(data.tagsCount || 8);
  var siteTitle = data.siteTitle || '知予札记';
  var speedMode = data.speedMode || 'normal';
  var speedMul = speedMode === 'slow' ? 0.55 : (speedMode === 'fast' ? 1.8 : 1.0);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d16');
  scene.fog = new THREE.FogExp2('#090d16', 0.032);

  var camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 140);

  /* ---------------- Procedural Seeded Noise ---------------- */
  function hash2(x, y) {
    var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  /* ---------------- Procedural PBR Environment Map ---------------- */
  function buildEnvMap() {
    var envScene = new THREE.Scene();
    var domeGeo = new THREE.SphereGeometry(20, 32, 20);
    var domeMat = new THREE.MeshBasicMaterial({ color: '#101726', side: THREE.BackSide });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    function panel(color, intensity, pos, size) {
      var m = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide
      });
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), m);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
    }
    // Warm observatory lamp reflection lobes
    panel('#ffe3a6', 3.4, [0, 7, 1], [8, 8]);
    panel('#ffd17f', 2.8, [9, 6, 8], [7, 5]);
    panel('#f2c078', 2.0, [-10, 4, 7], [6, 4]);
    // Cool slate-blue rim reflections for antique brass contrast
    panel('#6f8fc2', 1.6, [-9, 8, -9], [10, 6]);
    panel('#4f6b99', 1.1, [8, 3, -10], [8, 5]);
    panel('#fff0c8', 2.2, [0, -6, 6], [6, 3]);

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var rt = pmrem.fromScene(envScene, 0.02);
    pmrem.dispose();
    return rt.texture;
  }
  scene.environment = buildEnvMap();

  /* ---------------- High-Res Procedural Canvas PBR Textures ---------------- */
  function createBrassTextures() {
    var size = 512;
    var cMap = makeCanvas(size, size), xM = cMap.getContext('2d');
    var cBump = makeCanvas(size, size), xB = cBump.getContext('2d');
    var cRough = makeCanvas(size, size), xR = cRough.getContext('2d');

    xM.fillStyle = '#c49b4d'; xM.fillRect(0, 0, size, size);
    xB.fillStyle = '#808080'; xB.fillRect(0, 0, size, size);
    xR.fillStyle = '#4a4a4a'; xR.fillRect(0, 0, size, size);

    // Subtle directional brushing
    for (var i = 0; i < 1600; i++) {
      var y = Math.floor(hash2(i, 1.3) * size);
      var l = 80 + hash2(i, 4.7) * size;
      var x = hash2(i, 9.1) * size - 40;
      var alpha = 0.04 + hash2(i, 2.2) * 0.12;
      var bright = hash2(i, 7.8) > 0.45;
      xM.strokeStyle = bright ? 'rgba(238,209,136,' + alpha + ')' : 'rgba(92,68,28,' + alpha + ')';
      xM.lineWidth = 0.8 + hash2(i, 5.5) * 1.4;
      xM.beginPath(); xM.moveTo(x, y); xM.lineTo(x + l, y); xM.stroke();

      xB.strokeStyle = bright ? 'rgba(200,200,200,' + (alpha * 0.9) + ')' : 'rgba(55,55,55,' + (alpha * 0.9) + ')';
      xB.beginPath(); xB.moveTo(x, y); xB.lineTo(x + l, y); xB.stroke();

      xR.strokeStyle = bright ? 'rgba(42,42,42,' + alpha + ')' : 'rgba(135,135,135,' + alpha + ')';
      xR.beginPath(); xR.moveTo(x, y); xR.lineTo(x + l, y); xR.stroke();
    }

    // Subtle aged oxidation mottling
    for (var j = 0; j < 70; j++) {
      var gx = hash2(j, 11.4) * size;
      var gy = hash2(j, 17.9) * size;
      var r = 18 + hash2(j, 23.1) * 58;
      var grad = xM.createRadialGradient(gx, gy, 2, gx, gy, r);
      var dark = hash2(j, 31.2) > 0.35;
      grad.addColorStop(0, dark ? 'rgba(72,53,22,0.18)' : 'rgba(232,202,130,0.12)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      xM.fillStyle = grad;
      xM.beginPath(); xM.arc(gx, gy, r, 0, Math.PI * 2); xM.fill();
    }

    var map = new THREE.CanvasTexture(cMap);
    var bump = new THREE.CanvasTexture(cBump);
    var rough = new THREE.CanvasTexture(cRough);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, bump, rough].forEach(function (t) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
      t.anisotropy = 4;
    });
    return { map: map, bumpMap: bump, roughnessMap: rough };
  }

  function createMeridianTexture() {
    var w = 2048, h = 256;
    var c = makeCanvas(w, h), ctx = c.getContext('2d');
    ctx.fillStyle = '#c8a153';
    ctx.fillRect(0, 0, w, h);

    // Brushed streaks along ring
    for (var i = 0; i < 600; i++) {
      var y = Math.random() * h;
      ctx.fillStyle = i % 2 ? 'rgba(244,218,150,0.08)' : 'rgba(80,58,24,0.09)';
      ctx.fillRect(0, y, w, 1);
    }

    // Hairline borders
    ctx.strokeStyle = '#3a2910';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 12, w, h - 24);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 32); ctx.lineTo(w, 32);
    ctx.moveTo(0, h - 32); ctx.lineTo(w, h - 32);
    ctx.stroke();

    // Engraved degree ticks & numerals + archive years
    ctx.fillStyle = '#291c0b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var years = ['2026', '2025', '2024', '2023'];
    for (var d = 0; d < 360; d++) {
      var x = (d / 360) * w;
      var isMajor = (d % 30 === 0);
      var isMid = (d % 10 === 0);
      var isFive = (d % 5 === 0);
      var len = isMajor ? 56 : (isMid ? 38 : (isFive ? 24 : 13));
      ctx.lineWidth = isMajor ? 3 : (isMid ? 2 : 1);
      ctx.beginPath();
      ctx.moveTo(x, 32); ctx.lineTo(x, 32 + len);
      ctx.moveTo(x, h - 32); ctx.lineTo(x, h - 32 - len);
      ctx.stroke();

      if (isMajor) {
        ctx.font = 'bold 42px Georgia, "Songti SC", serif';
        ctx.fillText(d + '°', x, h / 2 - 4);
      } else if (d % 90 === 45) {
        var yi = Math.floor(d / 90) % years.length;
        ctx.font = '600 32px Georgia, serif';
        ctx.fillText(years[yi], x, h / 2 - 4);
      }
    }

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createWalnutTextures() {
    var w = 1024, h = 512;
    var c = makeCanvas(w, h), ctx = c.getContext('2d');
    var cb = makeCanvas(w, h), ctxB = cb.getContext('2d');
    ctx.fillStyle = '#332014'; ctx.fillRect(0, 0, w, h);
    ctxB.fillStyle = '#808080'; ctxB.fillRect(0, 0, w, h);

    for (var y = 0; y < h; y++) {
      var wave = Math.sin(y * 0.065) * 0.5 + Math.sin(y * 0.21 + 1.4) * 0.3 + (hash2(y, 2.5) - 0.5) * 0.4;
      var lum = Math.floor(38 + wave * 20);
      ctx.fillStyle = 'rgb(' + (lum + 18) + ',' + lum + ',' + Math.max(8, lum - 14) + ')';
      ctx.fillRect(0, y, w, 1.5);
      var b = Math.floor(128 + wave * 34);
      ctxB.fillStyle = 'rgb(' + b + ',' + b + ',' + b + ')';
      ctxB.fillRect(0, y, w, 1.5);
    }
    var map = new THREE.CanvasTexture(c);
    var bump = new THREE.CanvasTexture(cb);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    return { map: map, bumpMap: bump };
  }

  function createVelvetTableTexture() {
    var size = 1024;
    var c = makeCanvas(size, size), ctx = c.getContext('2d');
    var grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size / 2);
    grad.addColorStop(0, '#182132');
    grad.addColorStop(0.55, '#101623');
    grad.addColorStop(1, '#080c14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle fabric weave noise
    for (var i = 0; i < 6500; i++) {
      var x = hash2(i, 3.1) * size;
      var y = hash2(i, 8.7) * size;
      ctx.fillStyle = i % 2 ? 'rgba(255,245,220,0.018)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle inlaid compass rose around plinth
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.strokeStyle = 'rgba(205, 168, 92, 0.22)';
    ctx.lineWidth = 1.5;
    [290, 315, 405, 430].forEach(function (r) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    });
    for (var a = 0; a < 72; a++) {
      var ang = (a / 72) * Math.PI * 2;
      var r0 = a % 6 === 0 ? 290 : 302;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * 315, Math.sin(ang) * 315);
      ctx.stroke();
    }
    ctx.restore();

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createCartoucheTexture() {
    var w = 512, h = 192;
    var c = makeCanvas(w, h), ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d8b464');
    g.addColorStop(0.5, '#b88f3d');
    g.addColorStop(1, '#8c6b27');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#2c1f0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Corner rivets
    [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]].forEach(function (pt) {
      ctx.fillStyle = '#3b290e';
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 7, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#201507';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px "Songti SC", "STSong", Georgia, serif';
    ctx.fillText(siteTitle, w / 2, 76);
    ctx.font = '600 22px Georgia, "Songti SC", serif';
    ctx.fillText('浑 天 仪 · ORRERY IX · 关于', w / 2, 132);

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createGlowTexture() {
    var s = 256;
    var c = makeCanvas(s, s), ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255, 246, 210, 0.95)');
    g.addColorStop(0.22, 'rgba(255, 206, 118, 0.55)');
    g.addColorStop(0.55, 'rgba(222, 158, 68, 0.14)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return new THREE.CanvasTexture(c);
  }

  /* ---------------- Shared PBR Materials ---------------- */
  var brassTex = createBrassTextures();
  var meridianTex = createMeridianTexture();
  var walnutTex = createWalnutTextures();
  var velvetTex = createVelvetTableTexture();

  var matBrass = new THREE.MeshStandardMaterial({
    color: '#d4ae5e',
    map: brassTex.map,
    bumpMap: brassTex.bumpMap,
    bumpScale: 0.015,
    roughnessMap: brassTex.roughnessMap,
    metalness: 0.92,
    roughness: 0.30
  });
  var matBrassBright = new THREE.MeshStandardMaterial({
    color: '#ebd08c',
    map: brassTex.map,
    metalness: 0.96,
    roughness: 0.20
  });
  var matBrassDark = new THREE.MeshStandardMaterial({
    color: '#785c28',
    map: brassTex.map,
    bumpMap: brassTex.bumpMap,
    bumpScale: 0.02,
    metalness: 0.86,
    roughness: 0.44
  });
  var matMeridian = new THREE.MeshStandardMaterial({
    map: meridianTex,
    metalness: 0.86,
    roughness: 0.28,
    bumpMap: brassTex.bumpMap,
    bumpScale: 0.008
  });
  var matWalnut = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    bumpMap: walnutTex.bumpMap,
    bumpScale: 0.018,
    metalness: 0.08,
    roughness: 0.36
  });
  var matRuby = new THREE.MeshPhysicalMaterial({
    color: '#b81a3a',
    emissive: '#6e0a22',
    emissiveIntensity: 0.65,
    metalness: 0.08,
    roughness: 0.08,
    ior: 1.77,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    envMapIntensity: 2.4
  });
  var matSapphire = new THREE.MeshPhysicalMaterial({
    color: '#1e58ad',
    emissive: '#0a2d6e',
    emissiveIntensity: 0.6,
    metalness: 0.08,
    roughness: 0.08,
    ior: 1.77,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    envMapIntensity: 2.4
  });
  var matIvoryLamp = new THREE.MeshPhysicalMaterial({
    color: '#fff6de',
    emissive: '#ffcf7a',
    emissiveIntensity: 1.65,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.45
  });

  /* ---------------- Beveled Spoked Clockwork Gear Generator ---------------- */
  function createGearGeometry(radius, teeth, thickness, innerHoleRatio, spokes) {
    var outerR = radius;
    var rootR = radius - Math.max(0.06, radius * 0.11);
    var step = (Math.PI * 2) / teeth;
    var shape = new THREE.Shape();

    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.22;
      var a2 = a0 + step * 0.32;
      var a3 = a0 + step * 0.62;
      var a4 = a0 + step * 0.72;
      if (i === 0) shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      else shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    shape.closePath();

    // Central axle bore
    var hole = new THREE.Path();
    hole.absarc(0, 0, Math.max(0.06, radius * (innerHoleRatio || 0.18)), 0, Math.PI * 2, true);
    shape.holes.push(hole);

    // Spoke cutout windows
    if (spokes && spokes >= 3) {
      var rIn = radius * Math.max(0.28, (innerHoleRatio || 0.18) + 0.12);
      var rOut = rootR - radius * 0.12;
      if (rOut > rIn + 0.05) {
        var spStep = (Math.PI * 2) / spokes;
        var pad = spStep * 0.14;
        for (var s = 0; s < spokes; s++) {
          var sa0 = s * spStep + pad;
          var sa1 = (s + 1) * spStep - pad;
          var spHole = new THREE.Path();
          spHole.absarc(0, 0, rIn, sa0, sa1, false);
          spHole.absarc(0, 0, rOut, sa1, sa0, true);
          spHole.closePath();
          shape.holes.push(spHole);
        }
      }
    }

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: Math.min(0.016, thickness * 0.25),
      bevelSize: Math.min(0.014, radius * 0.012),
      bevelSegments: 1,
      curveSegments: 8
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -thickness / 2, 0);
    return geo;
  }

  /* ---------------- Lighting Rig ---------------- */
  scene.add(new THREE.AmbientLight('#8fa2c7', 0.42));

  var hemi = new THREE.HemisphereLight('#c6d6f0', '#2b1e11', 0.55);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight('#ffdfb0', 2.1);
  keyLight.position.set(7, 11, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 30;
  var sc = 7.5;
  keyLight.shadow.camera.left = -sc;
  keyLight.shadow.camera.right = sc;
  keyLight.shadow.camera.top = sc;
  keyLight.shadow.camera.bottom = -sc;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight('#7ea5df', 1.15);
  rimLight.position.set(-9, 6, -8);
  scene.add(rimLight);

  // Central luminary golden point light
  var lampLight = new THREE.PointLight('#ffca74', 18, 16, 1.45);
  lampLight.position.set(0, 2.05, 0);
  lampLight.castShadow = false;
  scene.add(lampLight);

  /* ---------------- Interactive Raycasting Registry ---------------- */
  var interactiveObjects = [];
  function registerInteractive(mesh, info) {
    mesh.userData.orreryInfo = info;
    interactiveObjects.push(mesh);
    return mesh;
  }

  var rootGroup = new THREE.Group();
  scene.add(rootGroup);

  /* ---------------- 1. Tabletop Velvet Surface ---------------- */
  var table = new THREE.Mesh(
    new THREE.CircleGeometry(28, 96),
    new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.88,
      metalness: 0.08
    })
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.78;
  table.receiveShadow = true;
  rootGroup.add(table);

  /* ---------------- 2. Tiered Polished Dark Walnut Plinth ---------------- */
  var plinthLower = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.78, 0.34, 72), matWalnut);
  plinthLower.position.y = -0.61;
  plinthLower.castShadow = true;
  plinthLower.receiveShadow = true;
  rootGroup.add(plinthLower);

  var plinthUpper = new THREE.Mesh(new THREE.CylinderGeometry(4.02, 4.26, 0.38, 72), matWalnut);
  plinthUpper.position.y = -0.26;
  plinthUpper.castShadow = true;
  plinthUpper.receiveShadow = true;
  rootGroup.add(plinthUpper);

  // Turned brass molding bands on plinth
  [
    { r: 4.30, y: -0.44, t: 0.055 },
    { r: 4.03, y: -0.07, t: 0.065 },
    { r: 3.45, y: -0.06, t: 0.04 }
  ].forEach(function (b) {
    var ring = new THREE.Mesh(new THREE.TorusGeometry(b.r, b.t, 16, 96), matBrass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = b.y;
    ring.castShadow = true;
    rootGroup.add(ring);
  });

  // Recessed dark slate dial well inside plinth
  var dialWell = new THREE.Mesh(
    new THREE.CylinderGeometry(3.85, 3.85, 0.04, 72),
    new THREE.MeshStandardMaterial({ color: '#111622', roughness: 0.52, metalness: 0.25 })
  );
  dialWell.position.y = -0.08;
  dialWell.receiveShadow = true;
  rootGroup.add(dialWell);

  // Plinth Cartouche Plate -> ABOUT (/about/)
  var cartoucheTex = createCartoucheTexture();
  var cartouche = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.56, 0.08),
    [
      matBrassDark, matBrassDark, matBrassDark, matBrassDark,
      new THREE.MeshStandardMaterial({ map: cartoucheTex, metalness: 0.84, roughness: 0.28 }),
      matBrassDark
    ]
  );
  cartouche.position.set(0, -0.34, 4.36);
  cartouche.rotation.x = -0.36;
  cartouche.castShadow = true;
  registerInteractive(cartouche, {
    kicker: 'BASE CARTOUCHE · 关于',
    title: '关于 ' + siteTitle + ' · 制仪题记',
    meta: '/about/',
    url: '/about/'
  });
  rootGroup.add(cartouche);

  /* ---------------- 3. Acoustic Brass Resonance Bell -> GUESTBOOK ---------------- */
  var bellGroup = new THREE.Group();
  bellGroup.position.set(3.55, -0.04, 2.55);
  var bellStand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 24), matBrassDark);
  bellStand.position.y = 0.05;
  bellGroup.add(bellStand);
  var bellProfile = [
    new THREE.Vector2(0.02, 0.56),
    new THREE.Vector2(0.14, 0.54),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.30, 0.28),
    new THREE.Vector2(0.42, 0.14),
    new THREE.Vector2(0.45, 0.12)
  ];
  var bellMesh = new THREE.Mesh(new THREE.LatheGeometry(bellProfile, 36), matBrassBright);
  bellMesh.position.y = 0.06;
  bellMesh.castShadow = true;
  bellGroup.add(bellMesh);
  var bellFinial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), matRuby);
  bellFinial.position.y = 0.66;
  bellGroup.add(bellFinial);
  registerInteractive(bellMesh, {
    kicker: 'RESONANCE BELL · 留言板',
    title: '共鸣铜铃 · 留言通信',
    meta: '/guestbook/',
    url: '/guestbook/'
  });
  rootGroup.add(bellGroup);

  /* ---------------- 4. Outer Graduated Meridian Year Ring -> ARCHIVES ---------------- */
  var outerMeridianGroup = new THREE.Group();
  outerMeridianGroup.position.y = -0.01;
  var meridianBand = new THREE.Mesh(
    new THREE.CylinderGeometry(4.02, 4.02, 0.34, 96, 1, true),
    matMeridian
  );
  meridianBand.material.side = THREE.DoubleSide;
  outerMeridianGroup.add(meridianBand);

  var meridianLipTop = new THREE.Mesh(new THREE.TorusGeometry(4.02, 0.032, 12, 96), matBrassBright);
  meridianLipTop.rotation.x = Math.PI / 2;
  meridianLipTop.position.y = 0.17;
  outerMeridianGroup.add(meridianLipTop);

  // Brass year index brackets along meridian
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(function (ang) {
    var bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.18), matBrassDark);
    bracket.position.set(Math.cos(ang) * 4.02, 0.02, Math.sin(ang) * 4.02);
    bracket.rotation.y = -ang + Math.PI / 2;
    outerMeridianGroup.add(bracket);
    var jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), matSapphire);
    jewel.position.set(Math.cos(ang) * 4.10, 0.17, Math.sin(ang) * 4.10);
    outerMeridianGroup.add(jewel);
  });
  registerInteractive(meridianBand, {
    kicker: 'MERIDIAN RING · 归档',
    title: '分度子午年份环 · 编年归档',
    meta: '/archives/',
    url: '/archives/'
  });
  rootGroup.add(outerMeridianGroup);

  /* ---------------- 5. Interlocking Brass Gear Train -> TAGS ---------------- */
  var gearTrain = [];
  function addGear(opts) {
    var geo = createGearGeometry(opts.r, opts.teeth, opts.h || 0.11, opts.hole || 0.18, opts.spokes || 5);
    var mesh = new THREE.Mesh(geo, opts.mat || matBrass);
    mesh.position.set(opts.x, opts.y, opts.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    rootGroup.add(mesh);

    // Axle cap + jewel bearing
    var axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, (opts.h || 0.11) + 0.16, 16), matBrassBright);
    axle.position.set(opts.x, opts.y + 0.04, opts.z);
    rootGroup.add(axle);

    if (opts.jewel) {
      var cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), opts.jewel);
      cap.position.set(opts.x, opts.y + 0.16, opts.z);
      rootGroup.add(cap);
    }
    registerInteractive(mesh, {
      kicker: 'CLOCKWORK GEARS · 标签',
      title: '啮合齿轮簇 · ' + tagsCount + ' 枚标签',
      meta: '/tags/',
      url: '/tags/'
    });
    gearTrain.push({ mesh: mesh, speed: opts.speed, basePhase: opts.phase || 0 });
    return mesh;
  }

  // Main central sun drive gear
  addGear({ x: 0, y: 0.05, z: 0, r: 1.52, teeth: 32, h: 0.13, spokes: 6, speed: 0.22, mat: matBrass });
  // Meshing planetary tag cluster gears around deck
  addGear({ x: 2.28, y: 0.06, z: 0.12, r: 0.86, teeth: 18, h: 0.12, spokes: 5, speed: -0.39, phase: 0.16, mat: matBrassBright, jewel: matRuby });
  addGear({ x: -2.18, y: 0.06, z: -0.45, r: 0.96, teeth: 20, h: 0.12, spokes: 5, speed: -0.35, phase: 0.09, mat: matBrassDark, jewel: matSapphire });
  addGear({ x: 0.62, y: 0.06, z: -2.36, r: 0.88, teeth: 18, h: 0.11, spokes: 4, speed: -0.39, phase: 0.25, mat: matBrass, jewel: matSapphire });
  addGear({ x: -1.12, y: 0.06, z: 2.24, r: 0.82, teeth: 17, h: 0.11, spokes: 5, speed: -0.41, phase: 0.11, mat: matBrassBright, jewel: matRuby });
  addGear({ x: 1.98, y: 0.14, z: -1.45, r: 0.62, teeth: 13, h: 0.10, spokes: 4, speed: 0.54, phase: 0.04, mat: matBrassDark, jewel: matRuby });
  addGear({ x: -2.72, y: 0.14, z: 1.25, r: 0.68, teeth: 14, h: 0.10, spokes: 4, speed: 0.50, phase: 0.12, mat: matBrass, jewel: matSapphire });

  /* ---------------- 6. Inner Ruby Escapement Ring -> MEMOS ---------------- */
  var escapementGroup = new THREE.Group();
  escapementGroup.position.y = 0.24;
  var escRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.042, 16, 64), matBrassBright);
  escRing.rotation.x = Math.PI / 2;
  escapementGroup.add(escRing);

  var rubyJewelCount = 12;
  for (var rj = 0; rj < rubyJewelCount; rj++) {
    var ra = (rj / rubyJewelCount) * Math.PI * 2;
    var bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.08, 12), matBrassDark);
    bezel.position.set(Math.cos(ra) * 1.12, 0.03, Math.sin(ra) * 1.12);
    escapementGroup.add(bezel);
    var ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), matRuby);
    ruby.position.set(Math.cos(ra) * 1.12, 0.09, Math.sin(ra) * 1.12);
    escapementGroup.add(ruby);
    registerInteractive(ruby, {
      kicker: 'RUBY ESCAPEMENT · 随记',
      title: '红宝石擒纵机构 · ' + memosCount + ' 则随记',
      meta: '/memos/',
      url: '/memos/'
    });
  }
  rootGroup.add(escapementGroup);

  /* ---------------- 7. Central Pedestal & Alabaster Luminary Lamp ---------------- */
  var pedProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.48, 0.16),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.34, 1.05),
    new THREE.Vector2(0.26, 1.32),
    new THREE.Vector2(0.42, 1.50),
    new THREE.Vector2(0.38, 1.56),
    new THREE.Vector2(0.01, 1.56)
  ];
  var pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedProfile, 40), matBrass);
  pedestal.position.y = 0.05;
  pedestal.castShadow = true;
  rootGroup.add(pedestal);

  // Equatorial brass gallery collar around lamp
  var galleryRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.03, 14, 64), matBrassBright);
  galleryRing.rotation.x = Math.PI / 2;
  galleryRing.position.y = 2.02;
  rootGroup.add(galleryRing);

  // Alabaster glowing globe
  var lampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.54, 48, 36), matIvoryLamp);
  lampGlobe.position.y = 2.02;
  rootGroup.add(lampGlobe);

  // Additive soft golden halo
  var glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture(),
      color: '#ffdb8a',
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glowSprite.position.y = 2.02;
  glowSprite.scale.set(3.4, 3.4, 1);
  rootGroup.add(glowSprite);

  /* ---------------- 8. Four Cardinal Brass Armillary Arcs -> CATEGORIES ---------------- */
  var armillaryGroup = new THREE.Group();
  armillaryGroup.position.y = 2.02;
  var seasons = ['春分', '夏至', '秋分', '冬至'];
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(function (ang, idx) {
    var catName = (categories[idx] && categories[idx].name) ? categories[idx].name : seasons[idx];
    var catUrl = (categories[idx] && categories[idx].slug) ? '/category/' + categories[idx].slug + '/' : '/categories/';
    var arcGeo = new THREE.TorusGeometry(2.68, 0.048, 14, 96, Math.PI);
    var arc = new THREE.Mesh(arcGeo, idx % 2 === 0 ? matBrass : matBrassBright);
    arc.rotation.y = ang;
    arc.castShadow = true;
    armillaryGroup.add(arc);

    // Finial jewel at quadrant crown
    var apex = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), idx % 2 === 0 ? matRuby : matSapphire);
    apex.position.set(0, 2.68, 0);
    // Slight offset so 4 jewels cluster like a royal crown
    var off = 0.0;
    apex.position.x = Math.cos(ang) * off;
    if (idx === 0) armillaryGroup.add(apex);

    registerInteractive(arc, {
      kicker: 'ARMILLARY ARC · ' + seasons[idx],
      title: '黄铜浑仪弧 · ' + catName,
      meta: catUrl,
      url: '/categories/'
    });
  });

  // Inclined ecliptic brass ring slicing through the armillary
  var eclipticRing = new THREE.Mesh(new THREE.TorusGeometry(2.74, 0.068, 16, 128), matMeridian);
  eclipticRing.rotation.x = Math.PI / 2 + 0.41;
  eclipticRing.rotation.y = 0.35;
  eclipticRing.castShadow = true;
  armillaryGroup.add(eclipticRing);

  // Subtle brass polar needle spindle
  var spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 5.75, 16), matBrassBright);
  spindle.rotation.z = 0.24;
  armillaryGroup.add(spindle);

  rootGroup.add(armillaryGroup);

  /* ---------------- 9. Orbiting Post Spheres & Prism Pointers -> POSTS ---------------- */
  var planets = [];
  var postCount = Math.min(posts.length || 10, 12);

  var planetPalettes = [
    { color: '#f3ead3', emissive: '#6e5224', roughness: 0.22, metalness: 0.08 },
    { color: '#e6d6b8', emissive: '#593e18', roughness: 0.28, metalness: 0.12 },
    { color: '#d9c39b', emissive: '#4d3514', roughness: 0.24, metalness: 0.18 },
    { color: '#ede3cb', emissive: '#63491c', roughness: 0.18, metalness: 0.06 }
  ];

  for (var pIdx = 0; pIdx < postCount; pIdx++) {
    var post = posts[pIdx] || { title: '星历手记 #' + (pIdx + 1), link: (data.blogUrl || '/post/'), date: '' };
    var radius = 1.55 + (pIdx / Math.max(1, postCount - 1)) * 2.15;
    var height = 0.68 + ((pIdx * 0.43) % 1.45);
    var orbitSpeed = (0.28 / Math.sqrt(radius)) * (pIdx % 2 === 0 ? 1 : -0.82);
    var startAngle = (pIdx / postCount) * Math.PI * 2 + 0.35;
    var tilt = ((pIdx % 5) - 2) * 0.045;
    var size = 0.115 + ((post.title ? post.title.length : 8) % 6) * 0.015;

    // Fine gold orbital wire
    var orbitMat = new THREE.MeshBasicMaterial({
      color: '#c9a354',
      transparent: true,
      opacity: 0.26
    });
    var orbitWire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0085, 8, 120), orbitMat);
    orbitWire.rotation.x = Math.PI / 2 + tilt;
    orbitWire.position.y = height;
    rootGroup.add(orbitWire);

    // Pivot group that orbits around center
    var pivot = new THREE.Group();
    pivot.rotation.x = tilt;
    pivot.position.y = height;
    pivot.rotation.y = startAngle;
    rootGroup.add(pivot);

    // Slender brass carrying arm
    var arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, radius - 0.18, 8),
      matBrassDark
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(radius / 2, -0.06, 0);
    pivot.add(arm);

    // Ivory-glass planet sphere
    var pal = planetPalettes[pIdx % planetPalettes.length];
    var sphereMat = new THREE.MeshPhysicalMaterial({
      color: pal.color,
      emissive: pal.emissive,
      emissiveIntensity: 0.35,
      roughness: pal.roughness,
      metalness: pal.metalness,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08
    });
    var sphere = new THREE.Mesh(new THREE.SphereGeometry(size, 28, 22), sphereMat);
    sphere.position.set(radius, 0, 0);
    sphere.castShadow = true;
    pivot.add(sphere);

    // Suspended brass prism collar / pointer beneath sphere
    var prism = new THREE.Mesh(new THREE.ConeGeometry(size * 0.52, size * 1.15, 4), matBrassBright);
    prism.rotation.x = Math.PI;
    prism.position.set(radius, -size * 1.45, 0);
    pivot.add(prism);

    // Tiny halo ring on every 3rd planet
    if (pIdx % 3 === 0) {
      var pRing = new THREE.Mesh(new THREE.TorusGeometry(size * 1.55, 0.012, 8, 40), matBrassBright);
      pRing.rotation.x = Math.PI / 2 + 0.38;
      pRing.position.set(radius, 0, 0);
      pivot.add(pRing);
    }

    var info = {
      kicker: 'PLANET NODE · 文章',
      title: post.title || '无题',
      meta: (post.date ? post.date + ' · ' : '') + 'r=' + radius.toFixed(2),
      url: post.link || (data.blogUrl || '/post/'),
      orbitMat: orbitMat,
      sphereMat: sphereMat,
      planetIndex: pIdx
    };
    registerInteractive(sphere, info);
    registerInteractive(prism, info);

    planets.push({
      pivot: pivot,
      orbitMat: orbitMat,
      sphereMat: sphereMat,
      speed: orbitSpeed,
      angle: startAngle,
      hovered: false
    });
  }

  /* ---------------- 10. Surrounding Satellite Moons -> LINKS ---------------- */
  var moons = [];
  var moonCount = Math.min(Math.max(links.length, 4), 8);
  var moonOrbitWire = new THREE.Mesh(
    new THREE.TorusGeometry(4.45, 0.008, 8, 128),
    new THREE.MeshBasicMaterial({ color: '#7ea5df', transparent: true, opacity: 0.22 })
  );
  moonOrbitWire.rotation.x = Math.PI / 2;
  moonOrbitWire.position.y = 1.15;
  rootGroup.add(moonOrbitWire);

  for (var mIdx = 0; mIdx < moonCount; mIdx++) {
    var lnk = links[mIdx] || { name: '邻台观测站', url: '/links/' };
    var mp = new THREE.Group();
    mp.position.y = 1.15 + Math.sin(mIdx * 1.7) * 0.28;
    var ma = (mIdx / moonCount) * Math.PI * 2;
    mp.rotation.y = ma;
    rootGroup.add(mp);

    var moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 20, 16),
      new THREE.MeshStandardMaterial({ color: '#c4cede', metalness: 0.45, roughness: 0.35 })
    );
    moonMesh.position.set(4.45, 0, 0);
    mp.add(moonMesh);

    registerInteractive(moonMesh, {
      kicker: 'SATELLITE MOON · 友链',
      title: '卫星邻台 · ' + (lnk.name || '友链'),
      meta: '/links/',
      url: '/links/'
    });
    moons.push({ pivot: mp, speed: 0.14 + (mIdx % 3) * 0.025, angle: ma });
  }

  /* ---------------- 11. Ambient Golden Star-Dust Motes ---------------- */
  var dustCount = 260;
  var dustPos = new Float32Array(dustCount * 3);
  for (var di = 0; di < dustCount; di++) {
    var dr = 3.5 + Math.random() * 14;
    var da = Math.random() * Math.PI * 2;
    dustPos[di * 3] = Math.cos(da) * dr;
    dustPos[di * 3 + 1] = -0.3 + Math.random() * 8.5;
    dustPos[di * 3 + 2] = Math.sin(da) * dr;
  }
  var dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  var dustPts = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: '#f3d99b', size: 0.045, transparent: true, opacity: 0.5 })
  );
  scene.add(dustPts);

  /* ---------------- Camera Orbit Control (Pointer Drag + Wheel) ---------------- */
  var camState = {
    yaw: 0.36,
    pitch: 0.45,
    dist: 14.2,
    targetYaw: 0.36,
    targetPitch: 0.45,
    targetDist: 14.2
  };
  var targetLook = new THREE.Vector3(0, 1.25, 0);
  var isDragging = false;
  var dragMoved = 0;
  var lastX = 0, lastY = 0;

  function applyCamera() {
    camState.yaw += (camState.targetYaw - camState.yaw) * 0.08;
    camState.pitch += (camState.targetPitch - camState.pitch) * 0.08;
    camState.dist += (camState.targetDist - camState.dist) * 0.08;

    var x = Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.dist;
    var y = targetLook.y + Math.sin(camState.pitch) * camState.dist;
    var z = Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.dist;
    camera.position.set(x, y, z);
    camera.lookAt(targetLook);
  }

  window.__ORRERY_SET_VIEW__ = function (yaw, pitch, dist) {
    camState.yaw = camState.targetYaw = yaw;
    camState.pitch = camState.targetPitch = pitch;
    camState.dist = camState.targetDist = dist;
    applyCamera();
    renderer.render(scene, camera);
  };

  canvas.addEventListener('pointerdown', function (ev) {
    isDragging = true;
    dragMoved = 0;
    lastX = ev.clientX;
    lastY = ev.clientY;
    canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId);
  });

  var pointerNDC = new THREE.Vector2(-10, -10);
  var raycaster = new THREE.Raycaster();
  var hoveredInfo = null;

  canvas.addEventListener('pointermove', function (ev) {
    var rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

    if (isDragging) {
      var dx = ev.clientX - lastX;
      var dy = ev.clientY - lastY;
      dragMoved += Math.abs(dx) + Math.abs(dy);
      lastX = ev.clientX;
      lastY = ev.clientY;
      camState.targetYaw -= dx * 0.0065;
      camState.targetPitch = Math.max(0.14, Math.min(1.22, camState.targetPitch + dy * 0.0055));
      return;
    }

    // Raycast hover tooltip
    raycaster.setFromCamera(pointerNDC, camera);
    var hits = raycaster.intersectObjects(interactiveObjects, false);
    if (hits.length > 0 && hits[0].object.userData.orreryInfo) {
      hoveredInfo = hits[0].object.userData.orreryInfo;
      canvas.classList.add('is-hovering');
      if (tooltip && ttKicker && ttTitle && ttMeta) {
        ttKicker.textContent = hoveredInfo.kicker || '';
        ttTitle.textContent = hoveredInfo.title || '';
        ttMeta.textContent = hoveredInfo.meta || '';
        tooltip.style.left = Math.min(window.innerWidth - 290, ev.clientX) + 'px';
        tooltip.style.top = Math.max(54, Math.min(window.innerHeight - 60, ev.clientY)) + 'px';
        tooltip.classList.add('is-visible');
      }
    } else {
      hoveredInfo = null;
      canvas.classList.remove('is-hovering');
      if (tooltip) tooltip.classList.remove('is-visible');
    }
  });

  function endDrag() {
    isDragging = false;
  }
  canvas.addEventListener('pointerup', function () {
    if (dragMoved < 6 && hoveredInfo && hoveredInfo.url) {
      window.location.href = hoveredInfo.url;
    }
    endDrag();
  });
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', function () {
    hoveredInfo = null;
    if (tooltip) tooltip.classList.remove('is-visible');
  });

  canvas.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    camState.targetDist = Math.max(6.8, Math.min(20.0, camState.targetDist + ev.deltaY * 0.008));
  }, { passive: false });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ---------------- Animation Loop ---------------- */
  var clock = new THREE.Clock();
  var frameCount = 0;

  function animate() {
    requestAnimationFrame(animate);
    if (window.__ORRERY_PAUSE__) return;
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;

    // Gentle camera drift when untouched
    if (!isDragging && !hoveredInfo) {
      camState.targetYaw += dt * 0.032 * speedMul;
    }
    applyCamera();

    // Coupled clockwork gears
    for (var gi = 0; gi < gearTrain.length; gi++) {
      var g = gearTrain[gi];
      g.mesh.rotation.y = g.basePhase + t * g.speed * speedMul;
    }

    // Subtle ticking ruby escapement ring
    escapementGroup.rotation.y = t * 0.14 * speedMul + Math.sin(t * 4.5) * 0.012;

    // Very slow majestic armillary arc precession
    armillaryGroup.rotation.y = t * 0.042 * speedMul;

    // Gentle outer meridian ring drift
    outerMeridianGroup.rotation.y = -t * 0.015 * speedMul;

    // Warm lamp breathing pulse
    lampLight.intensity = 17.5 + Math.sin(t * 1.4) * 1.4;
    glowSprite.scale.setScalar(3.35 + Math.sin(t * 1.4) * 0.12);

    // Orbiting planets with hover detent slowing + gold orbit highlight
    var hIdx = (hoveredInfo && typeof hoveredInfo.planetIndex === 'number') ? hoveredInfo.planetIndex : -1;
    for (var pi = 0; pi < planets.length; pi++) {
      var pl = planets[pi];
      var isHov = (pi === hIdx);
      pl.angle += dt * pl.speed * speedMul * (isHov ? 0.15 : 1.0);
      pl.pivot.rotation.y = pl.angle;
      pl.orbitMat.opacity = isHov ? 0.85 : 0.26;
      pl.sphereMat.emissiveIntensity = isHov ? 0.95 : 0.35;
    }

    // Outer satellite moons
    for (var mi = 0; mi < moons.length; mi++) {
      moons[mi].angle += dt * moons[mi].speed * speedMul;
      moons[mi].pivot.rotation.y = moons[mi].angle;
    }

    // Subtle floating dust motes
    dustPts.rotation.y = t * 0.018;

    renderer.render(scene, camera);
    frameCount++;
    if (frameCount === 1) {
      window.__ORRERY_READY__ = true;
    }
  }

  requestAnimationFrame(animate);
})();
