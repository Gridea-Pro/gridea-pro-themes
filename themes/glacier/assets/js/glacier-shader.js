(function () {
  'use strict';

  var VERT_SRC = [
    'attribute vec2 a_pos;',
    'varying vec2 v_uv;',
    'void main() {',
    '  v_uv = a_pos * 0.5 + 0.5;',
    '  gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SRC = [
    'precision highp float;',
    'varying vec2 v_uv;',
    'uniform vec2 u_res;',
    'uniform float u_time;',
    'uniform vec2 u_pointer;',
    'uniform float u_dark;',
    'uniform float u_activeLayer;',
    'uniform float u_activeGlow;',
    'uniform float u_subtle;',

    'float hash(vec2 p) {',
    '  p = fract(p * vec2(127.1, 311.7));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',

    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(',
    '    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),',
    '    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),',
    '    u.y',
    '  );',
    '}',

    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    '  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);',
    '  for (int i = 0; i < 5; i++) {',
    '    v += a * noise(p);',
    '    p = rot * p * 2.02 + vec2(1.7, 9.2);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',

    'float bubbleLayer(vec2 uv, float scale, float seed, float speed, float time) {',
    '  vec2 gv = fract(uv * scale + vec2(seed * 3.1, -time * speed)) - 0.5;',
    '  vec2 id = floor(uv * scale + vec2(seed * 3.1, -time * speed));',
    '  float rnd = hash(id + seed * 17.3);',
    '  if (rnd < 0.72) return 0.0;',
    '  vec2 off = (vec2(hash(id + 1.9), hash(id + 5.3)) - 0.5) * 0.55;',
    '  float r = mix(0.04, 0.14, fract(rnd * 13.7));',
    '  float d = length(gv - off);',
    '  float body = smoothstep(r, r * 0.25, d);',
    '  float spec = smoothstep(r * 0.55, r * 0.08, length(gv - off - vec2(-r * 0.28, r * 0.28)));',
    '  return body * 0.55 + spec * 0.9;',
    '}',

    'float frostCrack(vec2 uv, float centerX, float centerY, float angle, float len, float seed) {',
    '  vec2 d = uv - vec2(centerX, centerY);',
    '  float ca = cos(angle), sa = sin(angle);',
    '  vec2 r = vec2(ca * d.x - sa * d.y, sa * d.x + ca * d.y);',
    '  float jitter = (noise(vec2(r.x * 26.0, seed)) - 0.5) * 0.014;',
    '  float yDist = abs(r.y + jitter);',
    '  float xMask = smoothstep(-0.01, 0.02, r.x) * (1.0 - smoothstep(len * 0.7, len, r.x));',
    '  return smoothstep(0.0028, 0.0005, yDist) * xMask;',
    '}',

    'void main() {',
    '  vec2 uv = v_uv;',
    '  float aspect = u_res.x / max(u_res.y, 1.0);',
    '  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);',
    '  vec2 par = (u_pointer - 0.5) * 0.045;',

    '  float depth = 1.0 - uv.y;', // 0 top surface, 1 deep bedrock
    '  vec2 warpCoord = vec2(p.x * 1.15 + par.x * 1.4, depth * 3.8 + par.y * 0.9);',
    '  float w1 = fbm(warpCoord + vec2(u_time * 0.012, 0.0));',
    '  float w2 = fbm(warpCoord * 1.85 + vec2(w1 * 1.2, -u_time * 0.009));',
    '  float strataCoord = depth + (w1 - 0.5) * 0.075 + (w2 - 0.5) * 0.032;',

    '  // Layered ice bands (cerulean / opal / fjord blue)',
    '  float band1 = sin(strataCoord * 28.0) * 0.5 + 0.5;',
    '  float band2 = sin(strataCoord * 62.0 + w1 * 2.5) * 0.5 + 0.5;',
    '  float fineLamina = pow(abs(sin(strataCoord * 145.0 + w2 * 4.2)), 10.0);',
    '  float dustBand = smoothstep(0.84, 0.98, sin(strataCoord * 41.0 + w1 * 3.1) * 0.5 + 0.5);',

    '  // Day palette (luminous polar morning)',
    '  vec3 dTop = vec3(0.925, 0.961, 0.980);',
    '  vec3 dUpper = vec3(0.755, 0.878, 0.933);',
    '  vec3 dMid = vec3(0.415, 0.655, 0.788);',
    '  vec3 dDeep = vec3(0.145, 0.345, 0.498);',
    '  vec3 dBedrock = vec3(0.068, 0.165, 0.245);',
    '  vec3 dGlow = vec3(0.78, 0.95, 0.99);',
    '  vec3 dDust = vec3(0.42, 0.47, 0.52);',

    '  // Night palette (arctic twilight subsurface)',
    '  vec3 nTop = vec3(0.105, 0.220, 0.320);',
    '  vec3 nUpper = vec3(0.075, 0.175, 0.268);',
    '  vec3 nMid = vec3(0.048, 0.132, 0.215);',
    '  vec3 nDeep = vec3(0.028, 0.082, 0.142);',
    '  vec3 nBedrock = vec3(0.016, 0.042, 0.075);',
    '  vec3 nGlow = vec3(0.24, 0.66, 0.82);',
    '  vec3 nDust = vec3(0.20, 0.24, 0.29);',

    '  vec3 cTop = mix(dTop, nTop, u_dark);',
    '  vec3 cUpper = mix(dUpper, nUpper, u_dark);',
    '  vec3 cMid = mix(dMid, nMid, u_dark);',
    '  vec3 cDeep = mix(dDeep, nDeep, u_dark);',
    '  vec3 cBedrock = mix(dBedrock, nBedrock, u_dark);',
    '  vec3 cGlow = mix(dGlow, nGlow, u_dark);',
    '  vec3 cDust = mix(dDust, nDust, u_dark);',

    '  vec3 col = mix(cTop, cUpper, smoothstep(0.0, 0.22, depth));',
    '  col = mix(col, cMid, smoothstep(0.18, 0.54, depth));',
    '  col = mix(col, cDeep, smoothstep(0.50, 0.86, depth));',
    '  col = mix(col, cBedrock, smoothstep(0.84, 0.99, depth));',

    '  // Crystalline band variation',
    '  col += (band1 - 0.5) * mix(0.065, 0.045, u_dark) * vec3(0.82, 0.94, 1.0);',
    '  col += (band2 - 0.5) * mix(0.040, 0.028, u_dark) * vec3(0.88, 0.96, 1.0);',
    '  col += fineLamina * mix(0.075, 0.055, u_dark) * cGlow;',

    '  // Ancient dust / volcanic tephra laminae',
    '  float dustStrength = dustBand * smoothstep(0.14, 0.78, depth) * (1.0 - smoothstep(0.88, 0.99, depth));',
    '  col = mix(col, cDust, dustStrength * mix(0.16, 0.22, u_dark));',

    '  // Subsurface scattering (SSS) internal light shafts',
    '  vec2 lightPos = vec2(0.18 * (u_pointer.x - 0.5) * 1.6 + 0.05, 0.30 - 0.05 * sin(u_time * 0.25));',
    '  float sssDist = length((p - lightPos) * vec2(0.85, 1.15));',
    '  float sssCore = exp(-sssDist * 2.15) * (1.0 - depth * 0.55);',
    '  float caustic = pow(fbm(vec2(p.x * 2.4 + par.x * 2.0, depth * 2.8 - u_time * 0.015)), 2.2);',
    '  col += cGlow * (sssCore * mix(0.32, 0.28, u_dark) + caustic * mix(0.09, 0.11, u_dark) * (1.0 - depth * 0.45));',

    '  // Second soft amber internal warmth near middle strata',
    '  float warmDist = length((p - vec2(-0.08 + par.x, -0.04 + par.y)) * vec2(0.75, 1.6));',
    '  col += vec3(0.96, 0.76, 0.48) * exp(-warmDist * 3.1) * mix(0.06, 0.08, u_dark);',

    '  // Trapped micro-bubbles with parallax depth',
    '  float b1 = bubbleLayer(vec2(uv.x * aspect, uv.y) + par * 0.65, 13.0, 1.7, 0.0025, u_time);',
    '  float b2 = bubbleLayer(vec2(uv.x * aspect, uv.y) + par * 1.15, 24.0, 4.2, 0.0018, u_time);',
    '  float b3 = bubbleLayer(vec2(uv.x * aspect, uv.y) + par * 1.70, 38.0, 8.9, 0.0012, u_time);',
    '  float bubbleMask = smoothstep(0.05, 0.20, depth) * (1.0 - smoothstep(0.86, 0.96, depth));',
    '  float bubbles = (b1 * 0.55 + b2 * 0.42 + b3 * 0.28) * bubbleMask;',
    '  col += mix(vec3(0.96, 0.99, 1.0), vec3(0.66, 0.89, 0.98), u_dark) * bubbles * mix(0.28, 0.34, u_dark);',

    '  // Hairline frost cracks',
    '  float cr = 0.0;',
    '  cr += frostCrack(uv + par * 0.25, 0.14, 0.72, -0.35, 0.24, 2.1);',
    '  cr += frostCrack(uv + par * 0.35, 0.64, 0.58, 0.42, 0.22, 5.4);',
    '  cr += frostCrack(uv + par * 0.30, 0.28, 0.34, -0.18, 0.19, 8.8);',
    '  cr += frostCrack(uv + par * 0.20, 0.76, 0.24, 2.75, 0.17, 11.2);',
    '  col += mix(vec3(0.98, 1.0, 1.0), vec3(0.58, 0.86, 0.98), u_dark) * cr * mix(0.32, 0.26, u_dark);',

    '  // Active hovered stratum layer illumination',
    '  float layerBand = exp(-pow((depth - u_activeLayer) * 16.0, 2.0)) * u_activeGlow;',
    '  col += mix(vec3(0.98, 0.84, 0.56), vec3(0.99, 0.78, 0.42), u_dark) * layerBand * 0.22;',
    '  col += cGlow * layerBand * 0.16;',

    '  // Top horizon frost rim',
    '  float surfaceLine = exp(-pow((depth - 0.065) * 42.0, 2.0));',
    '  col += vec3(1.0) * surfaceLine * mix(0.18, 0.08, u_dark);',

    '  // Subtle bedrock texture near bottom',
    '  float bedrockNoise = fbm(vec2(p.x * 9.0, depth * 18.0));',
    '  float bedrockMask = smoothstep(0.86, 0.97, depth);',
    '  col = mix(col, col * (0.72 + bedrockNoise * 0.42), bedrockMask);',

    '  // Soft vignette framing',
    '  float vig = 1.0 - smoothstep(0.58, 1.18, length(p * vec2(0.76, 0.95)));',
    '  col *= mix(0.92, 1.0, vig);',

    '  // Subtle inner-page veil mode',
    '  if (u_subtle > 0.5) {',
    '    vec3 veil = mix(vec3(0.92, 0.96, 0.98), vec3(0.05, 0.11, 0.17), u_dark);',
    '    col = mix(col, veil, 0.36);',
    '  }',

    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initGlacierShader(canvas, options) {
    if (!canvas) return null;
    options = options || {};

    var state = {
      dark: document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0,
      targetDark: document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0,
      pointerX: 0.5,
      pointerY: 0.45,
      targetPX: 0.5,
      targetPY: 0.45,
      activeLayer: 0.35,
      activeGlow: 0,
      targetGlow: 0,
      subtle: options.subtle ? 1 : 0,
      motion: options.motion !== false,
      glMode: false,
      raf: 0
    };

    var gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true }) ||
           canvas.getContext('experimental-webgl', { alpha: false, preserveDrawingBuffer: true });
    } catch (e) {
      gl = null;
    }

    var prog = null;
    var loc = {};

    if (gl) {
      var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          state.glMode = true;
          gl.useProgram(prog);
          var buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          var aPos = gl.getAttribLocation(prog, 'a_pos');
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

          loc.res = gl.getUniformLocation(prog, 'u_res');
          loc.time = gl.getUniformLocation(prog, 'u_time');
          loc.pointer = gl.getUniformLocation(prog, 'u_pointer');
          loc.dark = gl.getUniformLocation(prog, 'u_dark');
          loc.activeLayer = gl.getUniformLocation(prog, 'u_activeLayer');
          loc.activeGlow = gl.getUniformLocation(prog, 'u_activeGlow');
          loc.subtle = gl.getUniformLocation(prog, 'u_subtle');
        }
      }
    }

    var ctx2d = !state.glMode ? canvas.getContext('2d') : null;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(window.innerWidth, 1);
      var h = Math.max(window.innerHeight, 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      if (state.glMode && gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    }

    function pseudoRand(n) {
      var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }

    function render2DFallback(t) {
      if (!ctx2d) return;
      var w = canvas.width;
      var h = canvas.height;
      var dark = state.dark;
      var px = (state.pointerX - 0.5) * 18;
      var py = (state.pointerY - 0.5) * 14;

      var grad = ctx2d.createLinearGradient(0, 0, 0, h);
      if (dark > 0.5) {
        grad.addColorStop(0.0, '#1a3852');
        grad.addColorStop(0.22, '#132d44');
        grad.addColorStop(0.55, '#0c2136');
        grad.addColorStop(0.84, '#071524');
        grad.addColorStop(1.0, '#040b13');
      } else {
        grad.addColorStop(0.0, '#ecf5fa');
        grad.addColorStop(0.18, '#cce3ee');
        grad.addColorStop(0.48, '#7eb0ca');
        grad.addColorStop(0.78, '#2f6588');
        grad.addColorStop(0.90, '#1a415e');
        grad.addColorStop(1.0, '#10283d');
      }
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);

      // Subsurface luminous scattering core
      var rg = ctx2d.createRadialGradient(w * 0.52 + px * 2.2, h * 0.28 + py * 1.5, w * 0.04, w * 0.5, h * 0.34, w * 0.58);
      if (dark > 0.5) {
        rg.addColorStop(0, 'rgba(92, 198, 232, 0.30)');
        rg.addColorStop(0.45, 'rgba(42, 128, 168, 0.14)');
        rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        rg.addColorStop(0, 'rgba(244, 252, 255, 0.72)');
        rg.addColorStop(0.42, 'rgba(182, 228, 245, 0.34)');
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx2d.fillStyle = rg;
      ctx2d.fillRect(0, 0, w, h);

      // Warm faint amber heart inside mid-core
      var wg = ctx2d.createRadialGradient(w * 0.44 + px, h * 0.54 + py, 10, w * 0.44, h * 0.54, w * 0.36);
      wg.addColorStop(0, dark > 0.5 ? 'rgba(246, 190, 102, 0.14)' : 'rgba(246, 200, 120, 0.16)');
      wg.addColorStop(1, 'rgba(246, 190, 102, 0)');
      ctx2d.fillStyle = wg;
      ctx2d.fillRect(0, 0, w, h);

      // Organic stratified ice bands & dust laminae
      for (var i = 0; i < 36; i++) {
        var normY = 0.07 + (i / 36) * 0.86;
        var yBase = normY * h;
        var amp = (8 + pseudoRand(i * 3.1) * 16) * (h / 800);
        var freq = 1.6 + pseudoRand(i * 7.3) * 2.2;
        var phase = pseudoRand(i * 11.7) * Math.PI * 2 + t * 0.08;
        ctx2d.beginPath();
        ctx2d.moveTo(0, yBase);
        for (var x = 0; x <= w; x += Math.max(24, w / 48)) {
          var nx = x / w;
          var dy = Math.sin(nx * Math.PI * freq + phase) * amp + Math.cos(nx * Math.PI * 5.2 - phase * 0.7) * amp * 0.3;
          ctx2d.lineTo(x, yBase + dy + py * normY);
        }
        ctx2d.lineTo(w, yBase + (24 + pseudoRand(i * 5.1) * 32));
        ctx2d.lineTo(0, yBase + (24 + pseudoRand(i * 5.1) * 32));
        ctx2d.closePath();
        var isDust = (i % 7 === 3 || i % 11 === 5);
        if (isDust) {
          ctx2d.fillStyle = dark > 0.5 ? 'rgba(130, 152, 170, 0.08)' : 'rgba(90, 106, 118, 0.09)';
        } else {
          ctx2d.fillStyle = dark > 0.5
            ? 'rgba(135, 210, 238, ' + (0.025 + pseudoRand(i) * 0.04).toFixed(3) + ')'
            : 'rgba(235, 248, 255, ' + (0.06 + pseudoRand(i) * 0.09).toFixed(3) + ')';
        }
        ctx2d.fill();

        if (isDust) {
          ctx2d.strokeStyle = dark > 0.5 ? 'rgba(180, 208, 224, 0.12)' : 'rgba(72, 96, 116, 0.15)';
          ctx2d.lineWidth = Math.max(1, h / 720);
          ctx2d.stroke();
        }
      }

      // Active layer hover illumination
      if (state.activeGlow > 0.01) {
        var ay = state.activeLayer * h;
        var ag = ctx2d.createLinearGradient(0, ay - h * 0.07, 0, ay + h * 0.07);
        ag.addColorStop(0, 'rgba(248, 204, 128, 0)');
        ag.addColorStop(0.5, 'rgba(248, 204, 128, ' + (0.26 * state.activeGlow).toFixed(3) + ')');
        ag.addColorStop(1, 'rgba(248, 204, 128, 0)');
        ctx2d.fillStyle = ag;
        ctx2d.fillRect(0, ay - h * 0.07, w, h * 0.14);
      }

      // Trapped micro-bubbles
      for (var b = 0; b < 110; b++) {
        var bx = pseudoRand(b * 17.3 + 1.1) * w + px * (pseudoRand(b + 2.0) * 1.4);
        var by = (0.09 + pseudoRand(b * 23.7 + 3.4) * 0.78) * h + py * 0.8;
        var br = (1.2 + pseudoRand(b * 31.1) * 4.4) * (w / 1200);
        ctx2d.beginPath();
        ctx2d.arc(bx, by, br, 0, Math.PI * 2);
        ctx2d.fillStyle = dark > 0.5 ? 'rgba(180, 232, 248, 0.20)' : 'rgba(255, 255, 255, 0.38)';
        ctx2d.fill();
        ctx2d.beginPath();
        ctx2d.arc(bx - br * 0.28, by - br * 0.28, br * 0.36, 0, Math.PI * 2);
        ctx2d.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx2d.fill();
      }

      // Hairline frost cracks
      var cracks = [
        [0.14, 0.28, -0.35, 0.22],
        [0.64, 0.42, 0.42, 0.20],
        [0.28, 0.66, -0.18, 0.18],
        [0.74, 0.76, 2.75, 0.16]
      ];
      ctx2d.strokeStyle = dark > 0.5 ? 'rgba(165, 224, 245, 0.24)' : 'rgba(255, 255, 255, 0.48)';
      ctx2d.lineWidth = Math.max(1, w / 1200);
      cracks.forEach(function (c, idx) {
        var x = c[0] * w;
        var y = c[1] * h;
        var ang = c[2];
        var segs = 12;
        var step = (c[3] * w) / segs;
        ctx2d.beginPath();
        ctx2d.moveTo(x, y);
        for (var s = 1; s <= segs; s++) {
          x += Math.cos(ang) * step;
          y += Math.sin(ang) * step + (pseudoRand(idx * 30 + s * 7.1) - 0.5) * 9 * (h / 800);
          ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();
      });

      // Subtle inner-page veil
      if (state.subtle > 0.5) {
        ctx2d.fillStyle = dark > 0.5 ? 'rgba(7, 18, 28, 0.40)' : 'rgba(236, 245, 250, 0.36)';
        ctx2d.fillRect(0, 0, w, h);
      }
    }

    var startTime = performance.now();
    function frame(now) {
      var elapsed = state.motion ? (now - startTime) * 0.001 : 0;
      state.pointerX += (state.targetPX - state.pointerX) * 0.08;
      state.pointerY += (state.targetPY - state.pointerY) * 0.08;
      state.dark += (state.targetDark - state.dark) * 0.12;
      state.activeGlow += (state.targetGlow - state.activeGlow) * 0.14;

      if (state.glMode && gl && prog) {
        gl.uniform2f(loc.res, canvas.width, canvas.height);
        gl.uniform1f(loc.time, elapsed);
        gl.uniform2f(loc.pointer, state.pointerX, state.pointerY);
        gl.uniform1f(loc.dark, state.dark);
        gl.uniform1f(loc.activeLayer, state.activeLayer);
        gl.uniform1f(loc.activeGlow, state.activeGlow);
        gl.uniform1f(loc.subtle, state.subtle);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else {
        render2DFallback(elapsed);
      }

    }
    function loop(now) {
      frame(now);
      if (state.motion) {
        state.raf = requestAnimationFrame(loop);
      }
    }

    resize();
    window.addEventListener('resize', function () {
      resize();
      if (!state.motion) frame(performance.now());
    });

    window.addEventListener('pointermove', function (e) {
      state.targetPX = e.clientX / Math.max(window.innerWidth, 1);
      state.targetPY = 1.0 - (e.clientY / Math.max(window.innerHeight, 1));
    }, { passive: true });

    loop(performance.now());

    return {
      setDark: function (isDark) {
        state.targetDark = isDark ? 1 : 0;
        state.dark = state.targetDark;
        loop(performance.now());
      },
      setActiveLayer: function (yNorm, active) {
        if (typeof yNorm === 'number') state.activeLayer = yNorm;
        state.targetGlow = active ? 1 : 0;
        if (!state.motion) {
          state.activeGlow = state.targetGlow;
          loop(performance.now());
        }
      }
    };
  }

  window.GlacierShader = {
    init: initGlacierShader
  };
})();
