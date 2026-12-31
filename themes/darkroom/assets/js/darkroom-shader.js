/**
 * Darkroom (《暗房》) — WebGL GLSL Safelight & Liquid Developer Shader
 * 100% local, zero external dependencies.
 * Includes a lush procedural Canvas 2D fallback for software/no-WebGL environments.
 * Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
 */
(function () {
  'use strict';

  var canvas = document.getElementById('darkroom-canvas');
  if (!canvas) return;

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var intensityAttr = parseFloat(canvas.getAttribute('data-safelight') || '0.88');
  var grainAttr = parseFloat(canvas.getAttribute('data-grain') || '0.35');
  var intensity = isNaN(intensityAttr) ? 0.88 : Math.min(1.3, Math.max(0.4, intensityAttr));
  var grainStrength = isNaN(grainAttr) ? 0.35 : Math.min(0.8, Math.max(0.0, grainAttr));

  var pointer = { x: 0.5, y: 0.72, tx: 0.5, ty: 0.72 };
  var rippleOrigin = { x: 0.5, y: 0.77, time: 0.0 };

  function updatePointer(e) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.tx = (e.clientX - rect.left) / rect.width;
    pointer.ty = 1.0 - (e.clientY - rect.top) / rect.height;
  }

  window.addEventListener('pointermove', updatePointer, { passive: true });
  window.addEventListener('pointerdown', function (e) {
    updatePointer(e);
    rippleOrigin.x = pointer.tx;
    rippleOrigin.y = pointer.ty;
    rippleOrigin.time = performance.now() * 0.001;
  }, { passive: true });

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.floor(window.innerWidth * dpr));
    var h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w: w, h: h, dpr: dpr };
  }

  // Try WebGL GLSL first
  var gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true }) ||
         canvas.getContext('experimental-webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true });
  } catch (err) {
    gl = null;
  }

  if (gl) {
    initWebGL(gl);
  } else {
    initCanvas2DFallback(canvas);
  }

  function initWebGL(gl) {
    var vertSrc = [
      'attribute vec2 a_pos;',
      'varying vec2 v_uv;',
      'void main() {',
      '  v_uv = a_pos * 0.5 + 0.5;',
      '  gl_Position = vec4(a_pos, 0.0, 1.0);',
      '}'
    ].join('\n');

    var fragSrc = [
      'precision highp float;',
      'varying vec2 v_uv;',
      'uniform vec2 u_res;',
      'uniform float u_time;',
      'uniform vec2 u_mouse;',
      'uniform vec3 u_ripple;',
      'uniform float u_intensity;',
      'uniform float u_grain;',
      '',
      'float hash(vec2 p) {',
      '  p = fract(p * vec2(123.34, 456.21));',
      '  p += dot(p, p + 45.32);',
      '  return fract(p.x * p.y);',
      '}',
      '',
      'float noise(vec2 p) {',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  f = f * f * (3.0 - 2.0 * f);',
      '  float a = hash(i);',
      '  float b = hash(i + vec2(1.0, 0.0));',
      '  float c = hash(i + vec2(0.0, 1.0));',
      '  float d = hash(i + vec2(1.0, 1.0));',
      '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
      '}',
      '',
      'float fbm(vec2 p) {',
      '  float v = 0.0;',
      '  float a = 0.5;',
      '  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);',
      '  for (int i = 0; i < 4; i++) {',
      '    v += a * noise(p);',
      '    p = m * p * 2.02;',
      '    a *= 0.5;',
      '  }',
      '  return v;',
      '}',
      '',
      'void main() {',
      '  vec2 uv = v_uv;',
      '  float aspect = u_res.x / max(u_res.y, 1.0);',
      '  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);',
      '',
      '  // 1. Deep obsidian-walnut darkroom base wall',
      '  vec3 wallTop = vec3(0.045, 0.016, 0.013);',
      '  vec3 wallMid = vec3(0.095, 0.025, 0.018);',
      '  vec3 wallLow = vec3(0.032, 0.013, 0.011);',
      '  vec3 col = mix(wallLow, wallMid, smoothstep(0.0, 0.45, uv.y));',
      '  col = mix(col, wallTop, smoothstep(0.55, 1.0, uv.y));',
      '',
      '  // Subtle plaster wall texture',
      '  float plaster = fbm(p * 5.2 + vec2(2.3, 1.1));',
      '  col += vec3(0.022, 0.008, 0.005) * (plaster - 0.45);',
      '',
      '  // 2. Overhead crimson-amber safelight cone',
      '  vec2 lampPos = vec2(0.0, 0.44);',
      '  float dLamp = length((p - lampPos) * vec2(0.76, 1.08));',
      '  float safelightGlow = exp(-dLamp * dLamp * 2.65);',
      '  float safelightCore = exp(-length((p - vec2(0.0, 0.415)) * vec2(2.6, 5.2)) * 2.8);',
      '  // Volumetric downward beam',
      '  float coneWidth = mix(0.08, 0.92, smoothstep(0.45, -0.35, p.y));',
      '  float cone = smoothstep(coneWidth, coneWidth * 0.12, abs(p.x)) * smoothstep(0.47, 0.25, p.y) * smoothstep(-0.55, -0.05, p.y);',
      '  vec3 crimson = vec3(0.84, 0.15, 0.07);',
      '  vec3 amber   = vec3(0.98, 0.42, 0.14);',
      '  vec3 hotCore = vec3(1.00, 0.68, 0.34);',
      '  col += (crimson * safelightGlow * 0.52 + amber * pow(safelightGlow, 2.2) * 0.34) * u_intensity;',
      '  col += hotCore * safelightCore * 0.46 * u_intensity;',
      '  col += mix(crimson, amber, 0.35) * cone * 0.13 * u_intensity;',
      '',
      '  // 3. Left enlarger column ambient projection glow',
      '  vec2 enlPos = vec2(-0.56 * aspect * 0.68, 0.05);',
      '  float dEnl = length((p - enlPos) * vec2(1.4, 0.85));',
      '  col += vec3(0.92, 0.38, 0.16) * exp(-dEnl * dEnl * 5.0) * 0.20 * u_intensity;',
      '',
      '  // 4. Right edge shelf warm amber bottle glow',
      '  vec2 shelfPos = vec2(0.56 * aspect * 0.72, -0.04);',
      '  float dShelf = length((p - shelfPos) * vec2(1.6, 1.3));',
      '  col += vec3(0.95, 0.46, 0.14) * exp(-dShelf * dShelf * 4.5) * 0.18 * u_intensity;',
      '',
      '  // 5. Lower darkroom countertop plane & wet sheen',
      '  float counterEdge = 0.295;',
      '  float counterMask = smoothstep(counterEdge + 0.01, counterEdge - 0.008, uv.y);',
      '  vec3 woodDark = vec3(0.032, 0.014, 0.012);',
      '  float counterGrain = noise(vec2(uv.x * 16.0, uv.y * 68.0));',
      '  vec3 counterCol = woodDark + vec3(0.025, 0.009, 0.006) * counterGrain;',
      '  float counterReflect = exp(-pow(p.x * 1.15, 2.0)) * smoothstep(0.02, counterEdge, uv.y);',
      '  counterCol += mix(crimson, amber, 0.42) * counterReflect * 0.24 * u_intensity;',
      '  col = mix(col, counterCol, counterMask);',
      '  // Crisp darkroom table rim highlight',
      '  float rimLine = exp(-pow((uv.y - counterEdge) * 210.0, 2.0));',
      '  col += vec3(0.85, 0.32, 0.14) * rimLine * exp(-p.x * p.x * 1.8) * 0.36 * u_intensity;',
      '',
      '  // 6. Glossy Liquid Developer Tray (center foreground perspective trapezoid)',
      '  float ty = uv.y;',
      '  float trayTop = 0.265;',
      '  float trayBot = 0.045;',
      '  float tNorm = clamp((ty - trayBot) / (trayTop - trayBot), 0.0, 1.0);',
      '  float halfW = mix(0.285, 0.205, tNorm);',
      '  float inTrayY = smoothstep(trayBot - 0.006, trayBot + 0.006, ty) * smoothstep(trayTop + 0.006, trayTop - 0.006, ty);',
      '  float inTrayX = smoothstep(halfW + 0.008, halfW - 0.006, abs(uv.x - 0.5));',
      '  float liquidMask = inTrayX * inTrayY;',
      '',
      '  // Liquid perspective coordinates for ripples',
      '  vec2 luv = vec2((uv.x - 0.5) / max(halfW, 0.001), tNorm);',
      '  float t = u_time * 0.72;',
      '  float r1 = sin(length(luv - vec2(0.05, 0.48)) * 22.0 - t * 2.2) * exp(-length(luv - vec2(0.05, 0.48)) * 1.6);',
      '  float r2 = sin(length(luv - vec2(-0.42, 0.62)) * 18.0 - t * 1.7 + 1.4) * exp(-length(luv - vec2(-0.42, 0.62)) * 2.0);',
      '  float r3 = sin(length(luv - vec2(0.38, 0.32)) * 16.0 - t * 1.4 + 2.8) * exp(-length(luv - vec2(0.38, 0.32)) * 2.1);',
      '  // Interactive pointer ripple',
      '  float rAge = max(0.0, u_time - u_ripple.z);',
      '  vec2 ripLocal = vec2((u_ripple.x - 0.5) / max(halfW, 0.001), clamp((u_ripple.y - trayBot) / (trayTop - trayBot), 0.0, 1.0));',
      '  float rDist = length(luv - ripLocal);',
      '  float rClick = sin(rDist * 30.0 - rAge * 6.5) * exp(-rDist * 2.5 - rAge * 1.1);',
      '  float wave = r1 * 0.35 + r2 * 0.25 + r3 * 0.22 + rClick * 0.55;',
      '',
      '  // Silver-halide emergent image swirl inside the developer tray',
      '  float swirl = fbm(luv * 3.4 + vec2(t * 0.08, -t * 0.05) + wave * 0.14);',
      '  vec3 bathDeep = vec3(0.055, 0.015, 0.014);',
      '  vec3 bathGlow = vec3(0.55, 0.14, 0.07);',
      '  vec3 silver = vec3(0.88, 0.72, 0.62);',
      '  vec3 liquidCol = mix(bathDeep, bathGlow, smoothstep(0.25, 0.85, swirl) * 0.65);',
      '  // Submerged silver-gelatin print sheet faintly emerging in the tray',
      '  float subX = smoothstep(0.46, 0.42, abs(luv.x + 0.03));',
      '  float subY = smoothstep(0.18, 0.23, luv.y) * smoothstep(0.82, 0.77, luv.y);',
      '  float subSheet = subX * subY;',
      '  float subImg = fbm((luv * vec2(2.8, 2.2)) + vec2(1.4, 2.7));',
      '  vec3 subPrint = mix(vec3(0.16, 0.05, 0.04), vec3(0.52, 0.24, 0.15), smoothstep(0.32, 0.76, subImg));',
      '  liquidCol = mix(liquidCol, subPrint, subSheet * (0.45 + 0.25 * sin(t * 0.45)));',
      '  // Specular highlights along ripple crests',
      '  float spec = pow(clamp(wave * 0.5 + 0.5, 0.0, 1.0), 6.0);',
      '  liquidCol += mix(amber, hotCore, 0.55) * spec * 0.42 * u_intensity;',
      '  liquidCol += silver * smoothstep(0.72, 0.98, wave) * 0.20 * u_intensity;',
      '  col = mix(col, liquidCol, liquidMask);',
      '',
      '  // 7. Floating warm dust motes inside the safelight beam',
      '  float dust = 0.0;',
      '  for (int i = 0; i < 6; i++) {',
      '    float fi = float(i);',
      '    vec2 dp = vec2(',
      '      sin(u_time * (0.09 + fi * 0.02) + fi * 2.17) * 0.42,',
      '      fract(0.18 + fi * 0.16 + u_time * (0.012 + fi * 0.003)) - 0.36',
      '    );',
      '    float dd = length(p - dp);',
      '    dust += exp(-dd * dd * 11000.0) * (0.45 + 0.55 * sin(u_time * 1.4 + fi));',
      '  }',
      '  col += hotCore * dust * cone * 0.55 * u_intensity;',
      '',
      '  // 8. Analog silver-halide film grain & deep vignette',
      '  float grain = (hash(uv * u_res + fract(u_time * 13.7)) - 0.5) * 0.075 * u_grain;',
      '  col += grain;',
      '  float vig = smoothstep(1.18, 0.26, length((uv - 0.5) * vec2(1.12, 1.08)));',
      '  col *= mix(0.46, 1.0, vig);',
      '',
      '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        return null;
      }
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vertSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      initCanvas2DFallback(canvas);
      return;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      initCanvas2DFallback(canvas);
      return;
    }

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    gl.useProgram(prog);
    var posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uMouse = gl.getUniformLocation(prog, 'u_mouse');
    var uRipple = gl.getUniformLocation(prog, 'u_ripple');
    var uInt = gl.getUniformLocation(prog, 'u_intensity');
    var uGrain = gl.getUniformLocation(prog, 'u_grain');

    function render(now) {
      var sz = resizeCanvas();
      gl.viewport(0, 0, sz.w, sz.h);
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;

      var t = prefersReduced ? 4.2 : now * 0.001;
      gl.uniform2f(uRes, sz.w, sz.h);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, pointer.x, pointer.y);
      gl.uniform3f(uRipple, rippleOrigin.x, rippleOrigin.y, prefersReduced ? 0.0 : rippleOrigin.time);
      gl.uniform1f(uInt, intensity);
      gl.uniform1f(uGrain, grainStrength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (!prefersReduced) {
        requestAnimationFrame(render);
      }
    }

    render(performance.now());
    window.addEventListener('resize', function () {
      if (prefersReduced) render(performance.now());
    });
  }

  function initCanvas2DFallback(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    function draw(now) {
      var sz = resizeCanvas();
      var w = sz.w, h = sz.h;
      var t = prefersReduced ? 4.2 : now * 0.001;

      // Base darkroom wall gradient
      var wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#120706');
      wall.addColorStop(0.45, '#1e0907');
      wall.addColorStop(0.7, '#140605');
      wall.addColorStop(1, '#090403');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Overhead safelight radial glow
      var glow = ctx.createRadialGradient(w * 0.5, h * 0.08, w * 0.02, w * 0.5, h * 0.14, w * 0.62);
      glow.addColorStop(0, 'rgba(255, 168, 86, ' + (0.48 * intensity) + ')');
      glow.addColorStop(0.22, 'rgba(220, 62, 34, ' + (0.34 * intensity) + ')');
      glow.addColorStop(0.6, 'rgba(130, 24, 16, ' + (0.16 * intensity) + ')');
      glow.addColorStop(1, 'rgba(12, 4, 4, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Countertop surface
      var counterY = h * 0.705;
      var cGrad = ctx.createLinearGradient(0, counterY, 0, h);
      cGrad.addColorStop(0, '#220b09');
      cGrad.addColorStop(0.15, '#140706');
      cGrad.addColorStop(1, '#090403');
      ctx.fillStyle = cGrad;
      ctx.fillRect(0, counterY, w, h - counterY);

      // Counter rim highlight
      ctx.strokeStyle = 'rgba(232, 106, 44, 0.35)';
      ctx.lineWidth = Math.max(1.5, sz.dpr * 1.2);
      ctx.beginPath();
      ctx.moveTo(0, counterY);
      ctx.lineTo(w, counterY);
      ctx.stroke();

      // Liquid tray ripples
      var topY = h * 0.735, botY = h * 0.955;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(w * 0.295, topY);
      ctx.lineTo(w * 0.705, topY);
      ctx.lineTo(w * 0.785, botY);
      ctx.lineTo(w * 0.215, botY);
      ctx.closePath();
      var liq = ctx.createLinearGradient(0, topY, 0, botY);
      liq.addColorStop(0, '#2c0b09');
      liq.addColorStop(0.5, '#1b0706');
      liq.addColorStop(1, '#100404');
      ctx.fillStyle = liq;
      ctx.fill();
      ctx.clip();

      for (var i = 0; i < 6; i++) {
        var rx = w * 0.5 + Math.sin(t * 0.6 + i) * w * 0.04;
        var ry = h * 0.84 + Math.cos(t * 0.45 + i) * h * 0.02;
        var rad = (i * 28 + (t * 24) % 28) * sz.dpr;
        ctx.strokeStyle = 'rgba(255, 138, 66, ' + (0.18 - i * 0.025) + ')';
        ctx.lineWidth = sz.dpr * 1.2;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rad * 1.8, rad * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      if (!prefersReduced) {
        requestAnimationFrame(draw);
      }
    }

    draw(performance.now());
  }
})();
