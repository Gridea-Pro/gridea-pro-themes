/* breadboard (《电路台》) — Tactile Three.js r158 3D PCB Workbench
 * Local UMD only, zero external CDN. Procedural Canvas PBR textures.
 * Object -> Route Mapping:
 *   U1..U10 IC chips + LED nodes -> /post/<slug>/
 *   C1..C3 capacitor rev bank    -> /archives/
 *   JP1..JP4 jumper memo blocks  -> /memos/
 *   R1..R6 color-band resistors  -> /tags/
 *   SW1 DIP switch array         -> /categories/
 *   J1 gold-finger edge pins     -> /links/
 *   ID1 silkscreen board plate   -> /about/
 *   UART1 serial terminal pad    -> /guestbook/
 */
(function () {
  "use strict";

  var stage = document.getElementById("pcb-stage");
  var fallback = document.getElementById("webgl-fallback");
  var tooltip = document.getElementById("node-tooltip");
  var tipRef = tooltip ? tooltip.querySelector(".tip-ref") : null;
  var tipLabel = tooltip ? tooltip.querySelector(".tip-label") : null;

  function showFallback() {
    if (fallback) fallback.classList.add("is-active");
  }

  if (!stage || typeof THREE === "undefined") {
    showFallback();
    return;
  }

  // Test WebGL support gracefully
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true
    });
  } catch (err) {
    showFallback();
    return;
  }

  var dataEl = document.getElementById("breadboard-posts-data");
  var posts = [];
  if (dataEl) {
    try { posts = JSON.parse(dataEl.textContent || "[]"); } catch (e) { posts = []; }
  }

  var cfgEl = document.getElementById("breadboard-config");
  var cfg = { boardName: "ZHIYU-PCB v1.0", soldermaskTone: "emerald", ledAccent: "amber", enableParallax: true };
  if (cfgEl) {
    try {
      var parsed = JSON.parse(cfgEl.textContent || "{}");
      for (var k in parsed) {
        if (Object.prototype.hasOwnProperty.call(parsed, k) && parsed[k] !== "") cfg[k] = parsed[k];
      }
    } catch (e) {}
  }

  var width = window.innerWidth;
  var height = window.innerHeight;
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (THREE.ACESFilmicToneMapping) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
  }
  if (THREE.sRGBEncoding) {
    renderer.outputEncoding = THREE.sRGBEncoding;
  }
  stage.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1110);
  scene.fog = new THREE.Fog(0x0b1110, 18, 42);

  var camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
  function updateCameraFraming(w, h) {
    var aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    if (aspect < 0.85) {
      // Portrait mobile (e.g. 390x844): pull back & slightly pitch top-down so full PCB + components fit clearly
      camera.fov = 52;
      camera.position.set(0, 21.8, 19.2);
      camera.lookAt(0, 0.0, 0.2);
    } else if (aspect < 1.2) {
      camera.fov = 40;
      camera.position.set(0.2, 12.2, 12.6);
      camera.lookAt(0, 0.1, 0.2);
    } else {
      camera.fov = 36;
      camera.position.set(0.4, 9.8, 10.6);
      camera.lookAt(0, 0.15, 0.25);
    }
    camera.updateProjectionMatrix();
  }
  updateCameraFraming(width, height);
  renderer.domElement.style.touchAction = "none";

  // ==================== Lighting Rig ====================
  var hemi = new THREE.HemisphereLight(0x9ac8c0, 0x161f1c, 0.72);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
  keyLight.position.set(7.5, 13.0, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // Cool cyan fill from upper-left
  var fillLight = new THREE.DirectionalLight(0x7cdde8, 0.62);
  fillLight.position.set(-9, 6, -5);
  scene.add(fillLight);

  // Warm copper rim light from behind-right to catch brass probes & gold traces
  var rimLight = new THREE.DirectionalLight(0xffb866, 0.85);
  rimLight.position.set(6, 3.2, -9.5);
  scene.add(rimLight);

  // Subtle amber & cyan local glows
  var amberGlow = new THREE.PointLight(0xffb340, 1.1, 9, 2);
  amberGlow.position.set(-1.5, 1.2, 1.6);
  scene.add(amberGlow);

  var cyanGlow = new THREE.PointLight(0x36d6e7, 0.95, 8, 2);
  cyanGlow.position.set(3.2, 1.1, 2.3);
  scene.add(cyanGlow);

  // ==================== Procedural Canvas PBR Textures ====================
  function makeMatTexture() {
    var c = document.createElement("canvas");
    c.width = 1024; c.height = 1024;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#121a18";
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle anti-static micro-grain
    for (var i = 0; i < 6500; i++) {
      var x = Math.random() * 1024;
      var y = Math.random() * 1024;
      var a = Math.random() * 0.035;
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255," + a + ")" : "rgba(0,0,0," + a + ")";
      ctx.fillRect(x, y, 2, 2);
    }

    // 10mm minor grid
    ctx.strokeStyle = "rgba(156, 184, 174, 0.09)";
    ctx.lineWidth = 1;
    for (var g = 0; g <= 1024; g += 32) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 1024); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(1024, g); ctx.stroke();
    }

    // 50mm major grid
    ctx.strokeStyle = "rgba(212, 168, 79, 0.16)";
    ctx.lineWidth = 1.5;
    for (var m = 0; m <= 1024; m += 160) {
      ctx.beginPath(); ctx.moveTo(m, 0); ctx.lineTo(m, 1024); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, m); ctx.lineTo(1024, m); ctx.stroke();
    }

    // Faint ESD markings
    ctx.fillStyle = "rgba(212, 168, 79, 0.22)";
    ctx.font = "600 18px monospace";
    ctx.fillText("ESD SAFE · ANTI-STATIC MAT · 10mm GRID", 36, 988);

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makePcbTextures() {
    var w = 2048, h = 1280;
    var albedo = document.createElement("canvas");
    albedo.width = w; albedo.height = h;
    var ctx = albedo.getContext("2d");

    var bump = document.createElement("canvas");
    bump.width = w; bump.height = h;
    var bctx = bump.getContext("2d");

    var isBlack = cfg.soldermaskTone === "matte-black";
    var grad = ctx.createLinearGradient(0, 0, w, h);
    if (isBlack) {
      grad.addColorStop(0, "#141817");
      grad.addColorStop(0.5, "#101413");
      grad.addColorStop(1, "#0b0f0e");
    } else {
      grad.addColorStop(0, "#133026");
      grad.addColorStop(0.45, "#0e241d");
      grad.addColorStop(1, "#0b1b16");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    bctx.fillStyle = "#555555";
    bctx.fillRect(0, 0, w, h);

    // Subtle FR-4 fiberglass weave
    ctx.fillStyle = "rgba(255,255,255,0.015)";
    for (var y = 0; y < h; y += 8) {
      ctx.fillRect(0, y, w, 1);
    }
    for (var x = 0; x < w; x += 8) {
      ctx.fillRect(x, 0, 1, h);
    }

    // Perimeter silkscreen frame
    ctx.strokeStyle = "rgba(232, 235, 228, 0.34)";
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, w - 88, h - 88);

    // Internal ground plane border (copper under soldermask)
    ctx.strokeStyle = "rgba(212, 168, 79, 0.25)";
    ctx.lineWidth = 10;
    ctx.strokeRect(64, 64, w - 128, h - 128);

    function drawTrace(pts, color, widthPx) {
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.stroke();

      bctx.strokeStyle = "#b8b8b8";
      bctx.lineWidth = widthPx;
      bctx.lineCap = "round";
      bctx.lineJoin = "round";
      bctx.beginPath();
      pts.forEach(function (p, i) { if (i === 0) bctx.moveTo(p[0], p[1]); else bctx.lineTo(p[0], p[1]); });
      bctx.stroke();
    }

    function drawVia(vx, vy, r) {
      ctx.fillStyle = "#e2bc6b";
      ctx.beginPath(); ctx.arc(vx, vy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#080d0b";
      ctx.beginPath(); ctx.arc(vx, vy, r * 0.45, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = "#ffffff";
      bctx.beginPath(); bctx.arc(vx, vy, r, 0, Math.PI * 2); bctx.fill();
    }

    // Crisp horizontal ENIG gold main buses
    var busY = [260, 290, 560, 590, 620, 910, 940];
    busY.forEach(function (by, idx) {
      var col = idx % 2 === 0 ? "rgba(218, 174, 82, 0.85)" : "rgba(200, 130, 70, 0.72)";
      drawTrace([[140, by], [1900, by]], col, idx === 3 ? 8 : 5);
    });

    // Diagonal 45-degree chamfered signal traces
    var diagTraces = [
      [[260, 260], [340, 340], [340, 560], [420, 640], [420, 910]],
      [[540, 260], [610, 330], [610, 590], [690, 670], [690, 940]],
      [[820, 290], [880, 350], [880, 620], [960, 700], [960, 910]],
      [[1120, 260], [1180, 320], [1180, 560], [1260, 640], [1260, 940]],
      [[1400, 290], [1480, 370], [1480, 590], [1560, 670], [1560, 910]],
      [[1680, 260], [1740, 320], [1740, 720], [1820, 800], [1820, 1080]],
      [[160, 940], [280, 1060], [720, 1060]],
      [[900, 940], [1020, 1060], [1480, 1060]],
      [[1540, 940], [1640, 1040], [1760, 1040]]
    ];
    diagTraces.forEach(function (pts, idx) {
      drawTrace(pts, idx % 3 === 0 ? "rgba(230, 190, 100, 0.78)" : "rgba(186, 134, 72, 0.62)", 4);
      drawVia(pts[0][0], pts[0][1], 9);
      drawVia(pts[pts.length - 1][0], pts[pts.length - 1][1], 9);
    });

    // Extra scatter vias along buses
    for (var vx = 210; vx < 1860; vx += 140) {
      drawVia(vx, 260, 7);
      drawVia(vx + 45, 590, 7);
      drawVia(vx - 30, 910, 7);
    }

    // Silkscreen legend markings
    ctx.fillStyle = "rgba(235, 238, 232, 0.88)";
    ctx.font = "700 42px monospace";
    ctx.fillText(cfg.boardName, 118, 138);
    ctx.font = "500 22px monospace";
    ctx.fillStyle = "rgba(212, 168, 79, 0.9)";
    ctx.fillText("REV.2026.12  ·  ENIG 4-LAYER FR-4  ·  MAIN BUS", 118, 178);

    ctx.fillStyle = "rgba(235, 238, 232, 0.7)";
    ctx.font = "600 20px monospace";
    ctx.fillText("DATA BUS A  //  ARTICLES", 220, 232);
    ctx.fillText("CAP BANK  //  REV.2026 / 2025 / 2024", 1360, 232);
    ctx.fillText("DIP SW1  //  CAT", 160, 780);
    ctx.fillText("R1-R6  //  TAGS", 160, 995);
    ctx.fillText("J1 GOLD-FINGER  //  LINKS", 620, 1105);
    ctx.fillText("UART0  TX RX GND 3V3", 1610, 1170);

    var albedoTex = new THREE.CanvasTexture(albedo);
    if (THREE.sRGBEncoding) albedoTex.encoding = THREE.sRGBEncoding;
    albedoTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    var bumpTex = new THREE.CanvasTexture(bump);
    bumpTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return { albedo: albedoTex, bump: bumpTex };
  }

  function makeBrushedMetalTexture() {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#b8c0c4";
    ctx.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 256; y++) {
      var v = 165 + Math.floor(Math.random() * 48);
      ctx.fillStyle = "rgb(" + v + "," + (v + 3) + "," + (v + 6) + ")";
      ctx.fillRect(0, y, 256, 1);
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeResistorTexture(bands) {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 64;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#cbb28b";
    ctx.fillRect(0, 0, 256, 64);
    var positions = [46, 86, 126, 186];
    bands.forEach(function (color, i) {
      ctx.fillStyle = color;
      ctx.fillRect(positions[i], 0, 18, 64);
    });
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeChipLabelTexture(ref, subtitle) {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#181d1c";
    ctx.fillRect(0, 0, 256, 256);
    // Pin-1 dimple
    ctx.fillStyle = "#3a4542";
    ctx.beginPath(); ctx.arc(42, 42, 12, 0, Math.PI * 2); ctx.fill();
    // Laser etched legend
    ctx.fillStyle = "rgba(232, 236, 230, 0.85)";
    ctx.font = "700 44px monospace";
    ctx.fillText(ref, 32, 130);
    ctx.fillStyle = "rgba(212, 168, 79, 0.82)";
    ctx.font = "500 22px monospace";
    ctx.fillText(subtitle.slice(0, 12), 32, 178);
    ctx.fillStyle = "rgba(150, 165, 160, 0.65)";
    ctx.font = "400 18px monospace";
    ctx.fillText("2026 ENIG", 32, 212);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makePlateTexture() {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#0e1d17";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#d4a84f";
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.fillStyle = "#eaece7";
    ctx.font = "700 48px monospace";
    ctx.fillText(cfg.boardName, 44, 108);
    ctx.fillStyle = "#d4a84f";
    ctx.font = "500 26px monospace";
    ctx.fillText("CHLOE / 陈知予  ·  ABOUT", 44, 160);
    ctx.fillStyle = "#8fa19a";
    ctx.font = "400 20px monospace";
    ctx.fillText("DESIGNED IN SHANGHAI & SINGAPORE", 44, 204);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // ==================== Build Workbench Scene ====================
  var matTex = makeMatTexture();
  var matMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 32),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.88, metalness: 0.06 })
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.y = -0.35;
  matMesh.receiveShadow = true;
  scene.add(matMesh);

  var boardGroup = new THREE.Group();
  scene.add(boardGroup);

  var pcbTex = makePcbTextures();
  var pcbW = 10.6, pcbD = 6.6, pcbH = 0.2;
  var sideMat = new THREE.MeshStandardMaterial({ color: 0x3b483b, roughness: 0.65, metalness: 0.12 });
  var topMat = new THREE.MeshStandardMaterial({
    map: pcbTex.albedo,
    bumpMap: pcbTex.bump,
    bumpScale: 0.025,
    roughness: 0.52,
    metalness: 0.24
  });
  var pcbMesh = new THREE.Mesh(
    new THREE.BoxGeometry(pcbW, pcbH, pcbD),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  pcbMesh.castShadow = true;
  pcbMesh.receiveShadow = true;
  boardGroup.add(pcbMesh);

  // Shared materials
  var goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b557, metalness: 0.92, roughness: 0.22 });
  var brassMat = new THREE.MeshStandardMaterial({ color: 0xc99c43, metalness: 0.94, roughness: 0.20 });
  var silverMat = new THREE.MeshStandardMaterial({ map: makeBrushedMetalTexture(), metalness: 0.86, roughness: 0.30 });
  var darkChipMat = new THREE.MeshStandardMaterial({ color: 0x171c1b, roughness: 0.48, metalness: 0.15 });
  var capBodyMat = new THREE.MeshStandardMaterial({ color: 0x12262e, roughness: 0.38, metalness: 0.35 });

  // 4 machined brass standoffs
  [[-4.95, -2.95], [4.95, -2.95], [-4.95, 2.95], [4.95, 2.95]].forEach(function (pos) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 6), brassMat);
    post.position.set(pos[0], -0.20, pos[1]);
    post.castShadow = true;
    boardGroup.add(post);

    var ring = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.26, 24), goldMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos[0], pcbH / 2 + 0.005, pos[1]);
    boardGroup.add(ring);
  });

  // Interactive registry
  var interactives = [];
  var pulsingLeds = [];

  function registerInteractive(obj, meta, ledMat, baseEmissive) {
    obj.userData.interactive = meta;
    obj.userData.ledMat = ledMat || null;
    obj.userData.baseEmissive = baseEmissive || 0.9;
    interactives.push(obj);
  }

  // ==================== 1. IC Chip Packages + LED Nodes = Posts ====================
  var postCoords = [
    [-3.1, -1.35], [-1.7, -1.35], [-0.3, -1.35], [1.1, -1.35], [2.45, -1.35],
    [-2.5, 0.15],  [-1.0, 0.15],  [0.5, 0.15],   [2.0, 0.15],  [3.4, 0.15]
  ];
  var maxPosts = Math.min(postCoords.length, Math.max(posts.length, 6));
  for (var i = 0; i < maxPosts; i++) {
    var p = posts[i] || { title: "节点 " + (i + 1), url: (document.documentElement.dataset.postList || "/post/") };
    var ref = "U" + (i + 1);
    var coord = postCoords[i];
    var g = new THREE.Group();
    g.position.set(coord[0], pcbH / 2, coord[1]);

    var isAmber = (i % 2 === 0) ? (cfg.ledAccent !== "cyan") : (cfg.ledAccent === "cyan");
    var ledColor = isAmber ? 0xffb340 : 0x36d6e7;
    var ledMat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: ledColor,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92
    });
    pulsingLeds.push({ mat: ledMat, phase: i * 0.72, base: 0.95 });

    // Chip body
    var cw = i === 2 ? 1.02 : 0.78;
    var cd = i === 2 ? 1.02 : 0.78;
    var ch = 0.22;
    var chipTopMat = new THREE.MeshStandardMaterial({
      map: makeChipLabelTexture(ref, p.title || ref),
      roughness: 0.42,
      metalness: 0.18
    });
    var body = new THREE.Mesh(
      new THREE.BoxGeometry(cw, ch, cd),
      [darkChipMat, darkChipMat, chipTopMat, darkChipMat, darkChipMat, darkChipMat]
    );
    body.position.y = ch / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Metallic gull-wing leads
    for (var pin = -2; pin <= 2; pin++) {
      var off = pin * (cw * 0.19);
      var leadF = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.14), silverMat);
      leadF.position.set(off, 0.03, cd / 2 + 0.05);
      g.add(leadF);
      var leadB = leadF.clone();
      leadB.position.z = -(cd / 2 + 0.05);
      g.add(leadB);
    }

    // Status LED node next to chip
    var led = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.11, 16), ledMat);
    led.position.set(cw / 2 + 0.17, 0.06, -cd / 2 + 0.15);
    g.add(led);

    // Gold pad ring under LED
    var pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.22), goldMat);
    pad.position.set(cw / 2 + 0.17, 0.01, -cd / 2 + 0.15);
    g.add(pad);

    boardGroup.add(g);
    registerInteractive(body, { ref: ref, label: p.title, url: p.url }, ledMat, 1.15);
  }

  // Hero Brushed Aluminum Heatsink Fins (top-left MCU decorative landmark)
  var sinkGroup = new THREE.Group();
  sinkGroup.position.set(-4.15, pcbH / 2, -0.35);
  var sinkBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.15), silverMat);
  sinkBase.position.y = 0.06;
  sinkBase.castShadow = true;
  sinkGroup.add(sinkBase);
  for (var f = -4; f <= 4; f++) {
    var fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 1.12), silverMat);
    fin.position.set(f * 0.105, 0.28, 0);
    fin.castShadow = true;
    sinkGroup.add(fin);
  }
  boardGroup.add(sinkGroup);

  // ==================== 2. Vertical Capacitor Revision Bank = Archives ====================
  var revs = ["REV.2026", "REV.2025", "REV.2024"];
  revs.forEach(function (rv, idx) {
    var cg = new THREE.Group();
    cg.position.set(3.95 + idx * 0.56 - 0.56, pcbH / 2, -1.75 + (idx === 1 ? -0.35 : 0));
    var h = 0.78 - idx * 0.12;
    var r = 0.22;
    var cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), capBodyMat);
    cyl.position.y = h / 2;
    cyl.castShadow = true;
    cg.add(cyl);

    var topCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.03, 24), silverMat);
    topCap.position.y = h + 0.01;
    cg.add(topCap);

    var stripe = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.004, r + 0.004, h * 0.9, 12, 1, true, 0, 0.9), goldMat);
    stripe.position.y = h / 2;
    cg.add(stripe);

    boardGroup.add(cg);
    registerInteractive(cyl, { ref: "C" + (idx + 1), label: "归档 · " + rv, url: "/archives/" }, null, 0);
  });

  // ==================== 3. Breadboard Jumper-Pin Blocks = Memos ====================
  var memoBlock = new THREE.Group();
  memoBlock.position.set(2.35, pcbH / 2, 1.55);
  var mbBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.22, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.72, metalness: 0.04 })
  );
  mbBase.position.y = 0.11;
  mbBase.castShadow = true;
  memoBlock.add(mbBase);

  var wireColors = [0xffb340, 0x36d6e7, 0xd4a84f, 0x38d399];
  for (var j = 0; j < 4; j++) {
    var x0 = -0.58 + j * 0.36;
    var curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, 0.22, -0.18),
      new THREE.Vector3(x0 + 0.06, 0.72 + (j % 2) * 0.14, 0),
      new THREE.Vector3(x0 + 0.14, 0.22, 0.18)
    );
    var tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.028, 8, false),
      new THREE.MeshStandardMaterial({ color: wireColors[j], roughness: 0.42, metalness: 0.1 })
    );
    tube.castShadow = true;
    memoBlock.add(tube);
  }
  boardGroup.add(memoBlock);
  registerInteractive(mbBase, { ref: "JP1-4", label: "随记 · 跳线便签", url: "/memos/" }, null, 0);

  // ==================== 4. Color-Coded Resistors = Tags ====================
  var bandSets = [
    ["#b85d19", "#000000", "#c42b1c", "#d4a84f"],
    ["#2b6cb0", "#7c3aed", "#d4a84f", "#d4a84f"],
    ["#2f855a", "#ffb340", "#b85d19", "#d4a84f"],
    ["#c42b1c", "#c42b1c", "#ffb340", "#d4a84f"]
  ];
  bandSets.forEach(function (bands, idx) {
    var rg = new THREE.Group();
    rg.position.set(-3.45 + idx * 0.72, pcbH / 2, 1.55);
    var rBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.52, 16),
      new THREE.MeshStandardMaterial({ map: makeResistorTexture(bands), roughness: 0.44, metalness: 0.12 })
    );
    rBody.rotation.z = Math.PI / 2;
    rBody.position.y = 0.14;
    rBody.castShadow = true;
    rg.add(rBody);

    var rLead = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 8), silverMat);
    rLead.rotation.z = Math.PI / 2;
    rLead.position.y = 0.14;
    rg.add(rLead);

    boardGroup.add(rg);
    registerInteractive(rBody, { ref: "R" + (idx + 1), label: "标签 · 色环索引", url: "/tags/" }, null, 0);
  });

  // ==================== 5. DIP Switch Array = Categories ====================
  var dipGroup = new THREE.Group();
  dipGroup.position.set(-4.15, pcbH / 2, 1.38);
  var dipHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.24, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x1b3c58, roughness: 0.42, metalness: 0.18 })
  );
  dipHousing.position.y = 0.12;
  dipHousing.castShadow = true;
  dipGroup.add(dipHousing);
  for (var s = -2; s <= 2; s++) {
    var tog = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.5 })
    );
    tog.position.set((s % 2 === 0 ? -0.08 : 0.08), 0.26, s * 0.19);
    dipGroup.add(tog);
  }
  boardGroup.add(dipGroup);
  registerInteractive(dipHousing, { ref: "SW1", label: "分类 · 拨码矩阵", url: "/categories/" }, null, 0);

  // ==================== 6. Edge Gold-Finger Connector Pins = Links ====================
  var fingerGroup = new THREE.Group();
  var fingerHit = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.08, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x0e1d17, transparent: true, opacity: 0.01 })
  );
  fingerHit.position.set(0.0, pcbH / 2 + 0.02, pcbD / 2 - 0.25);
  fingerGroup.add(fingerHit);
  for (var gf = 0; gf < 16; gf++) {
    var finger = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.52), goldMat);
    finger.position.set(-1.95 + gf * 0.26, pcbH / 2 + 0.012, pcbD / 2 - 0.26);
    fingerGroup.add(finger);
  }
  boardGroup.add(fingerGroup);
  registerInteractive(fingerHit, { ref: "J1", label: "友链 · 金手指接口", url: "/links/" }, null, 0);

  // ==================== 7. Silkscreen Board-Info Plate = About ====================
  var plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.06, 0.96),
    new THREE.MeshStandardMaterial({ map: makePlateTexture(), roughness: 0.45, metalness: 0.25 })
  );
  plate.position.set(-1.45, pcbH / 2 + 0.03, -2.55);
  plate.castShadow = true;
  boardGroup.add(plate);
  registerInteractive(plate, { ref: "ID1", label: "关于 · " + cfg.boardName, url: "/about/" }, null, 0);

  // ==================== 8. Corner Serial UART Terminal Pad = Guestbook ====================
  var uartGroup = new THREE.Group();
  uartGroup.position.set(4.15, pcbH / 2, 2.25);
  var uartBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 0.42), darkChipMat);
  uartBase.position.y = 0.08;
  uartBase.castShadow = true;
  uartGroup.add(uartBase);
  for (var up = 0; up < 4; up++) {
    var hpin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.46, 8), goldMat);
    hpin.position.set(-0.33 + up * 0.22, 0.26, 0);
    uartGroup.add(hpin);
  }
  var uartLedMat = new THREE.MeshStandardMaterial({
    color: 0x36d6e7,
    emissive: 0x36d6e7,
    emissiveIntensity: 1.5,
    roughness: 0.2
  });
  var uartLed = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 12), uartLedMat);
  uartLed.position.set(0.35, 0.05, -0.34);
  uartGroup.add(uartLed);
  pulsingLeds.push({ mat: uartLedMat, phase: 2.1, base: 1.25 });
  boardGroup.add(uartGroup);
  registerInteractive(uartBase, { ref: "UART0", label: "留言板 · 串口终端", url: "/guestbook/" }, uartLedMat, 1.5);

  // ==================== Brass Test Probes on Mat ====================
  function makeProbe(x, z, rotY) {
    var pg = new THREE.Group();
    pg.position.set(x, -0.18, z);
    pg.rotation.y = rotY;
    var grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 3.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d2322, roughness: 0.65, metalness: 0.22 })
    );
    grip.rotation.z = Math.PI / 2;
    grip.castShadow = true;
    pg.add(grip);

    var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.26, 16), brassMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = -1.62;
    pg.add(collar);

    var tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.92, 16), brassMat);
    tip.rotation.z = Math.PI / 2;
    tip.position.x = -2.18;
    tip.castShadow = true;
    pg.add(tip);
    scene.add(pg);
  }
  makeProbe(6.8, 3.85, 0.42);
  makeProbe(-7.0, 3.55, -2.65);

  // ==================== Raycasting & Smooth Interaction ====================
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(-10, -10);
  var targetRot = { x: 0, y: 0 };
  var hovered = null;
  var isDragging = false;
  var dragMoved = false;
  var dragStart = { x: 0, y: 0 };
  var userYaw = 0;

  function onPointerMove(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (isDragging) {
      var dx = e.clientX - dragStart.x;
      if (Math.abs(dx) > 4) dragMoved = true;
      userYaw += dx * 0.0045;
      userYaw = Math.max(-0.55, Math.min(0.55, userYaw));
      dragStart.x = e.clientX;
      dragStart.y = e.clientY;
    } else if (cfg.enableParallax) {
      targetRot.y = pointer.x * 0.09;
      targetRot.x = pointer.y * 0.06;
    }

    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(interactives, false);
    if (hits.length > 0) {
      var hit = hits[0].object;
      if (hovered !== hit) {
        if (hovered && hovered.userData.ledMat) {
          hovered.userData.ledMat.emissiveIntensity = hovered.userData.baseEmissive;
        }
        hovered = hit;
        if (hovered.userData.ledMat) {
          hovered.userData.ledMat.emissiveIntensity = 3.2;
        }
      }
      renderer.domElement.style.cursor = "pointer";
      if (tooltip && tipRef && tipLabel) {
        var meta = hovered.userData.interactive;
        tipRef.textContent = meta.ref;
        tipLabel.textContent = meta.label;
        tooltip.style.left = e.clientX + "px";
        tooltip.style.top = e.clientY + "px";
        tooltip.classList.add("is-visible");
      }
    } else {
      if (hovered && hovered.userData.ledMat) {
        hovered.userData.ledMat.emissiveIntensity = hovered.userData.baseEmissive;
      }
      hovered = null;
      renderer.domElement.style.cursor = isDragging ? "grabbing" : "grab";
      if (tooltip) tooltip.classList.remove("is-visible");
    }
  }

  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerdown", function (e) {
    isDragging = true;
    dragMoved = false;
    dragStart.x = e.clientX;
    dragStart.y = e.clientY;
  });
  window.addEventListener("pointerup", function () {
    isDragging = false;
  });
  renderer.domElement.addEventListener("click", function (e) {
    if (dragMoved) return;
    var target = hovered;
    if (!target) {
      var rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(interactives, false);
      if (hits.length > 0) target = hits[0].object;
    }
    if (target && target.userData.interactive && target.userData.interactive.url) {
      window.location.href = target.userData.interactive.url;
    }
  });

  window.addEventListener("resize", function () {
    width = window.innerWidth;
    height = window.innerHeight;
    updateCameraFraming(width, height);
    renderer.setSize(width, height);
  });

  var clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    var t = clock.getElapsedTime();

    boardGroup.rotation.y += ((targetRot.y + userYaw) - boardGroup.rotation.y) * 0.06;
    boardGroup.rotation.x += (targetRot.x - boardGroup.rotation.x) * 0.06;

    for (var i = 0; i < pulsingLeds.length; i++) {
      var item = pulsingLeds[i];
      if (!hovered || hovered.userData.ledMat !== item.mat) {
        item.mat.emissiveIntensity = item.base + Math.sin(t * 2.4 + item.phase) * 0.35;
      }
    }

    amberGlow.intensity = 1.05 + Math.sin(t * 1.8) * 0.14;
    cyanGlow.intensity = 0.90 + Math.cos(t * 2.1) * 0.14;

    renderer.render(scene, camera);
  }
  animate();
})();
