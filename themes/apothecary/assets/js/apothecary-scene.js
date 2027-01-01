(function () {
  "use strict";

  var canvas = document.getElementById("ap-canvas");
  var fallback = document.getElementById("ap-fallback");
  var pill = document.getElementById("ap-hover-pill");
  if (!canvas) return;

  var DATA = window.__APOTHECARY_DATA__ || {};
  var POSTS = Array.isArray(DATA.posts) && DATA.posts.length ? DATA.posts : [
    { title: "佛手柑与冷杉的前调记录", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-12-01", batch: "No. 01" },
    { title: "琥珀树脂浸渍与陈化笔记", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-11-18", batch: "No. 02" },
    { title: "大马士革玫瑰原精配比", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-11-04", batch: "No. 03" },
    { title: "雪松与鸢尾根的木质骨架", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-10-21", batch: "No. 04" },
    { title: "岩兰草在后调中的留香曲线", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-10-08", batch: "No. 05" },
    { title: "闻香纸干燥时间与嗅觉疲劳", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-09-25", batch: "No. 06" },
    { title: "药房秤台与微量滴定手记", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-09-12", batch: "No. 07" },
    { title: "苦橙叶与白松香的青绿平衡", url: (document.documentElement.dataset.postList || "/post/"), date: "2026-08-30", batch: "No. 08" }
  ];

  function activateFallback() {
    if (fallback) fallback.classList.add("is-active");
    canvas.style.display = "none";
  }

  if (typeof THREE === "undefined") {
    activateFallback();
    return;
  }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true
    });
  } catch (e) {
    activateFallback();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  if (THREE.SRGBColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  } else if (THREE.sRGBEncoding) {
    renderer.outputEncoding = THREE.sRGBEncoding;
  }

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b130d);
  scene.fog = new THREE.FogExp2(0x1c140e, 0.045);

  var camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 80);
  var camBasePos = new THREE.Vector3(0.0, 2.55, 11.45);
  var camBaseLook = new THREE.Vector3(0.0, 1.72, -0.35);

  function updateCameraForAspect(w, h) {
    var aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    if (aspect < 0.85) {
      // Portrait mobile framing: pull back & widen FOV so stepped cabinet, bottles & blotters stay centered & tappable
      camera.fov = Math.min(54, 38 + (0.85 - aspect) * 28);
      camBasePos.set(0.0, 2.45, Math.min(20.5, 12.2 / Math.max(0.56, aspect * 0.92)));
      camBaseLook.set(0.0, 1.65, -0.25);
    } else if (aspect < 1.15) {
      camera.fov = 38;
      camBasePos.set(0.0, 2.5, 13.6);
      camBaseLook.set(0.0, 1.7, -0.35);
    } else {
      camera.fov = 34;
      camBasePos.set(0.0, 2.55, 11.45);
      camBaseLook.set(0.0, 1.72, -0.35);
    }
    camera.position.copy(camBasePos);
    camera.lookAt(camBaseLook);
    camera.updateProjectionMatrix();
  }
  updateCameraForAspect(window.innerWidth, window.innerHeight);

  /* ---------- Lighting: Warm Golden-Hour Atelier ---------- */
  var hemi = new THREE.HemisphereLight(0xfbeed6, 0x3b2618, 1.08);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xffe5ba, 2.2);
  keyLight.position.set(-5.2, 6.8, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.camera.left = -7.5;
  keyLight.shadow.camera.right = 7.5;
  keyLight.shadow.camera.top = 6.5;
  keyLight.shadow.camera.bottom = -4.0;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  // Subtle rim light behind glass bottles to ignite amber glow
  var rimLight = new THREE.PointLight(0xffb45c, 1.45, 16, 1.6);
  rimLight.position.set(-0.6, 3.6, -1.6);
  scene.add(rimLight);

  var fillLight = new THREE.DirectionalLight(0xe5cfa8, 0.88);
  fillLight.position.set(6.0, 3.0, 5.2);
  scene.add(fillLight);

  var amberBounce = new THREE.PointLight(0xd47d2a, 0.85, 9, 1.8);
  amberBounce.position.set(-1.8, 1.4, 2.2);
  scene.add(amberBounce);

  /* ---------- Procedural Canvas PBR Textures ---------- */
  function makeWalnutTexture(darkness) {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    var g = c.getContext("2d");
    var base = darkness ? [46, 30, 21] : [68, 45, 31];
    g.fillStyle = "rgb(" + base[0] + "," + base[1] + "," + base[2] + ")";
    g.fillRect(0, 0, 512, 512);

    for (var y = 0; y < 512; y++) {
      var wave = Math.sin(y * 0.048) * 9 + Math.sin(y * 0.19) * 3;
      var lum = Math.sin((y + wave) * 0.11) * 10 + (Math.random() - 0.5) * 6;
      var r = Math.max(14, Math.min(120, base[0] + lum));
      var gr = Math.max(10, Math.min(90, base[1] + lum * 0.72));
      var b = Math.max(7, Math.min(64, base[2] + lum * 0.48));
      g.fillStyle = "rgba(" + Math.round(r) + "," + Math.round(gr) + "," + Math.round(b) + ",0.55)";
      g.fillRect(0, y, 512, 1.5);
    }

    // Subtle pore streaks
    for (var i = 0; i < 420; i++) {
      var px = Math.random() * 512;
      var py = Math.random() * 512;
      g.fillStyle = "rgba(18, 10, 6, 0.18)";
      g.fillRect(px, py, 14 + Math.random() * 34, 1);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makePlasterWallTexture() {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(200, 170, 20, 256, 256, 360);
    grad.addColorStop(0, "#463325");
    grad.addColorStop(0.55, "#2b1f16");
    grad.addColorStop(1, "#160f0b");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 3200; i++) {
      var a = Math.random() * 0.04;
      g.fillStyle = Math.random() > 0.5 ? "rgba(255,235,205," + a + ")" : "rgba(0,0,0," + a + ")";
      g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4, 2 + Math.random() * 3);
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBrassTexture() {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    var g = c.getContext("2d");
    var grad = g.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "#c8a354");
    grad.addColorStop(0.45, "#dfbe72");
    grad.addColorStop(1, "#8d6b2d");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 256; y++) {
      g.fillStyle = "rgba(40,26,8," + (Math.random() * 0.08) + ")";
      g.fillRect(0, y, 256, 1);
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeLabelTexture(batch, title) {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 280;
    var g = c.getContext("2d");
    g.fillStyle = "#f2e8d4";
    g.fillRect(0, 0, 256, 280);

    // Subtle paper grain
    for (var i = 0; i < 650; i++) {
      g.fillStyle = "rgba(120,90,56," + (Math.random() * 0.05) + ")";
      g.fillRect(Math.random() * 256, Math.random() * 280, 2, 2);
    }

    // Double vintage border
    g.strokeStyle = "#8a6a2a";
    g.lineWidth = 4;
    g.strokeRect(12, 12, 232, 256);
    g.strokeStyle = "rgba(62,40,22,0.45)";
    g.lineWidth = 1.5;
    g.strokeRect(20, 20, 216, 240);

    // Batch code
    g.fillStyle = "#8a5219";
    g.font = "600 22px Georgia, serif";
    g.textAlign = "center";
    g.fillText(batch, 128, 62);

    // Hairline
    g.strokeStyle = "#9e7b36";
    g.beginPath(); g.moveTo(58, 78); g.lineTo(198, 78); g.stroke();

    // Vertical/wrapped Chinese title
    var shortTitle = (title || "配方").replace(/\s+/g, "").slice(0, 10);
    g.fillStyle = "#231811";
    g.font = "600 28px 'Noto Serif SC', 'Songti SC', Georgia, serif";
    var line1 = shortTitle.slice(0, 5);
    var line2 = shortTitle.slice(5, 10);
    if (line2) {
      g.fillText(line1, 128, 132);
      g.fillText(line2, 128, 174);
    } else {
      g.fillText(line1, 128, 152);
    }

    g.fillStyle = "#6e5844";
    g.font = "16px Georgia, serif";
    g.fillText("闻香柜 · APOTH", 128, 226);

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBlotterTexture(indexStr, title) {
    var c = document.createElement("canvas");
    c.width = 128; c.height = 512;
    var g = c.getContext("2d");
    g.fillStyle = "#f4ecdc";
    g.fillRect(0, 0, 128, 512);

    // Amber-dipped top tip
    var tip = g.createLinearGradient(0, 0, 0, 130);
    tip.addColorStop(0, "rgba(184, 104, 30, 0.52)");
    tip.addColorStop(0.6, "rgba(210, 148, 72, 0.2)");
    tip.addColorStop(1, "rgba(244, 236, 220, 0)");
    g.fillStyle = tip;
    g.fillRect(0, 0, 128, 140);

    // Index tick marks
    g.strokeStyle = "rgba(89, 64, 42, 0.35)";
    g.lineWidth = 2;
    for (var t = 180; t < 430; t += 48) {
      g.beginPath(); g.moveTo(16, t); g.lineTo(34, t); g.stroke();
    }

    g.fillStyle = "#8a5219";
    g.font = "600 22px Georgia, serif";
    g.textAlign = "center";
    g.fillText(indexStr, 64, 474);

    // Tiny vertical glyph mark
    var ch = (title || "香").slice(0, 4);
    g.fillStyle = "#3a291c";
    g.font = "500 20px 'Noto Serif SC', Georgia, serif";
    for (var i = 0; i < ch.length; i++) {
      g.fillText(ch[i], 68, 228 + i * 32);
    }

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makePlaqueTexture() {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 192;
    var g = c.getContext("2d");
    var grad = g.createLinearGradient(0, 0, 512, 192);
    grad.addColorStop(0, "#b89348");
    grad.addColorStop(0.5, "#dfc077");
    grad.addColorStop(1, "#8c6929");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 192);

    g.strokeStyle = "#3b260e";
    g.lineWidth = 5;
    g.strokeRect(12, 12, 488, 168);
    g.lineWidth = 2;
    g.strokeRect(22, 22, 468, 148);

    // Corner rivets
    [[34, 34], [478, 34], [34, 158], [478, 158]].forEach(function (pt) {
      g.beginPath(); g.arc(pt[0], pt[1], 7, 0, Math.PI * 2);
      g.fillStyle = "#5d4316"; g.fill();
    });

    g.fillStyle = "#261708";
    g.textAlign = "center";
    g.font = "700 44px 'Noto Serif SC', 'Songti SC', Georgia, serif";
    g.fillText("闻 香 柜", 256, 96);
    g.font = "600 20px Georgia, serif";
    g.fillText("ATELIER · " + (DATA.perfumer || "陈知予"), 256, 138);

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeWaxTagTexture(label, sub, bgHex) {
    var c = document.createElement("canvas");
    c.width = 160; c.height = 200;
    var g = c.getContext("2d");
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 160, 200);
    g.strokeStyle = "rgba(244, 232, 206, 0.55)";
    g.lineWidth = 4;
    g.strokeRect(10, 10, 140, 180);
    g.fillStyle = "#f7eedb";
    g.textAlign = "center";
    g.font = "700 38px 'Noto Serif SC', 'Songti SC', Georgia, serif";
    g.fillText(label, 80, 104);
    g.font = "500 16px Georgia, serif";
    g.fillStyle = "rgba(247, 238, 219, 0.85)";
    g.fillText(sub, 80, 148);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeNotebookPageTexture() {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 320;
    var g = c.getContext("2d");
    g.fillStyle = "#f3ebd9";
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = "rgba(130, 104, 74, 0.24)";
    g.lineWidth = 1.5;
    for (var y = 44; y < 292; y += 22) {
      g.beginPath(); g.moveTo(22, y); g.lineTo(234, y); g.stroke();
    }
    g.fillStyle = "#5c422a";
    g.font = "italic 18px Georgia, serif";
    g.fillText("Guest Notes", 26, 32);
    g.fillStyle = "rgba(42, 28, 18, 0.55)";
    g.font = "15px 'Noto Serif SC', Georgia, serif";
    g.fillText("前调佛手柑微苦", 28, 66);
    g.fillText("留香清朗而克制", 28, 110);
    g.fillText("留一页给访客……", 28, 154);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------- Materials ---------- */
  var walnutTex = makeWalnutTexture(false);
  var walnutDarkTex = makeWalnutTexture(true);
  var brassTex = makeBrassTexture();

  var matWalnut = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.42,
    metalness: 0.06
  });

  var matWalnutDark = new THREE.MeshStandardMaterial({
    map: walnutDarkTex,
    roughness: 0.5,
    metalness: 0.05
  });

  var matBrass = new THREE.MeshStandardMaterial({
    map: brassTex,
    color: 0xd4b264,
    roughness: 0.28,
    metalness: 0.88
  });

  var matBakelite = new THREE.MeshStandardMaterial({
    color: 0x1c1410,
    roughness: 0.32,
    metalness: 0.15
  });

  var matPorcelain = new THREE.MeshPhysicalMaterial({
    color: 0xefe9db,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.72,
    clearcoatRoughness: 0.15
  });

  var matCork = new THREE.MeshStandardMaterial({
    color: 0xa47949,
    roughness: 0.92,
    metalness: 0.0
  });

  var glassPalette = [
    new THREE.MeshPhysicalMaterial({
      color: 0xc25e16, emissive: 0x451b04, emissiveIntensity: 0.25,
      roughness: 0.08, metalness: 0.14, reflectivity: 1.0,
      transparent: true, opacity: 0.62, depthWrite: false,
      clearcoat: 1.0, clearcoatRoughness: 0.04
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xde8726, emissive: 0x522905, emissiveIntensity: 0.28,
      roughness: 0.08, metalness: 0.12, reflectivity: 1.0,
      transparent: true, opacity: 0.60, depthWrite: false,
      clearcoat: 1.0, clearcoatRoughness: 0.04
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0x225a94, emissive: 0x0a213d, emissiveIntensity: 0.24,
      roughness: 0.08, metalness: 0.15, reflectivity: 1.0,
      transparent: true, opacity: 0.64, depthWrite: false,
      clearcoat: 1.0, clearcoatRoughness: 0.05
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0x236f53, emissive: 0x0b2a1e, emissiveIntensity: 0.24,
      roughness: 0.08, metalness: 0.15, reflectivity: 1.0,
      transparent: true, opacity: 0.64, depthWrite: false,
      clearcoat: 1.0, clearcoatRoughness: 0.05
    })
  ];

  /* ---------- Interactive Registry ---------- */
  var interactiveMeshes = [];
  var hoverTargets = {}; // uuid -> { group, baseY, baseZ, type, title, meta, url, pairedGroup }
  var drawers = [];
  var bottles = [];
  var blotters = [];

  function registerInteractive(obj, info) {
    obj.traverse(function (child) {
      if (child.isMesh) {
        child.userData.apKey = info.id;
        interactiveMeshes.push(child);
      }
    });
    hoverTargets[info.id] = info;
  }

  /* ---------- Scene Root Group ---------- */
  var world = new THREE.Group();
  scene.add(world);

  // Back plaster wall
  var wall = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshStandardMaterial({ map: makePlasterWallTexture(), roughness: 0.94, metalness: 0 })
  );
  wall.position.set(0, 2.2, -3.2);
  wall.receiveShadow = true;
  world.add(wall);

  // Main stepped walnut cabinet frame
  function addBox(w, h, d, mat, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || world).add(m);
    return m;
  }

  // Cabinet back recessed panel
  addBox(8.6, 5.25, 0.18, matWalnutDark, 0, 2.52, -1.75);
  // Side pilasters
  addBox(0.32, 5.1, 1.55, matWalnut, -4.3, 2.4, -1.05);
  addBox(0.32, 5.1, 1.55, matWalnut, 4.3, 2.4, -1.05);
  // Top crown molding
  addBox(9.1, 0.28, 1.78, matWalnut, 0, 5.26, -0.98);
  addBox(8.8, 0.08, 1.62, matBrass, 0, 5.08, -1.0);

  // 3 stepped walnut shelves inside cabinet
  addBox(8.35, 0.16, 1.15, matWalnut, 0, 3.12, -1.25); // Upper tier
  addBox(8.35, 0.04, 0.06, matBrass, 0, 3.21, -0.68);

  addBox(8.35, 0.18, 1.48, matWalnut, 0, 1.78, -1.08); // Middle tier
  addBox(8.35, 0.04, 0.06, matBrass, 0, 1.88, -0.34);

  // Countertop desk surface
  addBox(10.8, 0.22, 4.0, matWalnut, 0, 0.45, 0.25);
  addBox(10.9, 0.04, 0.06, matBrass, 0, 0.56, 2.25);

  /* ---------- Lower Apothecary Drawer Bank -> /archives/ ---------- */
  addBox(9.4, 1.9, 2.2, matWalnutDark, 0, -0.62, 0.35);
  for (var row = 0; row < 2; row++) {
    for (var col = 0; col < 6; col++) {
      var dg = new THREE.Group();
      var dx = -3.72 + col * 1.49;
      var dy = -0.18 - row * 0.82;
      dg.position.set(dx, dy, 1.52);

      var face = addBox(1.36, 0.68, 0.14, matWalnut, 0, 0, 0, dg);
      // Brass label card frame
      addBox(0.56, 0.19, 0.04, matBrass, 0, 0.14, 0.08, dg);
      // Curved brass pull handle
      var pull = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.022, 8, 16, Math.PI),
        matBrass
      );
      pull.rotation.z = Math.PI;
      pull.position.set(0, -0.06, 0.09);
      dg.add(pull);

      world.add(dg);
      drawers.push(dg);
      registerInteractive(dg, {
        id: "drawer-" + row + "-" + col,
        group: dg,
        baseZ: dg.position.z,
        baseY: dg.position.y,
        type: "drawer",
        title: "历年账册 · 归档",
        meta: "ARCHIVES",
        url: "/archives/"
      });
    }
  }

  /* ---------- Helper: Build Tactile Apothecary Dropper Bottle ---------- */
  function createDropperBottle(post, idx, x, y, z, scale) {
    var g = new THREE.Group();
    g.position.set(x, y, z);
    var s = scale || 1;

    var pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.27, 0.05),
      new THREE.Vector2(0.27, 0.62),
      new THREE.Vector2(0.24, 0.78),
      new THREE.Vector2(0.12, 0.90),
      new THREE.Vector2(0.12, 1.06),
      new THREE.Vector2(0.145, 1.09),
      new THREE.Vector2(0.0, 1.09)
    ];
    var bodyGeo = new THREE.LatheGeometry(pts, 28);
    var glassMat = glassPalette[idx % glassPalette.length];
    var body = new THREE.Mesh(bodyGeo, glassMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Liquid core for rich translucent warmth
    var liqColor = idx % 4 === 2 ? 0x183c66 : idx % 4 === 3 ? 0x1b4e3b : 0xa34f12;
    var liq = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.225, 0.44 + (idx % 3) * 0.06, 20),
      new THREE.MeshStandardMaterial({ color: liqColor, roughness: 0.25, metalness: 0.08, emissive: liqColor, emissiveIntensity: 0.16 })
    );
    liq.position.y = 0.26 + (idx % 3) * 0.03;
    g.add(liq);

    // Curved paper label wrap
    var batch = post.batch || ("No. " + (idx + 1 < 10 ? "0" + (idx + 1) : (idx + 1)));
    var lblMat = new THREE.MeshStandardMaterial({
      map: makeLabelTexture(batch, post.title),
      roughness: 0.88,
      metalness: 0.0
    });
    var lbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.276, 0.276, 0.46, 24, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
      lblMat
    );
    lbl.position.y = 0.34;
    g.add(lbl);

    // Ribbed dark collar
    var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.16, 18), matBakelite);
    collar.position.y = 1.07;
    collar.castShadow = true;
    g.add(collar);

    // Brushed brass dropper ring & pipette bulb
    var brassRing = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.045, 18), matBrass);
    brassRing.position.y = 1.15;
    g.add(brassRing);

    var bulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.13, 6, 14), matBakelite);
    bulb.position.y = 1.28;
    g.add(bulb);

    var capTip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.062, 0.08, 12), matBrass);
    capTip.position.y = 1.37;
    g.add(capTip);

    g.scale.setScalar(s);
    world.add(g);
    return g;
  }

  /* ---------- Standing Bottles (Posts -> /post/<slug>/) ---------- */
  var maxShow = Math.min(POSTS.length, 10);
  var slots = [
    // Upper tier (left & center)
    { x: -3.25, y: 3.20, z: -1.18, s: 0.94 },
    { x: -2.42, y: 3.20, z: -1.24, s: 1.06 },
    { x: -1.55, y: 3.20, z: -1.16, s: 0.92 },
    { x: -0.68, y: 3.20, z: -1.24, s: 1.12 },
    { x:  0.22, y: 3.20, z: -1.18, s: 0.96 },
    // Middle tier (spanning left of scale)
    { x: -2.30, y: 1.87, z: -0.95, s: 1.05 },
    { x: -1.35, y: 1.87, z: -0.82, s: 0.95 },
    { x: -0.45, y: 1.87, z: -0.98, s: 1.14 },
    { x:  0.52, y: 1.87, z: -0.84, s: 0.98 },
    { x:  3.25, y: 1.87, z: -0.96, s: 1.02 }
  ];

  /* ---------- Fanned Blotter Scent Strips (`闻香纸`) ---------- */
  var holder = new THREE.Group();
  holder.position.set(0.0, 0.56, 0.95);
  addBox(3.4, 0.12, 0.42, matWalnutDark, 0, 0.06, 0, holder);
  addBox(3.46, 0.04, 0.46, matBrass, 0, 0.13, 0, holder);
  world.add(holder);

  for (var i = 0; i < maxShow; i++) {
    var post = POSTS[i];
    var sl = slots[i];
    var bottleGrp = createDropperBottle(post, i, sl.x, sl.y, sl.z, sl.s);

    // Paired blotter strip fanned neatly in front
    var stripCount = Math.min(maxShow, 8);
    var stripGrp = null;
    if (i < stripCount) {
      var t = stripCount > 1 ? i / (stripCount - 1) - 0.5 : 0;
      stripGrp = new THREE.Group();
      stripGrp.position.set(t * 2.55, 0.72, 0.96 + Math.abs(t) * -0.06);
      stripGrp.rotation.set(-0.24, t * 0.18, -t * 0.26);

      var idxStr = i + 1 < 10 ? "0" + (i + 1) : String(i + 1);
      var sMat = new THREE.MeshStandardMaterial({
        map: makeBlotterTexture(idxStr, post.title),
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide
      });
      var strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.96, 0.014), sMat);
      strip.position.y = 0.42;
      strip.castShadow = true;
      stripGrp.add(strip);
      world.add(stripGrp);

      blotters.push(stripGrp);
      registerInteractive(stripGrp, {
        id: "post-strip-" + i,
        group: stripGrp,
        pairedGroup: bottleGrp,
        pairedBaseY: bottleGrp.position.y,
        baseY: stripGrp.position.y,
        baseZ: stripGrp.position.z,
        type: "blotter",
        title: post.title,
        meta: (post.date || "配方") + " · 闻香纸 " + idxStr,
        url: post.url
      });
    }

    bottles.push(bottleGrp);
    registerInteractive(bottleGrp, {
      id: "post-bottle-" + i,
      group: bottleGrp,
      pairedGroup: stripGrp,
      pairedBaseZ: stripGrp ? stripGrp.position.z : 0,
      baseY: bottleGrp.position.y,
      baseZ: bottleGrp.position.z,
      type: "bottle",
      title: post.title,
      meta: (post.date || "配方") + " · 琥珀滴管瓶",
      url: post.url
    });
  }

  /* ---------- Brushed Brass Balance Scale (Centerpiece Focal Prop) ---------- */
  var scaleGrp = new THREE.Group();
  scaleGrp.position.set(1.92, 0.56, -0.05);
  // Base plinth
  addBox(1.25, 0.14, 0.62, matWalnutDark, 0, 0.07, 0, scaleGrp);
  addBox(1.16, 0.03, 0.52, matBrass, 0, 0.155, 0, scaleGrp);
  // Vertical column
  var colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 1.55, 16), matBrass);
  colMesh.position.y = 0.94;
  colMesh.castShadow = true;
  scaleGrp.add(colMesh);
  // Finial ornament
  var finial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), matBrass);
  finial.position.y = 1.76;
  scaleGrp.add(finial);

  // Pivoting beam group
  var beamGrp = new THREE.Group();
  beamGrp.position.y = 1.58;
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.72, 12), matBrass);
  beam.rotation.z = Math.PI / 2;
  beamGrp.add(beam);

  function addScalePan(px) {
    var panAssembly = new THREE.Group();
    panAssembly.position.set(px, 0, 0);
    // 3 thin hanging chains
    for (var c = 0; c < 3; c++) {
      var ang = (c / 3) * Math.PI * 2;
      var chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6), matBrass);
      chain.position.set(Math.cos(ang) * 0.14, -0.48, Math.sin(ang) * 0.14);
      chain.rotation.z = -Math.cos(ang) * 0.25;
      chain.rotation.x = Math.sin(ang) * 0.25;
      panAssembly.add(chain);
    }
    var pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.22, 0.07, 22),
      matBrass
    );
    pan.position.y = -0.94;
    pan.castShadow = true;
    panAssembly.add(pan);
    return panAssembly;
  }

  var leftPan = addScalePan(-0.82);
  var rightPan = addScalePan(0.82);
  // Tiny amber resin lump on left pan
  var resin = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.11, 0),
    glassPalette[1]
  );
  resin.position.y = -0.84;
  leftPan.add(resin);

  // Tiny brass counterweight on right pan
  var weight = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 14), matBrass);
  weight.position.y = -0.85;
  rightPan.add(weight);

  beamGrp.add(leftPan);
  beamGrp.add(rightPan);
  scaleGrp.add(beamGrp);
  world.add(scaleGrp);

  /* ---------- Foreground Left Tray: Corked Sample Vials -> /memos/ ---------- */
  var trayGrp = new THREE.Group();
  trayGrp.position.set(-2.95, 0.56, 1.15);
  addBox(1.55, 0.08, 0.72, matWalnutDark, 0, 0.04, 0, trayGrp);
  addBox(1.58, 0.06, 0.04, matBrass, 0, 0.1, 0.36, trayGrp);
  addBox(1.58, 0.06, 0.04, matBrass, 0, 0.1, -0.36, trayGrp);
  for (var v = 0; v < 5; v++) {
    var vg = new THREE.Group();
    vg.position.set(-0.52 + v * 0.26, 0.08, (v % 2) * 0.12 - 0.06);
    var vGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.38, 14),
      glassPalette[v % 2]
    );
    vGlass.position.y = 0.19;
    vg.add(vGlass);
    var cork = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.1, 12), matCork);
    cork.position.y = 0.42;
    vg.add(cork);
    trayGrp.add(vg);
  }
  world.add(trayGrp);
  registerInteractive(trayGrp, {
    id: "memos-tray",
    group: trayGrp,
    baseY: trayGrp.position.y,
    baseZ: trayGrp.position.z,
    type: "prop",
    title: "试香随记 · 样本小瓶",
    meta: "MEMOS",
    url: "/memos/"
  });

  /* ---------- Scent-Note Pyramid Wax Tags -> /tags/ & /categories/ ---------- */
  var pegBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.25, 12), matBrass);
  pegBar.rotation.z = Math.PI / 2;
  pegBar.position.set(2.45, 4.18, -1.52);
  world.add(pegBar);

  var waxDefs = [
    { label: "前调", sub: "TOP", hex: "#b8732a", x: 1.75, url: "/tags/", title: "前调 · 香调标签" },
    { label: "中调", sub: "HEART", hex: "#7d4a3a", x: 2.45, url: "/tags/", title: "中调 · 香调标签" },
    { label: "后调", sub: "BASE", hex: "#4d3a2c", x: 3.15, url: "/categories/", title: "后调 · 柜格分类" }
  ];
  waxDefs.forEach(function (wd, idx) {
    var tg = new THREE.Group();
    tg.position.set(wd.x, 3.82, -1.48);
    // Cord
    var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6), matBrass);
    cord.position.y = 0.22;
    tg.add(cord);
    var tagMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.64, 0.035),
      new THREE.MeshStandardMaterial({ map: makeWaxTagTexture(wd.label, wd.sub, wd.hex), roughness: 0.72 })
    );
    tagMesh.castShadow = true;
    tg.add(tagMesh);
    world.add(tg);
    registerInteractive(tg, {
      id: "wax-" + idx,
      group: tg,
      baseY: tg.position.y,
      baseZ: tg.position.z,
      type: "wax",
      title: wd.title,
      meta: idx === 2 ? "CATEGORIES" : "TAGS",
      url: wd.url
    });
  });

  /* ---------- Left Porcelain Mortar & Pestle + Neighboring Blend Bottles -> /links/ ---------- */
  var mortarGrp = new THREE.Group();
  mortarGrp.position.set(-3.35, 1.87, -0.78);
  var mortarPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.28, 0),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.46, 0.42),
    new THREE.Vector2(0.41, 0.44),
    new THREE.Vector2(0.34, 0.18),
    new THREE.Vector2(0, 0.12)
  ];
  var mortar = new THREE.Mesh(new THREE.LatheGeometry(mortarPts, 24), matPorcelain);
  mortar.castShadow = true;
  mortarGrp.add(mortar);
  var pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.088, 0.68, 12), matPorcelain);
  pestle.position.set(0.14, 0.36, 0);
  pestle.rotation.z = -0.46;
  mortarGrp.add(pestle);
  world.add(mortarGrp);
  registerInteractive(mortarGrp, {
    id: "links-mortar",
    group: mortarGrp,
    baseY: mortarGrp.position.y,
    baseZ: mortarGrp.position.z,
    type: "prop",
    title: "邻柜调合 · 友链",
    meta: "LINKS",
    url: "/links/"
  });

  /* ---------- Engraved Brass Formula Plaque -> /about/ ---------- */
  var plaqueGrp = new THREE.Group();
  plaqueGrp.position.set(0.0, 4.82, -1.52);
  var plaqueMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.64, 0.06),
    new THREE.MeshStandardMaterial({
      map: makePlaqueTexture(),
      roughness: 0.34,
      metalness: 0.72
    })
  );
  plaqueGrp.add(plaqueMesh);
  world.add(plaqueGrp);
  registerInteractive(plaqueGrp, {
    id: "about-plaque",
    group: plaqueGrp,
    baseY: plaqueGrp.position.y,
    baseZ: plaqueGrp.position.z,
    type: "prop",
    title: "关于 · 闻香人铭牌",
    meta: "ABOUT",
    url: "/about/"
  });

  /* ---------- Open Leather Perfumer's Notebook & Brass Pen -> /guestbook/ ---------- */
  var bookGrp = new THREE.Group();
  bookGrp.position.set(2.85, 0.56, 1.18);
  bookGrp.rotation.y = -0.18;
  var matLeather = new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.72, metalness: 0.04 });
  addBox(1.56, 0.06, 1.05, matLeather, 0, 0.03, 0, bookGrp);
  var pageMat = new THREE.MeshStandardMaterial({ map: makeNotebookPageTexture(), roughness: 0.92 });
  var leftPg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.92), pageMat);
  leftPg.position.set(-0.37, 0.075, 0);
  bookGrp.add(leftPg);
  var rightPg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.92), pageMat);
  rightPg.position.set(0.37, 0.075, 0);
  bookGrp.add(rightPg);
  // Ribbon bookmark
  var ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.015, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x7a2f1d, roughness: 0.7 })
  );
  ribbon.position.set(0, 0.11, 0.28);
  bookGrp.add(ribbon);
  // Brass fountain pen resting across page
  var pen = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.88, 12), matBrass);
  pen.position.set(0.38, 0.125, 0.06);
  pen.rotation.x = Math.PI / 2;
  pen.rotation.z = 0.42;
  bookGrp.add(pen);
  world.add(bookGrp);
  registerInteractive(bookGrp, {
    id: "guestbook-folio",
    group: bookGrp,
    baseY: bookGrp.position.y,
    baseZ: bookGrp.position.z,
    type: "prop",
    title: "留言簿 · 调香笔记",
    meta: "GUESTBOOK",
    url: "/guestbook/"
  });

  /* ---------- Soft Floating Golden Dust Motes ---------- */
  var dustCount = DATA.atmosphere === false ? 0 : 90;
  var dustPositions = new Float32Array(dustCount * 3);
  for (var d = 0; d < dustCount; d++) {
    dustPositions[d * 3] = (Math.random() - 0.5) * 10;
    dustPositions[d * 3 + 1] = 0.6 + Math.random() * 4.8;
    dustPositions[d * 3 + 2] = -2.2 + Math.random() * 5.2;
  }
  var dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  var dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xf5d6a0, size: 0.036, transparent: true, opacity: 0.45 })
  );
  if (dustCount > 0) scene.add(dust);

  /* ---------- Raycasting & Gentle Camera Parallax ---------- */
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(99, 99);
  var mouseNorm = { x: 0, y: 0 };
  var hoveredId = null;

  function updatePill(info, clientX, clientY) {
    if (!pill) return;
    if (!info) {
      pill.classList.remove("is-visible");
      return;
    }
    pill.innerHTML = "<span class=\"ap-pill-meta\">" + (info.meta || "") + "</span>" + (info.title || "");
    pill.style.left = Math.max(120, Math.min(window.innerWidth - 120, clientX)) + "px";
    pill.style.top = Math.max(70, clientY) + "px";
    pill.classList.add("is-visible");
  }

  canvas.addEventListener("pointermove", function (ev) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    mouseNorm.x = pointer.x;
    mouseNorm.y = pointer.y;

    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      var id = hits[0].object.userData.apKey;
      hoveredId = id;
      canvas.classList.add("is-hovering");
      updatePill(hoverTargets[id], ev.clientX, ev.clientY);
    } else {
      hoveredId = null;
      canvas.classList.remove("is-hovering");
      updatePill(null);
    }
  });

  canvas.addEventListener("pointerleave", function () {
    hoveredId = null;
    canvas.classList.remove("is-hovering");
    updatePill(null);
  });

  canvas.addEventListener("click", function () {
    if (hoveredId && hoverTargets[hoveredId] && hoverTargets[hoveredId].url) {
      window.location.href = hoverTargets[hoveredId].url;
    }
  });

  window.addEventListener("resize", function () {
    var w = window.innerWidth;
    var h = window.innerHeight;
    updateCameraForAspect(w, h);
    renderer.setSize(w, h);
  });

  /* ---------- Animation Loop ---------- */
  var clock = new THREE.Clock();
  function animate() {
    window.requestAnimationFrame(animate);
    var t = clock.getElapsedTime();

    // Gentle damped parallax
    var targetX = camBasePos.x + mouseNorm.x * 0.55;
    var targetY = camBasePos.y + mouseNorm.y * 0.24;
    camera.position.x += (targetX - camera.position.x) * 0.05;
    camera.position.y += (targetY - camera.position.y) * 0.05;
    camera.lookAt(camBaseLook);

    // Balance scale gentle breathing sway
    beamGrp.rotation.z = Math.sin(t * 0.85) * 0.032;
    leftPan.rotation.z = -beamGrp.rotation.z;
    rightPan.rotation.z = -beamGrp.rotation.z;

    // Subtle dust drift
    if (dustCount > 0) {
      dust.rotation.y = t * 0.015;
    }

    // Smoothly animate hovered interactive targets
    Object.keys(hoverTargets).forEach(function (id) {
      var info = hoverTargets[id];
      var isH = hoveredId === id;
      if (info.type === "blotter") {
        var tz = isH ? info.baseZ + 0.24 : info.baseZ;
        var ty = isH ? info.baseY + 0.08 : info.baseY;
        info.group.position.z += (tz - info.group.position.z) * 0.14;
        info.group.position.y += (ty - info.group.position.y) * 0.14;
        if (info.pairedGroup) {
          var pty = isH ? info.pairedBaseY + 0.12 : info.pairedBaseY;
          info.pairedGroup.position.y += (pty - info.pairedGroup.position.y) * 0.12;
        }
      } else if (info.type === "bottle") {
        var bty = isH ? info.baseY + 0.14 : info.baseY;
        info.group.position.y += (bty - info.group.position.y) * 0.14;
        if (info.pairedGroup) {
          var stz = isH ? info.pairedBaseZ + 0.22 : info.pairedBaseZ;
          info.pairedGroup.position.z += (stz - info.pairedGroup.position.z) * 0.12;
        }
      } else if (info.type === "drawer") {
        var dtz = isH ? info.baseZ + 0.18 : info.baseZ;
        info.group.position.z += (dtz - info.group.position.z) * 0.12;
      } else if (info.type === "wax") {
        var wy = isH ? info.baseY + 0.08 : info.baseY;
        info.group.position.y += (wy - info.group.position.y) * 0.14;
        info.group.rotation.z = Math.sin(t * 1.1 + info.baseZ) * 0.02;
      } else {
        var py = isH ? info.baseY + 0.08 : info.baseY;
        info.group.position.y += (py - info.group.position.y) * 0.12;
      }
    });

    renderer.render(scene, camera);
  }
  animate();
})();
