(function () {
  'use strict';

  var container = document.getElementById('platform-canvas-wrap');
  var fallback = document.getElementById('platform-fallback');
  var hoverPill = document.getElementById('platform-hover-pill');
  var soundBtn = document.getElementById('platform-sound-toggle');

  if (!container) return;

  // Check WebGL availability
  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  if (typeof THREE === 'undefined' || !hasWebGL()) {
    if (fallback) fallback.hidden = false;
    window.__PLATFORM_READY__ = true;
    return;
  }

  var data = window.__PLATFORM_DATA__ || {
    stationName: '知予站',
    stationNameEn: 'ZHIYU STATION',
    stationCode: 'ZY-08',
    lineLabel: '1 号线 · 琥珀线',
    enableRain: true,
    posts: [],
    links: [],
    years: ['2026', '2025', '2024']
  };

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Subtle Web Audio API mechanical split-flap clack (strictly muted by default) ---
  var soundEnabled = false;
  var audioCtx = null;
  var lastHoverKey = null;

  function playFlapClack(pitch) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      // Short filtered noise burst + woody click resonance
      var bufLen = Math.floor(audioCtx.sampleRate * 0.032);
      var buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < bufLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.16));
      }
      var src = audioCtx.createBufferSource();
      src.buffer = buf;

      var filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = pitch || 1450;
      filter.Q.value = 1.8;

      var gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(now);
    } catch (e) { /* ignore audio errors */ }
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      soundEnabled = !soundEnabled;
      soundBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
      soundBtn.classList.toggle('is-active', soundEnabled);
      if (soundEnabled) playFlapClack(1600);
    });
  }

  // --- Renderer Setup ---
  var width = window.innerWidth;
  var height = window.innerHeight;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
  } catch (e) {
    if (fallback) fallback.hidden = false;
    window.__PLATFORM_READY__ = true;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // --- Scene & Camera ---
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d12);
  scene.fog = new THREE.FogExp2(0x0a0e14, 0.039);

  var camera = new THREE.PerspectiveCamera(47, width / height, 0.1, 80);
  var baseCamPos = new THREE.Vector3(-0.78, 1.56, 7.65);
  var baseLookAt = new THREE.Vector3(0.18, 1.32, -7.8);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Helper: deterministic pseudo-random
  function seeded(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // =========================================================================
  // PROCEDURAL HIGH-RES PBR CANVAS TEXTURES
  // =========================================================================

  // 1. Wet Dark Terrazzo Floor (color, roughness, bump)
  function createTerrazzoTextures() {
    var size = 1024;
    var cCol = document.createElement('canvas');
    var cRough = document.createElement('canvas');
    var cBump = document.createElement('canvas');
    cCol.width = cRough.width = cBump.width = size;
    cCol.height = cRough.height = cBump.height = size;
    var ctxC = cCol.getContext('2d');
    var ctxR = cRough.getContext('2d');
    var ctxB = cBump.getContext('2d');
    var rand = seeded(408);

    // Base dark damp slate terrazzo
    ctxC.fillStyle = '#181d24';
    ctxC.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#5a5a5a';
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    // Subtle tonal slab variations
    var grid = 4;
    var step = size / grid;
    for (var gx = 0; gx < grid; gx++) {
      for (var gy = 0; gy < grid; gy++) {
        var shade = 20 + Math.floor(rand() * 14);
        ctxC.fillStyle = 'rgb(' + shade + ',' + (shade + 4) + ',' + (shade + 9) + ')';
        ctxC.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
      }
    }

    // Aggregate mineral chips
    for (var i = 0; i < 6500; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var r = 0.8 + rand() * 3.1;
      var pick = rand();
      if (pick < 0.45) {
        ctxC.fillStyle = 'rgba(130, 140, 152,' + (0.08 + rand() * 0.14) + ')';
      } else if (pick < 0.8) {
        ctxC.fillStyle = 'rgba(16, 18, 22,' + (0.28 + rand() * 0.3) + ')';
      } else {
        ctxC.fillStyle = 'rgba(204, 184, 150,' + (0.07 + rand() * 0.1) + ')';
      }
      ctxC.beginPath();
      ctxC.ellipse(x, y, r, r * (0.55 + rand() * 0.7), rand() * Math.PI, 0, Math.PI * 2);
      ctxC.fill();

      var bVal = 115 + Math.floor(rand() * 30);
      ctxB.fillStyle = 'rgb(' + bVal + ',' + bVal + ',' + bVal + ')';
      ctxB.fillRect(x, y, 2, 2);
    }

    // Wet puddles (very glossy dark roughness = 16..40)
    for (var p = 0; p < 14; p++) {
      var px = rand() * size;
      var py = rand() * size;
      var pr = 70 + rand() * 180;
      var gradR = ctxR.createRadialGradient(px, py, pr * 0.15, px, py, pr);
      gradR.addColorStop(0, 'rgba(14,14,14,0.92)');
      gradR.addColorStop(0.55, 'rgba(26,26,26,0.7)');
      gradR.addColorStop(1, 'rgba(90,90,90,0)');
      ctxR.fillStyle = gradR;
      ctxR.beginPath();
      ctxR.arc(px, py, pr, 0, Math.PI * 2);
      ctxR.fill();

      var gradC = ctxC.createRadialGradient(px, py, pr * 0.1, px, py, pr);
      gradC.addColorStop(0, 'rgba(8,12,18,0.42)');
      gradC.addColorStop(1, 'rgba(8,12,18,0)');
      ctxC.fillStyle = gradC;
      ctxC.beginPath();
      ctxC.arc(px, py, pr, 0, Math.PI * 2);
      ctxC.fill();
    }

    // Slab grout lines
    ctxC.strokeStyle = 'rgba(7,9,12,0.85)';
    ctxC.lineWidth = 3;
    ctxB.strokeStyle = '#303030';
    ctxB.lineWidth = 4;
    ctxR.strokeStyle = '#c8c8c8';
    ctxR.lineWidth = 3;
    for (var k = 0; k <= grid; k++) {
      var pos = k * step;
      ctxC.beginPath(); ctxC.moveTo(pos, 0); ctxC.lineTo(pos, size); ctxC.stroke();
      ctxC.beginPath(); ctxC.moveTo(0, pos); ctxC.lineTo(size, pos); ctxC.stroke();
      ctxB.beginPath(); ctxB.moveTo(pos, 0); ctxB.lineTo(pos, size); ctxB.stroke();
      ctxB.beginPath(); ctxB.moveTo(0, pos); ctxB.lineTo(size, pos); ctxB.stroke();
      ctxR.beginPath(); ctxR.moveTo(pos, 0); ctxR.lineTo(pos, size); ctxR.stroke();
      ctxR.beginPath(); ctxR.moveTo(0, pos); ctxR.lineTo(size, pos); ctxR.stroke();
    }

    var map = new THREE.CanvasTexture(cCol);
    var rMap = new THREE.CanvasTexture(cRough);
    var bMap = new THREE.CanvasTexture(cBump);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, rMap, bMap].forEach(function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3.2, 12);
      t.anisotropy = 8;
    });
    return { map: map, roughnessMap: rMap, bumpMap: bMap };
  }

  // 2. Yellow Tactile Blind-Tile Strip (color + bump + roughness)
  function createTactileTextures() {
    var size = 512;
    var cCol = document.createElement('canvas');
    var cBump = document.createElement('canvas');
    cCol.width = cBump.width = size;
    cCol.height = cBump.height = size;
    var ctxC = cCol.getContext('2d');
    var ctxB = cBump.getContext('2d');
    var rand = seeded(882);

    ctxC.fillStyle = '#cf9a24';
    ctxC.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#404040';
    ctxB.fillRect(0, 0, size, size);

    // Subtle grime/wear
    for (var i = 0; i < 600; i++) {
      ctxC.fillStyle = 'rgba(42, 32, 14,' + (rand() * 0.14) + ')';
      ctxC.fillRect(rand() * size, rand() * size, 3 + rand() * 8, 3 + rand() * 8);
    }

    // Raised blister dots grid (4 cols x 4 rows per tile)
    var cols = 4;
    var rows = 4;
    for (var ry = 0; ry < rows; ry++) {
      for (var rx = 0; rx < cols; rx++) {
        var cx = (rx + 0.5) * (size / cols);
        var cy = (ry + 0.5) * (size / rows);
        var gC = ctxC.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 26);
        gC.addColorStop(0, '#f4c752');
        gC.addColorStop(0.65, '#d69f26');
        gC.addColorStop(1, '#8d6612');
        ctxC.fillStyle = gC;
        ctxC.beginPath();
        ctxC.arc(cx, cy, 25, 0, Math.PI * 2);
        ctxC.fill();

        var gB = ctxB.createRadialGradient(cx, cy, 4, cx, cy, 26);
        gB.addColorStop(0, '#ffffff');
        gB.addColorStop(0.75, '#d0d0d0');
        gB.addColorStop(1, '#404040');
        ctxB.fillStyle = gB;
        ctxB.beginPath();
        ctxB.arc(cx, cy, 26, 0, Math.PI * 2);
        ctxB.fill();
      }
    }

    // Tile seam
    ctxC.strokeStyle = 'rgba(30,22,8,0.65)';
    ctxC.lineWidth = 4;
    ctxC.strokeRect(0, 0, size, size);

    var map = new THREE.CanvasTexture(cCol);
    var bMap = new THREE.CanvasTexture(cBump);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, bMap].forEach(function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1, 34);
      t.anisotropy = 8;
    });
    return { map: map, bumpMap: bMap };
  }

  // 3. Subterranean Ceramic Tiled Wall
  function createCeramicWallTextures() {
    var w = 1024;
    var h = 1024;
    var cCol = document.createElement('canvas');
    var cRough = document.createElement('canvas');
    var cBump = document.createElement('canvas');
    cCol.width = cRough.width = cBump.width = w;
    cCol.height = cRough.height = cBump.height = h;
    var ctxC = cCol.getContext('2d');
    var ctxR = cRough.getContext('2d');
    var ctxB = cBump.getContext('2d');
    var rand = seeded(1203);

    // Grout base
    ctxC.fillStyle = '#1d2228';
    ctxC.fillRect(0, 0, w, h);
    ctxR.fillStyle = '#c8c8c8';
    ctxR.fillRect(0, 0, w, h);
    ctxB.fillStyle = '#303030';
    ctxB.fillRect(0, 0, w, h);

    var cols = 8;
    var rows = 16;
    var tw = w / cols;
    var th = h / rows;

    for (var r = 0; r < rows; r++) {
      var offset = (r % 2) * (tw * 0.5);
      for (var c = -1; c <= cols; c++) {
        var tx = c * tw + offset;
        var ty = r * th;
        var base = 132 + Math.floor(rand() * 24);
        // Subtle green-blue subterranean ceramic glaze tint
        var rr = base - 8;
        var gg = base - 2;
        var bb = base + 3;
        ctxC.fillStyle = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
        ctxC.fillRect(tx + 3, ty + 3, tw - 6, th - 6);

        // Bevel sheen highlight
        ctxC.fillStyle = 'rgba(255,248,230,0.06)';
        ctxC.fillRect(tx + 4, ty + 4, tw - 8, 6);

        var rv = 55 + Math.floor(rand() * 42);
        ctxR.fillStyle = 'rgb(' + rv + ',' + rv + ',' + rv + ')';
        ctxR.fillRect(tx + 3, ty + 3, tw - 6, th - 6);

        ctxB.fillStyle = '#d8d8d8';
        ctxB.fillRect(tx + 4, ty + 4, tw - 8, th - 8);
      }
    }

    // Damp streaks near bottom & top edges
    var gDamp = ctxC.createLinearGradient(0, h * 0.62, 0, h);
    gDamp.addColorStop(0, 'rgba(18, 24, 28, 0)');
    gDamp.addColorStop(1, 'rgba(14, 18, 22, 0.65)');
    ctxC.fillStyle = gDamp;
    ctxC.fillRect(0, h * 0.62, w, h * 0.38);

    // Subtle horizontal metro station waist stripe (deep amber + slate)
    ctxC.fillStyle = '#b97f21';
    ctxC.fillRect(0, h * 0.56, w, 24);
    ctxC.fillStyle = '#1f2934';
    ctxC.fillRect(0, h * 0.56 + 24, w, 12);

    for (var s = 0; s < 35; s++) {
      var sx = rand() * w;
      var sh = 120 + rand() * 360;
      var gS = ctxC.createLinearGradient(0, 0, 0, sh);
      gS.addColorStop(0, 'rgba(20, 26, 30, 0.22)');
      gS.addColorStop(1, 'rgba(20, 26, 30, 0)');
      ctxC.fillStyle = gS;
      ctxC.fillRect(sx, rand() * (h * 0.4), 2 + rand() * 6, sh);
    }

    var map = new THREE.CanvasTexture(cCol);
    var rMap = new THREE.CanvasTexture(cRough);
    var bMap = new THREE.CanvasTexture(cBump);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, rMap, bMap].forEach(function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(6, 1);
      t.anisotropy = 8;
    });
    return { map: map, roughnessMap: rMap, bumpMap: bMap };
  }

  // 4. Solari Mechanical Split-Flap Departure Board Texture
  function createSplitFlapCanvas(posts, hoverRow) {
    var w = 1536;
    var h = 768;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');

    // Deep matte housing
    ctx.fillStyle = '#121519';
    ctx.fillRect(0, 0, w, h);

    // Inner recessed bevel
    ctx.fillStyle = '#0a0c0f';
    ctx.fillRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = 'rgba(244,184,74,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Header bar
    ctx.fillStyle = '#1c2026';
    ctx.fillRect(22, 22, w - 44, 108);
    ctx.fillStyle = '#f4b84a';
    ctx.font = '700 44px "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('发车时刻 · DEPARTURES', 54, 76);

    ctx.fillStyle = '#e8dfd0';
    ctx.font = '600 28px "SFMono-Regular", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText((data.stationCode || 'ZY-08') + '  23:42', w - 58, 76);
    ctx.textAlign = 'left';

    // Column headers
    ctx.fillStyle = '#7e8794';
    ctx.font = '600 22px "SFMono-Regular", "PingFang SC", monospace';
    ctx.fillText('车次', 56, 162);
    ctx.fillText('目的地 / 标题', 210, 162);
    ctx.fillText('月台', 1120, 162);
    ctx.fillText('时刻', 1290, 162);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 186);
    ctx.lineTo(w - 48, 186);
    ctx.stroke();

    var rows = posts && posts.length ? posts.slice(0, 5) : [
      { code: 'L1-01', title: '你好，我是青禾，这是我的阳台', date: '12-18', url: (data.blogUrl || '/post/') },
      { code: 'L1-02', title: '辞掉书店工作那天，把工牌夹进书里', date: '12-10', url: (data.blogUrl || '/post/') },
      { code: 'L1-03', title: '给妈妈手机做了一个「大字版」菜谱页', date: '11-28', url: (data.blogUrl || '/post/') },
      { code: 'L1-04', title: '年糕把我的键盘当成了床', date: '11-15', url: (data.blogUrl || '/post/') },
      { code: 'L1-05', title: '阳台番茄熟了，第一颗留给谁', date: '10-26', url: (data.blogUrl || '/post/') }
    ];

    var startY = 204;
    var rowH = 98;

    for (var i = 0; i < 5; i++) {
      var item = rows[i];
      var ry = startY + i * rowH;
      var isHover = (hoverRow === i);

      // Flap plate background
      ctx.fillStyle = isHover ? '#241e12' : '#161a20';
      ctx.fillRect(46, ry, w - 92, rowH - 16);

      // Subtle border
      ctx.strokeStyle = isHover ? 'rgba(244,184,74,0.85)' : 'rgba(255,255,255,0.06)';
      ctx.lineWidth = isHover ? 3 : 1.5;
      ctx.strokeRect(46, ry, w - 92, rowH - 16);

      if (item) {
        // Amber code badge
        ctx.fillStyle = '#0d1014';
        ctx.fillRect(58, ry + 10, 128, rowH - 36);
        ctx.fillStyle = '#f4b84a';
        ctx.font = '700 29px "SFMono-Regular", Consolas, monospace';
        ctx.fillText(item.code || ('L1-0' + (i + 1)), 74, ry + (rowH - 16) / 2);

        // Title in warm ivory
        ctx.fillStyle = isHover ? '#ffd479' : '#f4efe4';
        ctx.font = '600 34px "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
        var title = String(item.title || '');
        if (title.length > 18) title = title.slice(0, 18) + '…';
        ctx.fillText(title, 210, ry + (rowH - 16) / 2);

        // Platform number
        ctx.fillStyle = '#f4b84a';
        ctx.font = '700 30px "SFMono-Regular", Consolas, monospace';
        ctx.fillText('0' + ((i % 2) + 1), 1126, ry + (rowH - 16) / 2);

        // Date / departure time
        ctx.fillStyle = '#d4c9b4';
        ctx.font = '600 29px "SFMono-Regular", Consolas, monospace';
        ctx.fillText(item.date || '12-18', 1290, ry + (rowH - 16) / 2);
      }

      // Authentic horizontal Solari split-flap hinge line across every row
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(46, ry + (rowH - 16) / 2 - 1, w - 92, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(46, ry + (rowH - 16) / 2 + 2, w - 92, 1.5);
    }

    // Subtle footer hint strip (station code only, clean hardware look)
    ctx.fillStyle = '#6f7985';
    ctx.font = '500 20px "SFMono-Regular", monospace';
    ctx.fillText('SOLARI SPLIT-FLAP · ' + (data.lineLabel || '1 号线 · 琥珀线'), 54, h - 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d49a35';
    ctx.fillText('PLATFORM READY', w - 58, h - 42);
    ctx.textAlign = 'left';

    return canvas;
  }

  // 5. Backlit Advertising Lightbox Texture (for friend stations)
  function createLightboxTexture(title, subtitle, accentHex) {
    var w = 512;
    var h = 340;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f4ece0');
    grad.addColorStop(1, '#dfd2bd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Graphic transit bar
    ctx.fillStyle = accentHex || '#c87e22';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = '#fff9f0';
    ctx.font = '700 22px "SFMono-Regular", "PingFang SC", sans-serif';
    ctx.fillText('邻站灯箱 · STATION LINK', 28, 37);

    // Minimalist architectural circle motif
    ctx.strokeStyle = accentHex || '#c87e22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w - 78, h - 78, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1b1d21';
    ctx.font = '700 38px "Songti SC", "Noto Serif CJK SC", serif';
    var t = String(title || '邻站');
    if (t.length > 9) t = t.slice(0, 9);
    ctx.fillText(t, 28, 152);

    ctx.fillStyle = '#4e483f';
    ctx.font = '400 21px "PingFang SC", "Noto Sans CJK SC", sans-serif';
    var sub = String(subtitle || '换乘直达 · 友好站点');
    if (sub.length > 18) sub = sub.slice(0, 18) + '…';
    ctx.fillText(sub, 28, 206);

    ctx.fillStyle = accentHex || '#c87e22';
    ctx.font = '600 18px "SFMono-Regular", monospace';
    ctx.fillText('NEXT STATION →', 28, 288);

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 6. Brushed Steel Station Plaque (`知予站`)
  function createStationPlaqueTexture() {
    var w = 640;
    var h = 280;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c8ccd0');
    g.addColorStop(0.5, '#dde0e3');
    g.addColorStop(1, '#aeb4ba');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle brushed grain
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    for (var i = 0; i < h; i += 3) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i);
      ctx.stroke();
    }

    // Dark enamel center band
    ctx.fillStyle = '#181c22';
    ctx.fillRect(18, 22, w - 36, h - 44);
    ctx.fillStyle = '#e29e2a';
    ctx.fillRect(18, 22, w - 36, 16);

    ctx.fillStyle = '#f5efe4';
    ctx.textAlign = 'center';
    ctx.font = '700 84px "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(data.stationName || '知予站', w / 2, 138);

    ctx.fillStyle = '#c8c0b2';
    ctx.font = '600 26px "SFMono-Regular", Consolas, monospace';
    ctx.fillText((data.stationNameEn || 'ZHIYU STATION') + ' · ' + (data.stationCode || 'ZY-08'), w / 2, 198);

    // Side line badge dot
    ctx.fillStyle = '#e29e2a';
    ctx.beginPath();
    ctx.arc(82, 128, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181c22';
    ctx.font = '700 22px "SFMono-Regular", monospace';
    ctx.fillText('1', 82, 136);

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  // 7. Subway Route Line-Map Panel
  function createLineMapTexture() {
    var w = 768;
    var h = 420;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#f1ece2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1d2228';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, w, 62);
    ctx.fillStyle = '#f4b84a';
    ctx.font = '700 26px "PingFang SC", sans-serif';
    ctx.fillText('轨道交通线路图 · LINE MAP', 28, 40);

    // Line 1 (Amber)
    ctx.strokeStyle = '#d98a1f';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 152);
    ctx.lineTo(704, 152);
    ctx.stroke();

    // Line 2 (Slate Blue)
    ctx.strokeStyle = '#386890';
    ctx.beginPath();
    ctx.moveTo(110, 322);
    ctx.lineTo(290, 238);
    ctx.lineTo(520, 238);
    ctx.lineTo(680, 302);
    ctx.stroke();

    // Loop Line (Cinnabar)
    ctx.strokeStyle = '#b44c3c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(220, 108, 320, 180, 60);
    ctx.stroke();

    // Station nodes
    var nodes = [
      { x: 110, y: 152, label: '归档', color: '#d98a1f' },
      { x: 220, y: 152, label: '随记', color: '#b44c3c' },
      { x: 380, y: 152, label: '知予站', color: '#181c22', big: true },
      { x: 540, y: 152, label: '友链', color: '#b44c3c' },
      { x: 660, y: 152, label: '留言', color: '#d98a1f' },
      { x: 290, y: 238, label: '生活', color: '#386890' },
      { x: 520, y: 238, label: '工作', color: '#386890' }
    ];
    nodes.forEach(function (n) {
      ctx.fillStyle = '#fcfaf6';
      ctx.strokeStyle = n.color;
      ctx.lineWidth = n.big ? 6 : 4;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.big ? 16 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#181c22';
      ctx.font = (n.big ? '700 22px' : '600 18px') + ' "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, n.y + (n.big ? 42 : 34));
    });
    ctx.textAlign = 'left';

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 8. Rain-streaked glass texture (animated bump/roughness)
  function createRainGlassCanvas() {
    var w = 512;
    var h = 512;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  var rainCanvas = createRainGlassCanvas();
  var rainCtx = rainCanvas.getContext('2d');
  var rainDrops = [];
  var rRand = seeded(551);
  for (var d = 0; d < 95; d++) {
    rainDrops.push({
      x: rRand() * 512,
      y: rRand() * 512,
      len: 16 + rRand() * 68,
      speed: 38 + rRand() * 75,
      w: 1.2 + rRand() * 2.2
    });
  }
  var rainTex = new THREE.CanvasTexture(rainCanvas);
  rainTex.wrapS = rainTex.wrapT = THREE.RepeatWrapping;

  function drawRainGlass(dt) {
    rainCtx.fillStyle = 'rgba(130, 145, 160, 0.25)';
    rainCtx.fillRect(0, 0, 512, 512);
    // Faint mist tint
    rainCtx.fillStyle = 'rgba(200, 215, 230, 0.06)';
    rainCtx.fillRect(0, 0, 512, 512);

    rainCtx.strokeStyle = 'rgba(235, 244, 255, 0.72)';
    rainCtx.lineCap = 'round';
    for (var i = 0; i < rainDrops.length; i++) {
      var dr = rainDrops[i];
      dr.y = (dr.y + dr.speed * dt) % 512;
      rainCtx.lineWidth = dr.w;
      rainCtx.beginPath();
      rainCtx.moveTo(dr.x, dr.y);
      rainCtx.lineTo(dr.x, dr.y + dr.len);
      rainCtx.stroke();

      // Tiny bead at bottom of streak
      rainCtx.fillStyle = 'rgba(245, 250, 255, 0.85)';
      rainCtx.beginPath();
      rainCtx.arc(dr.x, dr.y + dr.len, dr.w * 0.9, 0, Math.PI * 2);
      rainCtx.fill();
    }
    rainTex.needsUpdate = true;
  }
  drawRainGlass(0.016);

  // 9. Yellow ticket-punch note texture
  function createTicketNoteTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#efd26c';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#6c5115';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 236, 140);
    ctx.fillStyle = '#2d2310';
    ctx.font = '700 26px "PingFang SC", sans-serif';
    ctx.fillText('随记车票', 28, 54);
    ctx.font = '600 18px "SFMono-Regular", monospace';
    ctx.fillText('ZY-08 · 23:40', 28, 94);
    ctx.fillText('NO. 0812', 28, 126);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // 10. Glowing Tunnel Year Marker texture
  function createYearMarkerTexture(year) {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#e59a28';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 84);
    ctx.fillStyle = '#f8c35f';
    ctx.font = '700 48px "SFMono-Regular", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(year, 128, 50);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // =========================================================================
  // BUILD ARCHITECTURAL METRO PLATFORM
  // =========================================================================
  var interactiveObjects = [];

  function registerInteractive(mesh, meta) {
    mesh.userData = Object.assign({}, mesh.userData, meta);
    interactiveObjects.push(mesh);
  }

  // --- Platform Floor (wet dark terrazzo) ---
  var terrazzo = createTerrazzoTextures();
  var floorMat = new THREE.MeshStandardMaterial({
    map: terrazzo.map,
    roughnessMap: terrazzo.roughnessMap,
    bumpMap: terrazzo.bumpMap,
    bumpScale: 0.015,
    roughness: 0.22,
    metalness: 0.34
  });
  var floor = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.4, 34), floorMat);
  floor.position.set(-0.45, -0.2, -5.5);
  floor.receiveShadow = true;
  scene.add(floor);

  // Soft radial warm puddle reflection pools beneath overhead lamps (no hard edges)
  var poolCanvas = document.createElement('canvas');
  poolCanvas.width = 256; poolCanvas.height = 512;
  var pCtx = poolCanvas.getContext('2d');
  var pGrad = pCtx.createRadialGradient(128, 256, 12, 128, 256, 195);
  pGrad.addColorStop(0, 'rgba(255, 224, 170, 0.34)');
  pGrad.addColorStop(0.45, 'rgba(255, 206, 138, 0.14)');
  pGrad.addColorStop(1, 'rgba(255, 190, 100, 0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 256, 512);
  var poolTex = new THREE.CanvasTexture(poolCanvas);
  var sheenGeo = new THREE.PlaneGeometry(1.85, 3.15);
  var sheenMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  for (var ls = 0; ls < 5; ls++) {
    var sh = new THREE.Mesh(sheenGeo, sheenMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(-0.25, 0.004, 4.5 - ls * 4.8);
    scene.add(sh);
  }

  // --- Yellow Tactile Safety Strip (blind-tile) ---
  var tactile = createTactileTextures();
  var tactileMat = new THREE.MeshStandardMaterial({
    map: tactile.map,
    bumpMap: tactile.bumpMap,
    bumpScale: 0.045,
    roughness: 0.36,
    metalness: 0.08
  });
  var tactileStrip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 34), tactileMat);
  tactileStrip.position.set(1.92, 0.006, -5.5);
  tactileStrip.receiveShadow = true;
  scene.add(tactileStrip);

  // Platform concrete curb lip
  var curbMat = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.65, metalness: 0.15 });
  var curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 34), curbMat);
  curb.position.set(2.38, -0.04, -5.5);
  scene.add(curb);

  // --- Left Ceramic Tiled Wall ---
  var ceramic = createCeramicWallTextures();
  var wallMat = new THREE.MeshStandardMaterial({
    map: ceramic.map,
    roughnessMap: ceramic.roughnessMap,
    bumpMap: ceramic.bumpMap,
    bumpScale: 0.025,
    roughness: 0.34,
    metalness: 0.08
  });
  var leftWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.4), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.32, 2.2, -5.5);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  // Dark plinth baseboard along left wall
  var plinthMat = new THREE.MeshStandardMaterial({ color: 0x15191f, roughness: 0.5, metalness: 0.25 });
  var plinth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 34), plinthMat);
  plinth.position.set(-3.26, 0.14, -5.5);
  scene.add(plinth);

  // --- Track Trench, Sleepers & Glossy Steel Rails ---
  var ballastMat = new THREE.MeshStandardMaterial({ color: 0x0e1115, roughness: 0.92, metalness: 0.05 });
  var ballast = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 38), ballastMat);
  ballast.rotation.x = -Math.PI / 2;
  ballast.position.set(4.5, -1.05, -7.5);
  scene.add(ballast);

  var railMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.22, metalness: 0.88 });
  [3.42, 4.88].forEach(function (rx) {
    var rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 38), railMat);
    rail.position.set(rx, -0.92, -7.5);
    scene.add(rail);
  });

  var sleeperMat = new THREE.MeshStandardMaterial({ color: 0x26221d, roughness: 0.88, metalness: 0.05 });
  for (var sl = 0; sl < 32; sl++) {
    var sleeper = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.07, 0.22), sleeperMat);
    sleeper.position.set(4.15, -1.0, 9.5 - sl * 1.15);
    scene.add(sleeper);
  }

  // Far right dark retaining wall
  var rightWall = new THREE.Mesh(new THREE.PlaneGeometry(38, 5.2), plinthMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(6.3, 1.55, -7.5);
  scene.add(rightWall);

  // --- Ceiling & Structural Ribs ---
  var ceilingMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.82, metalness: 0.15 });
  var ceiling = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 34), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(1.4, 4.25, -5.5);
  scene.add(ceiling);

  var beamMat = new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.65, metalness: 0.35 });
  for (var b = 0; b < 8; b++) {
    var beam = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.32, 0.38), beamMat);
    beam.position.set(1.4, 4.08, 6.8 - b * 4.2);
    scene.add(beam);
  }

  // --- Overhead Warm Fluorescent Tubes (real light emitters) ---
  var tubeFrameMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.45, metalness: 0.7 });
  var tubeGlowMat = new THREE.MeshBasicMaterial({ color: 0xffefd0 });
  var lampZList = [4.6, -0.2, -5.0, -9.8, -14.6];
  lampZList.forEach(function (lz, idx) {
    var housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 2.35), tubeFrameMat);
    housing.position.set(-0.35, 3.86, lz);
    scene.add(housing);

    var tube = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 2.18), tubeGlowMat);
    tube.position.set(-0.35, 3.81, lz);
    scene.add(tube);

    // Subtle hanging rods
    [-0.9, 0.9].forEach(function (rz) {
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8), tubeFrameMat);
      rod.position.set(-0.35, 4.05, lz + rz);
      scene.add(rod);
    });

    // Warm overhead point light
    if (idx < 4) {
      var pt = new THREE.PointLight(0xffdfb0, idx === 0 ? 4.2 : 3.2, 11.5, 1.8);
      pt.position.set(-0.35, 3.45, lz);
      scene.add(pt);
    }
  });

  // --- Structural Platform Pillar + Brushed-Steel Station Plaque (`知予站`) ---
  var pillarMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.58, metalness: 0.28 });
  var pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.25, 0.56), pillarMat);
  pillar.position.set(-2.02, 2.12, 0.85);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  scene.add(pillar);

  var plaqueTex = createStationPlaqueTexture();
  var plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.28,
    metalness: 0.55,
    emissive: new THREE.Color(0x2d2415),
    emissiveMap: plaqueTex,
    emissiveIntensity: 0.35
  });
  var plaque = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.04), plaqueMat);
  plaque.position.set(-2.02, 1.98, 1.15);
  scene.add(plaque);
  registerInteractive(plaque, {
    key: 'about',
    label: '知予站 · 站牌与关于',
    url: '/about/',
    pitch: 1180
  });

  // --- Suspended Brushed-Steel Solari Mechanical Split-Flap Departure Board ---
  var boardGroup = new THREE.Group();
  boardGroup.position.set(0.18, 2.62, -2.15);
  scene.add(boardGroup);

  var boardCanvas = createSplitFlapCanvas(data.posts, -1);
  var boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;

  var steelMat = new THREE.MeshStandardMaterial({ color: 0x525a64, roughness: 0.28, metalness: 0.85 });
  var boardFrame = new THREE.Mesh(new THREE.BoxGeometry(3.42, 1.78, 0.22), steelMat);
  boardFrame.castShadow = true;
  boardGroup.add(boardFrame);

  // Twin steel suspension rods
  [-1.28, 1.28].forEach(function (rx) {
    var sRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 12), steelMat);
    sRod.position.set(rx, 1.32, 0);
    boardGroup.add(sRod);
  });

  var boardFaceMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: boardTex,
    emissiveIntensity: 0.88,
    roughness: 0.42,
    metalness: 0.15
  });
  var boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 1.62), boardFaceMat);
  boardFace.position.z = 0.115;
  boardGroup.add(boardFace);

  // Warm amber bounce light right under the split-flap board
  var boardLight = new THREE.PointLight(0xf4b84a, 2.2, 6.5, 1.8);
  boardLight.position.set(0.18, 2.0, -1.35);
  scene.add(boardLight);

  registerInteractive(boardFace, {
    key: 'board',
    label: '发车时刻 · 全部文章',
    url: (data.blogUrl || '/post/'),
    pitch: 1520,
    isBoard: true
  });

  // --- Backlit Subway Advertising Lightbox Frames (Left Wall -> /links/) ---
  var sampleLinks = data.links && data.links.length ? data.links : [
    { name: '阿棠的面包房', desc: '清晨四点烤面包的姑娘', color: '#c97e24' },
    { name: '老周修表铺', desc: '修了四十年表，写时间的故事', color: '#386890' },
    { name: '小满的胶片日记', desc: '把城市雨夜留给银盐', color: '#b44c3c' }
  ];
  var lbAccentColors = ['#c97e24', '#386890', '#b44c3c'];
  var lbZPositions = [0.25, -4.1, -8.45];

  lbZPositions.forEach(function (lz, idx) {
    var lk = sampleLinks[idx % sampleLinks.length];
    var lbTex = createLightboxTexture(lk.name, lk.desc, lk.color || lbAccentColors[idx % 3]);
    var lbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 2.05), steelMat);
    lbFrame.position.set(-3.24, 1.72, lz);
    scene.add(lbFrame);

    var lbFaceMat = new THREE.MeshStandardMaterial({
      map: lbTex,
      emissive: new THREE.Color(0xfff4df),
      emissiveMap: lbTex,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.05
    });
    var lbFace = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.24), lbFaceMat);
    lbFace.rotation.y = Math.PI / 2;
    lbFace.position.set(-3.165, 1.72, lz);
    scene.add(lbFace);

    registerInteractive(lbFace, {
      key: 'links-' + idx,
      label: '邻站灯箱 · ' + (lk.name || '友链'),
      url: '/links/',
      pitch: 1290
    });

    // Lightbox spill onto wet floor
    var lbLight = new THREE.PointLight(0xffe7bd, 1.65, 5.2, 2);
    lbLight.position.set(-2.5, 1.65, lz);
    scene.add(lbLight);
  });

  // --- Subway Route Line-Map Panel (Left Foreground Wall -> /tags/) ---
  var mapTex = createLineMapTexture();
  var mapFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 1.76), steelMat);
  mapFrame.position.set(-3.26, 1.62, 3.65);
  scene.add(mapFrame);

  var mapFaceMat = new THREE.MeshStandardMaterial({
    map: mapTex,
    emissive: new THREE.Color(0xfff2dc),
    emissiveMap: mapTex,
    emissiveIntensity: 0.34,
    roughness: 0.25,
    metalness: 0.06
  });
  var mapFace = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.86), mapFaceMat);
  mapFace.rotation.y = Math.PI / 2;
  mapFace.position.set(-3.20, 1.62, 3.65);
  scene.add(mapFace);

  registerInteractive(mapFace, {
    key: 'tags',
    label: '地铁路线图 · 标签与分类',
    url: '/tags/',
    pitch: 1380
  });

  // --- Slatted Wood Platform Bench + Small Yellow Ticket-Punch Note (-> /memos/) ---
  var benchGroup = new THREE.Group();
  benchGroup.position.set(-2.36, 0, 3.55);
  scene.add(benchGroup);

  var woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.62, metalness: 0.06 });
  var ironMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.45, metalness: 0.78 });

  // Seat slats
  for (var st = 0; st < 3; st++) {
    var slat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 2.1), woodMat);
    slat.position.set(-0.14 + st * 0.19, 0.46, 0);
    slat.castShadow = true;
    benchGroup.add(slat);
  }
  // Bench legs
  [-0.85, 0.85].forEach(function (bz) {
    var leg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.08), ironMat);
    leg.position.set(0.05, 0.23, bz);
    benchGroup.add(leg);
  });

  var noteTex = createTicketNoteTexture();
  var noteMat = new THREE.MeshStandardMaterial({
    map: noteTex,
    emissive: new THREE.Color(0xebd068),
    emissiveMap: noteTex,
    emissiveIntensity: 0.42,
    roughness: 0.78,
    metalness: 0.0
  });
  var ticketNote = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.16), noteMat);
  ticketNote.position.set(0.12, 0.49, 0.55);
  ticketNote.rotation.y = 0.22;
  benchGroup.add(ticketNote);

  registerInteractive(ticketNote, {
    key: 'memos',
    label: '车票便签 · 随记',
    url: '/memos/',
    pitch: 1680
  });

  // --- Rain-Streaked Glass Shelter Partition (Right Foreground -> /guestbook/) ---
  var shelterGroup = new THREE.Group();
  shelterGroup.position.set(1.52, 0, 2.35);
  scene.add(shelterGroup);

  var glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9bb2c8,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.9,
    transparent: true,
    opacity: 0.46,
    bumpMap: rainTex,
    bumpScale: 0.035,
    side: THREE.DoubleSide
  });
  var glassPane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.35), glassMat);
  glassPane.rotation.y = Math.PI / 2;
  glassPane.position.set(0, 1.32, 0);
  shelterGroup.add(glassPane);

  // Subtle metallic frame mullions
  var mullionTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.28), steelMat);
  mullionTop.position.set(0, 2.52, 0);
  shelterGroup.add(mullionTop);
  [-1.1, 1.1].forEach(function (mz) {
    var post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 0.08), steelMat);
    post.position.set(0, 1.275, mz);
    shelterGroup.add(post);
  });

  registerInteractive(glassPane, {
    key: 'guestbook',
    label: '雨痕玻璃 · 留言板',
    url: '/guestbook/',
    pitch: 1120
  });

  // --- Receding Dark Tunnel Portal + Sodium Signal Light + Year Markers (-> /archives/) ---
  var tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(1.3, 1.4, -17.5);
  scene.add(tunnelGroup);

  var tunnelRingMat = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.85, metalness: 0.25 });
  for (var tr = 0; tr < 4; tr++) {
    var ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.34, 12, 32, Math.PI * 1.15), tunnelRingMat);
    ring.rotation.z = -0.08;
    ring.position.set(0.3, -0.35, -tr * 2.8);
    tunnelGroup.add(ring);
  }

  // Deep dark portal void backdrop
  var voidMesh = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshBasicMaterial({ color: 0x05070a }));
  voidMesh.position.set(0.3, -0.35, -10.5);
  tunnelGroup.add(voidMesh);

  // Warm amber sodium signal lamp deep inside tunnel
  var sodiumBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffb13d }));
  sodiumBulb.position.set(2.3, 0.55, -2.5);
  tunnelGroup.add(sodiumBulb);

  var sodiumHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xe89222, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  sodiumHalo.position.copy(sodiumBulb.position);
  tunnelGroup.add(sodiumHalo);

  var sodiumLight = new THREE.PointLight(0xe89222, 6.2, 24, 1.4);
  sodiumLight.position.set(3.4, 1.95, -18.0);
  scene.add(sodiumLight);

  // Glowing year markers receding toward tunnel
  var years = data.years && data.years.length ? data.years.slice(0, 3) : ['2026', '2025', '2024'];
  years.forEach(function (yr, idx) {
    var yTex = createYearMarkerTexture(yr);
    var yMat = new THREE.MeshStandardMaterial({
      map: yTex,
      emissive: new THREE.Color(0xf4b84a),
      emissiveMap: yTex,
      emissiveIntensity: 0.85,
      roughness: 0.35
    });
    var marker = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.06), yMat);
    marker.position.set(1.92 - idx * 0.28, 1.1 + idx * 0.22, -8.5 - idx * 3.8);
    scene.add(marker);
    registerInteractive(marker, {
      key: 'archives-' + yr,
      label: '隧道里程 · ' + yr + ' 归档',
      url: '/archives/',
      pitch: 980
    });
  });

  // --- Ambient Cool Rainlight & Hemisphere Fill ---
  var hemi = new THREE.HemisphereLight(0x6382a3, 0x2a2016, 0.92);
  scene.add(hemi);

  var coolRim = new THREE.DirectionalLight(0x6b8fb0, 0.72);
  coolRim.position.set(5.5, 3.2, 6.5);
  scene.add(coolRim);

  // --- Subtle Rain / Dust Motes Particles ---
  var rainParticles = null;
  if (data.enableRain !== false) {
    var count = 260;
    var posArr = new Float32Array(count * 3);
    var pRand = seeded(909);
    for (var pIdx = 0; pIdx < count; pIdx++) {
      posArr[pIdx * 3] = -2.8 + pRand() * 8.2;
      posArr[pIdx * 3 + 1] = 0.2 + pRand() * 3.9;
      posArr[pIdx * 3 + 2] = -18 + pRand() * 24;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    var pMat = new THREE.PointsMaterial({
      color: 0xdbe6f2,
      size: 0.032,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    });
    rainParticles = new THREE.Points(pGeo, pMat);
    scene.add(rainParticles);
  }

  // =========================================================================
  // INTERACTION (RAYCASTER + SUBTLE PARALLAX + ROW-LEVEL BOARD CLICK)
  // =========================================================================
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(-10, -10);
  var targetCamOffset = new THREE.Vector2(0, 0);
  var currentCamOffset = new THREE.Vector2(0, 0);
  var activeHoverMeta = null;
  var hoveredBoardRow = -1;

  function redrawBoardIfNeeded(newRow) {
    if (newRow === hoveredBoardRow) return;
    hoveredBoardRow = newRow;
    var nextCanvas = createSplitFlapCanvas(data.posts, hoveredBoardRow);
    var ctx = boardCanvas.getContext('2d');
    ctx.drawImage(nextCanvas, 0, 0);
    boardTex.needsUpdate = true;
    if (hoveredBoardRow >= 0) playFlapClack(1480 + hoveredBoardRow * 55);
  }

  function resolveBoardRow(uv) {
    if (!uv) return -1;
    // Canvas y = (1 - uv.y) * 768
    var py = (1 - uv.y) * 768;
    if (py < 204 || py > 694) return -1;
    var idx = Math.floor((py - 204) / 98);
    if (idx >= 0 && idx < 5) return idx;
    return -1;
  }

  function onPointerMove(e) {
    var rect = renderer.domElement.getBoundingClientRect();
    var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    var ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointer.set(nx, ny);
    targetCamOffset.set(nx * 0.24, ny * 0.11);

    if (hoverPill) {
      hoverPill.style.left = (e.clientX + 14) + 'px';
      hoverPill.style.top = (e.clientY - 12) + 'px';
    }
  }

  function onClick() {
    if (!activeHoverMeta) return;
    playFlapClack(1650);
    var targetUrl = activeHoverMeta.url || (data.blogUrl || '/post/');
    if (activeHoverMeta.isBoard && hoveredBoardRow >= 0 && data.posts && data.posts[hoveredBoardRow]) {
      targetUrl = data.posts[hoveredBoardRow].url || (data.blogUrl || '/post/');
    }
    window.location.href = targetUrl;
  }

  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('click', onClick);

  window.addEventListener('resize', function () {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });

  // --- Animation Loop ---
  var clock = new THREE.Clock();
  var readyMarked = false;
  var rainAccum = 0;

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    var elapsed = clock.elapsedTime;

    if (!reduceMotion) {
      // Smooth camera parallax + subtle breathing
      currentCamOffset.lerp(targetCamOffset, 0.05);
      camera.position.x = baseCamPos.x + currentCamOffset.x + Math.sin(elapsed * 0.22) * 0.04;
      camera.position.y = baseCamPos.y + currentCamOffset.y + Math.cos(elapsed * 0.18) * 0.02;
      camera.lookAt(baseLookAt);

      // Animated glass rain streaks (~20fps upload)
      rainAccum += dt;
      if (rainAccum > 0.05) {
        drawRainGlass(rainAccum);
        rainAccum = 0;
      }

      // Subtle sodium signal pulse
      sodiumLight.intensity = 6.0 + Math.sin(elapsed * 1.4) * 0.45;
      sodiumHalo.scale.setScalar(1 + Math.sin(elapsed * 1.4) * 0.05);

      // Gentle falling dust/rain particles
      if (rainParticles) {
        var pos = rainParticles.geometry.attributes.position.array;
        for (var i = 0; i < pos.length; i += 3) {
          pos[i + 1] -= dt * 0.95;
          if (pos[i + 1] < 0.1) pos[i + 1] = 4.0;
        }
        rainParticles.geometry.attributes.position.needsUpdate = true;
      }
    }

    // Raycast hover check
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(interactiveObjects, false);
    if (hits.length > 0) {
      var hit = hits[0];
      var meta = hit.object.userData;
      activeHoverMeta = meta;
      renderer.domElement.style.cursor = 'pointer';

      if (meta.isBoard) {
        var rIdx = resolveBoardRow(hit.uv);
        redrawBoardIfNeeded(rIdx);
        if (hoverPill) {
          var rowTitle = (rIdx >= 0 && data.posts && data.posts[rIdx]) ? data.posts[rIdx].title : '';
          hoverPill.textContent = rowTitle ? ('直达 · ' + rowTitle) : meta.label;
          hoverPill.classList.add('is-visible');
        }
      } else {
        redrawBoardIfNeeded(-1);
        if (hoverPill) {
          hoverPill.textContent = meta.label;
          hoverPill.classList.add('is-visible');
        }
      }

      if (lastHoverKey !== meta.key) {
        lastHoverKey = meta.key;
        playFlapClack(meta.pitch || 1400);
      }
    } else {
      activeHoverMeta = null;
      lastHoverKey = null;
      redrawBoardIfNeeded(-1);
      renderer.domElement.style.cursor = 'default';
      if (hoverPill) hoverPill.classList.remove('is-visible');
    }

    renderer.render(scene, camera);

    if (!readyMarked) {
      readyMarked = true;
      window.__PLATFORM_READY__ = true;
    }
  }

  requestAnimationFrame(animate);
})();
