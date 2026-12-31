/**
 * tidepool-shader.js
 * Raw WebGL GLSL fragment shader synthesizing a breathtaking overhead sunlit coastal rock pool:
 * - Wide organic basin with receding terraced tide-line basalt rock rings
 * - Richly normal-mapped wet river pebbles & sunlit warm amber-sand shallows
 * - Vivid dual-layer Voronoi water caustics & subtle UV refraction
 * - Concentric interactive ripple propagation on pointer move / click
 * - Smooth day (sunlit teal/emerald & golden sand) / night (moonlit indigo & bioluminescence) transition
 * Zero external dependencies. 100% local.
 */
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
    'uniform float u_night;',
    'uniform float u_ambient;',
    'uniform vec2 u_pointer;',
    'uniform vec4 u_ripples[8];',

    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(234.34, 435.345));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',

    'vec2 hash22(vec2 p) {',
    '  float n = sin(dot(p, vec2(41.0, 289.0)));',
    '  return fract(vec2(262144.0, 32768.0) * n);',
    '}',

    'float vnoise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(',
    '    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),',
    '    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),',
    '    u.y',
    '  );',
    '}',

    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    '  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);',
    '  for (int i = 0; i < 4; i++) {',
    '    v += a * vnoise(p);',
    '    p = rot * p * 2.04;',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',

    '// Rounded river pebbles with distance-to-center, cell-edge crevice, and normal direction',
    'void pebbleField(vec2 x, out float dome, out float edge, out vec2 cellGrad, out float idA, out float idB) {',
    '  vec2 n = floor(x);',
    '  vec2 f = fract(x);',
    '  float md1 = 8.0;',
    '  float md2 = 8.0;',
    '  vec2 mr = vec2(0.0);',
    '  vec2 mg = vec2(0.0);',
    '  for (int j = -1; j <= 1; j++) {',
    '    for (int i = -1; i <= 1; i++) {',
    '      vec2 g = vec2(float(i), float(j));',
    '      vec2 o = 0.14 + 0.72 * hash22(n + g);',
    '      vec2 r = g + o - f;',
    '      float d = dot(r, r);',
    '      if (d < md1) {',
    '        md2 = md1;',
    '        md1 = d;',
    '        mr = r;',
    '        mg = g + n;',
    '      } else if (d < md2) {',
    '        md2 = d;',
    '      }',
    '    }',
    '  }',
    '  float d1 = sqrt(md1);',
    '  float d2 = sqrt(md2);',
    '  edge = d2 - d1;',
    '  dome = smoothstep(0.015, 0.24, edge) * (1.0 - smoothstep(0.0, 0.62, d1) * 0.42);',
    '  cellGrad = normalize(mr + vec2(0.0001)) * (1.0 - smoothstep(0.0, 0.22, edge) * 0.35);',
    '  idA = hash21(mg);',
    '  idB = hash21(mg + vec2(17.3, 9.1));',
    '}',

    '// Crisp luminous Voronoi ridge caustics',
    'float causticNet(vec2 uv, float t) {',
    '  vec2 p = uv * 3.1;',
    '  float min1 = 8.0;',
    '  float min2 = 8.0;',
    '  vec2 n = floor(p);',
    '  vec2 f = fract(p);',
    '  for (int j = -1; j <= 1; j++) {',
    '    for (int i = -1; i <= 1; i++) {',
    '      vec2 g = vec2(float(i), float(j));',
    '      vec2 o = hash22(n + g);',
    '      o = 0.5 + 0.40 * sin(t * 0.85 + 6.28318 * o);',
    '      vec2 r = g + o - f;',
    '      float d = dot(r, r);',
    '      if (d < min1) {',
    '        min2 = min1;',
    '        min1 = d;',
    '      } else if (d < min2) {',
    '        min2 = d;',
    '      }',
    '    }',
    '  }',
    '  float ridge = 1.0 - smoothstep(0.0, 0.145, sqrt(min2) - sqrt(min1));',
    '  return pow(ridge, 1.55);',
    '}',

    'float waterCaustics(vec2 p, float t) {',
    '  vec2 w = vec2(fbm(p * 1.6 + t * 0.11), fbm(p * 1.6 - t * 0.09 + 5.7)) - 0.5;',
    '  float c1 = causticNet(p * 0.85 + w * 0.34, t);',
    '  float c2 = causticNet(p * 1.38 - w * 0.28 + vec2(4.2, 2.6), t * 0.78 + 1.9);',
    '  return clamp(c1 * 0.72 + c2 * 0.54, 0.0, 1.35);',
    '}',

    '// Basin elevation: < 0 submerged pool, > 0 coastal basalt ledge',
    'float basinHeight(vec2 p) {',
    '  vec2 q = p;',
    '  float w1 = fbm(p * 1.25 + vec2(2.1, 1.4)) - 0.5;',
    '  float w2 = fbm(p * 2.85 - vec2(3.7, 0.8)) - 0.5;',
    '  q += vec2(w1 * 0.22 + w2 * 0.06, w1 * 0.18 - w2 * 0.06);',
    '  // Generous sunlit coastal rock pool filling the frame organically',
    '  float mainPool = length(q * vec2(0.76, 1.02)) - 0.74;',
    '  // Upper-right shallow cove for the paper boat',
    '  float coveNE = length((q - vec2(0.76, 0.36)) * vec2(1.25, 1.55)) - 0.44;',
    '  // Lower-right sandy alcove for the resonant shell',
    '  float coveSE = length((q - vec2(0.68, -0.36)) * vec2(1.30, 1.48)) - 0.42;',
    '  // Smooth union',
    '  float k = 0.26;',
    '  float h1 = clamp(0.5 + 0.5 * (coveNE - mainPool) / k, 0.0, 1.0);',
    '  float d = mix(coveNE, mainPool, h1) - k * h1 * (1.0 - h1);',
    '  float h2 = clamp(0.5 + 0.5 * (coveSE - d) / k, 0.0, 1.0);',
    '  d = mix(coveSE, d, h2) - k * h2 * (1.0 - h2);',
    '  // Subtle basalt ledges encroaching near lower-left cairn & upper-left terraces',
    '  float terraceDist = length((p - vec2(-0.84, 0.34)) * vec2(1.02, 1.08));',
    '  float terraceZone = smoothstep(0.66, 0.18, terraceDist);',
    '  float steps = sin(terraceDist * 30.0 + w2 * 3.8) * 0.018 * terraceZone;',
    '  float rockDetail = (fbm(p * 4.2 + 3.1) - 0.5) * 0.075;',
    '  float h = d + rockDetail + steps;',
    '  if (u_ambient > 0.5) {',
    '    h = h - 0.16;',
    '  }',
    '  return h;',
    '}',

    '// Surface wave normals + crisp interactive concentric ripples',
    'vec3 waveData(vec2 p, float t) {',
    '  vec2 slope = vec2(0.0);',
    '  float crest = 0.0;',
    '  slope.x += sin(p.x * 8.2 + t * 0.72) * cos(p.y * 6.5 - t * 0.55) * 0.014;',
    '  slope.y += cos(p.x * 6.8 - t * 0.62) * sin(p.y * 8.8 + t * 0.48) * 0.014;',
    '  for (int i = 0; i < 8; i++) {',
    '    vec4 rp = u_ripples[i];',
    '    if (rp.w > 0.001) {',
    '      float age = t - rp.z;',
    '      if (age >= 0.0 && age < 5.0) {',
    '        vec2 diff = p - rp.xy;',
    '        float dist = length(diff);',
    '        float radius = age * 0.24;',
    '        float band = dist - radius;',
    '        float env = exp(-band * band * 165.0) * exp(-age * 0.62) * rp.w;',
    '        float wave = sin(band * 78.0);',
    '        vec2 dir = dist > 0.0001 ? diff / dist : vec2(0.0);',
    '        slope += dir * wave * env * 0.18;',
    '        crest += pow(max(0.0, wave), 1.6) * env;',
    '      }',
    '    }',
    '  }',
    '  return vec3(slope, crest);',
    '}',

    'void main() {',
    '  vec2 uv = v_uv;',
    '  float aspect = u_res.x / max(u_res.y, 1.0);',
    '  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 1.65;',
    '  float t = u_time;',

    '  vec3 wv = waveData(p, t);',
    '  float hRaw = basinHeight(p);',
    '  float isWater = smoothstep(0.022, -0.020, hRaw);',
    '  float depth = clamp(-hRaw / 0.68, 0.0, 1.0);',

    '  vec2 rUv = p + wv.xy * (0.28 + depth * 0.65) * isWater;',
    '  float hRef = basinHeight(rUv);',
    '  float refDepth = clamp(-hRef / 0.68, 0.0, 1.0);',

    '  vec3 sunDir = normalize(vec3(-0.56, 0.58, 0.59));',
    '  vec3 viewDir = vec3(0.0, 0.0, 1.0);',
    '  vec3 halfVec = normalize(sunDir + viewDir);',

    '  // --- Coastal Rock & Wet River-Pebble Normals ---',
    '  float micro = fbm(rUv * 18.0);',
    '  float fine = fbm(rUv * 48.0);',

    '  float dome1, edge1, idA1, idB1;',
    '  vec2 grad1;',
    '  pebbleField(rUv * 9.8, dome1, edge1, grad1, idA1, idB1);',

    '  float dome2, edge2, idA2, idB2;',
    '  vec2 grad2;',
    '  pebbleField(rUv * 21.5 + vec2(3.1, 7.4), dome2, edge2, grad2, idA2, idB2);',

    '  vec3 pebNormal = normalize(vec3(-grad1 * (0.58 * dome1 + 0.12) - grad2 * (0.22 * dome2), 0.72));',
    '  float pebLight = 0.55 + 0.52 * max(dot(pebNormal, sunDir), 0.0);',
    '  float pebSpec = pow(max(dot(pebNormal, halfVec), 0.0), 34.0);',

    '  // Diverse coastal pebble palette (warm amber quartz, sandstone, slate blue, charcoal basalt)',
    '  vec3 pc1 = mix(vec3(0.68, 0.54, 0.36), vec3(0.24, 0.30, 0.33), smoothstep(0.25, 0.78, idA1));',
    '  vec3 pc2 = mix(vec3(0.80, 0.67, 0.48), vec3(0.39, 0.44, 0.42), smoothstep(0.15, 0.85, idB1));',
    '  vec3 pebbleCol = mix(pc1, pc2, smoothstep(0.2, 0.8, fine)) * (0.48 + 0.60 * dome1);',
    '  pebbleCol *= pebLight;',
    '  // Subtle secondary gravel between larger pebbles',
    '  float gravelMask = smoothstep(0.16, 0.02, edge1);',
    '  vec3 gravelCol = mix(vec3(0.46, 0.39, 0.29), vec3(0.25, 0.28, 0.30), idA2) * (0.62 + 0.42 * dome2);',
    '  pebbleCol = mix(pebbleCol, gravelCol, gravelMask * 0.55);',

    '  // Golden sunlit amber-sand pool bed',
    '  vec3 sandDay = mix(vec3(0.88, 0.74, 0.49), vec3(0.68, 0.53, 0.32), micro * 0.75 + fine * 0.25);',
    '  vec3 sandNight = mix(vec3(0.16, 0.24, 0.30), vec3(0.09, 0.14, 0.19), micro);',
    '  vec3 sandCol = mix(sandDay, sandNight, u_night);',

    '  // Dense pebble rim grading smoothly into sunlit amber sand in deeper basin',
    '  float pebBedMask = smoothstep(0.56, 0.03, refDepth) * (0.86 - 0.25 * micro);',
    '  vec3 pebBedNight = pebbleCol * vec3(0.34, 0.46, 0.55);',
    '  vec3 seabed = mix(sandCol, mix(pebbleCol, pebBedNight, u_night), pebBedMask);',

    '  // Surrounding dark wet coastal basalt shelf',
    '  vec2 eps = vec2(0.008, 0.0);',
    '  float hX = basinHeight(p + eps.xy) - hRaw;',
    '  float hY = basinHeight(p + eps.yx) - hRaw;',
    '  vec3 rockNormal = normalize(vec3(-hX * 6.5 - grad1.x * 0.24, -hY * 6.5 - grad1.y * 0.24, 0.42));',
    '  vec3 basaltDay = mix(vec3(0.15, 0.20, 0.22), vec3(0.28, 0.32, 0.33), micro * 0.65 + fine * 0.35);',
    '  vec3 basaltNight = mix(vec3(0.05, 0.08, 0.10), vec3(0.11, 0.15, 0.18), micro * 0.65 + fine * 0.35);',
    '  vec3 rockCol = mix(basaltDay, basaltNight, u_night);',
    '  float wetness = smoothstep(0.28, -0.01, hRaw);',
    '  rockCol *= mix(1.0, 0.58, wetness);',
    '  // Embed wet shoreline pebbles onto basalt ledge',
    '  float ledgePeb = smoothstep(0.04, 0.16, edge1) * (0.28 + 0.55 * wetness);',
    '  rockCol = mix(rockCol, mix(pebbleCol * 0.66, pebBedNight * 0.56, u_night), ledgePeb * 0.42);',
    '  // Etched contour rings along upper-left terraced shelf (archives)',
    '  float terraceDist = length((p - vec2(-0.84, 0.34)) * vec2(1.02, 1.08));',
    '  float terraceZone = smoothstep(0.62, 0.18, terraceDist);',
    '  float ringRidge = smoothstep(0.84, 0.99, abs(sin(terraceDist * 30.0 + (micro - 0.5) * 1.1)));',
    '  rockCol = mix(rockCol, mix(vec3(0.76, 0.85, 0.82), vec3(0.38, 0.66, 0.72), u_night), ringRidge * terraceZone * 0.34);',
    '  // Wet specular sheen on coastal rock',
    '  float rockDiff = 0.62 + 0.42 * max(dot(rockNormal, sunDir), 0.0);',
    '  float rockSpec = pow(max(dot(rockNormal, halfVec), 0.0), 48.0) * (0.35 + 0.65 * wetness);',
    '  rockCol = rockCol * rockDiff + mix(vec3(0.95, 0.94, 0.88), vec3(0.45, 0.70, 0.82), u_night) * (rockSpec * 0.68 + pebSpec * wetness * 0.24);',

    '  // --- Vivid Sunlit Water Caustics & Beer-Lambert Absorption ---',
    '  float caust = waterCaustics(rUv * 1.55 + wv.xy * 0.36, t);',
    '  float caustMask = smoothstep(0.0, 0.06, refDepth) * (1.0 - smoothstep(0.58, 1.0, refDepth) * 0.50);',
    '  vec3 caustCol = mix(vec3(1.00, 0.98, 0.86), vec3(0.32, 0.82, 0.88), u_night);',
    '  seabed += caustCol * caust * caustMask * mix(0.68, 0.28, u_night);',

    '  // Rich translucent turquoise/emerald shallows -> deep coastal teal/slate',
    '  vec3 shallowDay = vec3(0.16, 0.62, 0.60);',
    '  vec3 midDay     = vec3(0.06, 0.38, 0.44);',
    '  vec3 deepDay    = vec3(0.02, 0.14, 0.21);',
    '  vec3 bodyDay = refDepth < 0.42 ? mix(shallowDay, midDay, refDepth / 0.42) : mix(midDay, deepDay, (refDepth - 0.42) / 0.58);',

    '  vec3 shallowNight = vec3(0.05, 0.24, 0.31);',
    '  vec3 deepNight    = vec3(0.01, 0.05, 0.09);',
    '  vec3 bodyNight = mix(shallowNight, deepNight, smoothstep(0.04, 0.82, refDepth));',

    '  vec3 waterBody = mix(bodyDay, bodyNight, u_night);',
    '  float absorb = 1.0 - exp(-refDepth * 2.15);',
    '  vec3 waterCol = mix(seabed, waterBody, clamp(absorb * 0.80, 0.0, 0.88));',

    '  // Second subtle caustic shimmer riding through the water column',
    '  waterCol += caustCol * pow(caust, 1.8) * caustMask * mix(0.24, 0.12, u_night);',

    '  // Crisp wet meniscus / faint sunlit shoreline foam',
    '  float shore = exp(-hRaw * hRaw * 2100.0);',
    '  waterCol += mix(vec3(0.92, 0.96, 0.94), vec3(0.38, 0.68, 0.76), u_night) * shore * 0.34;',

    '  // Water surface Fresnel reflection & concentric ripple glints',
    '  vec3 waterNormal = normalize(vec3(-wv.x * 5.2, -wv.y * 5.2, 1.0));',
    '  float waterSpec = pow(max(dot(waterNormal, halfVec), 0.0), 78.0);',
    '  float fresnel = pow(1.0 - max(dot(waterNormal, viewDir), 0.0), 3.0);',
    '  vec3 skyCol = mix(vec3(0.68, 0.86, 0.89), vec3(0.08, 0.16, 0.24), u_night);',
    '  waterCol = mix(waterCol, skyCol, fresnel * 0.20);',
    '  waterCol += mix(vec3(1.0, 0.98, 0.90), vec3(0.58, 0.88, 0.94), u_night) * (waterSpec * 0.65 + wv.z * 0.42);',

    '  // Warm diagonal sunlit shaft entering from top-left',
    '  float sunShaft = smoothstep(1.38, 0.0, length(p - vec2(-0.62, 0.44))) * mix(0.14, 0.04, u_night);',
    '  waterCol += mix(vec3(1.0, 0.96, 0.84), vec3(0.35, 0.70, 0.78), u_night) * sunShaft * isWater;',

    '  vec3 col = mix(rockCol, waterCol, isWater);',

    '  // Gentle vignette keeping focus centered in the sunlit basin',
    '  float vig = 1.0 - smoothstep(0.62, 1.45, length((uv - 0.5) * vec2(1.12, 1.04)));',
    '  col *= mix(0.70, 1.0, vig);',

    '  // Filmic tone-mapping & gentle contrast lift',
    '  col = (col * 1.16) / (col * 0.86 + vec3(0.74));',
    '  col = pow(clamp(col, 0.0, 1.0), vec3(0.96));',

    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function createShader(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('Tidepool shader error:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function initTidepoolCanvas(canvas) {
    if (!canvas) return null;
    var isAmbient = canvas.getAttribute('data-mode') === 'ambient';
    var prefersReduced = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
                         document.documentElement.hasAttribute('data-static-frame');

    var gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'default'
    });

    if (!gl) {
      fallback2D(canvas, isAmbient);
      return null;
    }

    var vs = createShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = createShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      fallback2D(canvas, isAmbient);
      return null;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      fallback2D(canvas, isAmbient);
      return null;
    }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1
    ]), gl.STATIC_DRAW);

    var locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uNight = gl.getUniformLocation(prog, 'u_night');
    var uAmbient = gl.getUniformLocation(prog, 'u_ambient');
    var uPointer = gl.getUniformLocation(prog, 'u_pointer');
    var uRipples = gl.getUniformLocation(prog, 'u_ripples');

    var ripples = new Float32Array(8 * 4);
    var rippleIdx = 0;
    var pointer = [0.0, 0.0];
    var startTime = performance.now();
    var lastMoveRipple = 0;
    var nightCurrent = document.documentElement.getAttribute('data-theme') === 'dark' ? 1.0 : 0.0;

    function addRipple(clientX, clientY, strength) {
      var rect = canvas.getBoundingClientRect();
      var ux = (clientX - rect.left) / Math.max(rect.width, 1);
      var uy = 1.0 - (clientY - rect.top) / Math.max(rect.height, 1);
      var aspect = rect.width / Math.max(rect.height, 1);
      var px = (ux - 0.5) * aspect * 1.65;
      var py = (uy - 0.5) * 1.65;
      var nowSec = (performance.now() - startTime) * 0.001 + 4.2;
      var base = rippleIdx * 4;
      ripples[base] = px;
      ripples[base + 1] = py;
      ripples[base + 2] = nowSec;
      ripples[base + 3] = strength;
      rippleIdx = (rippleIdx + 1) % 8;
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.floor(window.innerWidth * dpr);
      var h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Seed two luminous concentric ripples for alive liquid feeling on first load
    ripples[0] = isAmbient ? -0.46 : 0.06;
    ripples[1] = isAmbient ? 0.22  : -0.02;
    ripples[2] = 3.15;
    ripples[3] = isAmbient ? 0.62  : 0.85;
    ripples[4] = isAmbient ? 0.52  : -0.34;
    ripples[5] = isAmbient ? -0.24 : 0.18;
    ripples[6] = 2.45;
    ripples[7] = isAmbient ? 0.54  : 0.62;
    rippleIdx = 2;

    window.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      var ux = (e.clientX - rect.left) / Math.max(rect.width, 1);
      var uy = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
      pointer[0] = ux;
      pointer[1] = uy;
      var now = performance.now();
      if (!prefersReduced && now - lastMoveRipple > 240) {
        addRipple(e.clientX, e.clientY, isAmbient ? 0.25 : 0.44);
        lastMoveRipple = now;
      }
    }, { passive: true });

    window.addEventListener('pointerdown', function (e) {
      if (!prefersReduced) {
        addRipple(e.clientX, e.clientY, isAmbient ? 0.45 : 0.95);
      }
    }, { passive: true });

    function render(now) {
      var elapsed = prefersReduced ? 4.2 : ((now - startTime) * 0.001 + 4.2);
      var targetNight = document.documentElement.getAttribute('data-theme') === 'dark' ? 1.0 : 0.0;
      nightCurrent += prefersReduced ? (targetNight - nightCurrent) : (targetNight - nightCurrent) * 0.09;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uNight, nightCurrent);
      gl.uniform1f(uAmbient, isAmbient ? 1.0 : 0.0);
      gl.uniform2f(uPointer, pointer[0], pointer[1]);
      gl.uniform4fv(uRipples, ripples);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReduced) {
        requestAnimationFrame(render);
      }
    }

    render(performance.now());
    if (prefersReduced) {
      var mo = new MutationObserver(function () { render(performance.now()); });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    return { addRipple: addRipple };
  }

  function fallback2D(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    function draw() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      var g = ctx.createRadialGradient(
        canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.08,
        canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.72
      );
      if (dark) {
        g.addColorStop(0, '#0f2f38');
        g.addColorStop(0.65, '#091a22');
        g.addColorStop(1, '#080e12');
      } else {
        g.addColorStop(0, '#0c4b54');
        g.addColorStop(0.55, '#1d7272');
        g.addColorStop(0.82, '#c8a66e');
        g.addColorStop(1, '#262f31');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    draw();
    window.addEventListener('resize', draw, { passive: true });
    var mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function layoutSeaGlass() {
    var layer = document.getElementById('seaglass-layer');
    if (!layer) return;
    var items = Array.prototype.slice.call(layer.querySelectorAll('.seaglass-item'));
    if (!items.length) return;

    var tooltip = document.getElementById('pool-tooltip');
    var tipTitle = tooltip ? tooltip.querySelector('.pool-tooltip-title') : null;
    var tipMeta = tooltip ? tooltip.querySelector('.pool-tooltip-meta') : null;

    var glassTones = ['tone-aqua', 'tone-amber', 'tone-seafoam', 'tone-celadon', 'tone-cobalt', 'tone-honey'];

    function seeded(str) {
      var h = 2166136261;
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return ((h >>> 0) % 10000) / 10000;
    }

    var nodes = items.map(function (el, idx) {
      var len = parseInt(el.getAttribute('data-length') || '350', 10);
      var rawTags = (el.getAttribute('data-tags') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var title = el.getAttribute('data-title') || '';
      var size = Math.max(44, Math.min(82, 38 + Math.sqrt(Math.max(len, 120)) * 1.45));
      var r = seeded(title + idx);
      var angle = idx * 2.39996 + 0.42;
      var rad = 0.08 + Math.sqrt((idx + 0.5) / items.length) * 0.24;
      return {
        el: el,
        title: title,
        date: el.getAttribute('data-date') || '',
        tags: rawTags,
        size: size,
        x: 50 + Math.cos(angle) * rad * 108 + (r - 0.5) * 4,
        y: 49 + Math.sin(angle) * rad * 90 + (seeded(title + 'y') - 0.5) * 4,
        rot: (seeded(title + 'r') - 0.5) * 76,
        tone: glassTones[idx % glassTones.length]
      };
    });

    for (var step = 0; step < 36; step++) {
      for (var i = 0; i < nodes.length; i++) {
        for (var j = i + 1; j < nodes.length; j++) {
          var a = nodes[i], b = nodes[j];
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var dist = Math.sqrt(dx * dx + dy * dy) || 0.1;

          var shared = 0;
          for (var ti = 0; ti < a.tags.length; ti++) {
            if (b.tags.indexOf(a.tags[ti]) !== -1) shared++;
          }
          if (shared > 0 && dist > 13) {
            var pull = 0.08 * shared;
            a.x += (dx / dist) * pull;
            a.y += (dy / dist) * pull;
            b.x -= (dx / dist) * pull;
            b.y -= (dy / dist) * pull;
          }

          var minDist = (a.size + b.size) * 0.115 + 3.4;
          if (dist < minDist) {
            var push = (minDist - dist) * 0.36;
            a.x -= (dx / dist) * push;
            a.y -= (dy / dist) * push;
            b.x += (dx / dist) * push;
            b.y += (dy / dist) * push;
          }
        }
        var cx = nodes[i].x - 50;
        var cy = nodes[i].y - 49;
        var ellipse = Math.sqrt((cx * cx) / (26 * 26) + (cy * cy) / (25 * 25));
        if (ellipse > 1.0) {
          nodes[i].x = 50 + cx / ellipse;
          nodes[i].y = 49 + cy / ellipse;
        }
      }
    }

    nodes.forEach(function (n, idx) {
      n.el.classList.add(n.tone);
      n.el.style.left = n.x.toFixed(2) + '%';
      n.el.style.top = n.y.toFixed(2) + '%';
      n.el.style.width = n.size.toFixed(1) + 'px';
      n.el.style.height = (n.size * (0.72 + (idx % 3) * 0.09)).toFixed(1) + 'px';
      n.el.style.setProperty('--sg-rot', n.rot.toFixed(1) + 'deg');
      n.el.style.setProperty('--sg-delay', (idx * -0.7).toFixed(2) + 's');

      n.el.addEventListener('pointerenter', function (e) {
        if (tooltip && tipTitle && tipMeta) {
          tipTitle.textContent = n.title;
          tipMeta.textContent = [n.date, n.tags.slice(0, 2).join(' · ')].filter(Boolean).join('  —  ');
          tooltip.classList.add('is-visible');
          positionTooltip(e.clientX, e.clientY);
        }
        nodes.forEach(function (m) {
          if (m === n) return;
          var shares = m.tags.some(function (t) { return n.tags.indexOf(t) !== -1; });
          m.el.classList.toggle('is-resonant', shares);
          m.el.classList.toggle('is-dimmed', !shares);
        });
      });
      n.el.addEventListener('pointermove', function (e) {
        positionTooltip(e.clientX, e.clientY);
      });
      n.el.addEventListener('pointerleave', function () {
        if (tooltip) tooltip.classList.remove('is-visible');
        nodes.forEach(function (m) {
          m.el.classList.remove('is-resonant', 'is-dimmed');
        });
      });
    });

    var landmarks = document.querySelectorAll('[data-whisper-title]');
    landmarks.forEach(function (lm) {
      lm.addEventListener('pointerenter', function (e) {
        if (tooltip && tipTitle && tipMeta) {
          tipTitle.textContent = lm.getAttribute('data-whisper-title') || '';
          tipMeta.textContent = lm.getAttribute('data-whisper-meta') || '';
          tooltip.classList.add('is-visible');
          positionTooltip(e.clientX, e.clientY);
        }
      });
      lm.addEventListener('pointermove', function (e) {
        positionTooltip(e.clientX, e.clientY);
      });
      lm.addEventListener('pointerleave', function () {
        if (tooltip) tooltip.classList.remove('is-visible');
      });
    });

    function positionTooltip(x, y) {
      if (!tooltip) return;
      var pad = 18;
      var w = tooltip.offsetWidth || 180;
      var h = tooltip.offsetHeight || 48;
      var left = x + pad;
      var top = y - h - 12;
      if (left + w > window.innerWidth - 16) left = x - w - pad;
      if (top < 16) top = y + 20;
      tooltip.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTidepoolCanvas(document.getElementById('tidepool-canvas'));
    layoutSeaGlass();
  });
})();
