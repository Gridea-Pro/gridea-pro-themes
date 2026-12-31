/* ============================================================
   kiln-scene.js — Tactile Three.js 0.158.0 Song Celadon Bowl
   Author: 陈知予 (Chloe) · https://chloe-card.vercel.app/
   Zero external CDN · Procedural Canvas PBR Crackle Textures
   ============================================================ */
(function () {
  'use strict';

  var stage = document.getElementById('kiln-stage');
  var canvas = document.getElementById('kiln-canvas');
  var fallback = document.getElementById('kiln-fallback');
  var hoverLabel = document.getElementById('kiln-hover-label');

  if (!stage || !canvas) return;

  if (typeof THREE === 'undefined') {
    if (fallback) fallback.classList.add('is-active');
    return;
  }

  // Test WebGL context safely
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
    if (fallback) fallback.classList.add('is-active');
    return;
  }

  var posts = Array.isArray(window.__KILN_POSTS__) ? window.__KILN_POSTS__ : [];
  var routes = window.__KILN_ROUTES__ || {
    blog: '/post/',
    archives: '/archives/',
    memos: '/memos/',
    tags: '/tags/',
    categories: '/categories/',
    links: '/links/',
    about: '/about/',
    guestbook: '/guestbook/'
  };

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x13100d);
  scene.fog = new THREE.FogExp2(0x13100d, 0.048);

  var camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 80);

  // Spherical orbit state (serene 3/4 darkroom hero angle)
  var orbit = {
    theta: 0.24,
    phi: 0.95,
    radius: 9.6,
    targetTheta: 0.24,
    targetPhi: 0.95,
    targetRadius: 9.6,
    center: new THREE.Vector3(0.05, 0.58, 0.0),
    isDragging: false,
    lastX: 0,
    lastY: 0,
    dragDist: 0
  };

  function updateCamera() {
    orbit.theta += (orbit.targetTheta - orbit.theta) * 0.085;
    orbit.phi += (orbit.targetPhi - orbit.phi) * 0.085;
    orbit.radius += (orbit.targetRadius - orbit.radius) * 0.085;
    var sinPhi = Math.sin(orbit.phi);
    camera.position.set(
      orbit.center.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
      orbit.center.y + orbit.radius * Math.cos(orbit.phi),
      orbit.center.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
    );
    camera.lookAt(orbit.center);
  }
  updateCamera();

  // ---- Seeded PRNG for deterministic museum crackle ----
  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Procedural Studio EnvMap (PMREM) for glossy ceramic clearcoat reflections ----
  function createStudioEnvMap() {
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x161310);

    // Cool skylight softbox above (sky-after-rain reflection)
    var skyPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshBasicMaterial({ color: 0xcfe2dc, side: THREE.DoubleSide })
    );
    skyPanel.position.set(-2, 10, 4);
    skyPanel.rotation.x = Math.PI / 2.2;
    envScene.add(skyPanel);

    // Soft secondary side fill
    var fillPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 8),
      new THREE.MeshBasicMaterial({ color: 0x8ea89f, side: THREE.DoubleSide })
    );
    fillPanel.position.set(-9, 3.5, 2);
    fillPanel.rotation.y = Math.PI / 2;
    envScene.add(fillPanel);

    // Warm kiln-ember rim softbox behind-right
    var emberPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 6),
      new THREE.MeshBasicMaterial({ color: 0xe6884c, side: THREE.DoubleSide })
    );
    emberPanel.position.set(8.5, 2.2, -7.5);
    emberPanel.lookAt(0, 0, 0);
    envScene.add(emberPanel);

    // Gentle gold bounce strip low-left
    var bouncePanel = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3),
      new THREE.MeshBasicMaterial({ color: 0x9c7b48, side: THREE.DoubleSide })
    );
    bouncePanel.position.set(-6, 1.2, -6);
    bouncePanel.lookAt(0, 0, 0);
    envScene.add(bouncePanel);

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }
  scene.environment = createStudioEnvMap();

  // ---- Procedural High-Res Voronoi Celadon Crackle PBR Maps (金丝铁线) ----
  function buildCeladonPBR(size, seed) {
    var rand = mulberry32(seed || 1107);
    var colorCanvas = document.createElement('canvas');
    var bumpCanvas = document.createElement('canvas');
    var roughCanvas = document.createElement('canvas');
    colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
    colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

    var cCtx = colorCanvas.getContext('2d');
    var bCtx = bumpCanvas.getContext('2d');
    var rCtx = roughCanvas.getContext('2d');

    // Generate tileable primary (iron-wire 铁线) and secondary (golden-silk 金丝) Voronoi sites
    var numPrimary = 58;
    var numFine = 140;
    var pSites = [];
    for (var i = 0; i < numPrimary; i++) {
      pSites.push({ x: rand() * size, y: rand() * size });
    }
    var fSites = [];
    for (var j = 0; j < numFine; j++) {
      fSites.push({ x: rand() * size, y: rand() * size });
    }

    var cImg = cCtx.createImageData(size, size);
    var bImg = bCtx.createImageData(size, size);
    var rImg = rCtx.createImageData(size, size);
    var cd = cImg.data, bd = bImg.data, rd = rImg.data;

    // Fast tileable 2-nearest-distance helper
    var gridP = 8;
    var cellP = size / gridP;
    var bucketsP = Array.from({ length: gridP * gridP }, function () { return []; });
    pSites.forEach(function (s) {
      var gx = Math.floor(s.x / cellP) % gridP;
      var gy = Math.floor(s.y / cellP) % gridP;
      bucketsP[gy * gridP + gx].push(s);
    });

    var gridF = 12;
    var cellF = size / gridF;
    var bucketsF = Array.from({ length: gridF * gridF }, function () { return []; });
    fSites.forEach(function (s) {
      var gx = Math.floor(s.x / cellF) % gridF;
      var gy = Math.floor(s.y / cellF) % gridF;
      bucketsF[gy * gridF + gx].push(s);
    });

    function edgeDist(px, py, buckets, grid, cell) {
      var gx = Math.floor(px / cell);
      var gy = Math.floor(py / cell);
      var d1 = 1e9, d2 = 1e9;
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          var nx = (gx + ox + grid) % grid;
          var ny = (gy + oy + grid) % grid;
          var list = buckets[ny * grid + nx];
          for (var k = 0; k < list.length; k++) {
            var s = list[k];
            var dx = s.x - px;
            var dy = s.y - py;
            if (dx > size * 0.5) dx -= size;
            if (dx < -size * 0.5) dx += size;
            if (dy > size * 0.5) dy -= size;
            if (dy < -size * 0.5) dy += size;
            var d = Math.sqrt(dx * dx + dy * dy);
            if (d < d1) { d2 = d1; d1 = d; }
            else if (d < d2) { d2 = d; }
          }
        }
      }
      return d2 - d1;
    }

    for (var y = 0; y < size; y++) {
      var v = y / size;
      // Glaze pooling gradient (richer jade near rim & belly)
      var pool = Math.sin(v * Math.PI) * 0.09 + Math.cos(v * Math.PI * 2.0) * 0.04;
      for (var x = 0; x < size; x++) {
        var idx = (y * size + x) * 4;
        // Subtle organic cloud mottling
        var n1 = Math.sin(x * 0.032 + y * 0.017) * Math.cos(y * 0.028 - x * 0.011);
        var n2 = Math.sin(x * 0.085 - y * 0.062) * 0.35;
        var mottle = (n1 + n2) * 7.5;

        // Soft jade-celadon (天青色) base glaze
        var r = 132 + pool * 22 + mottle * 0.7;
        var g = 166 + pool * 34 + mottle * 0.9;
        var b = 158 + pool * 30 + mottle * 0.85;
        var bump = 212;
        var rough = 36 + (n1 * 6 + 6);

        var ep = edgeDist(x, y, bucketsP, gridP, cellP);
        var ef = edgeDist(x, y, bucketsF, gridF, cellF);

        // Primary iron-wire crackle (铁线)
        if (ep < 2.2) {
          var t = 1 - ep / 2.2;
          t = t * t;
          r = r * (1 - t) + 52 * t;
          g = g * (1 - t) + 42 * t;
          b = b * (1 - t) + 34 * t;
          bump = bump * (1 - t) + 38 * t;
          rough = rough * (1 - t) + 178 * t;
        } else if (ef < 1.75) {
          // Fine golden-silk crackle (金丝)
          var tf = 1 - ef / 1.75;
          tf = tf * tf * 0.85;
          r = r * (1 - tf) + 196 * tf;
          g = g * (1 - tf) + 154 * tf;
          b = b * (1 - tf) + 84 * tf;
          bump = bump * (1 - tf) + 115 * tf;
          rough = rough * (1 - tf) + 86 * tf;
        }

        // Tiny glaze pinhole speckle (Song authenticity)
        if (((x * 374761393 + y * 668265263) ^ (x * y)) >>> 0 < 2200000) {
          r -= 16; g -= 14; b -= 12; bump -= 45; rough += 40;
        }

        cd[idx] = Math.max(0, Math.min(255, r));
        cd[idx + 1] = Math.max(0, Math.min(255, g));
        cd[idx + 2] = Math.max(0, Math.min(255, b));
        cd[idx + 3] = 255;

        var bv = Math.max(0, Math.min(255, bump));
        bd[idx] = bd[idx + 1] = bd[idx + 2] = bv;
        bd[idx + 3] = 255;

        var rv = Math.max(0, Math.min(255, rough));
        rd[idx] = rd[idx + 1] = rd[idx + 2] = rv;
        rd[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    var albedo = new THREE.CanvasTexture(colorCanvas);
    var bumpMap = new THREE.CanvasTexture(bumpCanvas);
    var roughMap = new THREE.CanvasTexture(roughCanvas);
    albedo.colorSpace = THREE.SRGBColorSpace;
    [albedo, bumpMap, roughMap].forEach(function (tex) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 1);
      tex.anisotropy = 4;
    });
    return { albedo: albedo, bump: bumpMap, rough: roughMap };
  }

  // ---- Procedural Charred-Cedar (烧杉板) Wood Tabletop Texture ----
  function buildCharredCedarTexture(size) {
    var canvasEl = document.createElement('canvas');
    var bumpEl = document.createElement('canvas');
    canvasEl.width = bumpEl.width = size;
    canvasEl.height = bumpEl.height = size;
    var ctx = canvasEl.getContext('2d');
    var bCtx = bumpEl.getContext('2d');

    ctx.fillStyle = '#1d1612';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Subtle horizontal wood planks & charred grain fibers
    var plankH = size / 6;
    for (var p = 0; p < 6; p++) {
      var py = p * plankH;
      var shade = 26 + (p % 2 === 0 ? 5 : -3);
      ctx.fillStyle = 'rgb(' + (shade + 4) + ',' + (shade - 2) + ',' + (shade - 6) + ')';
      ctx.fillRect(0, py, size, plankH - 2);

      for (var i = 0; i < 65; i++) {
        var gy = py + Math.random() * plankH;
        var alpha = 0.08 + Math.random() * 0.16;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(64, 46, 34,' + alpha + ')' : 'rgba(12, 9, 7,' + (alpha + 0.1) + ')';
        ctx.lineWidth = 0.8 + Math.random() * 2.2;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        for (var x = 0; x <= size; x += 64) {
          ctx.lineTo(x, gy + Math.sin(x * 0.014 + i) * 3.2);
        }
        ctx.stroke();

        bCtx.strokeStyle = i % 2 === 0 ? 'rgba(200,200,200,0.18)' : 'rgba(40,40,40,0.22)';
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        bCtx.moveTo(0, gy);
        bCtx.lineTo(size, gy);
        bCtx.stroke();
      }

      // Plank seam
      ctx.fillStyle = 'rgba(8, 6, 5, 0.85)';
      ctx.fillRect(0, py + plankH - 2, size, 2);
    }

    var map = new THREE.CanvasTexture(canvasEl);
    var bump = new THREE.CanvasTexture(bumpEl);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, bump].forEach(function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
      t.anisotropy = 4;
    });
    return { map: map, bump: bump };
  }

  // ---- Procedural Iron-Foot Potter's Mark Texture (底款) ----
  function buildPottersMarkTexture() {
    var s = 512;
    var c = document.createElement('canvas');
    c.width = c.height = s;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#47392e';
    ctx.fillRect(0, 0, s, s);
    for (var i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(92,72,56,0.28)' : 'rgba(34,26,20,0.32)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
    ctx.strokeStyle = '#c86a3f';
    ctx.lineWidth = 10;
    ctx.strokeRect(150, 150, 212, 212);
    ctx.fillStyle = '#d97a4b';
    ctx.font = 'bold 74px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('知', 298, 214);
    ctx.fillText('予', 298, 298);
    ctx.fillText('窑', 214, 214);
    ctx.fillText('制', 214, 298);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---- Lighting: Cool Skylight + Warm Kiln-Ember Rim Bounce ----
  var hemiLight = new THREE.HemisphereLight(0xd4e6e0, 0x3a261b, 0.88);
  scene.add(hemiLight);

  var keyLight = new THREE.DirectionalLight(0xe4f0ec, 1.85);
  keyLight.position.set(-4.6, 8.2, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  var sc = 6.5;
  keyLight.shadow.camera.left = -sc;
  keyLight.shadow.camera.right = sc;
  keyLight.shadow.camera.top = sc;
  keyLight.shadow.camera.bottom = -sc;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  // Warm kiln-ember rim light grazing celadon edge
  var emberRim = new THREE.SpotLight(0xe67c44, 3.6, 22, Math.PI / 4, 0.6, 1.4);
  emberRim.position.set(6.2, 3.4, -5.0);
  emberRim.target.position.set(0, 0.8, 0);
  scene.add(emberRim);
  scene.add(emberRim.target);

  // Soft warm gold candle bounce near front-left desk
  var goldBounce = new THREE.PointLight(0xdca960, 0.9, 12, 1.6);
  goldBounce.position.set(-3.4, 2.2, 3.2);
  scene.add(goldBounce);

  // ---- Build Charred-Cedar Tabletop ----
  var woodTex = buildCharredCedarTexture(512);
  var tableMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bump,
    bumpScale: 0.035,
    roughness: 0.78,
    metalness: 0.06
  });
  var table = new THREE.Mesh(new THREE.BoxGeometry(28, 0.6, 22), tableMat);
  table.position.set(0, -0.3, 0);
  table.receiveShadow = true;
  scene.add(table);

  // ---- Shared Materials ----
  var celadonPBR = buildCeladonPBR(512, 1127);
  var celadonMat = new THREE.MeshPhysicalMaterial({
    map: celadonPBR.albedo,
    bumpMap: celadonPBR.bump,
    bumpScale: 0.022,
    roughnessMap: celadonPBR.rough,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.92,
    sheen: 0.16,
    sheenColor: new THREE.Color(0xd2e6df),
    side: THREE.DoubleSide
  });

  var ironFootMat = new THREE.MeshStandardMaterial({
    color: 0x45352b,
    roughness: 0.92,
    metalness: 0.08,
    bumpMap: celadonPBR.bump,
    bumpScale: 0.018
  });

  var interactiveTargets = [];
  function registerTarget(mesh, data) {
    mesh.userData = data;
    interactiveTargets.push(mesh);
  }

  // ---- 1. HERO SONG-DYNASTY CELADON TEA BOWL (LatheGeometry) ----
  var bowlGroup = new THREE.Group();
  bowlGroup.position.set(0, 0.02, 0);
  scene.add(bowlGroup);

  var outerProfile = [
    new THREE.Vector2(0.0, 0.16),
    new THREE.Vector2(0.86, 0.16),
    new THREE.Vector2(0.92, 0.12),
    new THREE.Vector2(0.98, 0.20),
    new THREE.Vector2(1.18, 0.34),
    new THREE.Vector2(1.48, 0.58),
    new THREE.Vector2(1.74, 0.92),
    new THREE.Vector2(1.90, 1.32),
    new THREE.Vector2(1.97, 1.66),
    new THREE.Vector2(1.99, 1.84),
    new THREE.Vector2(1.92, 1.89), // softly rounded rim lip
    new THREE.Vector2(1.85, 1.83),
    new THREE.Vector2(1.79, 1.56),
    new THREE.Vector2(1.62, 1.12),
    new THREE.Vector2(1.30, 0.72),
    new THREE.Vector2(0.84, 0.44),
    new THREE.Vector2(0.32, 0.36),
    new THREE.Vector2(0.0, 0.34)
  ];

  var bowlGeo = new THREE.LatheGeometry(outerProfile, 96);
  bowlGeo.computeVertexNormals();
  var bowlMesh = new THREE.Mesh(bowlGeo, celadonMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  bowlGroup.add(bowlMesh);

  // Dark unglazed iron-foot ring (铁足)
  var footRingGeo = new THREE.TorusGeometry(0.92, 0.075, 20, 72);
  var footRing = new THREE.Mesh(footRingGeo, ironFootMat);
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.075;
  footRing.castShadow = true;
  bowlGroup.add(footRing);

  // Underside potter's mark disc (底款 = about)
  var markMat = new THREE.MeshStandardMaterial({
    map: buildPottersMarkTexture(),
    roughness: 0.9,
    metalness: 0.06
  });
  var markDisc = new THREE.Mesh(new THREE.CircleGeometry(0.84, 48), markMat);
  markDisc.rotation.x = Math.PI / 2;
  markDisc.position.y = 0.095;
  bowlGroup.add(markDisc);
  registerTarget(markDisc, {
    kind: '底款',
    title: '关于 · 知予窑制',
    url: routes.about,
    group: bowlGroup
  });

  // Subtle golden rim kintsugi accent ring
  var rimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4b16c,
    metalness: 0.85,
    roughness: 0.28,
    emissive: 0x3b2a10,
    emissiveIntensity: 0.25
  });
  var rimGold = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.011, 10, 96), rimGoldMat);
  rimGold.rotation.x = Math.PI / 2;
  rimGold.position.y = 1.886;
  bowlGroup.add(rimGold);

  // ---- 2. Luminous Tea Surface Inside Bowl (= guestbook) ----
  var teaGeo = new THREE.CircleGeometry(1.66, 64);
  var teaMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c7258,
    emissive: 0x162119,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.86,
    reflectivity: 1.0
  });
  var teaMesh = new THREE.Mesh(teaGeo, teaMat);
  teaMesh.rotation.x = -Math.PI / 2;
  teaMesh.position.y = 1.24;
  bowlGroup.add(teaMesh);
  registerTarget(teaMesh, {
    kind: '茶汤',
    title: '留言 · 茶盏倒影',
    url: routes.guestbook,
    mesh: teaMesh
  });

  // Expanding ripple rings on tea surface
  var rippleRings = [];
  for (var rp = 0; rp < 2; rp++) {
    var rMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.21, 48),
      new THREE.MeshBasicMaterial({
        color: 0xd6e6df,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide
      })
    );
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 1.246;
    bowlGroup.add(rMesh);
    rippleRings.push({ mesh: rMesh, phase: rp * 0.5 });
  }

  // ---- 3. Glowing Golden Crackle Nodes Along Bowl Rim/Belly (= posts) ----
  var crackleNodes = [];
  var displayPosts = posts.slice(0, 7);
  displayPosts.forEach(function (post, idx) {
    var angle = 0.25 + (idx / Math.max(displayPosts.length, 1)) * Math.PI * 1.85;
    var heightFactor = idx % 2 === 0 ? 1.48 : 1.08;
    var rad = idx % 2 === 0 ? 1.945 : 1.815;
    var nx = Math.cos(angle) * rad;
    var nz = Math.sin(angle) * rad;

    var nodeGeo = new THREE.SphereGeometry(0.052, 20, 20);
    var nodeMat = new THREE.MeshStandardMaterial({
      color: 0xe8c882,
      emissive: 0xc9933c,
      emissiveIntensity: 1.05,
      roughness: 0.22,
      metalness: 0.8
    });
    var node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.set(nx, heightFactor, nz);
    bowlGroup.add(node);

    // Delicate glowing golden crackle filament tracing vertically from node
    var crackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(nx * 0.99, heightFactor + 0.22, nz * 0.99),
      new THREE.Vector3(nx * 1.002, heightFactor, nz * 1.002),
      new THREE.Vector3((nx + Math.cos(angle + 0.08) * 0.08) * 0.96, heightFactor - 0.26, (nz + Math.sin(angle + 0.08) * 0.08) * 0.96)
    ]);
    var crackGeo = new THREE.TubeGeometry(crackCurve, 12, 0.0085, 6, false);
    var crackMat = new THREE.MeshBasicMaterial({
      color: 0xe5c37f,
      transparent: true,
      opacity: 0.42
    });
    var crackLine = new THREE.Mesh(crackGeo, crackMat);
    bowlGroup.add(crackLine);

    // Invisible larger hit sphere for effortless clicking
    var hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.copy(node.position);
    bowlGroup.add(hit);

    registerTarget(hit, {
      kind: '开片',
      title: post.title || '阅读文章',
      url: post.url || routes.blog,
      node: node,
      crackLine: crackLine
    });
    crackleNodes.push({ node: node, crackLine: crackLine, baseY: heightFactor, phase: idx * 0.9 });
  });

  // ---- 4. Stacked Kiln-Test Ceramic Glaze Shards (= archives) ----
  var shardGroup = new THREE.Group();
  shardGroup.position.set(-3.05, 0.02, -0.42);
  shardGroup.rotation.y = 0.42;
  scene.add(shardGroup);

  var shardColors = [0x82a096, 0x9ab3a8, 0x677f76, 0xb89660];
  shardColors.forEach(function (col, i) {
    var sMat = new THREE.MeshPhysicalMaterial({
      color: col,
      bumpMap: celadonPBR.bump,
      bumpScale: 0.014,
      roughness: 0.28,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14
    });
    var w = 0.95 - i * 0.08;
    var d = 0.68 - i * 0.04;
    var shard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), sMat);
    shard.position.set((i % 2 === 0 ? -0.05 : 0.06), 0.05 + i * 0.096, i * 0.03);
    shard.rotation.y = (i - 1.5) * 0.18;
    shard.castShadow = true;
    shard.receiveShadow = true;
    shardGroup.add(shard);
    registerTarget(shard, {
      kind: '釉试片',
      title: '归档 · 窑炉烧成台账',
      url: routes.archives,
      group: shardGroup
    });
  });

  // ---- 5. Small Wooden Tea Scoop Holding Paper Slip Notes (= memos) ----
  var scoopGroup = new THREE.Group();
  scoopGroup.position.set(2.05, 0.02, 1.72);
  scoopGroup.rotation.y = -0.58;
  scene.add(scoopGroup);

  var bambooMat = new THREE.MeshStandardMaterial({
    color: 0x7a5b3e,
    roughness: 0.72,
    metalness: 0.04
  });
  var scoopBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.45, 20, 1, false, 0, Math.PI), bambooMat);
  scoopBase.rotation.z = Math.PI / 2;
  scoopBase.rotation.x = Math.PI;
  scoopBase.position.y = 0.08;
  scoopBase.castShadow = true;
  scoopBase.receiveShadow = true;
  scoopGroup.add(scoopBase);

  var slipMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.9 });
  for (var sl = 0; sl < 2; sl++) {
    var slip = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.015, 0.38), slipMat);
    slip.position.set(-0.08 + sl * 0.14, 0.13 + sl * 0.022, sl * 0.04 - 0.02);
    slip.rotation.y = (sl === 0 ? -0.14 : 0.18);
    slip.castShadow = true;
    scoopGroup.add(slip);
    registerTarget(slip, {
      kind: '茶则',
      title: '随记 · 茶案纸签',
      url: routes.memos,
      group: scoopGroup
    });
  }
  registerTarget(scoopBase, {
    kind: '茶则',
    title: '随记 · 茶案纸签',
    url: routes.memos,
    group: scoopGroup
  });

  // ---- 6. Carved Wooden Seal & Tea Tray Drain-Grate (= tags) ----
  var sealGroup = new THREE.Group();
  sealGroup.position.set(-2.42, 0.02, 1.65);
  sealGroup.rotation.y = 0.22;
  scene.add(sealGroup);

  var woodSealMat = new THREE.MeshStandardMaterial({ color: 0x5c3224, roughness: 0.65, metalness: 0.08 });
  var sealBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), woodSealMat);
  sealBlock.position.y = 0.28;
  sealBlock.castShadow = true;
  sealBlock.receiveShadow = true;
  sealGroup.add(sealBlock);

  var sealCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), rimGoldMat);
  sealCap.position.y = 0.62;
  sealGroup.add(sealCap);
  registerTarget(sealBlock, {
    kind: '木印',
    title: '标签 · 釉色试片矩阵',
    url: routes.tags,
    group: sealGroup
  });

  // ---- 7. Companion Tiny Celadon Cup (= links) ----
  var cupGroup = new THREE.Group();
  cupGroup.position.set(2.95, 0.02, -0.48);
  scene.add(cupGroup);

  var cupProfile = [
    new THREE.Vector2(0.0, 0.06),
    new THREE.Vector2(0.36, 0.06),
    new THREE.Vector2(0.42, 0.14),
    new THREE.Vector2(0.62, 0.42),
    new THREE.Vector2(0.70, 0.72),
    new THREE.Vector2(0.67, 0.76),
    new THREE.Vector2(0.62, 0.70),
    new THREE.Vector2(0.50, 0.40),
    new THREE.Vector2(0.28, 0.18),
    new THREE.Vector2(0.0, 0.16)
  ];
  var cupGeo = new THREE.LatheGeometry(cupProfile, 48);
  cupGeo.computeVertexNormals();
  var cupMesh = new THREE.Mesh(cupGeo, celadonMat);
  cupMesh.castShadow = true;
  cupMesh.receiveShadow = true;
  cupGroup.add(cupMesh);
  registerTarget(cupMesh, {
    kind: '伴杯',
    title: '友链 · 邻窑器物架',
    url: routes.links,
    group: cupGroup
  });

  // ---- Subtle Floating Kiln Ember Dust Motes ----
  var moteCount = 46;
  var motePos = new Float32Array(moteCount * 3);
  for (var m = 0; m < moteCount; m++) {
    motePos[m * 3] = (Math.random() - 0.5) * 11;
    motePos[m * 3 + 1] = 0.4 + Math.random() * 4.5;
    motePos[m * 3 + 2] = (Math.random() - 0.5) * 9;
  }
  var moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  var moteMat = new THREE.PointsMaterial({
    color: 0xe6b873,
    size: 0.036,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  var motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // ---- Raycasting & Orbital Interaction ----
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(-9, -9);
  var activeTarget = null;

  function showHoverLabel(text, kind, x, y) {
    if (!hoverLabel) return;
    hoverLabel.innerHTML = '<span class="kiln-hover-kind">' + kind + '</span>' + text;
    hoverLabel.style.left = x + 'px';
    hoverLabel.style.top = y + 'px';
    hoverLabel.classList.add('is-visible');
  }

  function hideHoverLabel() {
    if (hoverLabel) hoverLabel.classList.remove('is-visible');
  }

  function setActiveTarget(hitObj, clientX, clientY) {
    if (activeTarget && activeTarget !== hitObj) {
      if (activeTarget.userData.crackLine) {
        activeTarget.userData.crackLine.material.opacity = 0.42;
      }
      if (activeTarget.userData.node) {
        activeTarget.userData.node.material.emissiveIntensity = 1.05;
      }
      if (activeTarget.userData.group && activeTarget.userData.group !== bowlGroup) {
        activeTarget.userData.group.position.y = 0.02;
      }
    }
    activeTarget = hitObj;
    if (activeTarget) {
      stage.classList.add('is-hovering');
      if (activeTarget.userData.crackLine) {
        activeTarget.userData.crackLine.material.opacity = 0.98;
      }
      if (activeTarget.userData.node) {
        activeTarget.userData.node.material.emissiveIntensity = 2.6;
      }
      if (activeTarget.userData.group && activeTarget.userData.group !== bowlGroup) {
        activeTarget.userData.group.position.y = 0.14;
      }
      showHoverLabel(activeTarget.userData.title, activeTarget.userData.kind, clientX, clientY);
    } else {
      stage.classList.remove('is-hovering');
      hideHoverLabel();
    }
  }

  stage.addEventListener('pointerdown', function (e) {
    orbit.isDragging = true;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    orbit.dragDist = 0;
    stage.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', function (e) {
    if (orbit.isDragging) {
      var dx = e.clientX - orbit.lastX;
      var dy = e.clientY - orbit.lastY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.dragDist += Math.abs(dx) + Math.abs(dy);
      orbit.targetTheta -= dx * 0.0062;
      orbit.targetPhi = Math.max(0.26, Math.min(2.35, orbit.targetPhi - dy * 0.0052));
      hideHoverLabel();
      return;
    }

    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(interactiveTargets, false);
    if (hits.length > 0) {
      setActiveTarget(hits[0].object, e.clientX, e.clientY);
    } else {
      setActiveTarget(null);
    }
  });

  window.addEventListener('pointerup', function (e) {
    if (!orbit.isDragging) return;
    orbit.isDragging = false;
    stage.classList.remove('is-dragging');
    if (orbit.dragDist < 7) {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(interactiveTargets, false);
      if (hits.length > 0 && hits[0].object.userData && hits[0].object.userData.url) {
        window.location.href = hits[0].object.userData.url;
      }
    }
  });

  stage.addEventListener('wheel', function (e) {
    e.preventDefault();
    orbit.targetRadius = Math.max(5.2, Math.min(13.5, orbit.targetRadius + e.deltaY * 0.006));
  }, { passive: false });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  var paused = false;
  var rafId = null;
  // Expose debug handle for deterministic supersampled preview rendering
  window.__KILN_SCENE__ = {
    setView: function (theta, phi, radius) {
      orbit.theta = orbit.targetTheta = theta;
      orbit.phi = orbit.targetPhi = phi;
      orbit.radius = orbit.targetRadius = radius;
      updateCamera();
      renderer.render(scene, camera);
    },
    pause: function () { paused = true; if (rafId) { cancelAnimationFrame(rafId); rafId = null; } },
    resume: function () { if (paused) { paused = false; animate(); } },
    renderOnce: function () { renderer.render(scene, camera); }
  };

  // ---- Animation Loop ----
  var clock = new THREE.Clock();
  function animate() {
    if (paused) return;
    rafId = requestAnimationFrame(animate);
    var t = clock.getElapsedTime();

    // Very gentle living motion on crackle nodes, ripples & ember motes
    crackleNodes.forEach(function (cn) {
      var pulse = 0.85 + Math.sin(t * 1.45 + cn.phase) * 0.25;
      if (!activeTarget || activeTarget.userData.node !== cn.node) {
        cn.node.material.emissiveIntensity = pulse;
      }
    });

    rippleRings.forEach(function (rpObj) {
      var p = (t * 0.14 + rpObj.phase) % 1;
      var scale = 0.7 + p * 6.2;
      rpObj.mesh.scale.set(scale, scale, 1);
      rpObj.mesh.material.opacity = (1 - p) * 0.24;
    });

    motes.rotation.y = t * 0.018;
    motes.position.y = Math.sin(t * 0.4) * 0.08;

    updateCamera();
    renderer.render(scene, camera);
  }
  animate();
})();
