(function () {
  'use strict';

  var canvas = document.getElementById('tuner-canvas');
  var hotspotLayer = document.getElementById('tuner-hotspots');
  var readoutPill = document.getElementById('tuner-readout');
  var dataEl = document.getElementById('tuner-data');
  if (!canvas || !hotspotLayer) return;

  var ctx = canvas.getContext('2d');
  var data = { posts: [], archives: [], memosCount: 0, linksCount: 0, callsign: 'BI7ZYN', stationFreq: 'FM 98.6 · SW 7.050', siteName: '知予札记', bands: ['人声', '采样', '电台', '对谈'] };
  try {
    if (dataEl && dataEl.textContent) {
      var parsed = JSON.parse(dataEl.textContent);
      if (parsed && typeof parsed === 'object') {
        data = Object.assign(data, parsed);
      }
    }
  } catch (e) {}

  var posts = (data.posts || []).slice(0, 5);
  var defaultFreqs = [89.4, 93.2, 97.6, 102.4, 106.2];
  posts.forEach(function (p, i) {
    p.freq = defaultFreqs[i % defaultFreqs.length];
    p.norm = (p.freq - 88) / 20; // 0..1 on FM 88-108
  });

  var state = {
    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    portrait: window.innerWidth < 768,
    dark: document.documentElement.getAttribute('data-theme') === 'dark',
    needleNorm: posts.length ? posts[0].norm : 0.53,
    targetNorm: posts.length ? posts[0].norm : 0.53,
    needleVel: 0,
    vuL: 0.38,
    vuR: 0.44,
    hoveredId: null,
    activeBand: 0,
    time: 0,
    lastTs: 0,
    layout: {},
    surfaceCache: null,
    cacheKey: ''
  };

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function roundedRectPath(c, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function computeLayout(w, h) {
    var portrait = w < 768;
    var woodW = portrait ? Math.max(10, w * 0.032) : Math.max(24, Math.min(54, w * 0.042));
    var woodH = portrait ? 10 : Math.max(14, Math.min(26, h * 0.028));
    var fx = woodW;
    var fy = woodH;
    var fw = w - woodW * 2;
    var fh = h - woodH * 2;
    var pad = portrait ? 14 : Math.max(20, Math.min(36, fw * 0.03));

    if (!portrait) {
      // Landscape 100vw x 100vh studio overhead console
      var dialX = fx + pad;
      var dialY = fy + pad;
      var dialW = fw - pad * 2;
      var dialH = Math.max(122, Math.min(188, fh * 0.255));

      var vuGap = 18;
      var vuW = Math.min(210, Math.max(142, fw * 0.175));
      var vuH = Math.max(92, Math.min(132, fh * 0.175));
      var midY = dialY + dialH + Math.max(18, fh * 0.028);

      var knobAreaX = dialX + vuW + vuGap;
      var knobAreaW = dialW - (vuW + vuGap) * 2;
      var mainKnobR = Math.max(34, Math.min(48, Math.min(knobAreaW * 0.125, fh * 0.072)));
      var smallKnobR = Math.max(17, Math.min(26, mainKnobR * 0.44));

      var deckY = midY + vuH + Math.max(22, fh * 0.036);
      var deckH = Math.max(160, (fy + fh - pad) - deckY);

      // Left deck column: cue-sheet track strips (posts)
      var cueX = dialX;
      var cueW = Math.min(dialW * 0.48, 520);
      var cueH = deckH;

      // Center column: band selector switches + yellow talkback memos + flywheel below
      var ctrX = cueX + cueW + 22;
      var ctrW = Math.max(165, dialW * 0.23);

      // Right column: stacked reel/cassette boxes (archives) + QSL call-cards (links) + logsheet (guestbook)
      var rightX = ctrX + ctrW + 22;
      var rightW = Math.max(160, (dialX + dialW) - rightX);

      // Studio badge plate tucked cleanly on upper-center strip above knobs
      var badgeW = Math.min(186, Math.max(148, knobAreaW * 0.42));
      var badgeH = 34;
      var badgeX = knobAreaX + (knobAreaW - badgeW) / 2;
      var badgeY = midY - 2;

      // Cue strips rects
      var cueCount = Math.max(1, posts.length);
      var stripGap = 9;
      var stripH = Math.min(46, Math.max(34, (cueH - stripGap * (cueCount - 1) - 18) / cueCount));
      var strips = [];
      for (var i = 0; i < posts.length; i++) {
        strips.push({
          x: cueX + (i % 2 === 0 ? 0 : 8),
          y: deckY + 6 + i * (stripH + stripGap),
          w: cueW - 10,
          h: stripH,
          rot: (i % 2 === 0 ? -0.008 : 0.007)
        });
      }

      // Memo yellow tags (upper half of center deck)
      var memoBox = { x: ctrX + 4, y: deckY + 8, w: ctrW - 8, h: Math.min(108, deckH * 0.44) };
      // Band switches (lower half of center deck)
      var switchBox = { x: ctrX + 2, y: memoBox.y + memoBox.h + 16, w: ctrW - 4, h: Math.max(76, (deckY + deckH) - (memoBox.y + memoBox.h + 20)) };

      // Right column split: cassettes (top 44%), QSL links (middle 28%), open logsheet (bottom 26%)
      var cassH = Math.max(82, deckH * 0.42);
      var cassBox = { x: rightX, y: deckY + 6, w: rightW, h: cassH };
      var linksH = Math.max(54, deckH * 0.26);
      var linksBox = { x: rightX, y: cassBox.y + cassH + 12, w: rightW, h: linksH };
      var guestBox = { x: rightX, y: linksBox.y + linksH + 12, w: rightW, h: Math.max(48, (deckY + deckH) - (linksBox.y + linksH + 14)) };

      return {
        portrait: false,
        woodW: woodW, woodH: woodH,
        fx: fx, fy: fy, fw: fw, fh: fh, pad: pad,
        dial: { x: dialX, y: dialY, w: dialW, h: dialH },
        vuL: { x: dialX, y: midY, w: vuW, h: vuH },
        vuR: { x: dialX + dialW - vuW, y: midY, w: vuW, h: vuH },
        mainKnob: { cx: knobAreaX + knobAreaW / 2, cy: midY + vuH * 0.72, r: mainKnobR },
        smallKnobs: [
          { cx: knobAreaX + knobAreaW * 0.16, cy: midY + vuH * 0.62, r: smallKnobR, label: 'GAIN', angle: -0.6 },
          { cx: knobAreaX + knobAreaW * 0.84, cy: midY + vuH * 0.62, r: smallKnobR, label: 'TONE', angle: 0.45 }
        ],
        badge: { x: badgeX, y: badgeY, w: badgeW, h: badgeH },
        strips: strips,
        memoBox: memoBox,
        switchBox: switchBox,
        cassBox: cassBox,
        linksBox: linksBox,
        guestBox: guestBox,
        deckY: deckY,
        deckH: deckH
      };
    } else {
      // Portrait mobile (390x844 etc.) — tactile vertical console, all hit targets >= 44px
      var mdial = { x: fx + pad, y: fy + pad, w: fw - pad * 2, h: Math.max(106, Math.min(126, h * 0.15)) };
      var mvuY = mdial.y + mdial.h + 12;
      var mvuGap = 10;
      var mvuW = (mdial.w - mvuGap) / 2;
      var mvuH = 74;
      var mBadge = { x: mdial.x, y: mvuY + mvuH + 12, w: mdial.w, h: 44 };
      var mStripY = mBadge.y + mBadge.h + 12;
      var mStripCount = Math.min(4, posts.length || 1);
      var mStripH = 48;
      var mStripGap = 8;
      var mStrips = [];
      for (var j = 0; j < mStripCount; j++) {
        mStrips.push({
          x: mdial.x,
          y: mStripY + j * (mStripH + mStripGap),
          w: mdial.w,
          h: mStripH,
          rot: 0
        });
      }
      var gridY = mStripY + mStripCount * (mStripH + mStripGap) + 12;
      var tileGap = 10;
      var tileW = (mdial.w - tileGap) / 2;
      var tileH = Math.max(54, Math.min(68, (fy + fh - pad - gridY - tileGap - 48) / 2));
      var mCass = { x: mdial.x, y: gridY, w: tileW, h: tileH };
      var mMemo = { x: mdial.x + tileW + tileGap, y: gridY, w: tileW, h: tileH };
      var mLinks = { x: mdial.x, y: gridY + tileH + tileGap, w: tileW, h: tileH };
      var mGuest = { x: mdial.x + tileW + tileGap, y: gridY + tileH + tileGap, w: tileW, h: tileH };
      var mSwitch = { x: mdial.x, y: gridY + (tileH + tileGap) * 2, w: mdial.w, h: Math.max(48, Math.min(60, fy + fh - pad - (gridY + (tileH + tileGap) * 2))) };

      return {
        portrait: true,
        woodW: woodW, woodH: woodH,
        fx: fx, fy: fy, fw: fw, fh: fh, pad: pad,
        dial: mdial,
        vuL: { x: mdial.x, y: mvuY, w: mvuW, h: mvuH },
        vuR: { x: mdial.x + mvuW + mvuGap, y: mvuY, w: mvuW, h: mvuH },
        mainKnob: null,
        smallKnobs: [],
        badge: mBadge,
        strips: mStrips,
        memoBox: mMemo,
        switchBox: mSwitch,
        cassBox: mCass,
        linksBox: mLinks,
        guestBox: mGuest,
        deckY: mStripY,
        deckH: (fy + fh - pad) - mStripY
      };
    }
  }

  function buildSurfaceCache(L) {
    var off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(state.w * state.dpr));
    off.height = Math.max(1, Math.round(state.h * state.dpr));
    var c = off.getContext('2d');
    c.scale(state.dpr, state.dpr);

    var w = state.w, h = state.h;
    var dark = state.dark;

    // 1. Dark roasted walnut outer cheeks
    var woodGrad = c.createLinearGradient(0, 0, w, h);
    woodGrad.addColorStop(0, dark ? '#24160f' : '#3a2417');
    woodGrad.addColorStop(0.5, dark ? '#1a0f0a' : '#2c1a10');
    woodGrad.addColorStop(1, dark ? '#120a06' : '#22130b');
    c.fillStyle = woodGrad;
    c.fillRect(0, 0, w, h);

    // Procedural walnut grain fibers
    for (var y = 0; y < h; y += 3) {
      var alpha = 0.04 + hash(y * 0.7) * 0.07;
      c.strokeStyle = hash(y * 1.9) > 0.5
        ? 'rgba(130, 82, 46,' + alpha.toFixed(3) + ')'
        : 'rgba(10, 5, 2,' + (alpha + 0.04).toFixed(3) + ')';
      c.lineWidth = 1 + hash(y * 0.3) * 1.8;
      c.beginPath();
      c.moveTo(0, y);
      for (var x = 0; x <= w; x += 60) {
        var wave = Math.sin(x * 0.008 + y * 0.03) * 2.5 + Math.cos(x * 0.003 - y * 0.015) * 1.8;
        c.lineTo(x, y + wave);
      }
      c.stroke();
    }

    // 2. Brushed champagne-aluminum (light) or gunmetal anodized aluminum (dark) faceplate
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.52)';
    c.shadowBlur = 22;
    c.shadowOffsetY = 6;
    roundedRectPath(c, L.fx, L.fy, L.fw, L.fh, 6);
    var aluGrad = c.createLinearGradient(L.fx, L.fy, L.fx + L.fw * 0.25, L.fy + L.fh);
    if (dark) {
      aluGrad.addColorStop(0, '#322f2b');
      aluGrad.addColorStop(0.35, '#292622');
      aluGrad.addColorStop(0.75, '#23201d');
      aluGrad.addColorStop(1, '#1d1a17');
    } else {
      aluGrad.addColorStop(0, '#e3ddd2');
      aluGrad.addColorStop(0.35, '#d5cec2');
      aluGrad.addColorStop(0.75, '#c6beb0');
      aluGrad.addColorStop(1, '#b6ae9f');
    }
    c.fillStyle = aluGrad;
    c.fill();
    c.restore();

    // Clip to faceplate for horizontal anisotropic brushing streaks
    c.save();
    roundedRectPath(c, L.fx, L.fy, L.fw, L.fh, 6);
    c.clip();
    for (var sy = L.fy; sy < L.fy + L.fh; sy += 2) {
      var r = hash(sy * 3.17);
      var a = dark ? (0.012 + r * 0.025) : (0.018 + r * 0.042);
      c.fillStyle = r > 0.45
        ? 'rgba(255,250,240,' + a.toFixed(3) + ')'
        : 'rgba(30,25,20,' + (a * 0.85).toFixed(3) + ')';
      c.fillRect(L.fx, sy, L.fw, 1);
    }

    // Subtle upper hairline accent rule separating meter/knob rail from cue deck
    var dividerY = L.deckY - (L.portrait ? 7 : 12);
    c.strokeStyle = dark ? 'rgba(255,235,205,0.10)' : 'rgba(40,34,26,0.16)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(L.fx + L.pad, dividerY);
    c.lineTo(L.fx + L.fw - L.pad, dividerY);
    c.stroke();
    c.strokeStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.55)';
    c.beginPath();
    c.moveTo(L.fx + L.pad, dividerY + 1);
    c.lineTo(L.fx + L.fw - L.pad, dividerY + 1);
    c.stroke();
    c.restore();

    // Beveled metallic border on faceplate
    roundedRectPath(c, L.fx + 0.5, L.fy + 0.5, L.fw - 1, L.fh - 1, 6);
    c.strokeStyle = dark ? 'rgba(255,240,215,0.16)' : 'rgba(255,252,245,0.75)';
    c.lineWidth = 1.2;
    c.stroke();

    // Corner recessed beveled screws
    var screwOffset = L.portrait ? 9 : 14;
    var screws = [
      [L.fx + screwOffset, L.fy + screwOffset],
      [L.fx + L.fw - screwOffset, L.fy + screwOffset],
      [L.fx + screwOffset, L.fy + L.fh - screwOffset],
      [L.fx + L.fw - screwOffset, L.fy + L.fh - screwOffset]
    ];
    screws.forEach(function (pt, idx) {
      drawScrew(c, pt[0], pt[1], L.portrait ? 4.5 : 6, idx * 0.9 + 0.4, dark);
    });

    // Subtle silkscreen legend along lower faceplate rim (no UI clutter, authentic hardware marks)
    if (!L.portrait) {
      c.font = '600 9.5px "Noto Sans Mono CJK SC", ui-monospace, Menlo, monospace';
      c.fillStyle = dark ? 'rgba(225,210,185,0.42)' : 'rgba(42,36,29,0.5)';
      c.textAlign = 'left';
      c.fillText('MODEL TN-21  ·  AM/FM STEREO TUNING CONSOLE', L.fx + L.pad + 150, L.fy + L.fh - 10);
      c.textAlign = 'right';
      c.fillText(data.callsign + '  ·  ' + data.stationFreq, L.fx + L.fw - L.pad, L.fy + L.fh - 9);
    }

    // Braided patch cords & coiled headphone cable (landscape)
    if (!L.portrait) {
      drawPatchCords(c, L, dark);
    }

    // Static recessed dial bezel & glass background
    drawDialBezel(c, L.dial, dark);

    // Static VU meter wells
    drawVuWell(c, L.vuL, 'LEFT · dB', dark);
    drawVuWell(c, L.vuR, 'RIGHT · dB', dark);

    return off;
  }

  function drawScrew(c, x, y, r, angle, dark) {
    c.save();
    // Recess
    c.beginPath();
    c.arc(x, y, r + 1.5, 0, Math.PI * 2);
    c.fillStyle = dark ? 'rgba(0,0,0,0.6)' : 'rgba(40,35,28,0.28)';
    c.fill();
    // Head
    var g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, dark ? '#8a8275' : '#f2ede2');
    g.addColorStop(0.65, dark ? '#544f46' : '#a8a092');
    g.addColorStop(1, dark ? '#2d2924' : '#6c665c');
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    // Slot
    c.translate(x, y);
    c.rotate(angle);
    c.strokeStyle = 'rgba(20,16,12,0.72)';
    c.lineWidth = Math.max(1.2, r * 0.24);
    c.beginPath();
    c.moveTo(-r * 0.72, 0);
    c.lineTo(r * 0.72, 0);
    c.stroke();
    c.restore();
  }

  function drawPatchCords(c, L, dark) {
    // Coiled headphone cable creeping along bottom-left corner
    c.save();
    var startX = L.fx + 4;
    var startY = L.fy + L.fh - 46;
    c.strokeStyle = 'rgba(0,0,0,0.34)';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    for (var i = 0; i <= 11; i++) {
      var tx = startX + i * 12;
      var ty = startY + 26;
      if (i === 0) c.moveTo(tx, ty + 3);
      else c.quadraticCurveTo(tx - 6, ty + (i % 2 === 0 ? -18 : 16), tx, ty + 3);
    }
    c.stroke();

    c.strokeStyle = dark ? '#181512' : '#25211d';
    c.lineWidth = 5.2;
    c.beginPath();
    for (var k = 0; k <= 11; k++) {
      var cx = startX + k * 12;
      var cy = startY + 26;
      if (k === 0) c.moveTo(cx, cy);
      else c.quadraticCurveTo(cx - 6, cy + (k % 2 === 0 ? -21 : 13), cx, cy);
    }
    c.stroke();
    // Highlight on coil ridges
    c.strokeStyle = 'rgba(255,245,230,0.16)';
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();

    // Two subtle braided cloth patch cords along right/bottom edge
    var cords = [
      { x1: L.fx + L.fw - 18, y1: L.deckY + 34, x2: L.fx + L.fw - 6, y2: L.fy + L.fh - 90, cx1: L.fx + L.fw - 42, cy1: L.deckY + 120, color: '#8b3a2b' },
      { x1: L.fx + L.fw - 26, y1: L.fy + L.fh - 62, x2: L.fx + L.fw - 10, y2: L.fy + L.fh - 28, cx1: L.fx + L.fw - 44, cy1: L.fy + L.fh - 44, color: '#2b5950' }
    ];
    cords.forEach(function (cd) {
      c.save();
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 5.5;
      c.beginPath();
      c.moveTo(cd.x1, cd.y1 + 3);
      c.quadraticCurveTo(cd.cx1, cd.cy1 + 3, cd.x2, cd.y2 + 3);
      c.stroke();

      c.strokeStyle = cd.color;
      c.lineWidth = 4;
      c.setLineDash([4, 2]);
      c.beginPath();
      c.moveTo(cd.x1, cd.y1);
      c.quadraticCurveTo(cd.cx1, cd.cy1, cd.x2, cd.y2);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    });
  }

  function drawDialBezel(c, d, dark) {
    // Deep recessed chassis frame
    c.save();
    roundedRectPath(c, d.x - 4, d.y - 4, d.w + 8, d.h + 8, 7);
    c.fillStyle = dark ? '#110f0d' : '#26211c';
    c.fill();
    c.strokeStyle = dark ? 'rgba(255,220,170,0.14)' : 'rgba(255,255,255,0.6)';
    c.lineWidth = 1;
    c.stroke();

    // Amber backlit dial glass background
    roundedRectPath(c, d.x, d.y, d.w, d.h, 4);
    var g = c.createRadialGradient(
      d.x + d.w * 0.5, d.y + d.h * 0.45, d.h * 0.12,
      d.x + d.w * 0.5, d.y + d.h * 0.5, d.w * 0.62
    );
    g.addColorStop(0, dark ? '#ffb547' : '#ffc969');
    g.addColorStop(0.55, dark ? '#d47418' : '#e68c28');
    g.addColorStop(1, dark ? '#6c2e06' : '#8f470c');
    c.fillStyle = g;
    c.fill();

    // Subtle interior bezel shadow
    c.save();
    roundedRectPath(c, d.x, d.y, d.w, d.h, 4);
    c.clip();
    var topSh = c.createLinearGradient(0, d.y, 0, d.y + 22);
    topSh.addColorStop(0, 'rgba(30,12,0,0.52)');
    topSh.addColorStop(1, 'rgba(30,12,0,0)');
    c.fillStyle = topSh;
    c.fillRect(d.x, d.y, d.w, 22);

    // Fine frequency scale ticks
    var padX = d.w < 460 ? 22 : 44;
    var scaleW = d.w - padX * 2;
    var fmY = d.y + d.h * 0.44;
    var amY = d.y + d.h * 0.74;

    // FM horizontal track
    c.strokeStyle = 'rgba(40,18,4,0.82)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(d.x + padX, fmY);
    c.lineTo(d.x + padX + scaleW, fmY);
    c.stroke();

    // FM MHz ticks (88 to 108)
    var stepPx = scaleW / 40;
    for (var i = 0; i <= 40; i++) {
      var tx = d.x + padX + i * stepPx;
      var major = i % 4 === 0;
      var mid = i % 2 === 0;
      var th = major ? 16 : (mid ? 10 : 6);
      c.strokeStyle = major ? 'rgba(32,12,2,0.92)' : 'rgba(48,20,4,0.68)';
      c.lineWidth = major ? 1.8 : 1;
      c.beginPath();
      c.moveTo(tx, fmY - th);
      c.lineTo(tx, fmY + (major ? 4 : 1));
      c.stroke();
      if (major && (d.w >= 460 || i % 8 === 0)) {
        var freqLabel = 88 + i * 0.5;
        c.font = '700 ' + (d.w < 460 ? 11 : 13) + 'px ui-monospace, Menlo, monospace';
        c.fillStyle = '#251002';
        c.textAlign = 'center';
        c.fillText(String(freqLabel), tx, fmY - th - 5);
      }
    }

    // AM/SW kHz scale
    c.strokeStyle = 'rgba(55,24,4,0.58)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(d.x + padX, amY);
    c.lineTo(d.x + padX + scaleW, amY);
    c.stroke();
    var amLabels = [530, 600, 700, 800, 1000, 1200, 1400, 1700];
    amLabels.forEach(function (val, idx) {
      var nx = d.x + padX + (idx / (amLabels.length - 1)) * scaleW;
      c.strokeStyle = 'rgba(48,20,4,0.72)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(nx, amY - 6);
      c.lineTo(nx, amY + 6);
      c.stroke();
      if (d.w >= 460 || idx % 2 === 0) {
        c.font = '600 ' + (d.w < 460 ? 9.5 : 10.5) + 'px ui-monospace, Menlo, monospace';
        c.fillStyle = 'rgba(42,18,3,0.84)';
        c.textAlign = 'center';
        c.fillText(String(val), nx, amY + 18);
      }
    });

    // Left/right scale headers
    c.font = '700 10px ui-monospace, Menlo, monospace';
    c.fillStyle = 'rgba(38,14,2,0.88)';
    c.textAlign = 'left';
    c.fillText('FM MHz', d.x + 12, d.y + 18);
    c.fillText('AM kHz', d.x + 12, amY - 12);
    c.textAlign = 'right';
    c.fillText('STEREO', d.x + d.w - 12, d.y + 18);

    // Curved glass diagonal reflection
    var refl = c.createLinearGradient(d.x, d.y, d.x + d.w * 0.45, d.y + d.h);
    refl.addColorStop(0, 'rgba(255,250,235,0.28)');
    refl.addColorStop(0.28, 'rgba(255,250,235,0.06)');
    refl.addColorStop(0.5, 'rgba(255,250,235,0)');
    c.fillStyle = refl;
    c.fillRect(d.x, d.y, d.w, d.h);
    c.restore();
    c.restore();
  }

  function drawVuWell(c, v, label, dark) {
    c.save();
    roundedRectPath(c, v.x - 3, v.y - 3, v.w + 6, v.h + 6, 5);
    c.fillStyle = dark ? '#110f0d' : '#2a241f';
    c.fill();

    // Warm cream backlit meter card
    roundedRectPath(c, v.x, v.y, v.w, v.h, 3);
    var mg = c.createRadialGradient(
      v.x + v.w * 0.5, v.y + v.h * 0.85, 8,
      v.x + v.w * 0.5, v.y + v.h * 0.5, v.w * 0.72
    );
    mg.addColorStop(0, dark ? '#f4d998' : '#fcf4de');
    mg.addColorStop(1, dark ? '#b8893f' : '#d6c396');
    c.fillStyle = mg;
    c.fill();

    // Arc scale
    var cx = v.x + v.w / 2;
    var cy = v.y + v.h * 1.18;
    var rad = v.h * 0.88;
    c.lineWidth = 1.6;
    c.strokeStyle = '#251e16';
    c.beginPath();
    c.arc(cx, cy, rad, -Math.PI * 0.72, -Math.PI * 0.39);
    c.stroke();
    c.strokeStyle = '#b92b1e';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(cx, cy, rad, -Math.PI * 0.39, -Math.PI * 0.28);
    c.stroke();

    var marks = ['-20', '-10', '-7', '-3', '0', '+3'];
    marks.forEach(function (mk, idx) {
      var ang = -Math.PI * 0.72 + (idx / (marks.length - 1)) * (Math.PI * 0.44);
      var x1 = cx + Math.cos(ang) * (rad - 5);
      var y1 = cy + Math.sin(ang) * (rad - 5);
      var x2 = cx + Math.cos(ang) * (rad + 4);
      var y2 = cy + Math.sin(ang) * (rad + 4);
      c.strokeStyle = idx >= 4 ? '#b92b1e' : '#251e16';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      if (v.w >= 170) {
        c.font = '700 8.5px ui-monospace, Menlo, monospace';
        c.fillStyle = idx >= 4 ? '#9e2116' : '#2b2319';
        c.textAlign = 'center';
        c.fillText(mk, cx + Math.cos(ang) * (rad - 13), cy + Math.sin(ang) * (rad - 13));
      }
    });

    c.font = '700 10px ui-monospace, Menlo, monospace';
    c.fillStyle = 'rgba(40,30,18,0.68)';
    c.textAlign = 'center';
    c.fillText('VU', cx, v.y + v.h * 0.64);
    c.font = '600 8px ui-monospace, Menlo, monospace';
    c.fillText(label, cx, v.y + v.h - 7);
    c.restore();
  }

  function drawKnurledKnob(c, cx, cy, r, angle, label, dark) {
    c.save();
    // Cast shadow
    c.beginPath();
    c.arc(cx + 3, cy + 7, r * 1.04, 0, Math.PI * 2);
    c.fillStyle = 'rgba(0,0,0,0.42)';
    c.fill();

    // Knurled teeth ring
    var teeth = Math.max(24, Math.round(r * 0.9));
    c.fillStyle = dark ? '#38342e' : '#6f695e';
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();

    for (var i = 0; i < teeth; i++) {
      var a = (i / teeth) * Math.PI * 2 + angle * 0.4;
      var x1 = cx + Math.cos(a) * (r * 0.87);
      var y1 = cy + Math.sin(a) * (r * 0.87);
      var x2 = cx + Math.cos(a) * (r * 1.01);
      var y2 = cy + Math.sin(a) * (r * 1.01);
      c.strokeStyle = i % 2 === 0 ? 'rgba(255,250,240,0.34)' : 'rgba(20,16,12,0.52)';
      c.lineWidth = Math.max(1.2, r * 0.04);
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    }

    // Spun aluminum cap
    var capG = c.createRadialGradient(cx - r * 0.25, cy - r * 0.28, r * 0.08, cx, cy, r * 0.84);
    if (dark) {
      capG.addColorStop(0, '#6e685f');
      capG.addColorStop(0.6, '#403c36');
      capG.addColorStop(1, '#26231f');
    } else {
      capG.addColorStop(0, '#f3efe6');
      capG.addColorStop(0.6, '#c7bfb0');
      capG.addColorStop(1, '#8c8476');
    }
    c.beginPath();
    c.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    c.fillStyle = capG;
    c.fill();
    c.strokeStyle = 'rgba(255,252,245,0.45)';
    c.lineWidth = 1;
    c.stroke();

    // Indicator notch
    var px1 = cx + Math.cos(angle) * (r * 0.34);
    var py1 = cy + Math.sin(angle) * (r * 0.34);
    var px2 = cx + Math.cos(angle) * (r * 0.78);
    var py2 = cy + Math.sin(angle) * (r * 0.78);
    c.strokeStyle = '#d9481a';
    c.lineWidth = Math.max(2.4, r * 0.065);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(px1, py1);
    c.lineTo(px2, py2);
    c.stroke();

    if (label) {
      c.font = '700 9.5px ui-monospace, Menlo, monospace';
      c.fillStyle = dark ? 'rgba(225,212,188,0.68)' : 'rgba(42,36,28,0.7)';
      c.textAlign = 'center';
      c.fillText(label, cx, cy + r + 14);
    }
    c.restore();
  }

  function renderFrame(ts) {
    if (!state.lastTs) state.lastTs = ts;
    var dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    state.time += dt;

    var L = state.layout;
    var key = [state.w, state.h, state.dpr, state.dark ? 1 : 0].join(':');
    if (key !== state.cacheKey || !state.surfaceCache) {
      state.cacheKey = key;
      state.surfaceCache = buildSurfaceCache(L);
    }

    // Spring physics for tuning needle
    var stiffness = 28;
    var damping = 8.4;
    var diff = state.targetNorm - state.needleNorm;
    state.needleVel += (diff * stiffness - state.needleVel * damping) * dt;
    state.needleNorm += state.needleVel * dt;

    // Gentle organic VU needle bounce
    var t = state.time;
    var boost = state.hoveredId ? 0.24 : 0;
    var targetL = 0.28 + Math.abs(Math.sin(t * 2.1)) * 0.24 + Math.sin(t * 5.7) * 0.07 + boost;
    var targetR = 0.30 + Math.abs(Math.cos(t * 1.9 + 0.6)) * 0.23 + Math.sin(t * 6.3 + 1.1) * 0.07 + boost;
    state.vuL += (targetL - state.vuL) * Math.min(1, dt * 8);
    state.vuR += (targetR - state.vuR) * Math.min(1, dt * 8);

    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.drawImage(state.surfaceCache, 0, 0, state.w, state.h);

    // Dynamic dial preset lamp dots & glowing red frequency needle
    var d = L.dial;
    var padX = d.w < 460 ? 22 : 44;
    var scaleW = d.w - padX * 2;
    var fmY = d.y + d.h * 0.44;
    posts.forEach(function (p, i) {
      var lx = d.x + padX + p.norm * scaleW;
      var active = state.hoveredId === ('post-' + i);
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, fmY + 12, active ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#fff1b8' : 'rgba(255, 224, 150, 0.72)';
      ctx.shadowColor = active ? '#ff4d24' : 'rgba(255,140,20,0.6)';
      ctx.shadowBlur = active ? 14 : 6;
      ctx.fill();
      ctx.restore();
    });

    // Red frequency needle
    var nx = d.x + padX + Math.max(0, Math.min(1, state.needleNorm)) * scaleW;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 58, 36, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(nx, d.y + 8);
    ctx.lineTo(nx, d.y + d.h - 8);
    ctx.stroke();

    ctx.strokeStyle = '#d92818';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(nx, d.y + 6);
    ctx.lineTo(nx, d.y + d.h - 6);
    ctx.stroke();

    // Small glowing needle tip bead
    ctx.fillStyle = '#fff5e0';
    ctx.beginPath();
    ctx.arc(nx, fmY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dynamic VU meter needles
    drawVuNeedle(ctx, L.vuL, state.vuL);
    drawVuNeedle(ctx, L.vuR, state.vuR);

    // Dynamic knurled knobs (landscape)
    if (!L.portrait && L.mainKnob) {
      drawKnurledKnob(ctx, L.mainKnob.cx, L.mainKnob.cy, L.mainKnob.r, -2.2 + state.needleNorm * 4.4, 'TUNING', state.dark);
      L.smallKnobs.forEach(function (k) {
        drawKnurledKnob(ctx, k.cx, k.cy, k.r, k.angle + (state.hoveredId ? 0.14 : 0), k.label, state.dark);
      });
    }

    ctx.restore();
    window.requestAnimationFrame(renderFrame);
  }

  function drawVuNeedle(c, v, level) {
    var clamped = Math.max(0, Math.min(1, level));
    var cx = v.x + v.w / 2;
    var cy = v.y + v.h * 1.18;
    var rad = v.h * 0.92;
    var ang = -Math.PI * 0.72 + clamped * (Math.PI * 0.44);
    c.save();
    c.beginPath();
    c.rect(v.x + 2, v.y + 2, v.w - 4, v.h - 4);
    c.clip();
    c.strokeStyle = 'rgba(0,0,0,0.22)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx + 2, cy);
    c.lineTo(cx + 2 + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    c.stroke();
    c.strokeStyle = '#1c1610';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    c.stroke();
    c.restore();
  }

  function showReadout(text, x, y) {
    if (!readoutPill) return;
    readoutPill.textContent = text;
    readoutPill.style.left = Math.max(12, Math.min(state.w - 260, x)) + 'px';
    readoutPill.style.top = Math.max(12, y) + 'px';
    readoutPill.classList.add('is-visible');
  }

  function hideReadout() {
    if (!readoutPill) return;
    readoutPill.classList.remove('is-visible');
  }

  function placeEl(el, r) {
    el.style.left = Math.round(r.x) + 'px';
    el.style.top = Math.round(r.y) + 'px';
    el.style.width = Math.round(r.w) + 'px';
    el.style.height = Math.round(r.h) + 'px';
  }

  function buildHotspots() {
    var L = state.layout;
    hotspotLayer.innerHTML = '';

    // 1. Paper cue-sheet track strips (posts)
    L.strips.forEach(function (r, idx) {
      var p = posts[idx];
      if (!p) return;
      var a = document.createElement('a');
      a.href = p.link;
      a.className = 'cue-strip';
      a.style.transform = 'rotate(' + r.rot + 'rad)';
      placeEl(a, r);
      a.innerHTML =
        '<span class="cue-tape"></span>' +
        '<span class="cue-freq">' + p.freq.toFixed(1) + '</span>' +
        '<span class="cue-title">' + escapeHtml(p.title) + '</span>';
      a.addEventListener('mouseenter', function () {
        state.hoveredId = 'post-' + idx;
        state.targetNorm = p.norm;
        showReadout('FM ' + p.freq.toFixed(1) + ' MHz · ' + p.title, L.dial.x + 24, L.dial.y + L.dial.h - 14);
      });
      a.addEventListener('mouseleave', function () {
        state.hoveredId = null;
        hideReadout();
      });
      a.addEventListener('focus', function () {
        state.hoveredId = 'post-' + idx;
        state.targetNorm = p.norm;
      });
      hotspotLayer.appendChild(a);
    });

    // 2. Riveted brushed-aluminum studio badge plate -> About
    var badge = document.createElement('a');
    badge.href = '/about/';
    badge.className = 'studio-badge';
    badge.setAttribute('aria-label', '关于演播室');
    placeEl(badge, L.badge);
    badge.innerHTML = '<span class="rivet"></span><span class="badge-text">' + escapeHtml(data.callsign) + ' · ' + escapeHtml(data.siteName) + '</span><span class="rivet"></span>';
    badge.addEventListener('mouseenter', function () {
      state.hoveredId = 'badge';
      showReadout('STUDIO PLATE · 关于 ' + data.siteName, L.badge.x, L.badge.y - 34);
    });
    badge.addEventListener('mouseleave', function () { state.hoveredId = null; hideReadout(); });
    hotspotLayer.appendChild(badge);

    // 3. Stacked labeled reel / cassette boxes -> Archives
    var cass = document.createElement('a');
    cass.href = '/archives/';
    cass.className = 'cassette-stack';
    cass.setAttribute('aria-label', '归档 · 磁带库');
    placeEl(cass, L.cassBox);
    var yrs = (data.archives || []).slice(0, 3);
    if (!yrs.length) yrs = ['2026', '2025'];
    var cassHtml = '';
    yrs.forEach(function (yr, i) {
      cassHtml += '<span class="cass-spine cass-s' + i + '"><em>' + escapeHtml(yr) + '</em><small>REEL</small></span>';
    });
    cass.innerHTML = cassHtml;
    cass.addEventListener('mouseenter', function () {
      state.hoveredId = 'archives';
      showReadout('TAPE VAULT · 归档 (' + yrs.join(' / ') + ')', L.cassBox.x - 10, L.cassBox.y - 34);
    });
    cass.addEventListener('mouseleave', function () { state.hoveredId = null; hideReadout(); });
    hotspotLayer.appendChild(cass);

    // 4. Small yellow studio talkback memo tags -> Memos
    var memo = document.createElement('a');
    memo.href = '/memos/';
    memo.className = 'memo-tag';
    memo.setAttribute('aria-label', '随记 · 通联便签');
    placeEl(memo, L.memoBox);
    memo.innerHTML = '<span class="memo-pin"></span><span class="memo-code">TALKBACK</span><span class="memo-main">随记 · ' + (data.memosCount || 0) + ' 条</span>';
    memo.addEventListener('mouseenter', function () {
      state.hoveredId = 'memos';
      showReadout('TALKBACK MEMOS · 随记便签', L.memoBox.x, L.memoBox.y - 34);
    });
    memo.addEventListener('mouseleave', function () { state.hoveredId = null; hideReadout(); });
    hotspotLayer.appendChild(memo);

    // 5. EQ / Band selector toggle switches -> Tags & Categories
    var swWrap = document.createElement('div');
    swWrap.className = 'band-switches';
    placeEl(swWrap, L.switchBox);
    var bands = data.bands || ['人声', '采样', '电台', '对谈'];
    bands.slice(0, 4).forEach(function (lbl, idx) {
      var sa = document.createElement('a');
      sa.href = idx < 2 ? '/tags/' : '/categories/';
      sa.className = 'band-switch' + (idx === state.activeBand ? ' is-on' : '');
      sa.innerHTML = '<span class="sw-lever"></span><span class="sw-label">' + escapeHtml(lbl) + '</span>';
      sa.addEventListener('mouseenter', function () {
        state.hoveredId = 'band-' + idx;
        state.activeBand = idx;
        state.targetNorm = 0.14 + idx * 0.24;
        showReadout((idx < 2 ? 'TAG BAND · ' : 'CHANNEL · ') + lbl, L.switchBox.x, L.switchBox.y - 34);
      });
      sa.addEventListener('mouseleave', function () { state.hoveredId = null; hideReadout(); });
      swWrap.appendChild(sa);
    });
    hotspotLayer.appendChild(swWrap);

    // 6. Side neighboring station QSL call-cards -> Links
    var linksEl = document.createElement('a');
    linksEl.href = '/links/';
    linksEl.className = 'qsl-card-slot';
    linksEl.setAttribute('aria-label', '友链 · 邻台 QSL 卡');
    placeEl(linksEl, L.linksBox);
    linksEl.innerHTML = '<span class="qsl-stamp">QSL</span><span class="qsl-title">邻台通联 · ' + (data.linksCount || 0) + '</span>';
    linksEl.addEventListener('mouseenter', function () {
      state.hoveredId = 'links';
      showReadout('NEIGHBORING STATIONS · 友链', L.linksBox.x - 12, L.linksBox.y - 34);
    });
    linksEl.addEventListener('mouseleave', function () { state.hoveredId = null; hideReadout(); });
    hotspotLayer.appendChild(linksEl);

    // 7. Open broadcast listener QSL logsheet -> Guestbook
    var guestEl = document.createElement('a');
    guestEl.href = '/guestbook/';
    guestEl.className = 'qsl-logsheet';
    guestEl.setAttribute('aria-label', '留言板 · 听众通联簿');
    placeEl(guestEl, L.guestBox);
    guestEl.innerHTML = '<span class="log-head">LOG</span><span class="log-title">听众通联簿</span>';
    guestEl.addEventListener('mouseenter', function () {
      state.hoveredId = 'guestbook';
      showReadout('LISTENER QSL LOG · 留言簿', L.guestBox.x - 12, L.guestBox.y - 34);
    });
    guestEl.addEventListener('mouseleave', function () { state.hoveredId = null; hideReadout(); });
    hotspotLayer.appendChild(guestEl);
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.portrait = state.w < 768;
    canvas.width = Math.max(1, Math.round(state.w * state.dpr));
    canvas.height = Math.max(1, Math.round(state.h * state.dpr));
    canvas.style.width = state.w + 'px';
    canvas.style.height = state.h + 'px';
    state.layout = computeLayout(state.w, state.h);
    buildHotspots();
  }

  // React to light/dark toggle
  var mo = new MutationObserver(function () {
    state.dark = document.documentElement.getAttribute('data-theme') === 'dark';
    state.cacheKey = '';
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('resize', resize);
  resize();
  window.requestAnimationFrame(renderFrame);
})();
