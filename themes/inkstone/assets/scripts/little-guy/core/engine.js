// little guy: a small stick figure who walks on the text of a web page.
//
// He stands on the real tops of the letters, not on the boxes around them.
// He walks, turns round at the end of a line, sits on the edge, climbs up
// and down between lines, jumps and drops. Now and then he turns a
// cartwheel, sprints and skids to a stop, trips, or throws a grappling hook
// up to a line too high to jump to. He watches the cursor, and may jump up
// and swing from it. You can pick him up by the head and throw him.
//
// Drop it in with <script src="little-guy.js" defer></script>, or call
// littleGuy.init({...}) yourself. See the README for the options.
//
// MIT License. https://github.com/mapuchuu/little-guy
import { inkstoneCharacterColors } from "./palette.js";
import { chooseDailyAction } from "./daily-actions.js";

(() => {
  "use strict";

  const DEFAULTS = {
    selector: "h1, h2, h3, h4, h5, h6, p, li, blockquote, dt, dd, figcaption",
    color: null, // null: the stable character ink color
    size: 1,
    reducedMotion: "respect", // "respect": sits still if the visitor asked for less motion. "ignore": walks anyway.
    draggable: true,
    zIndex: 9999,
    // What he does on his own. Turn any of them off with false.
    behaviors: {
      climb: true, // climbs up and down between lines
      jump: true, // jumps up to the line above
      sit: true, // sits on the end of a line
      hopOff: true, // hops off the end of a line
      cursor: true, // turns to look at the cursor
      dropIn: true, // floats in under a parachute and waves hello at the start
      cartwheel: true, // turns a cartwheel along the line
      sprint: true, // sprints, skids to a stop and teeters at the end of the line
      trip: true, // trips over his own feet now and then
      hook: true, // throws a grappling hook up to a line too high to jump to and climbs the rope
      swing: true, // jumps up to grab the cursor when it hovers just above him, swings and flips off (needs cursor)
      ragdoll: true, // flops end over end after a really hard throw
      slide: true, // skids to a stop when thrown onto a line
      dizzy: true, // sees stars after a hard landing
      panic: true, // kicks and flails when picked up, until he gives up
      fidget: true, // stretches, dances and peeks over the edge, with a few quieter fidgets
      startle: true, // hops back when you click right next to him
      brace: true, // braces himself when the page is flung by a hard scroll
      talk: true, // quietly talks to himself now and then
      poke: true, // hops with a heart and answers when poked
      call: true, // runs over when the page is double-clicked
      skittish: true, // jumps away from a fast cursor passing close by
    },
    energy: 0.5, // 0 to 1: how much he walks rather than stands and sits
    adventure: 0.5, // 0 to 1: how often he climbs, jumps and hops off
    head: null, // an image for his head: a URL, an <img> or a <canvas>
    headSize: null, // head size, 1 is the drawn head. Defaults to 1.6 with an image.
    headShape: "auto", // "circle": cut the picture into a circle. "cutout": draw it whole, for a head cut out on a see-through background. "auto": cutout if its corners are see-through.
    hat: null, // "hardhat" for a little yellow hard hat, or an image (URL, <img> or <canvas>) to sit on his head
    start: null, // an element (or a selector) for the line he drops onto. Defaults to the first line in view.
    everyLine: true, // walks on every line, his head poking up past the one above. false: only where his head fits, dropping through lines set close together.
    skin: null, // optional Inkstone skin id registered on window.littleGuySkins
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const chance = (p) => Math.random() < p;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const smooth = (k) => k * k * (3 - 2 * k);
  const mix = (a, b, k) => a.map(([x, y], i) => [x + (b[i][0] - x) * k, y + (b[i][1] - y) * k]);

  // 0 gives lo, 0.5 gives 1, 1 gives hi
  const dial = (v, lo, hi) => (v < 0.5 ? lo + (1 - lo) * v * 2 : 1 + (hi - 1) * (v - 0.5) * 2);
  const PARACHUTE_RED = "#C85843", PARACHUTE_GOLD = "#E7B95F", PARACHUTE_PAPER = "#FFF7E8";
  const PARACHUTE_HALF = 26, PARACHUTE_HEIGHT = 16, PARACHUTE_GAP = 12;
  const SELF_TALK = [
    "今天也要好好读书。",
    "红围巾真暖和。",
    "这行字写得不错。",
    "有点想吃热乎的东西。",
    "你在看什么呀？",
    "伸个懒腰再继续吧。",
    "慢慢读，不着急。",
    "我刚才是不是打了个盹？",
  ];
  const POKE_REPLIES = ["哎呀，痒！", "哈哈，被你戳到了！", "我在这里呀。", "好啦好啦，我醒了！"];
  const CALL_REPLIES = ["来啦！", "等等我，我跑过去！", "收到，马上到！"];

  function create(opts) {
    const o = Object.assign({}, DEFAULTS, opts);
    o.behaviors = Object.assign({}, DEFAULTS.behaviors, opts.behaviors);
    const S = clamp(+o.size || 1, 0.5, 3);
    let activeSkin = null;
    let skinMotion = Object.create(null);
    const getSkin = (name) => {
      const registry = window.littleGuySkins;
      return name && registry && typeof registry[name] === "object" ? registry[name] : null;
    };
    const setSkin = (name) => {
      activeSkin = getSkin(name);
      skinMotion = Object.create(null);
      if (activeSkin && typeof activeSkin.createState === "function") skinMotion = activeSkin.createState({ S });
    };
    const skinHeadroom = () => {
      const extra = activeSkin && typeof activeSkin.headroom === "function" ? +activeSkin.headroom(S) : 0;
      return Number.isFinite(extra) ? Math.max(0, extra) : 0;
    };
    setSkin(o.skin);
    const root = document.documentElement;
    const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = o.reducedMotion !== "ignore" && motionQuery.matches;

    // Every listener goes through on(), so destroy() can take them all off
    const offs = [];
    function on(target, type, fn, options) {
      target.addEventListener(type, fn, options);
      offs.push(() => target.removeEventListener(type, fn, options));
    }

    // ---- Canvas ----
    // The canvas sits in the page rather than being fixed to the screen, so a
    // scroll moves it together with the text and he can't trail behind. It
    // covers the screen plus a margin above and below and is moved as you
    // scroll. The layer around it is cut to the page's height so the canvas
    // never makes the page longer.
    const layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = `position:absolute;left:0;top:0;height:0;overflow:hidden;pointer-events:none;z-index:${o.zIndex}`;
    const cv = document.createElement("canvas");
    cv.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
    layer.appendChild(cv);
    document.body.appendChild(layer);
    const ctx = cv.getContext("2d");

    // W x CH: canvas size in CSS px. VY: its top in page coordinates.
    let W, H, CH, dpr, VY = 0, docH = 0;
    function resize() {
      dpr = devicePixelRatio || 1;
      W = root.clientWidth;
      H = innerHeight;
      CH = Math.ceil(H * 1.8);
      cv.width = W * dpr;
      cv.height = CH * dpr;
      cv.style.width = W + "px";
      cv.style.height = CH + "px";
      layer.style.width = W + "px";
    }
    resize();
    function place() {
      const y = clamp(Math.round(scrollY - H * 0.4), 0, Math.max(0, docH - CH));
      if (y !== VY) { VY = y; cv.style.transform = `translateY(${y}px)`; }
    }
    // If the body is positioned, the layer is placed relative to it, not the page
    function anchor() {
      const bs = getComputedStyle(document.body);
      let x = 0, y = 0;
      if (bs.position !== "static") {
        const r = document.body.getBoundingClientRect();
        x = r.left + scrollX + parseFloat(bs.borderLeftWidth);
        y = r.top + scrollY + parseFloat(bs.borderTopWidth);
      }
      layer.style.left = -x + "px";
      layer.style.top = -y + "px";
    }

    // ink is the outline and paper is the fill. Both belong to the character
    // rather than the page theme, so the silhouette cannot invert when the
    // surrounding light/dark palette changes.
    const character = inkstoneCharacterColors();
    let ink = character.ink, paper = character.paper;
    function pickColor() {
      paper = character.paper;
      ink = o.color == null ? character.ink : o.color;
    }

    // ---- Events ----
    const listeners = new Map();
    function emit(name, detail = {}) {
      for (const fn of listeners.get(name) || []) {
        try { fn(detail); } catch (e) { setTimeout(() => { throw e; }); } // a broken listener mustn't stop him
      }
    }

    // ---- Body ----
    // Sizes in px at size 1. The hip is the origin and y grows downward.
    const THIGH = 7 * S, SHIN = 7 * S, LEG = THIGH + SHIN, UPPER = 6.5 * S, FORE = 6.5 * S;
    const NECK = 11 * S, SHOULDER = 9.5 * S;
    const LW = Math.max(1.5, 2 * S); // line width
    const G = 2200, WALK = 30 * S;
    // The head can change size while he runs (a picture head is bigger), so
    // these are worked out again when it does
    let HS, HEAD_R, HEAD_Y, HEAD_W, TIGHT, LEDGE_GAP, HANG_ARM, HAND, HANG_L, GRIP;
    let CART_ARMS, CART_LEGS, CART_PTS, CART_D, CART_H;
    function sizeHead() {
      HS = clamp(+o.headSize || (o.head ? 1.6 : 1), 0.6, 2.5);
      HEAD_R = HEAD_W = 6.5 * S * HS;
      HEAD_Y = NECK + HEAD_R - 0.5 * S;
      TIGHT = LEG + HEAD_Y + HEAD_R + 4 * S; // least room over a line he can stand in
      LEDGE_GAP = Math.ceil(HEAD_W) + 4 * S; // where he stands below a ledge: head clear of its letters
      // Swinging from the cursor he hangs by one hand, up beside his head.
      // HAND is that hand from his hip (facing right).
      const L = UPPER + FORE;
      HANG_ARM = reach(0, -SHOULDER, -(HEAD_W + S), -SHOULDER - L * 0.82, UPPER, FORE, true);
      const [u, f] = HANG_ARM, ex = UPPER * Math.sin(u), ey = -SHOULDER + UPPER * Math.cos(u);
      HAND = [ex + FORE * Math.sin(u + f), ey + FORE * Math.cos(u + f)];
      HANG_L = Math.hypot(...HAND);
      // On the rope his hands are just in front of his face, as high as the
      // arms reach from there
      const gx = Math.min(HEAD_W + S, 0.92 * L);
      GRIP = [gx, -SHOULDER - Math.min(8.9 * S, Math.sqrt(Math.max(0, (0.92 * L) ** 2 - gx * gx)))];
      cartShape();
    }
    sizeHead();

    // ---- Ground: the real top of every letter, in page coordinates ----
    // The browser only gives a box per character, whose top sits above the
    // letter. Each glyph is drawn once off screen and scanned column by column
    // for the top of its ink, so an "h" is tall only over its stem and
    // x-height over its shoulder, a "T" is tall across its bar, and so on.
    const mcv = document.createElement("canvas");
    const mctx = mcv.getContext("2d", { willReadFrequently: true });
    const glyphCache = new Map();
    const GS = 4; // scan at 4x for sub-pixel tops
    function glyph(font, ch) {
      const key = font + "\u0000" + ch;
      let v = glyphCache.get(key);
      if (v) return v;
      mctx.font = font;
      const m = mctx.measureText(ch);
      const asc = m.actualBoundingBoxAscent, pad = 3;
      const w = Math.ceil(m.width + Math.max(0, m.actualBoundingBoxRight - m.width)) + pad * 2;
      const h = Math.ceil(asc + Math.max(0, m.actualBoundingBoxDescent)) + pad * 2;
      let runs = null;
      if (w > 0 && h > 0 && w < 200 && h < 200) {
        mcv.width = w * GS;
        mcv.height = h * GS;
        mctx.setTransform(GS, 0, 0, GS, 0, 0);
        mctx.font = font;
        mctx.textBaseline = "alphabetic";
        mctx.fillText(ch, pad, pad + asc);
        const d = mctx.getImageData(0, 0, mcv.width, mcv.height).data, W4 = mcv.width;
        runs = [];
        for (let c = 0; c < w; c++) {
          // First row from the top with solid ink anywhere in this pixel column
          let top = -1;
          for (let y = 0; y < mcv.height && top < 0; y++) {
            for (let k = 0; k < GS; k++) if (d[(y * W4 + c * GS + k) * 4 + 3] > 110) { top = y; break; }
          }
          if (top < 0) continue;
          const ht = pad + asc - top / GS, x = c - pad; // height above the baseline, x from the glyph's origin
          const last = runs[runs.length - 1];
          // Columns of about the same height make one run
          if (last && last[1] === x && Math.abs(last[2] - ht) < 0.8) { last[1] = x + 1; last[2] = Math.max(last[2], ht); }
          else runs.push([x, x + 1, ht]);
        }
        if (!runs.length) runs = null;
      }
      v = [asc, m.fontBoundingBoxAscent, runs];
      glyphCache.set(key, v);
      return v;
    }

    // plats: one per line of text, with segs, the letter tops along it.
    // floor: the bottom of the page.
    let plats = [], floor = { floor: true, l: 6, r: 600, y: 600 };

    // ---- Measuring the page, without stalling it ----
    // Reading every letter's box is the slow part: about a microsecond a
    // letter, so a quarter of a second on a long article. So each element's
    // lines are kept, with the box, text and position they were measured at.
    // When the page changes, an element that's the same size with the same
    // text has only moved, and its lines are shifted along with it. Anything
    // new or changed near the screen (or near him) is measured straight away;
    // the rest a few milliseconds at a time while the browser is idle.
    let cache = new WeakMap(), order = [], queue = [], queued = false;
    function measureEl(el) {
      const sx = scrollX, sy = scrollY, out = [];
      const range = document.createRange();
      const lines = [];
      const lineAt = (base) => {
        let L = lines.find((L) => Math.abs(L.base - base) < 4);
        if (!L) lines.push((L = { base, segs: [] }));
        return L;
      };
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.textContent;
        if (!text.trim()) continue;
        const cs = getComputedStyle(n.parentElement);
        if (cs.visibility === "hidden") continue;
        const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        for (let i = 0; i < text.length; ) {
          const len = text.codePointAt(i) > 0xffff ? 2 : 1;
          const ch = text.slice(i, i + len);
          if (!/\s/.test(ch)) {
            range.setStart(n, i);
            range.setEnd(n, i + len);
            const q = range.getClientRects()[0];
            if (q && q.width > 0.5) {
              const [asc, fontAsc, runs] = glyph(font, ch);
              const base = q.top + fontAsc, L = lineAt(base);
              if (!runs) L.segs.push({ l: q.left + sx, r: q.right + sx, top: base - asc + sy });
              // The letter's outline, a run at a time, kept inside its box
              else for (const [a, b, ht] of runs) {
                const l = Math.max(q.left, q.left + a), r = Math.min(q.right, q.left + b);
                if (r - l > 0.2) L.segs.push({ l: l + sx, r: r + sx, top: base - ht + sy });
              }
            }
          }
          i += len;
        }
      }
      // Inline images are ground too
      for (const img of el.querySelectorAll("img")) {
        const q = img.getBoundingClientRect();
        if (!q.width) continue;
        const L = lines.find((L) => L.base > q.top - 2 && L.base < q.bottom + 6);
        if (L) L.segs.push({ l: q.left + sx, r: q.right + sx, top: q.top + sy });
      }
      for (const L of lines) {
        if (!L.segs.length) continue;
        L.segs.sort((a, b) => a.l - b.l);
        // The line's usual letter height (x-height, mostly): where his feet prefer to go
        const tops = L.segs.map((g) => g.top).sort((a, b) => a - b);
        out.push({
          xh: tops[Math.floor(tops.length * 0.6)],
          el,
          l: L.segs[0].l,
          r: Math.max(...L.segs.map((g) => g.r)),
          y: tops[0],
          base: L.base + sy,
          segs: L.segs,
        });
      }
      return out;
    }
    // Lines that have moved by (dx, dy): shift them in place
    function shift(lines, dx, dy) {
      for (const p of lines) {
        p.l += dx; p.r += dx; p.y += dy; p.base += dy; p.xh += dy;
        for (const g of p.segs) { g.l += dx; g.r += dx; g.top += dy; }
      }
    }
    function remember(el, q) {
      cache.set(el, { w: q.width, h: q.height, text: el.textContent, x: q.left + scrollX, y: q.top + scrollY, lines: measureEl(el) });
    }
    function collect() {
      plats = [];
      for (const el of order) { const c = cache.get(el); if (c) for (const p of c.lines) plats.push(p); }
    }
    function measure() {
      const sx = scrollX, sy = scrollY, H = innerHeight;
      // Near: on screen or a screen either side, or around him
      const near = (top, bottom) => (bottom > sy - H && top < sy + 2 * H) || (s.plat !== null && bottom > s.y - H && top < s.y + H);
      order = [];
      queue = [];
      for (const el of document.querySelectorAll(o.selector)) {
        // Text inside another matched element is measured with that one
        if (el.parentElement && el.parentElement.closest(o.selector)) continue;
        // Skip text that isn't shown
        if (el.closest("details:not([open])") && !el.closest("summary")) continue;
        if (el.checkVisibility && !el.checkVisibility()) continue;
        if (layer.contains(el)) continue;
        order.push(el);
        const q = el.getBoundingClientRect(), x = q.left + sx, y = q.top + sy, c = cache.get(el);
        if (c && c.w === q.width && c.h === q.height && c.text === el.textContent) {
          if (x !== c.x || y !== c.y) { shift(c.lines, x - c.x, y - c.y); c.x = x; c.y = y; }
        } else if (near(y, y + q.height)) remember(el, q);
        else { cache.delete(el); queue.push(el); }
      }
      collect();
      pickColor();
      anchor();
      layer.style.height = "0px";
      docH = Math.max(root.scrollHeight, innerHeight);
      layer.style.height = docH + "px";
      floor = { floor: true, l: 6, r: root.clientWidth - 6, y: docH - 2 };
      rebind();
      wake();
      if (queue.length && !queued) { queued = true; later(work); }
    }
    const later = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 30));
    // The far-off elements, a few milliseconds at a time
    function work() {
      queued = false;
      if (dead) return;
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 6) {
        const el = queue.shift();
        if (el.isConnected) remember(el, el.getBoundingClientRect());
      }
      collect();
      if (queue.length) { queued = true; later(work); }
    }
    // Text that changes without the page changing size (a single-page app
    // swapping its content, say) is caught here. Many changes at once are
    // dealt with together on the next frame.
    let remeasure = false;
    function soon() {
      if (remeasure || dead) return;
      remeasure = true;
      requestAnimationFrame(() => { remeasure = false; if (!dead) measure(); });
    }

    // Height of the ground under x: the tallest letter under his feet,
    // bridging the small gaps between words
    function surface(p, x, hw = 3) {
      if (p.floor) return p.y;
      let best = Infinity, left = null, right = null;
      for (const g of p.segs) {
        if (g.r < x - hw) { left = g; continue; }
        if (g.l > x + hw) { right = g; break; }
        best = Math.min(best, g.top);
      }
      if (best === Infinity) best = Math.min(left ? left.top : Infinity, right ? right.top : Infinity);
      return best === Infinity ? p.y : best;
    }

    // What a foot in the air has to clear at x: the tallest letter right
    // there. Over the narrow gap between two letters, the taller of them.
    // Over a space between words, nothing.
    function clearance(p, x, hw = 1) {
      if (p.floor) return p.y;
      let best = Infinity, left = null, right = null;
      for (const g of p.segs) {
        if (g.r < x - hw) { if (!left || g.r > left.r) left = g; continue; }
        if (g.l > x + hw) { right = g; break; }
        best = Math.min(best, g.top);
      }
      if (best === Infinity && left && right && right.l - left.r < 5 * S) best = Math.min(left.top, right.top);
      return best;
    }

    // Space between the ground under x and the line of text above it
    function headroom(p, x) {
      const top = surface(p, x);
      let above = -Infinity;
      for (const q of plats) {
        if (q === p || q.base >= top - 1 || q.r < x - 8 || q.l > x + 8) continue;
        above = Math.max(above, q.base);
      }
      return above === -Infinity ? Infinity : top - (above + 4);
    }
    const roomy = (p, x) => p.floor || headroom(p, x) >= (o.everyLine ? 0 : TIGHT) + skinHeadroom();

    // After a layout change, put him back on the same line of the same element
    function remeasured(old) {
      if (!old || old.floor || plats.includes(old)) return old;
      const same = plats.filter((q) => q.el === old.el);
      return same.length ? same.reduce((a, b) => (Math.abs(b.y - old.y) < Math.abs(a.y - old.y) ? b : a)) : old;
    }
    function rebind() {
      // A hook or a climb in progress keeps hold of its line
      if (s.hk) {
        const a = s.hk.p, b = remeasured(a);
        if (b !== a) { s.hk.A.y += b.y - a.y; s.hk.p = b; }
      }
      if (s.cl) {
        const a = s.cl.p, b = remeasured(a);
        if (b !== a && s.mode === "climb") { const d = b.y - a.y; s.cl.hy += d; for (const k of s.cl.keys || []) k.y += d; }
        s.cl.p = b;
        if (s.cl.top) s.cl.top = remeasured(s.cl.top);
      }
      const old = s.plat;
      if (!old) return;
      let p = floor;
      if (old.floor && floor.y > old.y + 1) { fallFree(); return; } // page grew: free fall
      if (!old.floor) {
        const same = plats.filter((q) => q.el === old.el);
        if (!same.length) { fallFree(); return; }
        p = same.reduce((a, b) => (Math.abs(b.y - old.y) < Math.abs(a.y - old.y) ? b : a));
      }
      s.plat = p;
      if (s.mode === "sit") { s.x = edgeX(p, s.dir); s.y = surface(p, s.x, 2); }
      else { s.x = clamp(s.x, p.l + 3, p.r - 3); s.y = surface(p, s.x) - LEG; }
      s.gt = null;
    }

    // ---- State ----
    const s = {
      mode: "none", // walk | idle | sit | crouch | parachute | air | land | climb | held
      x: 0, y: 0, vx: 0, vy: 0, dir: 1, rot: 0, w: 0,
      t: 0, modeT: 0, timer: 0, kind: "stand",
      plat: null, target: null, intent: null, after: null, cl: null, ax: 0,
      blinkT: 3, lastMove: -99, lastNotice: -99, lookAt: null,
      gaze: 0, watchUntil: 0, watchNext: 0, floorT: 0, heldT: 0,
      ikH: 0, ikT: 0, ikG: null, ikV: null, gt: null, blend: null, lastP: null, lastPT: -9,
      // What drives his choices: tired builds up as he walks and goes as he
      // rests; platT is how long he's been on this line, and he gets bored of it
      tired: 0, platT: 0, task: null, bubble: null, headPt: null,
      run: false, dashT: 0, skidA: 0, cartPiv: 0, hk: null, hands: null, spin: 0, spinDir: 1,
      hangT: 0, px: 0, py: 0, pvx: 0, pvy: 0, lastGrab: -99, tb: null, thrown: false,
      impact: 0, landT: 0, sweatT: 0, braceAt: -99, lastStartle: -99, bubOff: null, bubNext: 0,
      para: null, greet: false,
      emote: null, lastPoke: -99, lastSkitter: -99, talkNext: rand(10, 19), sneezed: false,
    };

    // The energy and adventure options, moved by how tired and bored he is
    const energy = () => clamp(o.energy - 0.45 * s.tired, 0, 1);
    const adventure = () => clamp(o.adventure + clamp((s.platT - 25) / 80, 0, 0.35), 0, 1);
    const can = (b) => o.behaviors[b] !== false;

    function setMode(m) {
      // Remember the pose he's in, to ease out of it
      s.blend = s.lastP && s.t - s.lastPT < 0.1 ? s.lastP : null;
      const was = s.mode;
      s.mode = m;
      s.modeT = 0;
      s.run = false;
      // Only flight and held poses carry their own momentum. Ground poses are
      // driven by their gait and must not leave a stale speed on the scarf.
      if (!["air", "parachute", "held", "hang", "hook", "climb", "tumble"].includes(m)) {
        s.vx = 0;
        s.vy = 0;
      }
      if (was === "parachute" && m !== "parachute") {
        s.para = null;
        if (m !== "land") s.greet = false; // picked up or otherwise interrupted
      }
      if (was !== m) emit("mode", { mode: m, was });
    }
    function stand(p) {
      if (p !== s.plat) s.platT = 0;
      s.plat = p;
      s.y = surface(p, s.x) - LEG;
    }
    function edgeX(p, dir) { return dir > 0 ? p.r - 6 * S : p.l + 6 * S; } // seat: hips well onto the last letter
    function setEmote(kind, duration = 1) {
      s.emote = { kind, at: s.t, until: s.t + duration };
    }
    function idle(kind, dur) {
      setMode("idle"); s.kind = kind; s.timer = dur ?? rand(1.2, 3.5) * dial(energy(), 1.8, 0.5);
      s.sneezed = false;
      // Action-bound symbols belong to their pose. A poke's heart is allowed
      // to finish floating after he lands and returns to a quiet stance.
      if (s.emote && ((s.emote.kind === "note" && kind !== "dance") || (s.emote.kind === "sleep" && kind !== "sleep"))) s.emote = null;
      if (kind === "dance") setEmote("note", s.timer);
      if (kind === "sleep") setEmote("sleep", s.timer);
    }
    // Wake from the deliberate sleep pose. Other animation-frame wake-ups keep
    // their existing name (wake) and are unrelated to the character's eyes.
    const sleeping = () => s.mode === "idle" && s.kind === "sleep";
    function wakeCharacter(reason = "command", reply = false) {
      if (!sleeping()) return false;
      if (s.task && s.task.kind === "sleep") done(false);
      s.emote = null;
      idle("stand", 0.55);
      emit("wake", { reason });
      if (reply) speak("唔…我醒啦。", 1.6, reason);
      return true;
    }
    function walkOn(dir, dur, fast = false) {
      setMode("walk");
      if (dir) s.dir = dir;
      s.timer = dur ?? rand(2, 6) * dial(energy(), 0.6, 1.6);
      s.run = !!fast;
      s.dashT = 0;
    }
    function sitAtEdge(dur) {
      setMode("sit");
      s.x = edgeX(s.plat, s.dir);
      s.y = surface(s.plat, s.x, 2);
      s.intent = null;
      s.timer = dur ?? rand(6, 14) * dial(energy(), 1.6, 0.5);
      emit("sit", { element: s.plat.el });
    }
    function crouchThen(fn, dur = 0.16, kind = null) { setMode("crouch"); s.timer = dur; s.after = fn; s.crouchKind = kind; }
    // Jump so the hips reach (tx, ty) after T seconds
    function jumpTo(tx, ty, T, target) {
      setMode("air");
      s.plat = null;
      const dy = ty - s.y;
      // A downward move can be given a longer T by launching upward first.
      // That arc is fine on an open page, but near the top it can touch the
      // ceiling; the bounce then alters the flight and misses the target line.
      // Cap T so the peak stays just below the ceiling.
      if (dy > 0) {
        const ceil = HEAD_Y + HEAD_R + 2;
        const safeRise = Math.sqrt(2 * G * Math.max(0, s.y - ceil - 1));
        const v0 = -safeRise;
        const safeT = (-v0 + Math.sqrt(v0 * v0 + 2 * G * dy)) / G;
        if (T > safeT) T = safeT;
      }
      s.vx = (tx - s.x) / T;
      s.vy = dy / T - 0.5 * G * T;
      if (Math.abs(s.vx) > 5) s.dir = Math.sign(s.vx);
      s.target = target;
      emit("jump");
    }
    function fallFree() { setMode("air"); s.plat = null; s.target = null; s.intent = null; }

    // How far the canopy sits above his hips. The opening uses the same value
    // as the drawing so it can enter with the whole dome in view.
    const parachuteLift = () => HEAD_Y + HEAD_R + skinHeadroom() + (PARACHUTE_GAP + PARACHUTE_HEIGHT) * S;

    function startParachute(p, x, top, opts = {}) {
      const opening = opts.opening !== false;
      const bottom = surface(p, x) - LEG;
      const fall = Math.max((opening ? 80 : 30) * S, bottom - top);
      setMode("parachute");
      s.plat = null;
      s.target = p;
      s.intent = null;
      s.vx = s.vy = s.rot = s.w = 0;
      s.para = {
        p, x, top, bottom,
        fromX: opts.fromX ?? x,
        duration: opening
          ? clamp(fall / (76 * S), 2.3, 5.2)
          : clamp(fall / (170 * S), 0.75, 3.1),
      };
      s.greet = opening;
    }

    // A canopy descent: it drifts side to side, carries him from his takeoff
    // column to the chosen one, slows upright for the last stretch and sets
    // him gently on the target line. Opening uses the same motion from a
    // stationary column; a called descent glides across while it falls.
    function parachute(dt) {
      const q = s.para;
      if (!q) { fallFree(); return; }
      const k = clamp(s.modeT / q.duration, 0, 1);
      const settle = smooth(clamp((k - 0.7) / 0.3, 0, 1));
      const drift = Math.sin(s.modeT * 1.65) * 11 * S * (1 - 0.72 * settle);
      s.x = q.fromX + (q.x - q.fromX) * smooth(k) + drift;
      s.y = q.top + (q.bottom - q.top) * k + Math.sin(s.modeT * 2.5) * 1.5 * S * (1 - k);
      s.vy = Math.max(1, (q.bottom - q.top) / q.duration);
      s.rot = Math.sin(s.modeT * 1.4) * 0.045 * (1 - 0.8 * settle);
      if (k >= 1) {
        s.x = q.x;
        s.y = surface(q.p, s.x) - LEG;
        land(q.p);
      }
    }

    function startDaily(action) {
      const p = s.plat;
      if (!p) return false;
      const dir = chance(0.38) ? -s.dir : s.dir;
      switch (action) {
        case "walk":
          walkOn(dir, rand(2.4, 5.4) * dial(energy(), 0.7, 1.3));
          return true;
        case "run":
          if (can("sprint") && trySprint(dir)) return true;
          break;
        case "sit":
          if (can("sit") && !p.floor) {
            const [lo, hi] = bounds(p);
            const go = hi - s.x <= s.x - lo ? 1 : -1;
            s.dir = go;
            if ((go > 0 ? hi - s.x : s.x - lo) > 9 * S) {
              s.intent = "sit";
              walkOn(go, Infinity);
            } else sitAtEdge(rand(3.5, 7.5) * dial(energy(), 1.3, 0.65));
            return true;
          }
          break;
        case "wave":
          idle("wave", rand(1.7, 2.3));
          emit("wave", { source: "daily" });
          return true;
        case "stretch":
          if (can("fidget")) {
            idle("stretch", rand(1.8, 2.4));
            emit("fidget", { kind: "stretch" });
            return true;
          }
          break;
        case "dance":
          if (can("fidget")) {
            idle("dance", rand(2.4, 3.8));
            emit("fidget", { kind: "dance" });
            return true;
          }
          break;
      }
      return false;
    }

    // Exploration and the quieter fidgets stay possible, but at a low rate so
    // the six everyday actions remain the readable rhythm of the character.
    function tryPreferredExploration() {
      const adv = dial(adventure(), 0.2, 2.2);
      if (can("climb") && chance(0.24 * adv) && tryClimb()) return true;
      if (can("jump") && chance(0.18 * adv) && tryJumpUp()) return true;
      if (can("hook") && chance(0.025 * adv) && tryHook()) return true;
      if (can("cartwheel") && chance(0.08 * adv) && tryCartwheel()) return true;
      if (can("fidget") && chance(0.18 * adv)) { fidget(); return true; }
      return false;
    }

    function choose() {
      const fl = s.plat && s.plat.floor;
      if (reduce) { idle("stand", Infinity); return; }
      // At the bottom of the page he looks about for a bit, then heads back up.
      // This one ignores the jump option, or he'd be stuck down there.
      if (fl && s.t > s.floorT && tryLeapUp()) return;
      const adv = dial(adventure(), 0.2, 2.2);
      if (chance(clamp(0.075 * adv, 0, 0.3)) && tryPreferredExploration()) return;
      const action = chooseDailyAction({
        energy: energy(),
        canRun: can("sprint"),
        canSit: can("sit") && !fl,
        canFidget: can("fidget"),
      });
      if (!startDaily(action) && action !== "walk") startDaily("walk");
    }
    // Full of beans he dances and taps his foot more; tired, he yawns and stretches
    function fidget() {
      const e = energy();
      const w = {
        stretch: dial(e, 1.6, 0.7), scratch: 1, tap: dial(e, 0.6, 1.4), sneeze: 0.5,
        dance: dial(e, 0.2, 2.5), yawn: dial(e, 3, 0.15), read: 0.65, sleep: dial(e, 1.25, 0.08),
      };
      let r = Math.random() * Object.values(w).reduce((a, b) => a + b);
      let kind = "scratch";
      for (const k in w) if ((r -= w[k]) < 0) { kind = k; break; }
      const duration = {
        stretch: rand(1.8, 2.3), scratch: rand(1.2, 2), tap: rand(1.5, 3), sneeze: 1.6,
        dance: rand(2, 3.5), yawn: 2.2, read: rand(2.8, 4.6),
        sleep: e < 0.25 ? rand(5.5, 9) : rand(3, 5),
      }[kind];
      idle(kind, duration);
      emit("fidget", { kind });
    }

    const bounds = (p) => [p.l + 3, p.r - 3];

    function atEdge() {
      const p = s.plat;
      emit("edge", { element: p.el || null });
      if (s.intent === "sit") {
        s.intent = null;
        sitAtEdge(rand(3.5, 7.5) * dial(energy(), 1.3, 0.65));
        return;
      }
      if (s.task && s.task.kind === "sit") { sitAtEdge(s.task.dur); done(true); return; }
      if (s.task) { idle("look", 0.3); return; } // off course: the task works it out again
      if (p.floor) { s.dir *= -1; idle("look", rand(0.6, 1.4)); return; }
      const adv = dial(adventure(), 0.15, 2.2);
      if (can("climb") && chance(0.3 * adv) && tryClimbDown()) return;
      // Sit, turn round, hop off or peek over the edge, weighted by his mood
      const w = [can("sit") ? 0.4 * dial(energy(), 1.6, 0.4) : 0, 0.35, can("hopOff") ? 0.25 * adv : 0, can("fidget") ? 0.12 : 0];
      let r = Math.random() * (w[0] + w[1] + w[2] + w[3]);
      if ((r -= w[0]) < 0) sitAtEdge();
      else if ((r -= w[1]) < 0) { s.dir *= -1; idle("look", rand(0.6, 1.4)); }
      else if ((r -= w[2]) < 0) crouchThen(() => { fallFree(); s.vx = s.dir * rand(60, 110); s.vy = -rand(260, 380); emit("jump"); }); // hop off
      else { idle("peek", rand(1, 1.8)); emit("fidget", { kind: "peek" }); }
    }

    // ---- Cartwheel: arms up, then hand, hand, foot, foot along the line ----
    // During the turn he's a rigid star that rolls over whichever hand or
    // foot is touching the letters, so nothing slides.
    const CART_IN = 0.3, CART_ROLL = 0.95, CART_OUT = 0.45; // arms up, turn, land
    // The star's shape. Arms up and out, wide enough that his hands show
    // past his head (it depends on the head's size, so sizeHead calls this).
    function cartShape() {
      const L = UPPER + FORE, u = clamp(Math.PI - Math.asin(Math.min(0.97, (HEAD_W + 6 * S) / L)), 1.8, 2.45);
      CART_ARMS = [[u, 0], [-u, 0]];
      CART_LEGS = [[0.7, 0], [-0.7, 0]];
      CART_PTS = [
        ...CART_LEGS.map(([th]) => [LEG * Math.sin(th), LEG * Math.cos(th)]),
        ...CART_ARMS.map(([a]) => [L * Math.sin(a), -SHOULDER + L * Math.cos(a)]),
      ];
      CART_H = LEG - Math.min(...CART_PTS.map((q) => q[1])); // the star's height, feet to hands
      // How far one turn carries him on flat ground
      let x = 0, piv = 0, prev = 0;
      for (let i = 1; i <= 360; i++) {
        const r = (i / 360) * Math.PI * 2;
        x += cartPt(piv, prev, 1)[0] - cartPt(piv, r, 1)[0];
        let low = -Infinity;
        for (let j = 0; j < CART_PTS.length; j++) { const y = cartPt(j, r, 1)[1]; if (y > low) { low = y; piv = j; } }
        prev = r;
      }
      CART_D = x;
    }
    // Going over, his chin tucks toward his chest: the head turns about the
    // top of his neck. Whatever of it still reaches past his hands lifts him a
    // little off them rather than pushing his head through the letters.
    const cartTuck = (rot) => 0.95 * Math.sqrt(Math.max(0, -Math.cos(rot))) + 0.2 * Math.abs(Math.sin(rot));
    function cartHead(rot) {
      const a = cartTuck(rot), L = HEAD_Y - S - NECK; // the head sits 1px low in the star (see pose)
      const x = L * Math.sin(a) * s.dir, y = -NECK - L * Math.cos(a), c = Math.cos(rot), sn = Math.sin(rot);
      return [x * c - y * sn, x * sn + y * c];
    }
    // Point i of the star relative to the hip, at rotation rot
    function cartPt(i, rot, dir = s.dir) {
      const [x, y] = CART_PTS[i], bx = x * dir, c = Math.cos(rot), sn = Math.sin(rot);
      return [bx * c - y * sn, bx * sn + y * c];
    }
    function tryCartwheel() {
      const p = s.plat;
      if (!p || reduce) return false;
      const [lo, hi] = bounds(p);
      for (const dir of [s.dir, -s.dir]) {
        const end = s.x + dir * (CART_D + 6 * S);
        if (end < lo + 3 || end > hi - 3) continue;
        // Room overhead for the star all the way along (his head tucks in)
        if ([0, 0.25, 0.5, 0.75, 1].some((k) => headroom(p, s.x + dir * CART_D * k) < CART_H)) continue;
        // Flat ground where he comes down, or he'd finish the star up on a
        // capital or a tall letter and then sink off it
        const land = s.x + dir * CART_D, tops = [];
        for (let x = land - 12 * S; x <= land + 12 * S; x += 2 * S) tops.push(surface(p, x, 1));
        if (Math.max(...tops) - Math.min(...tops) > 2.5 * S || inGap(p, land)) continue;
        s.dir = dir;
        setMode("cartwheel");
        s.cartPiv = 0; // starts rolling over his front foot
        emit("cartwheel", { direction: dir > 0 ? "right" : "left" });
        return true;
      }
      return false;
    }
    function cartwheel(dt) {
      const t = s.modeT, p = s.plat;
      if (t < CART_IN || t >= CART_IN + CART_ROLL) {
        s.rot = 0;
        // Coming out of the star he's higher than standing height: settle
        // down onto his feet rather than drop in one frame
        s.y += (surface(p, s.x) - LEG - s.y) * Math.min(1, dt * 16);
        if (t >= CART_IN + CART_ROLL + CART_OUT) idle("stand", rand(0.5, 1));
        return;
      }
      const k = (t - CART_IN) / CART_ROLL;
      const e = 0.45 * k + 0.55 * (0.5 - 0.5 * Math.cos(Math.PI * k)); // eases in and out
      const r = s.dir * Math.PI * 2 * e;
      s.x += cartPt(s.cartPiv, s.rot)[0] - cartPt(s.cartPiv, r)[0]; // pivot stays put
      s.rot = r;
      let best = Infinity;
      for (let j = 0; j < CART_PTS.length; j++) {
        const [px, py] = cartPt(j, r);
        const y = surface(p, s.x + px, 1) - py;
        if (y < best) { best = y; s.cartPiv = j; }
      }
      const [hx, hy] = cartHead(r);
      s.y = Math.min(best, surface(p, s.x + hx, HEAD_W) - hy - HEAD_R - 0.5 * S);
    }

    // ---- Sprint: a burst of speed, then a skid, and a wobble at the end of the line ----
    const RUN = WALK * 3.4;
    function trySprint(dir) {
      const p = s.plat;
      if (!p || reduce) return false;
      const [lo, hi] = bounds(p);
      if (hi - lo < 140 * S) return false;
      // The way with more line ahead, if this way is short
      if ((dir > 0 ? hi - s.x : s.x - lo) < 70 * S) dir = -dir;
      if ((dir > 0 ? hi - s.x : s.x - lo) < 70 * S) return false;
      walkOn(dir, rand(1.2, 2.5));
      s.run = true;
      s.dashT = 0;
      emit("sprint");
      return true;
    }
    // Heels dug in: slows at a steady rate to stop dist further on
    function startSkid(dist) {
      setMode("skid");
      s.vx = s.dir * RUN;
      s.skidA = (RUN * RUN) / (2 * Math.max(4 * S, dist));
      emit("skid");
    }
    function skid(dt) {
      const v = Math.abs(s.vx) - s.skidA * dt;
      const [lo, hi] = bounds(s.plat);
      if (v <= 0 || (s.dir > 0 ? s.x >= hi : s.x <= lo)) {
        s.x = clamp(s.x, lo, hi);
        s.vx = 0;
        // Right at the end of a line: a wobble on the brink. The floor has nothing to fall off.
        if (!s.plat.floor && (s.dir > 0 ? hi - s.x : s.x - lo) < 8 * S) idle("teeter", rand(1.1, 1.6));
        else idle("look", rand(0.6, 1));
        return;
      }
      // Text too low overhead for his head: stop short of it
      if (!roomy(s.plat, s.x + s.dir * 3 * S)) { s.vx = 0; idle("look", rand(0.6, 1)); return; }
      s.vx = s.dir * v;
      s.x += s.vx * dt;
      if (chance(dt * 25)) puff(s.x + s.dir * 4 * S, s.y + LEG, -s.dir * rand(10, 40), -rand(30, 70));
    }
    // After a teeter: sometimes over he goes, otherwise back from the edge
    function endTeeter() {
      if (chance(0.3)) { fallFree(); s.vx = s.dir * 50; s.vy = -120; return; }
      s.dir *= -1;
      walkOn(s.dir, rand(1, 3));
    }

    // ---- Trip over his own feet now and then ----
    function trip() {
      setMode("stumble");
      emit("trip");
    }
    function stumble(dt) {
      const k = s.modeT / 0.7;
      s.x = clamp(s.x + s.dir * WALK * 0.7 * Math.max(0, 1 - k) * dt, ...bounds(s.plat));
      if (k >= 1) idle("look", 0.6);
    }

    // ---- Climbing onto the line above, from just past the end of it ----
    // He grabs the last letter, hangs, pulls up, gets a knee over and stands.
    function clear(x, top, bottom, skip) {
      return !plats.some((q) => !skip.includes(q) && q.r > x - 9 * S && q.l < x + 9 * S && q.base > top && q.y < bottom);
    }
    function tryClimb() {
      const cur = s.plat;
      if (!cur) return false;
      const [lo, hi] = bounds(cur), opts = [];
      for (const p of plats) {
        if (p === cur || p.r - p.l < 30) continue;
        for (const e of [1, -1]) {
          const edge = e > 0 ? p.r : p.l, xs = edge + e * LEDGE_GAP;
          if (xs < lo || xs > hi || Math.abs(xs - s.x) > 240) continue;
          const hy = surface(p, edge - e * 3, 2), feet = surface(cur, xs), h = feet - hy;
          if (h < 22 * S || h > 66 * S || !roomy(p, edge - e * 12 * S) || !roomy(p, edge - e * 4 * S)) continue; // room to get his head over
          if (!clear(xs, hy - 12 * S, feet - 1, [p, cur])) continue; // nothing else in the way
          let ok = true; // the walk there mustn't drop him through his line
          for (let x = s.x; Math.abs(x - xs) > 10; x += Math.sign(xs - x) * 6) if (!roomy(cur, x)) { ok = false; break; }
          if (ok) opts.push({ p, e, edge, xs, hy });
        }
      }
      if (!opts.length) return false;
      s.cl = pick(opts);
      if (Math.abs(s.cl.xs - s.x) < 3) { startClimb(); return true; }
      walkOn(s.cl.xs > s.x ? 1 : -1, Infinity);
      s.intent = "climb";
      s.ax = s.cl.xs;
      return true;
    }
    // Climbing down is the same climb played backwards: knee over the edge,
    // lower himself until he hangs from the last letter, drop to the line below
    function tryClimbDown() {
      const p = s.plat, e = s.dir;
      if (!p || p.floor) return false;
      const edge = e > 0 ? p.r : p.l, xs = edge + e * LEDGE_GAP, hy = surface(p, edge - e * 3, 2);
      for (const q of [...plats, floor]) {
        if (q === p || (!q.floor && (xs < q.l + 3 || xs > q.r - 3))) continue;
        const [lo, hi] = bounds(q);
        if (xs < lo || xs > hi) continue;
        const feet = surface(q, xs), h = feet - hy;
        if (h < 22 * S || h > 66 * S || !clear(xs, hy - 12 * S, feet - 1, [p, q])) continue;
        s.cl = { p: q, top: p, e, edge, xs, hy, down: true };
        startClimb();
        return true;
      }
      return false;
    }
    function startClimb() {
      const c = s.cl, { e, edge, hy } = c, p = c.down ? c.top : c.p;
      s.intent = null;
      if (!plats.includes(c.p) && c.p !== floor) { idle("look", 0.8); return; } // the page moved
      s.dir = -e;
      // Going down, the climb starts where he'll land and ends where he stands now
      const x0 = c.down ? c.xs : s.x, y0 = c.down ? surface(c.p, c.xs) - LEG : s.y;
      const endX = c.down ? s.x : edge - e * 12 * S;
      const L = UPPER + FORE; // arms straight up to the corner at about 45 degrees
      const hang = { x: edge + e * (0.735 * L - 3.85 * S), y: hy + 0.71 * L + 9.2 * S };
      const K = (t, x, y, lean, ph) => ({ t, x, y, lean, ph });
      const tail = (t) => [
        K(t + 0.38, edge + e * S, hy + 3 * S, 0.4, "pull"), // chest up to the letters, head clear above them
        K(t + 0.68, edge - e * 4 * S, hy - 6 * S, 0.5, "mantle"), // knee up, hips over
        K(t + 1.0, endX, surface(p, endX) - LEG, 0.02, "stand"),
      ];
      c.keys = y0 > hang.y + 1
        // Too high to reach: crouch, jump, hang for a moment
        ? [K(0, x0, y0, 0.02), K(0.14, x0, y0 + 3 * S, 0.15, "crouch"), K(0.36, hang.x, hang.y, -0.25, "hop"), K(0.64, hang.x, hang.y, -0.25, "hang"), ...tail(0.64)]
        // Low ledge: reach up and scramble straight over
        : [K(0, x0, y0, 0.02), K(0.22, x0, y0, 0.1, "reach"), ...tail(0.22)];
      c.T = c.keys[c.keys.length - 1].t;
      setMode("climb");
      s.plat = null;
      emit("climb", { direction: c.down ? "down" : "up", element: c.p.el || null });
      climb(); // set the first pose now, so the next frame has one
    }
    function climb() {
      const c = s.cl, K = c.keys, T = c.down ? Math.max(0, c.T - s.modeT) : s.modeT;
      let i = 1;
      while (i < K.length - 1 && T >= K[i].t) i++;
      const a = K[i - 1], b = K[i], k = clamp((T - a.t) / (b.t - a.t), 0, 1);
      const e = b.ph === "hop" ? 1 - (1 - k) * (1 - k) : smooth(k);
      s.x = a.x + (b.x - a.x) * e;
      s.y = a.y + (b.y - a.y) * e;
      if (b.ph === "hang") s.x += Math.sin(k * Math.PI * 2) * 1.5 * S * c.e; // a little swing
      c.ph = b.ph; c.k = k; c.lean = a.lean + (b.lean - a.lean) * e;
      if (s.modeT >= c.T) {
        s.hk = null;
        if (!plats.includes(c.p) && c.p !== floor) { fallFree(); return; }
        stand(c.p);
        if (c.down) s.dir = c.e; // turns back round
        idle(!c.down && can("fidget") ? "dust" : "look", 0.8); // up top, he brushes off his hands
      }
    }

    // ---- Grappling hook: for lines too high to jump to ----
    // He whirls a little hook overhead, throws it onto a line well above him,
    // tugs to check it holds, then climbs the rope hand over hand, swinging a
    // bit, and pulls himself up over the letters like any other climb.
    const HOOK_SPIN = 1.3, HOOK_TUG = 0.6, WHIRL = 11 * S;
    function tryHook() {
      const cur = s.plat;
      if (!cur || reduce) return false;
      const feet = s.y + LEG, opts = [];
      for (const p of plats) {
        if (p === cur || p.r - p.l < 40) continue;
        const rise = feet - p.y;
        if (rise < 150 || rise > 420 || p.y < scrollY + 30) continue; // higher than a jump, and on screen
        for (let i = 0; i < 6; i++) {
          const ax = rand(p.l + 10, p.r - 10);
          if (Math.abs(ax - s.x) > rise * 0.45) continue; // not too far out to the side
          const hy = surface(p, ax, 1.5);
          // Room to come up over the letters there, and to stand on them after
          if (!clear(ax, hy - 12 * S, hy + 2 * S, [p])) continue;
          const d = ax >= s.x ? 1 : -1, endX = ax + d * 12 * S;
          if (endX < p.l + 3 || endX > p.r - 3 || !roomy(p, endX) || !roomy(p, ax)) continue;
          opts.push({ p, ax, hy, rise });
          break;
        }
      }
      if (!opts.length) return false;
      const h = pick(opts);
      startHook(h.p, h.ax, h.hy);
      return true;
    }
    function startHook(p, ax, hy) {
      const rise = s.y + LEG - hy;
      s.dir = ax >= s.x ? 1 : Math.abs(ax - s.x) < 4 ? s.dir : -1;
      s.hk = { p, A: { x: ax, y: hy }, ph: "spin", th: 0, w: 0, R: null, flyT: 0.3 + rise / 1300 };
      s.intent = null;
      setMode("hook");
      s.lookAt = { x: ax, y: hy, until: s.t + HOOK_SPIN + 1 };
      emit("hook", { element: p.el });
    }

    // ---- Getting to a line somewhere else ----
    // One move at a time: hop up or down to a line in reach, climb over the
    // end of a line just above, or hook one far above. Each move is scored by
    // how much nearer it gets him, and he takes one of the best. Then he
    // looks again from wherever he lands.
    const JUMP_UP = 140 * S, JUMP_SIDE = 200 * S, DROP_SIDE = 260 * S, DROP_MAX = 240 * S;
    // The spot on p with room to stand that's nearest want, within [lo, hi]
    function spotNear(p, want, lo, hi) {
      lo = Math.max(lo, p.l + 8); hi = Math.min(hi, p.r - 8);
      if (lo > hi) return null;
      const x0 = clamp(want, lo, hi);
      for (let d = 0; d <= hi - lo; d += 4) {
        for (const x of d ? [x0 - d, x0 + d] : [x0]) if (x >= lo && x <= hi && roomy(p, x) && !inGap(p, x)) return x;
      }
      return null;
    }
    function planMove(t) {
      const g = t.goal, cur = s.plat, gy = surface(g.p, g.x);
      const cost = (x, y) => Math.abs(y - gy) + 0.5 * Math.abs(x - g.x);
      const now = cost(s.x, s.y + LEG), [lo, hi] = bounds(cur), moves = [];
      const add = (m) => {
        m.score = cost(m.tx, m.ty) + 0.4 * Math.abs(m.from - s.x) + (m.extra || 0);
        // The goal line itself is always useful progress when it is in reach.
        // The threshold below only suppresses nearby stepping-stone moves that
        // would otherwise make him pace or hop on the spot.
        if (m.p === g.p || m.score < now - 8) moves.push(m);
      };
      // Places along his line he could go from
      const froms = [s.x];
      for (let x = lo; x <= hi; x += 24) if (Math.abs(x - s.x) > 12 && roomy(cur, x)) froms.push(x);
      for (const p of plats) {
        if (p === cur || p.r - p.l < 16) continue;
        for (const from of froms) {
          const feet = cur.floor ? cur.y : surface(cur, from), rise = feet - p.y;
          const goalLine = p === g.p;
          // An intermediate landing has to stay compact, but the destination
          // can be anywhere the visitor just double-clicked. The page may be
          // scrolled away from him, and cards or illustrations often leave no
          // intermediate text line to land on.
          const maxDrop = goalLine ? Infinity : DROP_MAX;
          const side = rise > 0 ? JUMP_SIDE : goalLine ? Math.max(DROP_SIDE, innerWidth * 1.25) : DROP_SIDE;
          // A hop up, across, or down. A double-click to a clearly lower line
          // becomes a canopy glide in doMove, so he drifts down to the text
          // instead of plunging across illustrations and cards.
          const glide = t.fast && goalLine && rise < -12 * S;
          if (rise <= JUMP_UP && -rise <= maxDrop && (rise <= 18 * S || can("jump"))) {
            const tx = spotNear(p, g.x, from - side, from + side);
            if (tx != null && !(rise > 18 * S && Math.abs(tx - from) < 25 * S)) add({ kind: glide ? "glide" : "jump", p, from, tx, ty: surface(p, tx) });
          }
          // The hook, for a line well above
          if (rise >= 150 && rise <= 420 && can("hook")) {
            const k = rise * 0.45, want = clamp(g.x, from - k, from + k);
            for (let i = 0; i < 6; i++) {
              const ax = clamp(want + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 14, p.l + 10, p.r - 10);
              if (Math.abs(ax - from) > k) continue;
              const hy = surface(p, ax, 1.5), d = ax >= from ? 1 : -1, endX = ax + d * 12 * S;
              if (endX < p.l + 3 || endX > p.r - 3 || !roomy(p, endX) || !clear(ax, hy - 12 * S, hy + 2 * S, [p])) continue;
              add({ kind: "hook", p, from, ax, hy, tx: endX, ty: surface(p, endX), extra: rise * 0.5 }); // slow, so only worth it for a big climb
              break;
            }
          }
        }
        // Climbing up over the end of a line just above
        if (!can("climb") || cur.floor) continue;
        for (const e of [1, -1]) {
          const edge = e > 0 ? p.r : p.l, xs = edge + e * LEDGE_GAP;
          if (xs < lo || xs > hi) continue;
          const hy = surface(p, edge - e * 3, 2), h = surface(cur, xs) - hy;
          if (h < 22 * S || h > 66 * S || !roomy(p, edge - e * 12 * S) || !roomy(p, edge - e * 4 * S) || !clear(xs, hy - 12 * S, surface(cur, xs) - 1, [p, cur])) continue;
          const tx = edge - e * 12 * S;
          add({ kind: "climb", p, from: xs, e, edge, hy, tx, ty: surface(p, tx), extra: -6 });
        }
      }
      if (!moves.length) return null;
      // A called descent always takes the direct canopy route when the target
      // line itself is reachable; stepping stones are only for upward trips.
      const glide = moves.find((m) => m.kind === "glide");
      if (glide) { glide.cur = cur; return glide; }
      moves.sort((a, b) => a.score - b.score);
      const m = pick(moves.filter((o) => o.score < moves[0].score + 45)); // not always the same way
      m.cur = cur;
      return m;
    }
    function doMove(t, m) {
      if (m.kind === "climb") {
        s.cl = { p: m.p, e: m.e, edge: m.edge, xs: m.from, hy: m.hy };
        if (Math.abs(m.from - s.x) < 3) startClimb();
        else { walkOn(m.from > s.x ? 1 : -1, Infinity); s.intent = "climb"; s.ax = m.from; }
        return;
      }
      // Walk to where he'll go from first, and do it from there without
      // planning again (planning again on the way, he'd pace back and forth)
      if (Math.abs(m.from - s.x) > 6) {
        t.x = m.from;
        t.next = m;
        walkOn(m.from > s.x ? 1 : -1, Infinity, !!t.fast);
        return;
      }
      if (m.kind === "hook") { startHook(m.p, m.ax, m.hy); return; }
      if (m.kind === "glide") {
        crouchThen(() => startParachute(m.p, m.tx, s.y, { opening: false, fromX: s.x }), 0.16);
        return;
      }
      const ty = m.ty - LEG, T = clamp(0.42 + Math.hypot(m.tx - s.x, ty - s.y) / 1500, 0.45, 1.2);
      s.dir = m.tx >= s.x ? 1 : -1;
      crouchThen(() => jumpTo(m.tx, ty, T, m.p), 0.2);
    }
    // His front hand on the page, or near enough before he's been drawn
    const handAt = () => (s.hands ? s.hands[0] : [s.x + s.dir * 6 * S, s.y - SHOULDER - UPPER]);
    function hooking(dt) {
      const h = s.hk;
      if (!h || (!plats.includes(h.p) && h.p !== floor)) { s.hk = null; s.rot = 0; s.plat ? idle("look", 0.6) : fallFree(); return; }
      if (h.ph === "spin") {
        ground(dt);
        h.w = Math.min(17, 7 + 9 * s.modeT);
        h.th += h.w * dt;
        if (s.modeT >= HOOK_SPIN) {
          // Let go at the top of a whirl, out toward the line
          const hand = handAt();
          h.ph = "throw"; h.t0 = s.modeT;
          h.R = { x: hand[0] + WHIRL * Math.sin(h.th), y: hand[1] - WHIRL * Math.cos(h.th) };
        }
        return;
      }
      if (h.ph === "throw") {
        ground(dt);
        if (s.modeT - h.t0 >= h.flyT) {
          h.ph = "tug"; h.t0 = s.modeT;
          for (let i = 0; i < 3; i++) puff(h.A.x, h.A.y, rand(-30, 30), -rand(40, 80));
        }
        return;
      }
      if (h.ph === "tug") {
        ground(dt);
        if (s.modeT - h.t0 >= HOOK_TUG) {
          // Off the ground: the rope takes him and he swings under the hook
          const gx = s.x + s.dir * GRIP[0], gy = s.y + GRIP[1];
          const ax = h.A.x + s.dir * 1.5 * S; // where his hands end up: just past the hook
          h.L = Math.max(4 * S, Math.hypot(gx - ax, gy - h.A.y));
          h.phi = Math.atan2(gx - ax, gy - h.A.y);
          h.pw = 0; h.c = 0; h.L0 = h.L;
          h.ph = "rope";
          s.plat = null;
          hookBody();
        }
        return;
      }
      // Climbing: hand over hand, quick pulls with a pause between, while the
      // swing dies down (faster the shorter the rope gets)
      h.c += dt * 2 * Math.PI * 2.2;
      h.L = Math.max(S, h.L - (s.task && s.task.kind === "walkTo" ? 320 : 210) * Math.max(0, Math.sin(h.c)) * dt); // quicker when he's headed somewhere
      const damp = 1.4 + 40 / h.L;
      h.pw += (-(G / h.L) * Math.sin(h.phi) - damp * h.pw) * dt;
      h.phi += h.pw * dt;
      if (h.L < 30) h.phi *= Math.max(0, 1 - dt * 6);
      hookBody();
      if (h.L <= 1.5 * S) toLedge();
    }
    // Put him on the rope: hands at distance L down it, body hanging along it
    function hookBody() {
      const h = s.hk, sn = Math.sin(h.phi), cs = Math.cos(h.phi);
      h.G = { x: h.A.x + s.dir * 1.5 * S + h.L * sn, y: h.A.y + h.L * cs };
      s.rot = -h.phi;
      const c = Math.cos(s.rot), si = Math.sin(s.rot), gx = s.dir * GRIP[0], gy = GRIP[1];
      s.x = h.G.x - (gx * c - gy * si);
      s.y = h.G.y - (gx * si + gy * c);
    }
    // At the top of the rope: the rest is the ledge climb, from the hang
    function toLedge() {
      const h = s.hk, e = -s.dir, edge = h.A.x, hy = h.A.y, p = h.p, L = UPPER + FORE;
      const hang = { x: edge + e * (0.735 * L - 3.85 * S), y: hy + 0.71 * L + 9.2 * S }, endX = edge - e * 12 * S;
      const K = (t, x, y, lean, ph) => ({ t, x, y, lean, ph });
      s.rot = 0;
      s.cl = { p, e, edge, xs: s.x, hy, hook: true, keys: [
        K(0, s.x, s.y, -0.1), K(0.15, hang.x, hang.y, -0.25, "hang"),
        K(0.53, edge + e * S, hy + 3 * S, 0.4, "pull"),
        K(0.83, edge - e * 4 * S, hy - 6 * S, 0.5, "mantle"),
        K(1.15, endX, surface(p, endX) - LEG, 0.02, "stand"),
      ] };
      s.cl.T = 1.15;
      setMode("climb");
      climb();
    }
    // Where the hook is now, and which way its shank points (toward the rope)
    function hookAt() {
      const h = s.hk, hand = handAt();
      if (s.mode === "climb" || h.ph === "tug" || h.ph === "rope") return { x: h.A.x, y: h.A.y, a: Math.PI };
      if (h.ph === "spin") return { x: hand[0] + WHIRL * Math.sin(h.th), y: hand[1] - WHIRL * Math.cos(h.th), a: h.th + Math.PI };
      const k = clamp((s.modeT - h.t0) / h.flyT, 0, 1), R = h.R, A = h.A;
      const cx = (R.x + A.x) / 2, cy = Math.min(R.y, A.y) - 50, u = 1 - k;
      const x = u * u * R.x + 2 * u * k * cx + k * k * A.x, y = u * u * R.y + 2 * u * k * cy + k * k * A.y;
      return { x, y, a: Math.atan2(hand[0] - x, -(hand[1] - y)) };
    }

    // Two-bone reach from (sx, sy) toward (tx, ty), in his facing frame.
    // Returns [first angle, bend] as the pose arrays use them. back: bend
    // the joint backward (elbows) rather than forward (knees).
    function reach(sx, sy, tx, ty, L1, L2, back) {
      let dx = tx - sx, dy = ty - sy;
      const d = Math.hypot(dx, dy), dc = clamp(d, 0.5, L1 + L2 - 0.01);
      dx *= dc / (d || 1); dy *= dc / (d || 1);
      const base = Math.atan2(dx, dy), al = Math.acos(clamp((L1 * L1 + dc * dc - L2 * L2) / (2 * L1 * dc), -1, 1));
      // Of the two ways the joint can bend, take the one toward the back (or front)
      const opts = [base + al, base - al].map((a1) => {
        const jx = L1 * Math.sin(a1), jy = L1 * Math.cos(a1);
        return [a1, Math.atan2(dx - jx, dy - jy), jx];
      });
      const [a1, a2] = (opts[0][2] < opts[1][2]) === back ? opts[0] : opts[1];
      return [a1, a2 - a1];
    }

    // Jump up to a line of text above him, always off to one side so the
    // jump is an arc rather than straight up
    function tryJumpUp() {
      const feet = s.y + LEG;
      const opts = plats.filter((p) => p.y < feet - 18 * S && p.y > feet - 150 && p.r > s.x - 160 && p.l < s.x + 160 && p.r - p.l > 24);
      if (!opts.length) return false;
      const p = pick(opts), d = rand(35, 90);
      for (const dir of chance(0.7) ? [s.dir, -s.dir] : [-s.dir, s.dir]) {
        const tx = s.x + dir * d;
        if (tx < p.l + 8 || tx > p.r - 8 || !roomy(p, tx)) continue;
        s.dir = dir;
        const rise = feet - surface(p, tx);
        crouchThen(() => jumpTo(tx, surface(p, tx) - LEG, 0.5 + rise / 900 + d / 1200, p), 0.22);
        return true;
      }
      return false;
    }

    // From the bottom of the page, a big jump back up onto the lowest line
    function tryLeapUp() {
      const feet = s.y + LEG;
      // The lowest line with room to stand on, as near above him as it can be
      const opts = plats.filter((p) => p.y < feet - 18 * S && p.r - p.l > 40).sort((a, b) => b.base - a.base);
      let p = null, tx = null;
      for (const q of opts) {
        const x0 = clamp(s.x, q.l + 10, q.r - 10);
        for (let d = 0; d < q.r - q.l && tx == null; d += 8) {
          for (const x of d ? [x0 - d, x0 + d] : [x0]) {
            if (x > q.l + 8 && x < q.r - 8 && roomy(q, x)) { tx = x; break; }
          }
        }
        if (tx != null) { p = q; break; }
      }
      if (!p) return false;
      const ty = surface(p, tx) - LEG, up = 24 * S;
      const T = Math.sqrt((2 * Math.max(0, s.y - ty + up)) / G) + Math.sqrt((2 * up) / G);
      s.dir = tx >= s.x ? 1 : -1;
      crouchThen(() => jumpTo(tx, ty, T, p), 0.28);
      return true;
    }

    // ---- Cursor ----
    // Turn to look at the cursor when it comes close
    function notice() {
      if (!can("cursor") || s.task || ptr.sx == null) return false;
      if (tryGrabCursor()) return true;
      if (s.t - s.lastNotice < 8 || s.t - s.lastMove > 1) return false;
      if (!cursorNear(110)) return false;
      s.lastNotice = s.t;
      s.dir = ptr.sx + scrollX >= s.x ? 1 : -1;
      idle("look", 1.6);
      return true;
    }
    function cursorNear(r) {
      if (ptr.sx == null) return false;
      const dx = ptr.sx + scrollX - s.x, dy = ptr.sy + scrollY - (s.y - HEAD_Y);
      return dx * dx + dy * dy < r * r;
    }

    // ---- Swinging from the cursor ----
    // HAND (see sizeHead) is the hand he hangs by, so the body slants under it
    const hangRest = () => Math.atan((s.dir * HAND[0]) / HAND[1]); // tilt that puts the hip under the hand
    // The hand's offset from the hip on the page at tilt rot
    function handOffset(rot = s.rot) {
      const vx = s.dir * HAND[0], vy = HAND[1], c = Math.cos(rot), sn = Math.sin(rot);
      return [vx * c - vy * sn, vx * sn + vy * c];
    }
    // The cursor hovering just above his head: sometimes he jumps up and grabs it
    function tryGrabCursor() {
      if (reduce || !can("swing") || !can("cursor") || s.task || !ptr.mouse || ptr.sx == null || !s.plat || dragging != null) return false;
      if (s.t - s.lastGrab < 4 || s.t - s.lastMove > 2) return false;
      const over = (cx, cy) => Math.abs(cx - s.x) < 45 * S && s.y - HEAD_Y - HEAD_R - cy > 2 * S && s.y - HEAD_Y - HEAD_R - cy < 60 * S;
      const cx = ptr.sx + scrollX, cy = ptr.sy + scrollY;
      if (!over(cx, cy)) return false;
      s.lastGrab = s.t;
      if (!chance(0.4)) return false;
      s.lastGrab = s.t + 6; // a longer rest after a real try
      if (s.mode === "sit") stand(s.plat);
      s.dir = cx >= s.x ? 1 : -1;
      s.intent = null;
      crouchThen(() => {
        // Wherever the cursor is now, if it's still about there
        let x = ptr.sx + scrollX, y = ptr.sy + scrollY;
        if (!over(x, y)) { x = cx; y = cy; }
        const [hx, hy] = handOffset(0);
        // Timed so he tops out right at it, slowing as he gets there
        const rise = Math.max(10 * S, s.y - (y - hy));
        jumpTo(x - hx, y - hy, clamp(Math.sqrt((2 * rise) / G), 0.22, 0.55), "cursor");
      }, 0.3, "leap");
      return true;
    }
    function startHang() {
      const v = s.vx;
      setMode("hang");
      s.target = null;
      s.plat = null;
      s.rot = hangRest();
      s.w = clamp(-v / HANG_L, -5, 5) || s.dir * 2.5;
      s.vx = s.vy = 0;
      s.hangT = rand(1.8, 3.4);
      s.px = ptr.sx + scrollX;
      s.py = ptr.sy + scrollY;
      s.pvx = s.pvy = 0;
      emit("swing");
    }
    function hang(dt) {
      if (ptr.sx == null || !dt) return;
      s.hangT -= dt;
      const px = ptr.sx + scrollX, py = ptr.sy + scrollY;
      // The cursor's motion swings him: when it speeds up, he lags behind
      const pvx = (px - s.px) / dt, pvy = (py - s.py) / dt;
      const ax = clamp((pvx - s.pvx) / dt, -30000, 30000);
      s.px = px; s.py = py; s.pvx = pvx; s.pvy = pvy;
      const phi = s.rot - hangRest();
      let acc = -70 * Math.sin(phi) + (ax / HANG_L) * 0.35 * Math.cos(phi) - s.w * 0.7;
      if (Math.abs(phi) < 0.8) acc += Math.sign(s.w) * 4; // pumps his legs to keep swinging
      s.w += acc * dt;
      s.rot += s.w * dt;
      const [hx, hy] = handOffset();
      s.x = px - hx;
      s.y = py - hy;
      if (Math.hypot(pvx, pvy) > 2600) { letGo(); return; } // yanked off
      // Let go at the bottom of a swing, when he's moving fastest
      if (s.hangT <= 0 && ((Math.abs(phi) < 0.2 && Math.abs(s.w) > 1.5) || s.hangT < -1.5)) letGo();
    }
    // Off he flies, with a flip
    function letGo() {
      const [hx, hy] = handOffset();
      // Hip velocity: the cursor's plus the swing's
      const vx = s.pvx + s.w * hy, vy = s.pvy - s.w * hx;
      fallFree();
      s.thrown = true;
      s.vx = clamp(vx, -900, 900);
      s.vx += (Math.sign(s.vx) || s.dir) * rand(50, 110);
      s.vy = clamp(vy, -900, 900) - rand(380, 480);
      s.spin = Math.PI * 2;
      s.spinDir = Math.sign(s.vx) || s.dir;
      s.dir = s.spinDir;
    }
    // Now and then he watches the cursor for a few seconds, head tipped a
    // little toward it
    function gaze(dt) {
      let target = 0;
      const calm = (s.mode === "idle" && (s.kind === "stand" || s.kind === "look")) || s.mode === "walk" || s.mode === "sit";
      if (s.lookAt && s.t > s.lookAt.until) s.lookAt = null;
      let tx = null, ty;
      if (s.lookAt) { tx = s.lookAt.x; ty = s.lookAt.y; }
      else if (calm && !reduce && can("cursor") && ptr.sx != null && s.t - s.lastMove < 4) {
        const px = ptr.sx + scrollX, py = ptr.sy + scrollY;
        if (Math.hypot(px - s.x, py - (s.y - HEAD_Y)) < 260) {
          if (s.t > s.watchUntil && s.t > s.watchNext && chance(dt * 0.5)) {
            s.watchUntil = s.t + rand(2, 5);
            s.watchNext = s.watchUntil + rand(3, 9);
          }
          if (s.t < s.watchUntil) { tx = px; ty = py; }
        }
      }
      if (calm && tx != null) {
        const dx = (tx - s.x) * s.dir, dy = ty - (s.y - HEAD_Y), d = Math.hypot(dx, dy);
        // Toward it sideways, and a touch more when it's up high
        if (d > 4) target = clamp((dx / d) * (0.2 + 0.1 * Math.max(0, -dy / d)), -0.26, 0.26);
      }
      s.gaze += (target - s.gaze) * Math.min(1, dt * 7);
      if (Math.abs(s.gaze) < 0.004 && !target) s.gaze = 0;
    }

    // ---- Simulation ----
    function step(dt) {
      act(dt);
      gaitStep(dt);
      if (activeSkin && typeof activeSkin.updateMotion === "function") {
        activeSkin.updateMotion({
          dt, S, reduce, motion: skinMotion,
          state: {
            mode: s.mode, kind: s.kind, vx: s.vx, vy: s.vy, rot: s.rot,
            dir: s.dir, t: s.t, modeT: s.modeT, run: s.run,
          },
        });
      }
    }
    function act(dt) {
      s.t += dt;
      s.modeT += dt;
      if ((s.blinkT -= dt) < -0.13) s.blinkT = rand(2, 6);
      if (s.emote && s.t >= s.emote.until) s.emote = null;
      if (s.bubble && s.t > s.bubble.until) { const b = s.bubble; s.bubble = null; b.resolve(); }
      // Walking tires him out over about a minute (sprinting, much sooner);
      // sitting is the quickest rest
      if (s.mode === "walk") s.tired = Math.min(1, s.tired + (dt / 60) * (s.run ? 4 : 1));
      else if (s.mode === "sit") s.tired = Math.max(0, s.tired - dt / 12);
      else if (s.mode === "idle") s.tired = Math.max(0, s.tired - dt / 40);
      if (s.plat) s.platT += dt;
      gaze(dt);
      stepParts(dt);
      if (s.mode === "idle" && s.kind === "sneeze" && !s.sneezed && s.modeT >= 1.05) {
        s.sneezed = true;
        const h = s.headPt;
        if (h) {
          for (let i = 0; i < 4; i++) {
            puff(h.x + s.dir * (HEAD_R + 2 * S), h.y + 1.5 * S + (i - 1.5) * S,
              s.dir * rand(85, 145), rand(-70, 15), rand(0.28, 0.46), rand(0.65, 1.1));
          }
        }
      }
      maybeTalk();
      if (react(dt)) return;
      switch (s.mode) {
        case "none": return;
        case "held": return held(dt);
        case "hang": return hang(dt);
        case "climb": return climb();
        case "cartwheel": return cartwheel(dt);
        case "hook": return hooking(dt);
        case "tumble": return tumble(dt);
        case "parachute": return parachute(dt);
        case "air": return air(dt);
        case "sit": return sit(dt);
      }
      // Everything else stands on a line of text
      ground(dt);
      switch (s.mode) {
        case "crouch":
          if ((s.timer -= dt) <= 0) s.after();
          return;
        case "land":
          if ((s.timer -= dt) <= 0) {
            // A really hard landing leaves him seeing stars for a bit
            if (s.impact > 1500 && can("dizzy") && !reduce && !s.task) { setMode("dizzy"); s.timer = 2.2; emit("dizzy"); }
            else afterLanding();
          }
          return;
        case "dizzy":
          if ((s.timer -= dt) <= 0) afterLanding();
          return;
        case "walk": return walk(dt);
        case "skid": return skid(dt);
        case "slide": return slide(dt);
        case "stumble": return stumble(dt);
        case "idle":
          s.timer -= dt;
          if (s.task && s.task.busy) {
            if (s.timer <= 0) done(true);
            return;
          }
          if (s.task && !s.task.busy) {
            if (s.task.kind !== "walkTo" || s.modeT > 0.15) runTask(); // a moment's pause between moves
            return;
          }
          if (QUIET.includes(s.kind) && notice()) return;
          if (s.timer <= 0) {
            if (s.kind === "teeter") endTeeter();
            else choose();
          }
          return;
      }
    }
    // Standing about kinds the cursor may interrupt
    const QUIET = ["stand", "stretch", "scratch", "tap", "dust"];

    // Internal bubbles share the same measured, text-avoiding bubble as the
    // public say() API.
    function speak(text, seconds, source = "ambient") {
      if (s.bubble) s.bubble.resolve();
      s.bubble = null;
      text = String(text ?? "").trim();
      if (!text || dead) { wake(); return Promise.resolve(); }
      let resolve = () => {};
      const promise = new Promise((doneSpeaking) => { resolve = doneSpeaking; });
      s.bubble = { text, resolve, until: s.t + (seconds ?? clamp(1.2 + text.length * 0.06, 1.8, 7)), source };
      s.bubOff = null;
      emit("say", { text, source });
      wake();
      return promise;
    }
    function maybeTalk() {
      if (s.t < s.talkNext) return;
      s.talkNext = s.t + rand(15, 31);
      if (reduce || !can("talk") || s.bubble || s.task || !s.plat) return;
      const quiet = s.mode === "sit" || (s.mode === "idle" && ["stand", "look", "read", "stretch", "tap"].includes(s.kind));
      if (!quiet) return;
      let line = pick(SELF_TALK);
      if (energy() < 0.18) line = pick([...SELF_TALK.slice(-2), "有点困了…"]);
      speak(line, rand(2.6, 4.2), "self-talk");
      emit("talk", { text: line });
    }

    // ---- Reacting to the page ----
    // Flinging the page with a hard scroll makes him brace himself; a click
    // right next to him makes him hop back.
    let scrollV = 0, lastScrollY = scrollY, lastScrollT = performance.now(), clickAt = null;
    const CALM = ["stand", "look", "stretch", "scratch", "tap", "yawn", "dust", "read"];
    function react(dt) {
      scrollV *= Math.pow(0.85, dt * 60); // dies off fast, so only a real fling counts
      const c = clickAt;
      clickAt = null;
      if (reduce || !s.plat || s.task) return false;
      const calm = !s.intent && !s.rot && ((s.mode === "idle" && CALM.includes(s.kind)) || (s.mode === "walk" && !s.run));
      if (can("brace") && calm && Math.abs(scrollV) > 2600 && s.t - s.braceAt > 8) {
        s.braceAt = s.t;
        idle("brace", 1.1);
        emit("brace");
        return true;
      }
      if (!c || s.mode === "sit") return false;
      const d = Math.hypot(c.x - s.x, c.y - (s.y - 10 * S));
      if (d < 320 && can("cursor")) s.lookAt = { x: c.x, y: c.y, until: s.t + 1.4 };
      if (can("startle") && calm && d < 55 * S && s.t - s.lastStartle > 5) {
        s.lastStartle = s.t;
        s.dir = c.x >= s.x ? 1 : -1;
        const p = s.plat, [lo, hi] = bounds(p), x = clamp(s.x - s.dir * 6 * S, lo, hi);
        if (!roomy(p, x)) return false;
        crouchThen(() => jumpTo(x, surface(p, x) - LEG, 0.32, p), 0.07);
        emit("startle");
        return true;
      }
      return false;
    }

    // A fast pointer pass close to his body makes him hop in the opposite
    // direction. The pointer history is what distinguishes a deliberate pass
    // from ordinary slow tracking and from a drag.
    function maybeSkitter(cx, cy, vx, vy) {
      if (dead || reduce || !can("skittish") || !s.plat || s.task || s.rot || dragging != null || pending || sleeping()) return false;
      const speed = Math.hypot(vx, vy);
      if (speed < 980 || s.t - s.lastSkitter < 3.8 || hit(cx, cy)) return false;
      const calm = !s.intent && ((s.mode === "idle" && CALM.includes(s.kind)) || (s.mode === "walk" && !s.run));
      if (!calm) return false;
      const mx = cx + scrollX, my = cy + scrollY;
      const d = Math.hypot(mx - s.x, my - (s.y - 9 * S));
      if (d < 13 * S || d > 58 * S) return false;
      const p = s.plat, [lo, hi] = bounds(p), away = s.x >= mx ? 1 : -1;
      const wanted = clamp(s.x + away * rand(29, 41) * S, lo, hi);
      let tx = null;
      for (let gap = 0; gap <= Math.abs(wanted - s.x) + 1; gap += 5 * S) {
        for (const x of gap ? [wanted - Math.sign(away) * gap, wanted + Math.sign(away) * gap] : [wanted]) {
          if (x >= lo && x <= hi && roomy(p, x) && !inGap(p, x)) { tx = x; break; }
        }
        if (tx != null) break;
      }
      if (tx == null || Math.abs(tx - s.x) < 10 * S) return false;
      s.lastSkitter = s.t;
      s.dir = away;
      s.intent = null;
      crouchThen(() => jumpTo(tx, surface(p, tx) - LEG, 0.36 + Math.abs(tx - s.x) / 1800, p), 0.05);
      emit("startle", { source: "cursor" });
      return true;
    }

    // ---- Things you ask him to do ----
    // One at a time. A task waits until he's standing on a line, then takes
    // over from his own choices until it's done. Anything that gets in the
    // way (being picked up, a new task) ends it with false.
    function done(ok) {
      const t = s.task;
      if (!t) return;
      s.task = null;
      t.resolve(ok);
    }
    function ask(kind, extra = {}) {
      done(false);
      wakeCharacter("command");
      if (dead || (reduce && kind !== "say")) return Promise.resolve(false);
      return new Promise((resolve) => {
        s.task = Object.assign({ kind, resolve, tries: 0 }, extra);
        if (s.mode === "held" || s.mode === "none") { done(false); return; }
        if (s.mode === "sit") {
          if (kind === "sit") { if (extra.dur) s.timer = extra.dur; done(true); return; }
          getUp();
        }
        if (s.mode === "walk") { s.intent = null; idle("stand", 0.5); }
        wake();
      });
    }
    function getUp() {
      s.dir *= -1;
      s.x += s.dir * 4 * S;
      stand(s.plat);
      idle("stand", 0.4);
    }
    // Where on the page a target is: the line to stand on and a spot on it
    function locate(target) {
      if (typeof target === "string") target = document.querySelector(target);
      let p = null, want;
      if (target instanceof Element) {
        const q = target.getBoundingClientRect(), top = q.top + scrollY, bottom = q.bottom + scrollY;
        const l = q.left + scrollX, r = q.right + scrollX;
        p = plats.find((p) => (p.el === target || target.contains(p.el) || p.el.contains(target)) &&
          p.base > top - 2 && p.y < bottom + 2 && p.r > l && p.l < r) || null;
        // The middle of the words, for a block (its box is often much wider);
        // the middle of the element, for a link or the like inside a line
        want = p && (p.el === target || target.contains(p.el)) ? (p.l + p.r) / 2 : (l + r) / 2;
      } else if (target && isFinite(target.x)) {
        want = target.x;
        const y = isFinite(target.y) ? target.y : s.y;
        let candidates = plats;
        // A double-click also carries the DOM element that received it. Prefer
        // that text block, so clicking the blank right side of a heading or a
        // short line cannot resolve to a longer paragraph overhead.
        let within = target.within instanceof Element ? target.within : null;
        while (within && !plats.some((q) => q.el === within)) within = within.parentElement;
        if (within) candidates = plats.filter((q) => q.el === within);
        let best = Infinity;
        for (const q of candidates) {
          // A line occupies the band between its tallest letter and baseline.
          // Any point in that band should select the line even if the click is
          // in the blank space to its right.
          const top = q.y - 2, bottom = Math.max(q.base + 2, top + 4);
          const dy = y < top ? top - y : y > bottom ? y - bottom : 0;
          const edgeX = want < q.l + 8 ? q.l + 8 : want > q.r - 8 ? q.r - 8 : want;
          const d = dy + Math.abs(edgeX - want) * 0.35;
          if (d < best) { best = d; p = q; }
        }
        if (p) want = clamp(want, p.l + 8, p.r - 8);
      }
      if (!p) return null;
      // The nearest spot with room to stand
      const x0 = clamp(want, p.l + 8, p.r - 8);
      for (let d = 0; d < p.r - p.l; d += 4) {
        for (const x of d ? [x0 - d, x0 + d] : [x0]) if (x > p.l + 6 && x < p.r - 6 && roomy(p, x) && !inGap(p, x)) return { p, x };
      }
      return null;
    }
    // Called whenever he's standing about with a task: starts or carries on with it
    function runTask() {
      const t = s.task, p = s.plat;
      if (t.kind !== "walkTo" && ++t.tries > 6) { done(false); return; }
      switch (t.kind) {
        case "walkTo": {
          if (!t.goal) {
            const at = locate(t.target);
            if (!at) { done(false); return; }
            t.goal = at;
            t.until = s.t + 40;
            t.steps = 0;
          }
          const g = t.goal;
          if (!plats.includes(g.p) || s.t > t.until || t.steps > 14) { done(false); return; } // give up quietly
          if (g.p === p) {
            if (Math.abs(g.x - s.x) < 4) { done(true); idle("look", t.stay ?? rand(1.5, 3)); emit("arrive"); return; }
            t.x = g.x;
            walkOn(g.x > s.x ? 1 : -1, Infinity, !!t.fast);
            return;
          }
          // Walked over to where he meant to go from: carry on with that
          const nx = t.next;
          t.next = null;
          t.steps++;
          if (nx && nx.cur === p && plats.includes(nx.p) && Math.abs(nx.from - s.x) < 8) { s.x = nx.from; doMove(t, nx); return; }
          const m = planMove(t);
          if (!m) { done(false); return; } // no way there
          doMove(t, m);
          return;
        }
        case "sit": {
          if (p.floor) { done(false); return; }
          const [lo, hi] = bounds(p);
          walkOn(hi - s.x < s.x - lo ? 1 : -1, Infinity);
          return;
        }
        case "cartwheel":
        case "hook":
        case "sprint": {
          // Back on his feet after it: done
          if (t.started) { done(true); return; }
          const ok = t.kind === "cartwheel" ? tryCartwheel() : t.kind === "hook" ? tryHook() : trySprint(s.dir);
          if (!ok) { done(false); return; }
          t.started = true;
          return;
        }
        case "jump":
          if (t.jumped) { done(true); return; }
          t.jumped = true;
          if (!tryJumpUp()) crouchThen(() => jumpTo(s.x + s.dir * 4 * S, s.y, 0.5, p), 0.2); // a hop on the spot
          return;
        case "climb": {
          if (t.started) { done(true); return; }
          if (!tryClimb()) { done(false); return; }
          t.started = true;
          return;
        }
        case "wave":
        case "dance":
        case "read":
        case "sneeze":
        case "sleep": {
          if (t.busy) return;
          t.busy = true;
          const fallback = { wave: 1.6, dance: 3, read: 4.5, sneeze: 1.6, sleep: Infinity }[t.kind];
          const duration = t.dur === undefined ? fallback : t.dur;
          idle(t.kind, duration);
          emit(t.kind, { source: "api" });
          return;
        }
      }
    }

    // A quick tap on him: cancel whatever he was doing, wake him if needed,
    // and answer with a small hop, a heart and a line of dialogue.
    function pokeCharacter() {
      if (dead || reduce || !can("poke") || !s.plat || s.rot || s.t - s.lastPoke < 0.35) return false;
      if (["held", "hang", "hook", "climb", "parachute", "air", "tumble", "crouch"].includes(s.mode)) return false;
      done(false);
      wakeCharacter("poke");
      if (s.mode === "sit") getUp();
      if (s.mode !== "idle") idle("stand", 0.05);
      s.lastPoke = s.t;
      s.intent = null;
      setEmote("heart", 1.15);
      const p = s.plat;
      crouchThen(() => jumpTo(s.x, s.y, 0.38, p), 0.06);
      speak(pick(POKE_REPLIES), 1.6, "poke");
      emit("poke");
      return true;
    }

    // Double-clicks ask him to run to a page position. He still uses the same
    // text-aware path planner as walkTo, with the faster gait switched on.
    function runCharacterTo(target) {
      if (dead || reduce || !can("call")) return Promise.resolve(false);
      const promise = ask("walkTo", { target, fast: true, stay: 1.35 });
      speak(pick(CALL_REPLIES), 1.45, "call");
      emit("call", { target });
      wake();
      return promise;
    }

    // Follow the letter tops
    function ground(dt) {
      const ty = surface(s.plat, s.x) - LEG;
      s.y += (ty - s.y) * Math.min(1, dt * 30);
    }

    // The far side of a gap in the letters just ahead that's wider than a
    // foot can find letters across, or null
    const GAP_HOP = 10 * S;
    function gapAhead(p, x, dir) {
      if (p.floor) return null;
      const g = p.segs;
      let a = -Infinity;
      for (let i = 0; i + 1 < g.length; i++) {
        a = Math.max(a, g[i].r);
        const b = g[i + 1].l;
        if (b - a < GAP_HOP) continue;
        // Its near edge within a few px in front of him
        if (dir > 0 ? a - x > -1 && a - x < 4 * S : x - b > -1 && x - b < 4 * S) return dir > 0 ? b : a;
      }
      return null;
    }
    // Is x over a gap too wide to stand in?
    function inGap(p, x) {
      if (p.floor) return false;
      let a = -Infinity;
      for (let i = 0; i + 1 < p.segs.length; i++) {
        a = Math.max(a, p.segs[i].r);
        const b = p.segs[i + 1].l;
        if (b - a >= GAP_HOP && x > a - 2 && x < b + 2) return true;
      }
      return false;
    }

    function afterLanding() {
      if (s.resume != null) { const t = s.resume; s.resume = null; s.impact = 0; walkOn(s.dir, t); return; } // hopped a gap: walk on
      s.intent = null;
      s.impact = 0;
      if (s.plat.floor) s.floorT = s.t + rand(4, 10);
      if (s.greet) {
        s.greet = false;
        idle("wave", rand(1.8, 2.3));
        emit("wave", { source: "greeting" });
        return;
      }
      idle(chance(0.5) ? "look" : "stand", rand(0.6, 1.4));
    }

    function walk(dt) {
      const p = s.plat, v = s.run ? RUN : WALK;
      s.vx = s.dir * v;
      s.vy = 0;
      s.x += s.dir * v * dt;
      s.timer -= dt;
      if (s.intent === "climb" && (s.dir > 0 ? s.x >= s.ax : s.x <= s.ax)) { s.x = s.ax; startClimb(); return; }
      const t = s.task;
      if (t && t.kind === "walkTo" && t.x != null && (s.dir > 0 ? s.x >= t.x : s.x <= t.x)) {
        s.x = t.x;
        t.x = null;
        idle("stand", 0.1); // the next look at the task finds him there
        return;
      }
      const [lo, hi] = bounds(p);
      if (s.run) {
        // Speed lines behind him; near the end of the line, or out of puff, he skids
        if ((s.dashT -= dt) <= 0) { s.dashT = 0.06; parts.push({ kind: "dash", dir: s.dir, x: s.x - s.dir * 9 * S, y: s.y - rand(-4, 16) * S, vx: -s.dir * 30, vy: 0, life: 0.22, max: 0.22 }); }
        const left = s.dir > 0 ? hi - s.x : s.x - lo;
        if (left < 34 * S) { startSkid(left); return; }
        if (s.timer <= 0) { startSkid(Math.min(left, 24 * S)); return; }
      }
      if (s.dir > 0 ? s.x >= hi : s.x <= lo) { s.x = clamp(s.x, lo, hi); atEdge(); return; }
      // A gap between words too wide to step across (big headings): hop it
      const gap = gapAhead(p, s.x, s.dir);
      if (gap != null) {
        const tx = gap + s.dir * 5 * S, left = s.timer;
        if ((s.dir > 0 ? tx < hi : tx > lo) && roomy(p, tx)) {
          crouchThen(() => { jumpTo(tx, surface(p, tx) - LEG, 0.3 + Math.abs(tx - s.x) / 1500, p); s.resume = left; }, 0.1);
          return;
        }
      }
      // Text right above his head: drop through to the next line with room
      if (!roomy(p, s.x)) { fallFree(); s.vx = s.dir * v; return; }
      if (!s.intent && !s.task && can("trip") && !reduce && chance(dt * (s.run ? 0.06 : 0.012))) { trip(); return; }
      if (!s.intent && notice()) return;
      if (s.timer <= 0) choose();
    }

    function sit(dt) {
      s.timer -= dt;
      if (!reduce && can("cursor") && tryGrabCursor()) return;
      if (s.timer > 0 || reduce) return;
      if (chance(clamp(0.55 * dial(energy(), 0.7, 1.5), 0, 1))) getUp(); // after a breath, choose the next daily action
      else s.timer = rand(3.5, 7.5) * dial(energy(), 1.6, 0.5);
    }

    // Held by the head: he hangs under the cursor and swings as it moves.
    // At first he kicks, flails and sweats; after a while he gives up and hangs limp.
    const PANIC = 2.6;
    const panicking = () => s.mode === "held" && s.heldT < PANIC && can("panic") && !reduce;
    function held(dt) {
      s.heldT += dt;
      const panic = panicking();
      const { vx } = pointerVelocity();
      const target = clamp(vx * 0.0022, -1.3, 1.3);
      s.w += ((target - s.rot) * 120 - s.w * (panic ? 4.5 : 7)) * dt;
      s.rot += s.w * dt;
      if (panic) s.rot += (Math.random() - 0.5) * 0.05; // trembling
      const hx = ptr.sx + scrollX, hy = ptr.sy + scrollY;
      s.x = hx - HEAD_Y * Math.sin(s.rot);
      s.y = hy + HEAD_Y * Math.cos(s.rot);
      if (panic && (s.sweatT -= dt) <= 0) {
        s.sweatT = rand(0.1, 0.22);
        // Flicked off the side of his head, not dotted on his face
        const side = chance(0.5) ? -1 : 1, half = headImg && headCut ? HEAD_R * (headImg.naturalWidth || headImg.width) / (headImg.naturalHeight || headImg.height) : HEAD_R;
        puff(hx + side * (half + 1.5 * S), hy - 0.3 * HEAD_R, side * rand(40, 100), -rand(60, 140), 0.6, 1.2);
      }
    }

    function air(dt) {
      const prevFeet = s.y + LEG, prevX = s.x;
      s.x += s.vx * dt;
      s.y += s.vy * dt + 0.5 * G * dt * dt; // exact for constant gravity, so jumps land where aimed
      s.vy += G * dt;
      if (s.spin > 0) {
        // A flip after letting go of the cursor
        const d = Math.min(s.spin, 14 * dt);
        s.rot += d * s.spinDir;
        if ((s.spin -= d) <= 0) { s.rot = Math.atan2(Math.sin(s.rot), Math.cos(s.rot)); s.w = 0; }
      } else {
        s.w += (-s.rot * 80 - s.w * 6) * dt; // swings back upright
        s.rot += s.w * dt;
      }
      if (s.x < floor.l + 2) { s.x = floor.l + 2; s.vx = Math.abs(s.vx) * 0.5; }
      if (s.x > floor.r - 2) { s.x = floor.r - 2; s.vx = -Math.abs(s.vx) * 0.5; }
      const ceil = HEAD_Y + HEAD_R + 2;
      if (s.y < ceil && s.vy < 0) { s.y = ceil; s.vy = -s.vy * 0.4; }
      if (s.target === "cursor") {
        // Going for the cursor: caught it if his hand gets there
        const [hx, hy] = handOffset(), cx = ptr.sx + scrollX, cy = ptr.sy + scrollY;
        if (dragging == null && ptr.sx != null && Math.hypot(s.x + hx - cx, s.y + hy - cy) < 16 * S) { startHang(); return; }
        if (ptr.sx == null || (s.vy > 0 && s.y + hy > cy + 14 * S)) s.target = null; // missed
      }
      if (s.vy <= 0) return;
      const feet = s.y + LEG;
      if (feet > floor.y + 2) { s.y = floor.y - LEG; land(floor); return; }
      const aimed = s.target && s.target !== "cursor";
      const cands = aimed ? [s.target, floor] : [...plats, floor];
      for (const p of cands) {
        // An aimed jump can cross the target line inside a frame even when its
        // end-of-frame x has just passed the last letter. Solve for the point
        // where the feet met the line rather than throwing away that landing.
        if (aimed && !p.floor && p === s.target) {
          if (feet > prevFeet) {
            let xHit = s.x, top = surface(p, clamp(s.x, p.l, p.r));
            for (let i = 0; i < 3; i++) {
              const k = clamp((top - prevFeet) / (feet - prevFeet), 0, 1);
              xHit = prevX + (s.x - prevX) * k;
              const next = surface(p, clamp(xHit, p.l, p.r));
              if (Math.abs(next - top) < 0.25) break;
              top = next;
            }
            const was = Math.max(top, surface(p, clamp(prevX, p.l, p.r)));
            if (xHit >= p.l && xHit <= p.r && roomy(p, xHit) &&
                prevFeet <= was + 0.5 && feet >= top) {
              s.x = xHit;
              land(p);
              return;
            }
          }
          continue;
        }
        if (!p.floor && (s.x < p.l || s.x > p.r)) continue;
        if (!roomy(p, s.x)) continue; // no room to stand: fall through
        // Above the line last frame: where he was, or where he is now (coming
        // out of a dip between words onto the letters, he'd miss it otherwise)
        const top = surface(p, s.x), was = p.floor ? top : Math.max(top, surface(p, clamp(prevX, p.l, p.r)));
        if (prevFeet <= was + 0.5 && feet >= top) { land(p); return; }
      }
      if (aimed && s.y > s.target.y + 80) s.target = null; // missed: land anywhere
    }

    function land(p) {
      s.impact = Math.max(s.impact, s.vy);
      s.spin = 0;
      stand(p);
      // Thrown (not a jump he aimed): he keeps his sideways speed. Too fast to
      // keep his feet, he tumbles; otherwise he skids it off.
      const free = s.thrown && !s.target && !s.task && !reduce, vx = s.vx;
      const ragdoll = free && Math.abs(vx) > TUMBLE_MIN && can("ragdoll");
      // Landing on the line he aimed for must settle there. Bouncing is for
      // unplanned drops; at this speed it carries him off the chosen line.
      const aimedAtLine = s.target && s.target !== "cursor";
      if (s.vy > 1100 && !ragdoll && !aimedAtLine) { s.vy *= -0.3; s.vx *= 0.5; s.plat = null; return; } // bounce
      s.thrown = false;
      s.vx = s.vy = s.rot = s.w = 0;
      s.target = null;
      emit("land", { element: p.el || null });
      if (ragdoll) { startTumble(vx); return; }
      if (free && Math.abs(vx) > SLIDE_MIN && can("slide")) { startSlide(vx); return; }
      setMode("land");
      s.timer = s.landT = clamp(0.16 + s.impact / 3500, 0.2, 0.42);
    }

    // ---- Ragdoll flop after a really hard throw ----
    // Too fast to keep his feet: he goes floppy and bounces end over end along
    // the line, his head bonking, each bounce lower and slower. Then he lies
    // there in a heap for a moment before picking himself up.
    const TUMBLE_MIN = 560;
    // Floppy and splayed in the air; flat out on the ground. From his hip, in his own frame.
    const RAG = { legs: [[0.7, 0.5], [-0.6, 0.9]], arms: [[2.1, 0.7], [-1.9, 0.5]], lean: 0 };
    const SPLAT = { legs: [[0.15, 0.1], [-0.2, 0.25]], arms: [[2.7, 0.2], [-2.6, -0.2]], lean: 0 };
    const CROUCH = { legs: [[0.95, 1.7], [0.75, 1.5]], arms: [[0.7, 0.5], [-0.3, 0.5]], lean: 0.25 }; // the crouch he gets up into
    // Hip, knees, feet, elbows, hands, and the head with its radius
    function posePts(Q) {
      const pts = [[0, 0, 0]], sh = [Math.sin(Q.lean) * SHOULDER, -Math.cos(Q.lean) * SHOULDER], r = LW / 2;
      for (const [th, b] of Q.legs) {
        const k = [THIGH * Math.sin(th), THIGH * Math.cos(th)];
        pts.push([k[0], k[1], r], [k[0] + SHIN * Math.sin(th - b), k[1] + SHIN * Math.cos(th - b), r]);
      }
      for (const [u, f] of Q.arms) {
        const e = [sh[0] + UPPER * Math.sin(u), sh[1] + UPPER * Math.cos(u)];
        pts.push([e[0], e[1], r], [e[0] + FORE * Math.sin(u + f), e[1] + FORE * Math.cos(u + f), r]);
      }
      pts.push([Math.sin(Q.lean) * HEAD_Y, -Math.cos(Q.lean) * HEAD_Y, HEAD_R]);
      return pts;
    }
    const mixPose = (A, B, k) => ({ legs: mix(A.legs, B.legs, k), arms: mix(A.arms, B.arms, k), lean: A.lean + (B.lean - A.lean) * k });
    // How far below his hip his lowest point is, turned by rot; and whether it's his head
    function lowest(Q, rot) {
      const c = Math.cos(rot), sn = Math.sin(rot), pts = posePts(Q);
      let low = -Infinity, head = false;
      pts.forEach(([x, y, r], i) => {
        const v = s.dir * x * sn + y * c + r;
        if (v > low) { low = v; head = i === pts.length - 1; }
      });
      return [low, head];
    }
    function startTumble(vx) {
      setMode("tumble");
      const d = Math.sign(vx), sp = Math.min(Math.abs(vx), 1100);
      s.dir = d;
      // Harder throws: higher first bounce, faster spin, more bounces
      s.tb = { phase: "flop", d, vx: d * sp * 0.72, vy: -clamp(sp * 0.52, 320, 580), w: d * clamp(sp / 48, 11, 20), hops: 0, max: sp > 850 ? 4 : sp > 620 ? 3 : 2, Q: RAG, T: 0, r0: 0, r1: 0 };
      emit("ragdoll", { speed: Math.round(Math.abs(vx)) });
    }
    function tumble(dt) {
      const T = s.tb, d = T.d, p = s.plat;
      const gy = surface(p, s.x, 6 * S);
      if (T.phase === "flop") {
        T.vy += G * dt;
        s.x += T.vx * dt;
        s.y += T.vy * dt;
        s.rot += T.w * dt;
        const [lo, hi] = p.floor ? bounds(p) : [p.l - 3 * S, p.r + 3 * S];
        if (p.floor && (s.x < lo || s.x > hi)) { s.x = clamp(s.x, lo, hi); T.vx *= -0.4; }
        else if (!p.floor && (s.x < lo || s.x > hi)) {
          // Flopped off the end of the line
          s.rot = Math.atan2(Math.sin(s.rot), Math.cos(s.rot));
          fallFree();
          s.vx = T.vx; s.vy = T.vy; s.w = T.w * 0.5;
          s.tb = null;
          s.thrown = true;
          return;
        }
        const [low] = lowest(RAG, s.rot);
        if (s.y + low >= gy) {
          s.y = gy - low;
          if (T.vy > 0) {
            // Bounce: lower, slower, and the spin knocked about
            T.hops++;
            for (let i = 0; i < 4; i++) puff(s.x, gy, rand(-60, 60), -rand(40, 120));
            T.vx *= 0.7;
            T.vy = -Math.max(T.vy * 0.58, 320 * Math.pow(0.62, T.hops)); // the spin's bumps eat his fall, so bounce on regardless
            T.w = d * clamp(Math.abs(T.vx) / 36, 4, 16) * rand(0.85, 1.15);
            if (Math.abs(T.vx) < 100 || T.hops > T.max) {
              // Down for the count: settles onto his back or front, whichever is nearer
              const r = Math.atan2(Math.sin(s.rot), Math.cos(s.rot));
              T.phase = "settle"; T.T = 0; T.r0 = r; T.r1 = r >= 0 ? Math.PI / 2 : -Math.PI / 2;
              if (T.hops >= 3 && chance(0.6)) s.impact = Math.max(s.impact, 1600); // dizzy once he's up
            }
          }
        }
        return;
      }
      T.T += dt;
      let Q;
      if (T.phase === "settle") {
        // Slumps flat, sliding to a stop
        const k = smooth(clamp(T.T / 0.3, 0, 1));
        s.rot = T.r0 + (T.r1 - T.r0) * k;
        T.vx *= Math.max(0, 1 - 8 * dt);
        s.x = clamp(s.x + T.vx * dt, ...bounds(p));
        Q = T.Q = mixPose(RAG, SPLAT, k);
        if (T.T >= 0.3) { T.phase = "lie"; T.T = 0; T.lieFor = rand(0.6, 0.9); }
      } else if (T.phase === "lie") {
        Q = T.Q = SPLAT;
        if (T.T >= T.lieFor) { T.phase = "up"; T.T = 0; }
      } else {
        // Picks himself up into a crouch
        const k = smooth(clamp(T.T / 0.45, 0, 1));
        s.rot = T.r1 * (1 - k);
        Q = T.Q = mixPose(SPLAT, CROUCH, k);
        if (T.T >= 0.45) {
          s.rot = 0;
          s.tb = null;
          s.y = surface(p, s.x) - LEG;
          setMode("land");
          s.timer = s.landT = 0.3;
          return;
        }
      }
      s.y = gy - lowest(Q, s.rot)[0];
    }

    // ---- Skidding to a stop after being thrown onto a line ----
    // Sliding friction slows him at a steady rate, so faster throws skid further.
    // He lands in a deep crouch that eases up as he slows, kicking up dust.
    const SLIDE_MIN = 70, SLIDE_DECEL = 1300, SLIDE_MAX = 700;
    function startSlide(vx) {
      setMode("slide");
      s.vx = clamp(vx, -SLIDE_MAX, SLIDE_MAX);
      s.slideV0 = Math.abs(s.vx);
      s.slideFace = Math.sign(s.vx * s.dir) || 1; // 1 sliding forward, -1 sliding backwards
      emit("slide", { speed: Math.round(s.slideV0) });
    }
    function slide(dt) {
      const v = Math.max(0, Math.abs(s.vx) - SLIDE_DECEL * dt), d = Math.sign(s.vx);
      const [lo, hi] = bounds(s.plat);
      const nx = s.x + d * v * dt;
      // Ran out of line while still moving
      if (!s.plat.floor && (nx < lo || nx > hi)) {
        if (v > 220) { s.x = clamp(nx, lo - 4 * S, hi + 4 * S); fallFree(); s.vx = d * v * 0.8; s.vy = -60; return; }
        s.x = clamp(nx, lo, hi);
        s.vx = 0;
        s.dir = d; // turns to face the drop
        idle("teeter", rand(1.1, 1.6));
        return;
      }
      s.x = clamp(nx, lo, hi);
      s.vx = d * v;
      if (v > 120 && chance(dt * 40)) puff(s.x - d * 3 * S, s.y + LEG, -d * rand(10, 50) + s.vx * 0.15, -rand(30, 90));
      // Text too low overhead: stop
      if (v <= 0 || (s.plat.floor && (nx <= lo || nx >= hi)) || !roomy(s.plat, s.x)) {
        s.vx = 0;
        setMode("land"); // a short settle, then on with his day
        s.timer = s.landT = 0.22;
      }
    }

    // ---- Bits that fly off him: dust, sweat, speed lines ----
    let parts = [];
    function puff(x, y, vx, vy, life = 0.35, r = 0.9) {
      parts.push({ kind: "dot", x, y, vx, vy, life, max: life, r: r * S });
    }
    function stepParts(dt) {
      if (!parts.length) return;
      for (const q of parts) {
        if (q.kind === "dot") q.vy += 900 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.life -= dt;
      }
      parts = parts.filter((q) => q.life > 0);
    }

    // ---- Poses ----
    // legs: [thigh angle, knee bend]; arms: [upper angle, elbow bend].
    // Angles are from straight down; positive points the way he faces.
    function pose() {
      const t = s.t;
      const P = {
        lean: 0.02, head: [0, 0.35 * S * Math.sin(t * 2.2)], ground: true, dy: 0,
        legs: [[0.08, 0.05], [-0.08, 0.05]],
        arms: [[0.12, 0.15], [-0.12, 0.15]],
      };
      switch (s.mode) {
        case "walk":
          // Sprinting he leans right in (legs and pumping arms come from the gait)
          P.lean = s.run ? 0.32 : 0.07;
          P.head = s.run ? [0.6 * S, 0.4 * S] : [0, 0];
          break;
        case "idle":
          idlePose(P, t);
          break;
        case "skid":
          // Heels dug in, leaning back
          P.legs = [[0.75, 0.05], [-0.15, 0.9]];
          P.arms = [[-0.9, 0.4], [-1.3, 0.4]];
          P.lean = -0.3;
          P.head = [-0.6 * S, 0];
          break;
        case "stumble": {
          const k = clamp(s.modeT / 0.7, 0, 1), e = Math.sin(Math.PI * k);
          P.lean = 0.55 * e;
          P.legs = [[0.6 * e, 0.4], [-0.5 * e, 0.2 + 0.6 * e]];
          P.arms = [[1.6 * e + 0.2 * Math.sin(t * 25), 0.4], [1.2 * e - 0.2 * Math.sin(t * 23), 0.4]];
          P.head = [0, 0];
          break;
        }
        case "cartwheel": {
          const T = s.modeT;
          P.lean = 0;
          if (T < CART_IN) {
            // Arms swing up first, then a step out into the star
            const k = T / CART_IN, ka = smooth(clamp(k * 1.6, 0, 1)), kl = smooth(clamp(k * 1.6 - 0.6, 0, 1));
            P.arms = mix(P.arms, CART_ARMS, ka);
            P.legs = mix(P.legs, CART_LEGS, kl);
            P.legs[0][1] += 0.5 * Math.sin(Math.PI * kl); // front knee bends as it steps
            P.lean = -0.12 * ka;
            P.head = [0, ka * S];
          } else if (T < CART_IN + CART_ROLL) {
            P.ground = false;
            P.legs = CART_LEGS.map((l) => [...l]);
            P.arms = CART_ARMS.map((a) => [...a]);
            // Chin to his chest as he goes over, so his head stays clear of
            // the letters between his hands
            P.head = [0, S];
            P.tuck = cartTuck(s.rot);
          } else {
            // Lands in the star, holds it a beat, then feet together
            const k = smooth(clamp(((T - CART_IN - CART_ROLL) / CART_OUT - 0.35) / 0.65, 0, 1));
            P.arms = mix(CART_ARMS, P.arms, k);
            P.legs = mix(CART_LEGS, P.legs, k);
            P.legs[1][1] += 0.4 * Math.sin(Math.PI * k);
            P.head = [0, (1 - k) * S];
          }
          break;
        }
        case "hook": {
          const h = s.hk;
          if (!h) break;
          if (h.ph === "rope") {
            // Hands on the rope above him, one over the other; legs hooked round it
            P.ground = false;
            P.lean = 0;
            P.head = [0.6 * S, 0.2 * S];
            const sy = -SHOULDER, k = Math.sin(h.c), [gx, gy] = GRIP;
            P.arms = [reach(0, sy, gx, gy - 3 * S * k, UPPER, FORE, true), reach(0, sy, gx - 0.5 * S, gy + 3 * S * k, UPPER, FORE, true)];
            P.legs = [[0.55 + 0.3 * Math.sin(h.c), 1.2], [0.15 + 0.2 * Math.cos(h.c), 0.7]];
            break;
          }
          P.legs = [[0.28, 0.2], [-0.22, 0.12]];
          const sy = -Math.cos(P.lean) * SHOULDER;
          const u = Math.atan2((h.A.x - s.x) * s.dir, h.A.y - (s.y + sy)); // toward the hook's line
          if (h.ph === "spin") {
            // Whirling it out in front, beside his head
            P.arms = [[2.0 + 0.25 * Math.sin(h.th), 0.15 * Math.cos(h.th)], [-0.35, 0.4]];
          } else if (h.ph === "throw") {
            const k = smooth(clamp((s.modeT - h.t0) / 0.15, 0, 1));
            P.arms = [[2.0 + (u - 2.0) * k, 0.05], [-0.5, 0.5]];
            P.lean = 0.02 + 0.12 * k;
          } else {
            // Two sharp tugs, leaning back on it
            const j = s.modeT - h.t0, jerk = j < 0.45 ? Math.max(0, Math.sin(j * Math.PI * 2 * 3.2)) : 0;
            P.lean = -0.1 - 0.14 * jerk;
            const sx2 = Math.sin(P.lean) * SHOULDER, sy2 = -Math.cos(P.lean) * SHOULDER;
            const at = (d) => reach(sx2, sy2, sx2 + d * Math.sin(u), sy2 + d * Math.cos(u), UPPER, FORE, true);
            P.arms = [at(12.5 * S), at(8 * S)];
            P.legs = [[0.4, 0.35], [-0.25, 0.2]];
            P.head = [0.4 * S, -0.3 * S];
          }
          break;
        }
        case "climb": {
          const c = s.cl, k = c.k, ph = c.ph, stand = { legs: P.legs, arms: P.arms };
          P.ground = false;
          P.lean = c.lean;
          P.head = ph === "hang" || ph === "hop" ? [-1.5 * S, S] : [0.5 * S, 0.2 * S]; // head back, looking up at his hands
          // Hands on the corner of the last letter; they move in as he gets over
          const gx = c.edge - c.e * S * (ph === "mantle" ? 1.5 + 5.5 * smooth(k) : ph === "stand" ? 7 : 1.5);
          const sx = Math.sin(P.lean) * SHOULDER, sy = -Math.cos(P.lean) * SHOULDER;
          const tx = (gx - s.x) * s.dir, ty = c.hy - s.y;
          const arm = (off) => reach(sx, sy, tx + off, ty, UPPER, FORE, true);
          P.arms = [arm(0), arm(-2.5 * S)];
          if (ph === "crouch") {
            P.legs = mix(stand.legs, [[0.6, 1.2], [0.45, 1.0]], smooth(k));
            P.arms = mix(stand.arms, [[-0.7, 0.4], [-0.9, 0.4]], smooth(k));
          } else if (ph === "reach") {
            P.legs = mix(stand.legs, [[0.25, 0.5], [-0.05, 0.1]], smooth(k));
            P.arms = mix(stand.arms, P.arms, smooth(k));
          } else if (ph === "hop") {
            P.legs = [[0.1, 0.15], [-0.2, 0.25]];
            P.arms = mix([[-0.6, 0.3], [-0.8, 0.3]], P.arms, smooth(clamp(k * 1.5, 0, 1)));
          } else if (ph === "hang") {
            P.legs = [[0.15 + 0.15 * Math.sin(t * 8), 0.25], [-0.05 + 0.12 * Math.sin(t * 8 + 1), 0.35]];
          } else if (ph === "pull") {
            // Front knee comes up, the other foot scrabbles at the text
            const sc = Math.sin(t * 22);
            P.legs = [[0.15 + 1.2 * smooth(k), 0.25 + 1.9 * smooth(k)], [0.15 + 0.25 * sc, 0.6 + 0.35 * sc]];
          } else if (ph === "mantle") {
            // Knee onto the letters, then the hips come up over it
            P.legs = mix([[1.35, 2.15], [0.15, 0.6]], [[0.46, 2.4], [-0.35, 0.3]], smooth(k));
          } else {
            // Stands up and lets go
            const e = smooth(k);
            P.legs = mix([[0.46, 2.4], [-0.35, 0.3]], stand.legs, e);
            P.arms = mix(P.arms, [[0.5, 0.6], [0.2, 0.6]], e);
            P.head = [0.5 * S * (1 - e), 0.2 * S * (1 - e)];
          }
          break;
        }
        case "crouch":
          if (s.crouchKind === "leap") {
            // Winding up for a big jump: sinks deep, arms swinging back
            const k = smooth(clamp(s.modeT / 0.22, 0, 1));
            P.legs = mix(CROUCH.legs, [[1.25, 2.2], [1.05, 2.0]], k);
            P.arms = mix(CROUCH.arms, [[-1.0, 0.35], [-1.25, 0.3]], k);
            P.lean = CROUCH.lean + 0.15 * k;
            P.head = [0, 0.6 * S * k];
            break;
          }
          P.legs = CROUCH.legs.map((l) => [...l]);
          P.arms = CROUCH.arms.map((a) => [...a]);
          P.lean = CROUCH.lean;
          P.head = [0, 0];
          break;
        case "land": {
          // Squashes down on impact, then straightens up as the timer runs out
          const k = clamp(s.modeT / (s.landT || 0.28), 0, 1);
          const e = 1 - smooth(clamp((k - 0.25) / 0.75, 0, 1));
          P.legs = mix([[0.12, 0.15], [-0.12, 0.15]], CROUCH.legs, e);
          P.arms = mix([[0.15, 0.2], [-0.15, 0.2]], CROUCH.arms, e);
          P.lean = CROUCH.lean * e;
          P.head = [0, 0];
          break;
        }
        case "tumble": {
          P.ground = false;
          P.head = [0, 0];
          const T = s.tb;
          if (!T || T.phase === "flop") {
            // Limbs flung about, trailing the spin
            const j = (a, b) => 0.35 * Math.sin(t * a + b);
            P.legs = RAG.legs.map(([th, b], i) => [th + j(11 + i * 3, i), Math.max(0, b + j(9 + i * 2, 2 + i))]);
            P.arms = RAG.arms.map(([u, f], i) => [u + j(13 + i * 4, 1 + i), f + j(8 + i * 3, i)]);
            P.lean = RAG.lean;
          } else {
            P.legs = T.Q.legs.map((l) => [...l]);
            P.arms = T.Q.arms.map((a) => [...a]);
            P.lean = T.Q.lean;
            if (T.phase === "lie") P.legs[1][1] += 0.25 * Math.max(0, Math.sin(t * 9)); // a feeble twitch
          }
          break;
        }
        case "slide": {
          // Crouched low, feet planted in front, arms out for balance; rises as he slows
          const sp = Math.abs(s.vx) / (s.slideV0 || 1), e = 0.35 + 0.65 * sp, f = s.slideFace;
          P.legs = f > 0 ? [[0.9 * e, 1.4 * e], [0.35 * e, 1.2 * e]] : [[-0.2 * e, 1.3 * e], [-0.7 * e, 1.1 * e]];
          P.arms = [[1.3 * e + 0.15 * Math.sin(t * 19), 0.4], [-1.0 * e + 0.15 * Math.sin(t * 17), 0.4]];
          P.lean = (f > 0 ? -0.25 : 0.3) * e;
          P.head = [(f > 0 ? -0.3 : 0.3) * e * S, 0];
          break;
        }
        case "dizzy":
          P.lean = 0.12 * Math.sin(t * 5);
          P.arms = [[0.3 + 0.1 * Math.sin(t * 5), 0.2], [-0.3, 0.2]];
          P.legs = [[0.12, 0.15], [-0.12, 0.15]];
          break;
        case "hang": {
          // By one hand, the other arm and his legs swinging
          P.ground = false;
          P.lean = 0;
          const sw = clamp(-s.w * 0.07, -0.6, 0.6) * s.dir;
          P.legs = [[0.1 + sw + 0.35 * Math.max(0, Math.sin(t * 6)), 0.35], [-0.1 + sw, 0.45]];
          P.arms = [HANG_ARM, [0.9 + 0.5 * Math.sin(t * 9), 0.6]];
          P.head = [0.8 * S, 0.6 * S];
          break;
        }
        case "parachute": {
          P.ground = false;
          const bob = Math.sin(t * 4.2), drift = Math.sin(t * 1.6);
          P.lean = 0.025 * drift;
          P.legs = [[0.18 + 0.08 * bob, 0.28 + 0.1 * Math.max(0, bob)], [-0.12 - 0.08 * bob, 0.3 + 0.1 * Math.max(0, -bob)]];
          P.arms = [[2.52 + 0.05 * bob, 0.1], [-2.52 - 0.05 * bob, -0.1]];
          P.head = [0, 0];
          break;
        }
        case "air":
          P.ground = false;
          P.head = [0, 0];
          if (s.target === "cursor") {
            // Springs off straight-legged, arm sweeping up to it, and tucks
            // his legs as he gets there
            const k = smooth(clamp(s.modeT / 0.24, 0, 1));
            P.legs = mix([[0.08, 0.05], [-0.12, 0.1]], [[0.5, 1.0], [0.1, 0.7]], k);
            P.arms = mix([[2.4, 0.1], [-0.5, 0.2]], [HANG_ARM, [-0.6, 0.4]], k);
          } else if (s.spin > 0) {
            P.legs = [[1.2, 2.0], [1.0, 1.9]]; // tucked for the flip
            P.arms = [[1.0, 1.2], [0.8, 1.2]];
          } else if (s.vy < 0) {
            P.legs = [[0.7, 1.3], [0.2, 0.9]];
            P.arms = [[2.3, 0.3], [-2.3, 0.3]];
          } else {
            // Falling: arms up and out
            P.legs = [[0.35, 0.25], [-0.3, 0.35]];
            P.arms = [[1.9 + 0.25 * Math.sin(t * 20), 0.2], [-1.9 - 0.25 * Math.sin(t * 20 + 1), 0.2]];
          }
          break;
        case "held": {
          // Hanging limp from the head, legs trailing the swing a little
          P.ground = false;
          P.head = [0, 0];
          if (panicking()) {
            // Kicking and flailing
            const k = Math.sin(t * 22);
            P.legs = [[0.15 + 0.6 * k, 0.3 + 0.9 * Math.max(0, k)], [0.15 - 0.6 * k, 0.3 + 0.9 * Math.max(0, -k)]];
            P.arms = [
              [1.95 + 0.5 * Math.sin(t * 19), 0.5 + 0.5 * Math.sin(t * 23)],
              [-1.95 - 0.5 * Math.sin(t * 17 + 1), -0.5 - 0.5 * Math.sin(t * 21)],
            ];
            break;
          }
          const sw = clamp(-s.w * 0.05, -0.5, 0.5) * s.dir;
          P.legs = [[0.05 + sw + 0.08 * Math.sin(t * 2), 0.1], [-0.05 + sw, 0.12]];
          P.arms = [[0.15 + sw, 0.1], [-0.15 + sw, 0.1]];
          break;
        }
        case "sit": {
          P.ground = false;
          P.dy = 0.5 * S;
          const th = Math.PI / 2 - 0.05, kick = reduce ? 0 : 0.35;
          P.legs = [[th, th - 0.1 - kick * Math.sin(t * 3)], [th, th - 0.1 - kick * Math.sin(t * 3 + Math.PI)]];
          P.arms = [[-0.55, -0.2], [-0.75, -0.2]];
          P.lean = -0.06;
          P.head = [0, 0.25 * S * Math.sin(t * 1.7)];
          break;
        }
      }
      // Worn out: shoulders forward, head hangs a little
      const slump = reduce ? 0 : clamp((0.3 - energy()) / 0.3, 0, 1);
      if (slump && (s.mode === "walk" || (s.mode === "idle" && ["stand", "look", "tap"].includes(s.kind)))) {
        P.lean += 0.1 * slump;
        P.head = [P.head[0] + 0.5 * S * slump, P.head[1] + 0.9 * S * slump];
      }
      if (P.ground) {
        // Lowest of feet, knees and hands touches the ground
        let low = 0;
        for (const [th, b] of P.legs) {
          const ky = THIGH * Math.cos(th);
          low = Math.max(low, ky, ky + SHIN * Math.cos(th - b));
        }
        const shy = -Math.cos(P.lean) * SHOULDER;
        for (const [u, f] of P.arms) low = Math.max(low, shy + UPPER * Math.cos(u) + FORE * Math.cos(u + f));
        P.dy = LEG - low;
        if (gaitPose(P)) { s.ikG = null; P.gait = true; }
        else footIK(P, low);
      }
      blendPose(P);
      if (P.ground) headClear(P);
      return P;
    }

    // Standing about: waving, and the fidgets
    function idlePose(P, t) {
      const sx = Math.sin(P.lean) * SHOULDER, sy = -Math.cos(P.lean) * SHOULDER;
      switch (s.kind) {
        case "wave": {
          // Hand up beside his head, clear of it whatever its size, the
          // elbow out to the side, and the hand going side to side
          // The highest place his hand can get to that's still clear of his
          // head (a big head pushes it out and down)
          const L = (UPPER + FORE) * 0.93, hx = P.head[0] - 0.4 * S, hy = -HEAD_Y, clear = HEAD_R + 3 * S;
          let a = 2.7;
          for (; a > 1.3; a -= 0.05) if (Math.hypot(sx + L * Math.sin(a) - hx, sy + L * Math.cos(a) - hy) > clear) break;
          a += 0.22 * Math.sin(s.modeT * 13) - 0.1;
          P.arms[0] = reach(sx, sy, sx + L * Math.sin(a), sy + L * Math.cos(a), UPPER, FORE, false);
          P.head = [-0.4 * S, 0];
          break;
        }
        case "stretch": {
          const e = Math.sin(Math.PI * clamp(s.modeT / 1.6, 0, 1));
          P.arms = [[0.12 + 1.8 * e, 0.15], [-0.12 - 1.8 * e, 0.15]]; // a wide V, clear of his head
          P.lean = 0.02 - 0.14 * e;
          P.head = [-0.6 * S * e, -0.4 * S * e];
          break;
        }
        case "scratch":
          // Hand at the side of his head, fingers going
          P.head = [0.4 * S, 0.3 * S];
          P.arms = [reach(sx, sy, HEAD_R * 0.6 + P.head[0], -HEAD_Y - 2 * S + 0.8 * S * Math.sin(t * 22), UPPER, FORE, false), [-0.12, 0.15]];
          break;
        case "dance": {
          const b = Math.sin(t * 9);
          P.legs = [[0.15 + 0.2 * b, 0.25 + 0.35 * Math.max(0, b)], [-0.15 + 0.2 * b, 0.25 + 0.35 * Math.max(0, -b)]];
          P.arms = [[1.75 + 0.25 * b, 0.9 + 0.35 * b], [-1.75 + 0.25 * b, -0.9 + 0.35 * b]]; // raise the roof
          P.lean = 0.1 * b;
          P.head = [1.2 * S * b, 0];
          break;
        }
        case "tap":
          // Hands on hips, front foot tapping
          P.arms = [[1.1, -1.6], [-1.1, 1.6]];
          P.legs = [[0.3, 0.1 + 0.35 * Math.max(0, Math.sin(t * 14))], [-0.1, 0.05]];
          break;
        case "sneeze": {
          // Ah... (head back) choo! (head forward), a hand up over his mouth
          const k = s.modeT;
          P.lean = k < 1.05 ? -0.25 * (k / 1.05) : 0.35 * Math.exp(-(k - 1.05) * 6);
          P.head = (k < 1.05 ? [-0.8 * (k / 1.05), -0.5] : [1.2 * Math.exp(-(k - 1.05) * 6), 0.8]).map((v) => v * S);
          const lx = Math.sin(P.lean) * SHOULDER, ly = -Math.cos(P.lean) * SHOULDER;
          const mx = Math.sin(P.lean) * HEAD_Y + P.head[0] + S, my = -Math.cos(P.lean) * HEAD_Y + P.head[1] + HEAD_R * 0.45;
          P.arms = [reach(lx, ly, mx, my, UPPER, FORE, false), [-0.12, 0.15]];
          break;
        }
        case "read": {
          // Head bowed over a small open book held just clear of his scarf
          // and face. The two hands stay planted on the top corners.
          const bob = Math.sin(t * 2.1);
          P.lean = 0.06;
          P.head = [0.55 * S, (0.85 + 0.12 * bob) * S];
          P.arms = [
            reach(sx, sy, 4.4 * S, -8.5 * S, UPPER, FORE, false),
            reach(sx, sy, 13.3 * S, -8.5 * S, UPPER, FORE, false),
          ];
          break;
        }
        case "sleep": {
          // Standing doze: chin down, shoulders soft and one slow breath.
          const breath = 0.5 + 0.5 * Math.sin(t * 1.65);
          P.lean = 0.075 + 0.018 * breath;
          P.head = [(0.55 + 0.08 * breath) * S, (1.15 + 0.18 * breath) * S];
          P.legs = [[0.03, 0.03], [-0.03, 0.03]];
          P.arms = [[0.05, 0.08], [-0.04, 0.1]];
          break;
        }
        case "yawn": {
          // A big stretch-yawn: head back, one arm up, then sags
          const e = Math.sin(Math.PI * clamp(s.modeT / 1.8, 0, 1));
          P.arms = [[0.3 + 2.1 * e, 0.4 - 0.3 * e], [-0.2 - 0.5 * e, 0.6]];
          P.head = [-0.7 * S * e, -0.6 * S * e];
          P.lean = 0.02 - 0.12 * e;
          break;
        }
        case "teeter": {
          // Windmilling his arms at the very edge
          const w = t * 16;
          P.arms = [[1.8 + 1.2 * Math.sin(w), 0.2], [-1.8 - 1.2 * Math.sin(w + 1.4), -0.2]];
          P.lean = 0.25 + 0.12 * Math.sin(t * 7);
          P.legs = [[-0.05, 0.05], [-0.25, 0.1]];
          P.head = [0.8 * S, 0.6 * S];
          break;
        }
        case "peek":
          // Leaning out to look over the edge
          P.lean = 0.3;
          P.head = [1.4 * S, 1.4 * S];
          P.arms = [[0.4, 0.3], [-0.5, 0.3]];
          break;
        case "dust": {
          // Brushing his hands off after a climb
          const b = Math.sin(t * 20);
          P.arms = [[1.25 + 0.2 * b, 1.1], [1.0 - 0.2 * b, 1.3]];
          P.head = [0.4 * S, 0.5 * S];
          break;
        }
        case "brace": {
          // Knees bent, arms out wide, wobbling
          const w = Math.sin(t * 18) * Math.exp(-s.modeT * 2.5);
          P.legs = [[0.55, 1.0], [-0.35, 0.9]];
          P.arms = [[1.5 + 0.4 * w, 0.3], [-1.5 + 0.4 * w, -0.3]];
          P.lean = -0.05 + 0.18 * w;
          P.head = [0.5 * S * w, 0.6 * S];
          break;
        }
      }
    }

    // Is there text (other than line p) inside the head at (x, y)?
    function textAt(x, y, p) {
      const hw = HEAD_W - 0.5, hh = HEAD_R - 0.5;
      for (const q of plats) {
        if (q === p || q.base < y - hh || q.l > x + hw || q.r < x - hw) continue;
        for (const g of q.segs) if (g.l < x + hw && g.r > x - hw && g.top < y + hh) return true;
      }
      return false;
    }
    // A lean or a head tilt mustn't put his head into the line above: he
    // straightens up as far as he needs to instead
    function headClear(P) {
      const p = s.plat;
      if (!p || p.floor || s.rot) return;
      const lean = P.lean, h0 = P.head[0];
      for (const k of [1, 0.6, 0.3, 0]) {
        P.lean = lean * k;
        P.head[0] = h0 * k;
        const x = s.x + s.dir * (Math.sin(P.lean) * HEAD_Y + P.head[0]);
        const y = s.y + P.dy - Math.cos(P.lean) * HEAD_Y + P.head[1];
        if (!textAt(x, y, p)) return;
      }
    }

    // ---- Feet on the letters, outside the gait ----
    // The body follows the tallest letter near his middle. Crouching or
    // landing, each foot finds the letter under it instead: the hips sit
    // over the lower one and the other knee bends to reach the taller letter.
    const IK_MODES = ["walk", "idle", "crouch", "land", "skid", "slide", "stumble", "dizzy"];
    function footIK(P, low) {
      const p = s.plat, dt = clamp(s.t - s.ikT, 0, 0.1);
      s.ikT = s.t;
      if (!p || p.floor || !IK_MODES.includes(s.mode) || s.rot) { s.ikG = null; return; }
      const G0 = s.y + LEG, feet = []; // where the old pose puts his lowest point
      // Letter tops step up and down at their edges. Each foot's ground height
      // follows the letter under it on a critically damped spring, or the
      // knee snaps as a foot crosses an edge.
      const fresh = !s.ikG, Wn = 22;
      if (fresh) { s.ikG = [0, 0]; s.ikV = [0, 0]; }
      let Hh = -Infinity;
      P.legs.forEach(([th, b], i) => {
        const kx = THIGH * Math.sin(th), ky = THIGH * Math.cos(th);
        const fx = kx + SHIN * Math.sin(th - b), fy = ky + SHIN * Math.cos(th - b);
        const g = surface(p, s.x + s.dir * fx, 2);
        if (fresh) s.ikG[i] = g;
        else {
          for (let n = Math.ceil(dt * 120), h = dt / n; n--; ) { // small steps stay stable at low frame rates
            s.ikV[i] += (Wn * Wn * (g - s.ikG[i]) - 2 * Wn * s.ikV[i]) * h;
            s.ikG[i] += s.ikV[i] * h;
          }
        }
        // How much lower (+) or higher (-) the letter under this foot is. Only a
        // little lower: he shouldn't sink into a period or the gap between words.
        const d = clamp(s.ikG[i] - G0, -6, 2);
        // 1 when the foot is on the ground, 0 when it's up, blended in between
        const w = clamp((fy - (low - 2.5)) / 1.5, 0, 1);
        Hh = Math.max(Hh, d - (1 - w) * 8); // the hips follow the feet on the ground
        feet.push([fx, fy, d, w]);
      });
      const A = G0 + clamp(Hh, -6, 2);
      s.ikH = fresh ? A : s.ikH + (A - s.ikH) * Math.min(1, dt * 14);
      const h = clamp(s.ikH - G0, -8, 8);
      P.dy += h;
      feet.forEach(([fx, fy, d, w], i) => {
        const gy = low + d - h; // that letter's top, in his hip frame
        const up = Math.min(fy, gy - 0.5); // swinging feet clear the letters
        const ty = up + (fy + d - h - up) * w;
        if (Math.abs(ty - fy) < 0.05) return;
        const [a, f] = reach(0, 0, fx, ty, THIGH, SHIN, false);
        P.legs[i] = [a, -f];
      });
    }

    // ---- Gait: feet that stay put on the letters ----
    // Walking, each foot plants on a letter and stays exactly there while the
    // body passes over it, then lifts, arcs over the letters and comes down a
    // stride ahead. The hips ride as high as the planted feet allow, so they
    // dip as the legs spread and rise as he passes over a foot, and climb over
    // capitals and ascenders on their own. Standing after a walk, both feet
    // stay where they landed.
    const GAIT = {
      // Short steps for short legs, so he walks tall rather than in a crouch.
      // len: stride. duty: share of the stride a foot is down. lift: how
      // high a foot swings. reach: how straight a planted leg gets.
      // slack: how far a planted leg's tip may sit above the letter (a heel
      // lifting); without it, the hips riding even half a pixel low shows as
      // a deeply bent knee on legs this short. dip: how far the body sinks
      // onto a leg as it lands.
      len: 19 * S, duty: 0.6, lift: 2.9 * S, maxLift: 5 * S, reach: 0.998, slack: 0.6 * S, dip: 0.6 * S,
    };
    // Sprinting: long strides with both feet off the ground between them
    const RUN_GAIT = { len: 36 * S, duty: 0.4, lift: 5 * S, maxLift: 5 * S, reach: 0.975, slack: 0.8 * S, dip: 1.4 * S };
    const gaitCfg = () => (s.run ? RUN_GAIT : GAIT);
    // Idle kinds that move his feet themselves
    const LOOSE = ["dance", "tap", "teeter", "brace"];
    const gaitOn = () => s.plat && !s.rot && (s.mode === "walk" || (s.mode === "idle" && !LOOSE.includes(s.kind)));
    // A spot for a foot near x: on a letter rather than in the gap between
    // words, and at the line's usual letter height rather than on top of an
    // ascender or capital. His legs are short, so even a 3px step bends a knee
    // a long way; with both feet at one height he walks tall.
    function footing(p, x, ref, match) {
      if (p.floor) return [x, p.y];
      let best = null;
      // Walking: the line's usual height. Settling: level with the other foot.
      const lvl = match && ref != null ? ref : p.xh ?? ref, reachX = (match ? 7 : 5.5) * S;
      for (const g of p.segs) {
        if (g.r < x - reachX || g.l > x + reachX) continue;
        // Where it's nearest, or the middle of the letter (clear of a taller neighbour)
        for (const cx of g.r - g.l < 1.6 ? [(g.l + g.r) / 2] : [clamp(x, g.l + 0.8, g.r - 0.8), (g.l + g.r) / 2]) {
          // Lower than the line's letters (a comma, a period) is worse than higher
          const d = lvl == null ? 0 : surface(p, cx, 1) - lvl;
          const cost = Math.abs(cx - x) + (d > 0 ? 5 : 2.5) * Math.abs(d);
          if (!best || cost < best[1]) best = [cx, cost];
        }
      }
      const fx = best ? best[0] : x;
      return [fx, surface(p, fx, 1)];
    }
    function gaitStart() {
      const P = s.lastP && s.t - s.lastPT < 0.2 ? s.lastP : null;
      const feet = [0, 1].map((i) => {
        let x = s.x + s.dir * (i ? -1.2 : 1.2) * S;
        if (P && P.ground !== false) {
          const [th, b] = P.legs[i];
          x = s.x + s.dir * (THIGH * Math.sin(th) + SHIN * Math.sin(th - b));
        }
        return { x, y: surface(s.plat, x, 1), up: false };
      });
      s.gt = { feet, ph: 0, dir: s.dir, plat: s.plat, walking: false, hy: s.y + (P ? P.dy : 0), hv: 0 };
    }
    // Out fast, in fast: no hanging in the air before the heel comes down. The
    // foot comes up early, as the knee bends to swing it through, and reaches
    // forward on the way down.
    const swingEase = (k) => 0.45 * k + 0.55 * smooth(k);
    const swingUp = (k) => Math.sin(Math.PI * k) * (1.25 - 0.5 * k); // peaks a little before halfway
    function liftFoot(f, ph, len, duty, ref) {
      const p = s.plat;
      // Lands as this foot's phase comes round to 0, half a stance ahead of the hips
      const tx = s.x + s.dir * ((1 - ph) * len + (duty * len) / 2);
      let [x, y] = footing(p, clamp(tx, p.l + 1, p.r - 1), ref);
      // Not just past the edge of a taller letter: the foot would have to hover
      // over it and then drop. Land on it, or a little further on, instead.
      const tall = (x, y) => surface(p, x - s.dir * 1.6, 1.4) < y - 1.6;
      if (tall(x, y)) {
        let best = null;
        for (const d of [-3, -2.2, -1.4, -0.6, 0.6, 1.4, 2.2, 3]) {
          const cx = clamp(tx + d, p.l + 1, p.r - 1), c = [cx, surface(p, cx, 1)];
          if (!tall(c[0], c[1]) && (!best || Math.abs(c[0] - tx) + Math.abs(c[1] - y) < Math.abs(best[0] - tx) + Math.abs(best[1] - y))) best = c;
        }
        if (best) [x, y] = best;
      }
      // Never further from where the hips will be when it lands than his leg
      // reaches, or it would drag as he goes on
      const hipX = s.x + s.dir * (1 - ph) * len, far = 0.72 * LEG;
      if (Math.abs(x - hipX) > far) { x = clamp(x, hipX - far, hipX + far); y = surface(p, x, 1); }
      // High enough to step over the tallest letter on the way, planned now so
      // the foot rises smoothly rather than jumping as it meets a capital.
      // If a tall letter is right in front of the foot, it first goes up and
      // only then forward (hold: the share of the swing spent going up).
      const cfg = gaitCfg();
      let lift = cfg.lift, hold = 0;
      for (const h of s.run ? [0] : [0, 0.1, 0.2, 0.3]) { // sprinting, a foot held back would trail far behind
        let need = cfg.lift;
        for (let i = 1; i < 12; i++) {
          const k = i / 12, e = swingX(k, h), up = swingUp(k);
          const top = clearance(p, f.x + (x - f.x) * e, 1.2) - 0.8, base = f.y + (y - f.y) * e;
          if (base > top && up > 0.25) need = Math.max(need, (base - top) / up);
        }
        lift = need;
        hold = h;
        if (need <= cfg.maxLift) break;
      }
      Object.assign(f, { up: true, fx: f.x, fy: f.y, tx: x, ty: y, s0: ph, k: 0, dk: 0, hold, lift: Math.min(lift, cfg.maxLift), py: f.y });
    }
    const swingX = (k, hold) => swingEase(clamp((k - hold) / (1 - hold), 0, 1));
    function gaitStep(dt) {
      if (!gaitOn()) { s.gt = null; return; }
      if (!s.gt || s.gt.plat !== s.plat) gaitStart();
      const g = s.gt, p = s.plat, walking = s.mode === "walk", cfg = gaitCfg();
      const len = cfg.len, duty = cfg.duty, speed = s.run ? RUN : WALK;
      // A planted foot the hips are about to leave behind, out of reach
      // (the other foot had to step much further or higher than usual): it
      // steps early rather than drag along the letters
      const behind = (f) => (s.x - f.x) * s.dir > LEG * 0.85;
      if (walking) {
        if (!g.walking || g.dir !== s.dir) {
          // First step: the foot further back swings through to land ahead,
          // while the other one takes his weight from under the hips
          g.walking = true;
          g.dir = s.dir;
          const back = (g.feet[0].x - g.feet[1].x) * s.dir < 0 ? 0 : 1;
          g.ph = (0.8 - back * 0.5 + 1) % 1;
          g.feet.forEach((f) => { f.up = false; });
          liftFoot(g.feet[back], 0.8, len, duty, g.feet[1 - back].y);
        }
        const prev = g.ph;
        g.ph = (g.ph + (speed * dt) / len) % 1;
        g.feet.forEach((f, i) => {
          const a = (prev + i * 0.5) % 1, b = (g.ph + i * 0.5) % 1;
          const other = g.feet[1 - i];
          if (f.up) {
            // Came round: this frame brings it down (in the swing below)
            const k = b < a ? 1 : clamp((b - f.s0) / (1 - f.s0), 0, 1);
            f.dk = k - f.k;
            f.k = k;
          } else if ((a < duty && b >= duty) || (b < duty && !other.up && behind(f))) liftFoot(f, b, len, duty, other.y);
        });
      } else {
        // Stopped: a foot still in the air comes down beside the other one,
        // then a foot left out wide shuffles in under him, so he stands up
        // straight instead of on bent knees
        if (g.walking) { g.restT = 0; g.shuffles = 0; g.shift = null; }
        g.walking = false;
        g.restT = (g.restT || 0) + dt;
        // Shifting his weight over one foot (see below)
        if (g.shift != null) {
          const d = g.shift - s.x, v = 26 * S * dt;
          s.x += clamp(d, -v, v);
          if (Math.abs(d) <= v) { g.shift = null; g.restT = 0.12; }
        }
        if (g.shift == null && g.restT > 0.12 && (g.shuffles || 0) < 3 && !g.feet[0].up && !g.feet[1].up) {
          const far = Math.abs(g.feet[0].x - s.x) > Math.abs(g.feet[1].x - s.x) ? 0 : 1;
          const f = g.feet[far], other = g.feet[1 - far];
          if (Math.abs(f.x - s.x) > 3.2 * S || Math.abs(f.y - other.y) > 1.5) {
            g.shuffles = (g.shuffles || 0) + 1;
            const side = -Math.sign(other.x - s.x) || Math.sign(f.x - s.x) || 1;
            const [x, y] = footing(p, clamp(s.x + side * 1.8 * S, p.l + 1, p.r - 1), other.y, true);
            if (Math.abs(x - s.x) > 3.2 * S && Math.abs(other.x - s.x) > 1.5 * S) {
              // No letter under him to bring it to (he stopped over the space
              // between words): step it in beside the other foot, and move
              // his hips over between the two
              const [x2, y2] = footing(p, clamp(other.x + Math.sign(s.x - other.x) * 2.2 * S, p.l + 1, p.r - 1), other.y, true);
              Object.assign(f, { up: true, settle: true, fx: f.x, fy: f.y, tx: x2, ty: y2, s0: 0, k: 0, py: f.y });
              g.shift = (other.x + x2) / 2;
              g.restT = 0;
            } else {
              Object.assign(f, { up: true, settle: true, fx: f.x, fy: f.y, tx: x, ty: y, s0: 0, k: 0, py: f.y });
              g.restT = 0;
            }
          }
        }
        g.feet.forEach((f, i) => {
          if (!f.up) return;
          if (!f.settle) {
            const other = g.feet[1 - i], side = Math.sign((f.x - other.x) * s.dir) || -1;
            const [x, y] = footing(p, clamp(s.x + s.dir * side * 2 * S, p.l + 1, p.r - 1), other.y, true);
            Object.assign(f, { settle: true, fx: f.x, fy: f.y, tx: x, ty: y, s0: 0, k: 0, py: f.y });
          }
          f.k = Math.min(1, f.k + dt / 0.16);
          if (f.k >= 1) Object.assign(f, { up: false, settle: false, x: f.tx, y: f.ty });
        });
      }
      // Swinging feet: an arc that always clears the letters under it
      for (const f of g.feet) {
        if (!f.up) continue;
        const e = f.settle ? smooth(f.k) : swingX(f.k, f.hold || 0);
        f.x = f.fx + (f.tx - f.fx) * e;
        const up = f.settle ? Math.sin(Math.PI * f.k) : swingUp(f.k);
        const floorY = clearance(p, f.x) - 0.8;
        let y = Math.min(f.fy + (f.ty - f.fy) * e - (f.settle ? 1.5 * S : f.lift) * up, floorY);
        if (!f.settle) {
          // Once past a tall letter, come down off it smoothly rather than
          // drop, but in time to meet the letter it lands on as the step ends
          const share = f.k >= 1 ? 1 : f.dk / (1 - f.k + f.dk);
          const down = Math.max(80 * dt, (f.ty - f.py) * share);
          if (y > f.py + down) y = f.py + down;
          // and rise to clear one smoothly too, unless it would mean going through it
          if (y < f.py - 90 * dt && f.py - 90 * dt <= floorY) y = f.py - 90 * dt;
          if (f.k >= 1) { Object.assign(f, { up: false, x: f.tx, y: f.ty }); g.landT = 0; continue; }
        }
        f.y = f.py = y;
      }
      // Hips: as high as the planted feet let them, on a spring so they glide,
      // but never so high that a planted foot leaves the letter
      const sl = walking ? cfg.slack : 0.4 * S;
      const R = LEG * (walking ? cfg.reach : 0.999) + sl, Rmax = LEG * 0.9992 + sl;
      let want = -Infinity, need = -Infinity;
      for (const f of g.feet) {
        if (f.up) {
          // Settling toward where a swinging foot will land, before it lands:
          // from where the hips will be then, eased in over the second half
          if (f.k > 0.6) {
            const dx = f.settle ? f.tx - s.x : f.tx - (s.x + s.dir * len * (1 - f.s0) * (1 - f.k));
            const h = f.ty - Math.sqrt(Math.max(0, R * R - dx * dx));
            const w = smooth(clamp((f.k - 0.6) / 0.3, 0, 1));
            want = Math.max(want, h > g.hy ? g.hy + (h - g.hy) * w : h);
          }
          continue;
        }
        const dx = f.x - s.x;
        want = Math.max(want, f.y - Math.sqrt(Math.max(0, R * R - dx * dx)));
        need = Math.max(need, f.y - Math.sqrt(Math.max(0, Rmax * Rmax - dx * dx)));
      }
      if (want === -Infinity) want = g.hy - (s.run ? 1.2 * S : 0); // both feet up: mid-stride in a sprint he rises
      // Just after each heel strike the body sinks a little onto the new leg,
      // its knee giving, then rises over it
      if (walking) {
        g.landT = (g.landT ?? 1) + dt;
        want += cfg.dip * Math.sin(Math.PI * clamp(g.landT / 0.24, 0, 1));
      }
      const Wn = 45;
      for (let n = Math.ceil(dt * 120), h = dt / Math.max(1, n); n-- > 0; ) {
        g.hv += (Wn * Wn * (want - g.hy) - 2 * Wn * g.hv) * h;
        g.hy += g.hv * h;
      }
      if (g.hy < need) { g.hy = need; g.hv = Math.max(0, g.hv); }
    }
    // Legs (and walking arms) from the gait, in his hip frame
    function gaitPose(P) {
      const g = s.gt;
      if (!g || !gaitOn() || g.plat !== s.plat) return false;
      P.dy = g.hy - s.y;
      const lx = g.feet.map((f) => (f.x - s.x) * s.dir);
      const Lm = THIGH + SHIN - 0.02;
      g.feet.forEach((f, i) => {
        // Out of reach by a hair (the heel lifting): the tip rises straight up
        // rather than sliding along the letter
        const ly = Math.min(f.y - g.hy, Math.sqrt(Math.max(0, Lm * Lm - lx[i] * lx[i])));
        const [a, b] = reach(0, 0, lx[i], ly, THIGH, SHIN, false);
        P.legs[i] = [a, -b];
      });
      if (s.mode === "walk") {
        // Each arm swings with the opposite leg
        const sw = (i) => clamp(lx[1 - i] / LEG, -1, 1);
        P.arms = s.run
          ? [[sw(0) * 1.3, 1.5], [sw(1) * 1.3, 1.5]] // pumping, elbows bent
          : [[sw(0) * 1.3, 0.2 + 0.45 * Math.max(0, sw(0))], [sw(1) * 1.3, 0.2 + 0.45 * Math.max(0, sw(1))]];
      }
      return true;
    }

    // ---- Easing between poses ----
    // A new mode starts from the pose he was just in rather than snapping
    const BLEND = 0.14;
    function blendPose(P) {
      P.dir = s.dir;
      let B = s.blend;
      if (!B || s.modeT >= BLEND || s.rot) return;
      // He turned round since: the old pose, mirrored
      if (B.dir !== s.dir) {
        const flip = (a) => a.map(([x, y]) => [-x, -y]);
        B = { legs: flip(B.legs), arms: flip(B.arms), lean: -B.lean, head: [-B.head[0], B.head[1]], dy: B.dy, gait: B.gait };
      }
      const k = smooth(s.modeT / BLEND);
      // The gait starts from where the last pose put his feet, so its planted
      // feet carry on as they are
      if (!P.gait) {
        P.legs = mix(B.legs, P.legs, k);
        P.dy = B.dy + (P.dy - B.dy) * k;
      }
      P.arms = mix(B.arms, P.arms, k);
      P.lean = B.lean + (P.lean - B.lean) * k;
      P.head = [B.head[0] + (P.head[0] - B.head[0]) * k, B.head[1] + (P.head[1] - B.head[1]) * k];
    }

    // ---- Drawing ----
    function draw() {
      place();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, CH);
      if (s.mode === "none") return;
      drawParts(); // dust and sweat stay behind him, never dotted on his face
      drawHookBehind();
      drawGuy();
      drawHookFront();
      drawStars();
      drawEmote();
      drawBubble();
    }

    // ---- Where his words go ----
    // Above his head if that's clear. Standing on a line with no room above
    // it, his head is in the line above, so look nearby (higher up, or off to
    // a side past the end of a line) for a spot with no text, keeping it
    // close. Once a spot works it stays put until text gets in the way.
    // How much letter there is inside a box on the page
    function textIn(l, r, t, b) {
      let hit = 0;
      for (const q of plats) {
        if (q.y > b || q.base + 1 < t || q.l > r || q.r < l) continue;
        for (const g of q.segs) {
          if (g.l > r || g.r < l || g.top > b) continue;
          hit += (Math.min(r, g.r) - Math.max(l, g.l)) * (Math.min(b, q.base + 1) - Math.max(t, g.top));
        }
      }
      return hit;
    }
    // Nearby spots, nearest first: [steps sideways, px down]
    const BUB_TRIES = (() => {
      const o = [], c = ([k, dy]) => Math.abs(k) * 14 + Math.abs(dy) * (dy > 0 ? 3 : 1);
      for (let dy = 24; dy >= -60; dy -= 3) for (let k = -6; k <= 6; k++) o.push([k, dy]);
      return o.sort((a, b) => c(a) - c(b));
    })();
    // The top left, on the page, of a bubble bw x bh for his head at h
    function bubbleSpot(h, bw, bh) {
      const y0 = h.y - HEAD_R - 10 - bh;
      // k counts steps sideways; past +-1 it clears his head
      const at = ([k, dy]) => {
        const dx = !k ? 0 : Math.sign(k) * (Math.abs(k) === 1 ? bw / 4 : bw / 2 + HEAD_W + 6 + (Math.abs(k) - 2) * 10);
        return [clamp(h.x - bw * 0.35 + dx * s.dir, 4, W - bw - 4), y0 + dy];
      };
      const cost = (o) => {
        const [x, y] = at(o);
        if (y < 2) return Infinity; // off the top of the page
        // Beside his head is only clear if it misses the head
        if (y + bh > h.y - HEAD_R - 3 && x < h.x + HEAD_R + 3 && x + bw > h.x - HEAD_R - 3) return Infinity;
        return textIn(x - 2, x + bw + 2, y - 2, y + bh + 2);
      };
      if (s.bubOff && (s.t < s.bubNext || cost(s.bubOff) === 0)) return at(s.bubOff);
      s.bubNext = s.t + 0.2; // nowhere clear: look again shortly, not every frame
      let best = BUB_TRIES[0], bc = Infinity;
      for (const o of BUB_TRIES) {
        const c = cost(o);
        if (c === 0) { best = o; break; }
        if (c < bc - 1) { best = o; bc = c; }
      }
      s.bubOff = best;
      return at(best);
    }

    // A speech bubble near his head, its tail pointing at him
    function drawBubble() {
      const b = s.bubble, h = s.headPt;
      if (!b || !h) return;
      const fs = Math.round(13 * clamp(S, 1, 1.5)), pad = 7, lh = fs * 1.3;
      ctx.font = `${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      const lines = [];
      let line = "";
      for (const w of b.text.split(/\s+/)) {
        const t = line ? line + " " + w : w;
        if (line && ctx.measureText(t).width > 200) { lines.push(line); line = w; } else line = t;
      }
      lines.push(line);
      const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2, bh = lines.length * lh + pad * 2 - (lh - fs);
      const [bx, top] = bubbleSpot(h, bw, bh), by = top - VY, hy = h.y - VY;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fillStyle = paper;
      ctx.fill();
      ctx.stroke();
      // The tail, from the side facing his head, covering the bubble's edge where it joins
      ctx.beginPath();
      const tipY = hy - HEAD_R - 3;
      if (by + bh <= tipY) {
        const tx = clamp(h.x, bx + 10, bx + bw - 10);
        ctx.moveTo(tx - 5, by + bh - 1);
        ctx.lineTo(h.x, tipY);
        ctx.lineTo(tx + 5, by + bh - 1);
      } else {
        const right = bx > h.x, ex = right ? bx + 1 : bx + bw - 1, ty = clamp(hy, by + 8, by + bh - 8);
        ctx.moveTo(ex, ty - 5);
        ctx.lineTo(h.x + (right ? 1 : -1) * (HEAD_R + 3), hy);
        ctx.lineTo(ex, ty + 5);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.textBaseline = "top";
      lines.forEach((l, i) => ctx.fillText(l, bx + pad, by + pad + i * lh));
    }

    // The opening canopy: a warm red, paper and gold dome with fine cords
    // running to both raised hands. It uses fixed character colors so a
    // day/night theme change cannot invert it either.
    function drawParachute(P, shx, shy) {
      if (s.mode !== "parachute" || !s.para) return;
      const half = PARACHUTE_HALF * S, h = PARACHUTE_HEIGHT * S, cord = 1.2 * S;
      const base = -HEAD_Y - HEAD_R - skinHeadroom() - PARACHUTE_GAP * S;
      const tilt = Math.sin(s.modeT * 1.7) * 0.05;
      const cs = Math.cos(tilt), sn = Math.sin(tilt);
      const placed = (x, y) => [x * cs - y * sn, base + x * sn + y * cs];
      const hands = P.arms.map(([u, f]) => {
        const ex = shx + UPPER * Math.sin(u), ey = shy + UPPER * Math.cos(u);
        return [ex + FORE * Math.sin(u + f), ey + FORE * Math.cos(u + f)];
      });
      const canopyPath = () => {
        ctx.beginPath();
        ctx.moveTo(-half, 0);
        ctx.bezierCurveTo(-half, -h * 0.62, -half * 0.58, -h, 0, -h);
        ctx.bezierCurveTo(half * 0.58, -h, half, -h * 0.62, half, 0);
        const panel = (2 * half) / 5;
        for (let i = 4; i >= 0; i--) {
          const right = -half + (i + 1) * panel;
          ctx.quadraticCurveTo(right - panel / 2, 5.2 * S, right - panel, 0);
        }
        ctx.closePath();
      };

      // Six fine suspension cords: three to each hand, all gathered along the
      // scalloped hem. They sit behind the character.
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.68;
      ctx.lineWidth = Math.max(0.75, cord);
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        const hand = hands[side < 0 ? 1 : 0];
        for (const k of [0.82, 0.42, 0]) {
          const [ax, ay] = placed(side * k * half, 0.6 * S);
          ctx.beginPath();
          ctx.moveTo(hand[0], hand[1]);
          ctx.lineTo(ax, ay);
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(0, base);
      ctx.rotate(tilt);
      canopyPath();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = PARACHUTE_PAPER;
      ctx.fillRect(-half, -h - 2 * S, 2 * half, h + 8 * S);
      const panel = (2 * half) / 5;
      ctx.fillStyle = PARACHUTE_RED;
      ctx.fillRect(-half, -h - 2 * S, panel + 0.8, h + 8 * S);
      ctx.fillRect(-half + panel * 4 - 0.8, -h - 2 * S, panel + 0.8, h + 8 * S);
      ctx.fillStyle = PARACHUTE_GOLD;
      ctx.fillRect(-half + panel * 1.1, -h - 2 * S, panel * 0.8, h + 8 * S);
      ctx.fillRect(-half + panel * 3.1, -h - 2 * S, panel * 0.8, h + 8 * S);
      ctx.restore();

      canopyPath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.1, LW * 0.85);
      ctx.stroke();

      // Gently bowed ribs follow the dome and stop at each scallop.
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = Math.max(0.7, LW * 0.45);
      for (let i = 1; i < 5; i++) {
        const bx = -half + panel * i;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.quadraticCurveTo(bx * 0.34, -h * 0.55, bx * 0.18, -h * 0.86);
        ctx.stroke();
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, -h - 1.2 * S, 1.9 * S, 0, Math.PI * 2);
      ctx.fillStyle = PARACHUTE_GOLD;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(0.9, LW * 0.65);
      ctx.stroke();
      ctx.restore();
    }

    // A small open book, kept in the character's stable paper-cutout colours
    // so it reads the same beside both page themes.
    function drawBook() {
      if (!(s.mode === "idle" && s.kind === "read")) return;
      const S1 = S;
      ctx.save();
      ctx.translate(9 * S1, -5.25 * S1 + 0.12 * S1 * Math.sin(s.t * 2.1));
      ctx.rotate(-0.045 + 0.018 * Math.sin(s.t * 1.7));
      ctx.lineCap = ctx.lineJoin = "round";

      ctx.fillStyle = "#B91C1C";
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(0.9, LW * 0.65);
      ctx.beginPath();
      ctx.roundRect(-6.7 * S1, -4.25 * S1, 13.4 * S1, 8.5 * S1, 1.1 * S1);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = paper;
      ctx.lineWidth = Math.max(0.7, LW * 0.42);
      ctx.beginPath();
      ctx.moveTo(0, -3.7 * S1);
      ctx.quadraticCurveTo(-2.9 * S1, -4.45 * S1, -5.9 * S1, -3.55 * S1);
      ctx.lineTo(-5.9 * S1, 3.35 * S1);
      ctx.quadraticCurveTo(-2.8 * S1, 2.7 * S1, 0, 3.6 * S1);
      ctx.quadraticCurveTo(2.8 * S1, 2.7 * S1, 5.9 * S1, 3.35 * S1);
      ctx.lineTo(5.9 * S1, -3.55 * S1);
      ctx.quadraticCurveTo(2.9 * S1, -4.45 * S1, 0, -3.7 * S1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -3.7 * S1);
      ctx.lineTo(0, 3.6 * S1);
      ctx.stroke();

      ctx.globalAlpha = 0.62;
      ctx.lineWidth = Math.max(0.55, 0.62 * S1);
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++) {
          const y = (-2.15 + row * 1.65) * S1;
          ctx.beginPath();
          ctx.moveTo(side * 1.15 * S1, y);
          ctx.lineTo(side * (3.5 + row * 0.25) * S1, y + 0.12 * S1);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#B7892F";
      ctx.beginPath();
      ctx.moveTo(4.15 * S1, -3.25 * S1);
      ctx.lineTo(5.15 * S1, -3.2 * S1);
      ctx.lineTo(5.15 * S1, -0.35 * S1);
      ctx.lineTo(4.65 * S1, -0.75 * S1);
      ctx.lineTo(4.15 * S1, -0.35 * S1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hearts, dancing notes and the drifting z's of a doze. These are drawn
    // after the character and before the bubble, with stable colours and no
    // blend mode, so a theme switch cannot invert them.
    function drawEmote() {
      const e = s.emote, h = s.headPt;
      if (!e || !h || e.kind === "none") return;
      const age = Math.max(0, s.t - e.at), duration = Math.max(0.001, e.until - e.at);
      ctx.save();
      ctx.lineCap = ctx.lineJoin = "round";

      if (e.kind === "heart") {
        const k = clamp(age / duration, 0, 1), a = Math.min(1, age * 8) * Math.pow(1 - k, 0.55);
        const x = h.x + (8 + 1.5 * Math.sin(age * 8)) * S * s.dir;
        const y = h.y - VY - HEAD_R - (5 + 23 * smooth(k)) * S;
        const r = (3.25 + 0.75 * Math.sin(Math.min(1, age * 7) * Math.PI)) * S;
        ctx.globalAlpha = a;
        ctx.fillStyle = "#C94F4A";
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(0.75, 0.8 * S);
        ctx.beginPath();
        ctx.moveTo(x, y + r * 0.95);
        ctx.bezierCurveTo(x - r * 1.55, y + r * 0.05, x - r * 1.2, y - r * 1.05, x - r * 0.38, y - r * 0.72);
        ctx.bezierCurveTo(x - r * 0.08, y - r * 0.6, x, y - r * 0.32, x, y - r * 0.2);
        ctx.bezierCurveTo(x, y - r * 0.32, x + r * 0.08, y - r * 0.6, x + r * 0.38, y - r * 0.72);
        ctx.bezierCurveTo(x + r * 1.2, y - r * 1.05, x + r * 1.55, y + r * 0.05, x, y + r * 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.kind === "note") {
        for (let i = 0; i < 2; i++) {
          const cycle = 0.95, local = ((age + i * 0.34) % cycle) / cycle;
          const a = Math.sin(Math.PI * local) * 0.95;
          const x = h.x + (HEAD_R + (5 + i * 6 + 2 * Math.sin(local * Math.PI * 2)) * S) * s.dir;
          const y = h.y - VY - HEAD_R - (2 + 17 * local + i * 3) * S;
          const q = (0.86 + 0.12 * Math.sin(local * Math.PI)) * S;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(x, y);
          ctx.rotate((-0.16 + 0.12 * Math.sin(local * Math.PI * 2)) * s.dir);
          ctx.strokeStyle = ink;
          ctx.fillStyle = "#B7892F";
          ctx.lineWidth = Math.max(0.8, 1.15 * S);
          ctx.beginPath();
          ctx.ellipse(0, 4.1 * q, 1.65 * q, 1.1 * q, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(1.45 * q, 3.7 * q);
          ctx.lineTo(1.45 * q, -4.5 * q);
          ctx.quadraticCurveTo(3.9 * q, -3.8 * q, 3.6 * q, -1.3 * q);
          ctx.stroke();
          ctx.restore();
        }
      } else if (e.kind === "sleep") {
        for (let i = 0; i < 3; i++) {
          const cycle = 1.75, local = ((age + i * 0.52) % cycle) / cycle;
          const a = Math.sin(Math.PI * local) * (0.9 - i * 0.1);
          const q = (1.25 + i * 0.32 + local * 0.22) * S;
          const x = h.x + (HEAD_R * 0.52 + i * 6.5 * S + local * 3 * S) * s.dir;
          const y = h.y - VY - HEAD_R - (2 + local * 21 + i * 5) * S;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(x, y);
          ctx.scale(s.dir, 1);
          ctx.rotate(-0.12);
          ctx.strokeStyle = "#64777D";
          ctx.lineWidth = Math.max(0.9, 1.3 * S);
          ctx.beginPath();
          ctx.moveTo(-2.2 * q, -2.3 * q);
          ctx.lineTo(2.2 * q, -2.3 * q);
          ctx.lineTo(-2.2 * q, 2.3 * q);
          ctx.lineTo(2.2 * q, 2.3 * q);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    function drawGuy() {
      s.face = null;
      const P = pose();
      s.lastP = P;
      s.lastPT = s.t;
      ctx.save();
      ctx.translate(s.x, s.y - VY + P.dy);
      ctx.rotate(s.rot);
      ctx.scale(s.dir, 1);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = LW;
      ctx.lineCap = ctx.lineJoin = "round";

      const sl = Math.sin(P.lean), cl = Math.cos(P.lean);
      const neckX = sl * NECK, neckY = -cl * NECK;
      const shx = sl * SHOULDER, shy = -cl * SHOULDER;
      let hx = sl * HEAD_Y + P.head[0], hy = -cl * HEAD_Y + P.head[1];
      // Tucking his chin (in a cartwheel) turns the head about the top of the neck
      const tuck = P.tuck || 0;
      if (tuck) {
        const c = Math.cos(tuck), sn = Math.sin(tuck);
        [hx, hy] = [neckX + (hx - neckX) * c - (hy - neckY) * sn, neckY + (hx - neckX) * sn + (hy - neckY) * c];
      }
      const skinContext = {
        ctx, pose: P, state: s, motion: skinMotion, S, reduce, ink, paper,
        hx, hy, headR: HEAD_R, headY: HEAD_Y, headW: HEAD_W,
        neckX, neckY, shoulderX: shx, shoulderY: shy, lineWidth: LW,
      };
      const skinDraw = (hook) => {
        if (activeSkin && typeof activeSkin[hook] === "function") activeSkin[hook](skinContext);
      };

      drawParachute(P, shx, shy);

      // Skin pieces that sit behind the skeleton (for example a scarf tail).
      skinDraw("drawBehind");

      // Neck and legs
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(neckX, neckY);
      for (const [th, b] of P.legs) {
        const kx = THIGH * Math.sin(th), ky = THIGH * Math.cos(th);
        ctx.moveTo(0, 0);
        ctx.lineTo(kx, ky);
        ctx.lineTo(kx + SHIN * Math.sin(th - b), ky + SHIN * Math.cos(th - b));
      }
      ctx.stroke();

      // Arms go behind the head, except when his hands hold on to something
      // above him or are at his head. A cut-out head is drawn over them and
      // hides them along its own edge, so only a round head needs the hole.
      const arms = (behind) => {
        ctx.save();
        if (behind && !(headImg && headCut)) {
          ctx.beginPath();
          ctx.rect(-200 * S, -200 * S, 400 * S, 400 * S);
          ctx.arc(hx, hy, HEAD_R + LW / 2, 0, Math.PI * 2, true);
          ctx.clip("evenodd");
        }
        ctx.beginPath();
        for (const [u, f] of P.arms) {
          const ex = shx + UPPER * Math.sin(u), ey = shy + UPPER * Math.cos(u);
          ctx.moveTo(shx, shy);
          ctx.lineTo(ex, ey);
          ctx.lineTo(ex + FORE * Math.sin(u + f), ey + FORE * Math.cos(u + f));
        }
        ctx.stroke();
        ctx.restore();
      };
      // With the hook, the rope runs behind a cut-out face, so the hands on it do too
      const onRope = s.mode === "hook" && headImg && headCut;
      const gripping = (["climb", "hang", "hook"].includes(s.mode) && !onRope) || (s.mode === "air" && s.target === "cursor") ||
        (s.mode === "idle" && (s.kind === "scratch" || s.kind === "sneeze" || s.kind === "read"));
      if (!gripping) arms(true);

      // Skin neckwear sits over the back skeleton and under the shared body.
      skinDraw("drawNeckwear");
      skinDraw("drawBody");
      skinDraw("drawChest");

      // Where his head and hands are on the page, for the speech bubble and the rope
      const m = ctx.getTransform(), onPage = (x, y) => { const q = m.transformPoint(new DOMPoint(x, y)); return [q.x / dpr, q.y / dpr + VY]; };
      const [px, py] = onPage(hx, hy);
      s.headPt = { x: px, y: py };
      s.hands = P.arms.map(([u, f]) => {
        const ex = shx + UPPER * Math.sin(u), ey = shy + UPPER * Math.cos(u);
        return onPage(ex + FORE * Math.sin(u + f), ey + FORE * Math.cos(u + f));
      });

      // Head, tipped a little toward whatever he's watching
      ctx.save();
      if (s.gaze || tuck) {
        const cy = hy + HEAD_R * (tuck ? 0 : 1);
        ctx.translate(hx, cy);
        ctx.rotate(s.gaze + tuck);
        ctx.translate(-hx, -cy);
      }
      ctx.beginPath();
      ctx.arc(hx, hy, HEAD_R, 0, Math.PI * 2);
      if (headImg && headCut) {
        // A cut-out head: the whole picture, as tall as the head, turning
        // with him
        const iw = headImg.naturalWidth || headImg.width, ih = headImg.naturalHeight || headImg.height;
        const h = HEAD_R * 2, w = (h * iw) / ih;
        s.face = { m: ctx.getTransform(), x: hx - w / 2, y: hy - h / 2, w, h }; // where it went, to keep a rope in front off it
        ctx.save();
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(headImg, hx - w / 2, hy - h / 2, w, h);
        ctx.restore();
      } else if (headImg) {
        // The middle square of the picture, in a circle. Not mirrored when he
        // turns round, so a face or writing reads the right way.
        ctx.save();
        ctx.clip();
        ctx.translate(hx, hy);
        ctx.scale(s.dir, 1);
        const iw = headImg.naturalWidth || headImg.width, ih = headImg.naturalHeight || headImg.height, side = Math.min(iw, ih);
        ctx.drawImage(headImg, (iw - side) / 2, (ih - side) * 0.3, side, side, -HEAD_R, -HEAD_R, HEAD_R * 2, HEAD_R * 2);
        ctx.restore();
        ctx.stroke();
      } else {
        // Filled with the page colour, so you can't see through it
        ctx.fillStyle = paper;
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.stroke();
        drawEyes(hx, hy);
      }
      drawHat(hx, hy);
      skinDraw("drawHeadwear");
      skinDraw("drawCharm");
      ctx.restore();

      if (gripping) {
        if (s.mode === "idle" && s.kind === "read") drawBook();
        arms(false);
      }
      skinDraw("drawHandheld");
      ctx.restore();
    }

    // On top of his head, turning with him
    function drawHat(hx, hy) {
      if (!o.hat) return;
      const top = hy - HEAD_R;
      ctx.save();
      if (o.hat === "hardhat") {
        // A dome, a ridge and a brim that sticks out more at the front
        // A round head is wider than a cut-out face, so the hat is bigger on it
        const round = !(headImg && headCut), k = HEAD_R / (round ? 5.9 : 9.5), y = round ? hy - HEAD_R * 0.3 : top + 2.5 * k;
        ctx.lineWidth = Math.max(0.8, k);
        ctx.fillStyle = "#f6c90e";
        ctx.beginPath();
        ctx.ellipse(hx + 0.3 * k, y, 6.2 * k, 5.2 * k, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(hx + 0.3 * k, y - 5.2 * k);
        ctx.lineTo(hx + 0.3 * k, y - k);
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(hx - 7.5 * k, y - 0.6 * k, 16.5 * k, 2 * k, k);
        ctx.fill();
        ctx.stroke();
      } else if (hatImg) {
        // As wide as his head and a bit, its bottom a little way down his head
        const iw = hatImg.naturalWidth || hatImg.width, ih = hatImg.naturalHeight || hatImg.height;
        const w = HEAD_R * 2.3, h = (w * ih) / iw;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(hatImg, hx - w / 2, top + HEAD_R * 0.45 - h, w, h);
      }
      ctx.restore();
    }

    // Two dots that look toward the cursor, or ahead, and blink now and then
    function drawEyes(hx, hy) {
      const m = 1.7 * S, o = 1.6 * S;
      let ex = 1.6 * S, ey = -0.2 * S;
      const head = ctx.getTransform().transformPoint(new DOMPoint(hx, hy));
      const headX = head.x / dpr, headY = head.y / dpr + VY;
      if (panicking()) {
        // Wide eyes and an open mouth
        const gx = hx + 0.8 * S, gy = hy - 0.6 * S;
        ctx.lineWidth = Math.max(0.7, 0.9 * S);
        for (const k of [-o, o]) {
          ctx.beginPath();
          ctx.arc(gx + k, gy, 1.2 * S, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(gx + k, gy, 0.45 * S, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.ellipse(hx + 0.5 * S, hy + 2.6 * S, 0.9 * S, (1.1 + 0.3 * Math.sin(s.t * 30)) * S, 0, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }
      const shut = s.blinkT < 0 || s.mode === "dizzy" || sleeping() ||
        (s.mode === "idle" && s.kind === "sneeze" && s.modeT > 0.9 && s.modeT < 1.4);
      if (s.mode === "held") { ex = 0; ey = 0.6 * S; }
      else if (s.mode === "idle" && s.kind === "read") { ex = 1.1 * S; ey = 0.85 * S; }
      else if (s.mode === "stumble" || s.mode === "tumble" || (s.mode === "idle" && s.kind === "teeter")) { ex = 1.1 * S; ey = -0.8 * S; } // worried, eyes up
      else if (s.mode === "idle" && s.kind === "peek") { ex = 1.3 * S; ey = 1.2 * S; } // looking down over the edge
      else if (can("cursor") && ptr.sx != null && s.t - s.lastMove < 4) {
        const dx = ptr.sx + scrollX - headX, dy = ptr.sy + scrollY - headY, d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) {
          const c = Math.cos(-s.rot), sn = Math.sin(-s.rot);
          ex = ((dx * c - dy * sn) / d) * m * s.dir;
          ey = ((dx * sn + dy * c) / d) * m;
        }
      } else if (s.mode === "idle" && s.kind === "look") {
        ex = m * Math.sin(s.modeT * 2.2); // looking around
      }
      const gx = hx + ex * 0.8, gy = hy + ey * 0.8;
      if (shut) {
        ctx.lineWidth = Math.max(0.8, S);
        ctx.beginPath();
        for (const k of [-o, o]) { ctx.moveTo(gx + k - 0.8 * S, gy); ctx.lineTo(gx + k + 0.8 * S, gy); }
        ctx.stroke();
        return;
      }
      for (const k of [-o, o]) {
        ctx.beginPath();
        ctx.arc(gx + k, gy, 0.85 * S, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Seeing stars: little crosses circling over his head
    function drawStars() {
      const h = s.headPt;
      if (s.mode !== "dizzy" || !h) return;
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(0.8, S);
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = s.t * 6 + (i * Math.PI * 2) / 3, r = 1.5 * S;
        const x = h.x + Math.cos(a) * (HEAD_R + 3 * S), y = h.y - VY - HEAD_R - 2 * S + Math.sin(a) * 2.5 * S;
        ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
        ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Dust, sweat and speed lines, fading out
    function drawParts() {
      if (!parts.length) return;
      ctx.save();
      ctx.fillStyle = ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(0.8, S);
      ctx.lineCap = "round";
      for (const q of parts) {
        const k = q.life / q.max, x = q.x, y = q.y - VY;
        ctx.globalAlpha = k;
        ctx.beginPath();
        if (q.kind === "dash") { ctx.moveTo(x, y); ctx.lineTo(x - q.dir * 8 * S * k, y); ctx.stroke(); }
        else { ctx.arc(x, y, q.r, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.restore();
    }

    // The grappling hook: a shank with two tines and an eye for the rope
    function drawHook(x, y, a) {
      ctx.save();
      ctx.translate(x, y - VY);
      ctx.rotate(a);
      ctx.scale(S, S);
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, 1.3 * S) / S;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -6.5); // shank, up toward the rope
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4.2, 0.5, -4.4, -3.4); // tines
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(4.2, 0.5, 4.4, -3.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -7.6, 1.1, 0, Math.PI * 2); // eye
      ctx.stroke();
      ctx.restore();
    }
    // Where the rope ties on: the far side of the hook's eye
    const eyeOf = (x, y, a) => [x + 8.7 * S * Math.sin(a), y - 8.7 * S * Math.cos(a)];
    // A rope through points on the page, kept out of his head. Behind him
    // (front false) a cut-out head is drawn over it and hides it along its
    // own edge. In front, the rope is drawn on a spare canvas and the face's
    // shape is erased from it. A round head just needs a round hole.
    let ropeCv = null;
    function ropeLine(c, pts) {
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.8, S);
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1] - VY);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1] - VY);
      c.stroke();
    }
    function rope(pts, front) {
      const cut = headImg && headCut, f = s.face;
      if (cut && front && f) {
        if (!ropeCv) ropeCv = document.createElement("canvas");
        if (ropeCv.width !== cv.width || ropeCv.height !== cv.height) { ropeCv.width = cv.width; ropeCv.height = cv.height; }
        const r = ropeCv.getContext("2d");
        r.setTransform(1, 0, 0, 1, 0, 0);
        r.clearRect(0, 0, ropeCv.width, ropeCv.height);
        r.setTransform(ctx.getTransform());
        ropeLine(r, pts);
        r.globalCompositeOperation = "destination-out";
        r.setTransform(f.m);
        r.drawImage(headImg, f.x, f.y, f.w, f.h);
        r.globalCompositeOperation = "source-over";
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha *= 0.75;
        ctx.drawImage(ropeCv, 0, 0);
        ctx.restore();
        return;
      }
      ctx.save();
      const h = s.headPt;
      if (h && !cut) {
        ctx.beginPath();
        ctx.rect(0, 0, W, CH);
        ctx.arc(h.x, h.y - VY, HEAD_R + LW / 2, 0, Math.PI * 2, true);
        ctx.clip("evenodd");
      }
      ctx.globalAlpha *= 0.75;
      ropeLine(ctx, pts);
      ctx.restore();
    }
    // Behind him: the rope he's climbing and the hook it hangs from
    function drawHookBehind() {
      const h = s.hk;
      if (!h) return;
      const climbing = s.mode === "hook" && h.ph === "rope";
      const hanging = s.mode === "climb" && s.cl && s.cl.hook;
      if (!climbing && !hanging) return;
      const A = h.A, [ex, ey] = eyeOf(A.x, A.y, Math.PI);
      if (climbing) {
        // Taut above his hands; the end he's climbed past dangles below
        const G = h.G, sn = Math.sin(h.phi), cs = Math.cos(h.phi), tail = Math.min(34 * S, h.L0 - h.L + 8 * S);
        rope([[ex, ey], [G.x, G.y], [G.x + sn * tail * 0.5, G.y + cs * tail * 0.5], [G.x + sn * tail * 0.3 + Math.sin(s.t * 3) * 1.5 * S, G.y + tail]]);
      } else {
        const fade = s.cl.ph === "stand" ? 1 - s.cl.k : 1;
        if (fade <= 0) return;
        ctx.save();
        ctx.globalAlpha = fade;
        rope([[ex, ey], [A.x - s.cl.e * 2 * S + Math.sin(s.t * 3) * S, A.y + 30 * S]]);
        drawHook(A.x, A.y, Math.PI);
        ctx.restore();
        return;
      }
      drawHook(A.x, A.y, Math.PI);
    }
    // In front: whirling it, throwing it, tugging on it
    function drawHookFront() {
      const h = s.hk;
      if (!h || s.mode !== "hook" || h.ph === "rope" || !s.hands) return;
      const k = hookAt(), hand = s.hands[0], [ex, ey] = eyeOf(k.x, k.y, k.a);
      if (h.ph === "spin") rope([hand, [ex, ey]], true);
      else if (h.ph === "throw") {
        // The rope pays out behind the hook in a loose curve
        const mx = (hand[0] + ex) / 2, my = (hand[1] + ey) / 2 + 14 * S, pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8, u = 1 - t;
          pts.push([u * u * hand[0] + 2 * u * t * mx + t * t * ex, u * u * hand[1] + 2 * u * t * my + t * t * ey]);
        }
        rope(pts, true);
      } else rope([s.hands[1], hand, [ex, ey]], true);
      drawHook(k.x, k.y, k.a);
    }

    // ---- Frame loop ----
    // With reduced motion he sits still, and the loop stops until something
    // changes (a scroll, a resize, a drag)
    let last = performance.now(), running = false, wokeAt = 0, paused = false, dead = false;
    function wake() {
      wokeAt = performance.now();
      if (running || paused || dead) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
    function still() {
      return reduce && !s.bubble && !parts.length && performance.now() - wokeAt > 600 &&
        (s.mode === "sit" || (s.mode === "idle" && s.timer === Infinity && !s.gt?.feet.some((f) => f.up)));
    }
    function frame(now) {
      if (paused || dead) { running = false; return; }
      step(Math.min(0.05, (now - last) / 1000));
      last = now;
      draw();
      if (still()) { running = false; return; }
      requestAnimationFrame(frame);
    }

    // ---- Input ----
    const ptr = { sx: null, sy: null, hist: [], downT: 0, lastT: 0 };
    function pointerVelocity() {
      const now = performance.now();
      while (ptr.hist.length > 1 && now - ptr.hist[0].t > 90) ptr.hist.shift();
      const a = ptr.hist[0], dt = a ? (now - a.t) / 1000 : 0;
      if (dt <= 0.008) return { vx: 0, vy: 0 };
      return { vx: (ptr.sx - a.x) / dt, vy: (ptr.sy - a.y) / dt };
    }
    // Is the point (in window coordinates) on him?
    function hit(cx, cy) {
      if (s.mode === "none") return false;
      const dx = cx + scrollX - s.x, dy = cy + scrollY - s.y;
      const c = Math.cos(-s.rot), sn = Math.sin(-s.rot);
      const lx = dx * c - dy * sn, ly = dx * sn + dy * c;
      return Math.abs(lx) < 12 * S && ly > -(HEAD_Y + HEAD_R + 2) && ly < LEG + 1;
    }
    let dragging = null, pending = null, justDragged = false, hovering = false;
    const setCursor = (c) => { root.style.cursor = c; };
    function track(x, y, time = performance.now(), remember = false) {
      if (remember && ptr.sx != null && ptr.lastT) ptr.hist.push({ x: ptr.sx, y: ptr.sy, t: ptr.lastT });
      if (remember) ptr.hist.push({ x, y, t: time });
      if (remember) while (ptr.hist.length > 12) ptr.hist.shift();
      ptr.sx = x;
      ptr.sy = y;
      ptr.lastT = time;
      s.lastMove = s.t;
      wake();
    }
    function suppressClick() {
      justDragged = true;
      setTimeout(() => { justDragged = false; }, 0);
    }
    function grab(x, y) {
      track(x, y, performance.now(), false);
      wakeCharacter("grab");
      done(false);
      s.emote = null;
      setMode("held");
      Object.assign(s, { plat: null, target: null, intent: null, resume: null, w: 0, heldT: 0, sweatT: 0, hk: null, tb: null, spin: 0, thrown: false, impact: 0 });
      s.rot = Math.atan2(Math.sin(s.rot), Math.cos(s.rot));
      ptr.hist = [{ x, y, t: performance.now() }];
      ptr.downT = performance.now();
      setCursor("grabbing");
      emit("grab");
    }
    function drag(x, y) {
      track(x, y, performance.now(), true);
    }
    function release() {
      const { vx, vy } = pointerVelocity();
      fallFree();
      s.thrown = true;
      s.vx = clamp(vx, -2500, 2500);
      s.vy = clamp(vy, -2500, 2500);
      // A hard throw sends him head over heels
      if (Math.abs(s.vx) > TUMBLE_MIN * 0.9 && !reduce) { s.spin = Math.PI * 2 * (Math.abs(s.vx) > 1200 ? 2 : 1); s.spinDir = Math.sign(s.vx); }
      emit("throw", { vx: s.vx, vy: s.vy });
      dragging = null;
      suppressClick();
      setCursor(hovering ? "grab" : "");
    }

    on(window, "pointermove", (e) => {
      if (e.pointerType === "touch") return;
      ptr.mouse = true;
      const now = performance.now();
      if (dragging === e.pointerId) { drag(e.clientX, e.clientY); return; }
      if (pending && pending.id === e.pointerId && pending.type === "mouse") {
        if (Math.hypot(e.clientX - pending.x, e.clientY - pending.y) >= 5) {
          pending.moved = true;
          if (pending.canDrag) {
            const q = pending;
            pending = null;
            dragging = e.pointerId;
            setCursor("grabbing");
            grab(q.x, q.y);
            drag(e.clientX, e.clientY);
            return;
          }
        }
        track(e.clientX, e.clientY, now, false);
        return;
      }
      track(e.clientX, e.clientY, now, true);
      const { vx, vy } = pointerVelocity();
      maybeSkitter(e.clientX, e.clientY, vx, vy);
      if (!o.draggable) { hovering = false; return; }
      const h = hit(e.clientX, e.clientY);
      if (h !== hovering) { hovering = h; setCursor(h ? "grab" : ""); }
    }, true);

    on(window, "pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if (hit(e.clientX, e.clientY)) {
        e.preventDefault();
        e.stopPropagation();
        pending = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), type: "mouse", canDrag: o.draggable, moved: false };
        track(e.clientX, e.clientY, pending.t, false);
        return;
      }
      // A click near him (not on him), for the ordinary startle hop
      clickAt = { x: e.clientX + scrollX, y: e.clientY + scrollY };
      wake();
    }, { capture: true, passive: false });
    on(window, "pointerup", (e) => {
      if (dragging === e.pointerId) { release(); return; }
      if (pending && pending.id === e.pointerId) {
        const q = pending;
        pending = null;
        suppressClick();
        if (!q.moved) pokeCharacter();
      }
    }, true);
    on(window, "pointercancel", (e) => {
      if (dragging === e.pointerId) release();
      if (pending && pending.id === e.pointerId) pending = null;
    }, true);
    // A click caused by releasing a drag or poke must not follow a link beneath him.
    on(window, "click", (e) => { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    on(root, "mouseleave", () => { ptr.mouse = false; if (s.mode === "hang") letGo(); });
    on(window, "blur", () => {
      pending = null;
      if (dragging != null) release();
      if (s.mode === "hang") letGo();
    });
    on(window, "touchstart", () => { ptr.mouse = false; }, { capture: true, passive: true });

    // Touch uses the same tap-versus-drag threshold without interfering with
    // an ordinary page scroll that starts away from him.
    on(window, "touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      if (!hit(t.clientX, t.clientY)) { track(t.clientX, t.clientY, performance.now(), false); return; }
      e.preventDefault();
      pending = { id: "touch", x: t.clientX, y: t.clientY, t: performance.now(), type: "touch", canDrag: o.draggable, moved: false };
      track(t.clientX, t.clientY, pending.t, false);
    }, { passive: false, capture: true });
    on(window, "touchmove", (e) => {
      const t = e.touches[0];
      if (dragging === "touch") {
        if (t) { e.preventDefault(); drag(t.clientX, t.clientY); }
        return;
      }
      if (!pending || pending.type !== "touch" || !t) return;
      if (Math.hypot(t.clientX - pending.x, t.clientY - pending.y) < 5) return;
      pending.moved = true;
      if (pending.canDrag) {
        const q = pending;
        pending = null;
        e.preventDefault();
        dragging = "touch";
        grab(q.x, q.y);
        drag(t.clientX, t.clientY);
      }
    }, { passive: false, capture: true });
    const touchEnd = () => {
      if (dragging === "touch") { release(); suppressClick(); return; }
      if (pending && pending.type === "touch") {
        const q = pending;
        pending = null;
        if (!q.moved) pokeCharacter();
      }
    };
    on(window, "touchend", touchEnd, true);
    on(window, "touchcancel", () => {
      if (dragging === "touch") release();
      if (pending && pending.type === "touch") pending = null;
    }, true);

    // Double-clicking the page calls him over. Interactive controls keep
    // their native double-click behaviour, and a double-click on the character
    // is handled as two pokes rather than a request to stand under the cursor.
    on(window, "dblclick", (e) => {
      if (e.button !== 0 || hit(e.clientX, e.clientY)) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target && target.closest("a, button, input, textarea, select, label, summary, [contenteditable], [role='button']")) return;
      runCharacterTo({ x: e.clientX + scrollX, y: e.clientY + scrollY, within: target });
    }, true);

    // ---- Layout tracking ----
    on(window, "resize", () => { resize(); measure(); });
    on(window, "scroll", () => {
      // How fast the page is being flung, for his balance
      const now = performance.now(), dt = Math.max(8, now - lastScrollT) / 1000;
      scrollV = scrollV * 0.5 + ((scrollY - lastScrollY) / dt) * 0.5;
      lastScrollY = scrollY;
      lastScrollT = now;
      wake();
    }, { passive: true });
    on(motionQuery, "change", wake);
    on(matchMedia("(prefers-color-scheme: dark)"), "change", () => { pickColor(); wake(); });
    const ro = new ResizeObserver(() => soon());
    ro.observe(document.body);
    if (document.fonts) document.fonts.ready.then(() => { if (!dead) { cache = new WeakMap(); measure(); } });
    const mo = new MutationObserver((list) => { if (list.some((m) => !layer.contains(m.target))) soon(); });
    mo.observe(document.body, { childList: true, characterData: true, subtree: true });

    // ---- Start ----
    // He drops in from the top of the screen onto the first line in view.
    // With reduced motion he's sitting on the end of it already.
    function start() {
      measure();
      const inView = plats.filter((p) => p.y - scrollY > 30 && p.y - scrollY < innerHeight * 0.8 && p.r - p.l > 50);
      let want = o.start;
      try { if (typeof want === "string") want = document.querySelector(want); } catch (e) { want = null; }
      const mine = want && want.contains && plats.find((p) => p.el && (want.contains(p.el) || p.el.contains(want)));
      // A configured line is used when the full canopy and a visible descent
      // fit above it. Near the very top of the page, land on the next line in
      // view instead so the opening never starts with the canopy off-screen.
      const lift = parachuteLift();
      const topEdge = 8;
      const minDescent = 42 * S;
      const hasRoom = (line) => line.y - scrollY >= LEG + lift + topEdge + minDescent;
      const belowMine = mine ? inView.find((line) => hasRoom(line) && line.y > mine.y) : null;
      const stage = mine && hasRoom(mine) ? mine : belowMine || inView.find(hasRoom);
      const p = stage || mine || inView[0] || plats.find((p) => p.r - p.l > 50) || plats[0];
      if (!p) {
        s.x = W / 2;
        s.y = scrollY - 40;
        fallFree();
        return;
      }
      if (reduce) {
        s.dir = 1;
        s.plat = p;
        sitAtEdge();
        return;
      }
      let x = p.l + (p.r - p.l) * rand(0.2, 0.6);
      // Start with the crown just inside the viewport. If this line cannot
      // hold a full opening, release as high as its surface allows.
      const top = Math.min(scrollY + topEdge + lift, surface(p, x) - LEG - 2 * S);
      // Asked for a line: fall where no line above it is in the way
      const clear = (x) => !mine || !plats.some((q) => q !== p && q.y < p.y && q.y > top && x > q.l - 10 * S && x < q.r + 10 * S);
      for (let i = 0; i < 40 && !(roomy(p, x) && clear(x)); i++) x = p.l + (p.r - p.l) * Math.random();
      s.x = x;
      s.dir = chance(0.5) ? 1 : -1;
      if (!can("dropIn")) { stand(p); idle("look", rand(1, 2)); return; }
      s.y = clear(x) ? top : p.y - 40 * S - LEG;
      startParachute(p, x, s.y);
    }

    // ---- Head picture ----
    let headImg = null, headCut = false;
    // A picture with see-through corners is a head cut out of its background
    function seeThrough(img) {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 8;
        const x = c.getContext("2d");
        x.drawImage(img, 0, 0, 8, 8);
        const d = x.getImageData(0, 0, 8, 8).data;
        return [0, 7, 56, 63].some((i) => d[i * 4 + 3] < 128);
      } catch (e) {
        return false; // a picture from another site can't be read
      }
    }
    function setHead(h) {
      headImg = null;
      if (!h) return;
      const img = typeof h === "string" ? Object.assign(new Image(), { src: h }) : h;
      const ready = () => {
        if (dead || o.head !== h) return;
        headImg = img;
        headCut = o.headShape === "cutout" || (o.headShape !== "circle" && seeThrough(img));
        wake();
      };
      if (img instanceof HTMLImageElement && !(img.complete && img.naturalWidth)) img.addEventListener("load", ready, { once: true });
      else ready();
    }

    let hatImg = null;
    function setHat(h) {
      hatImg = null;
      if (!h || h === "hardhat") return wake();
      const img = typeof h === "string" ? Object.assign(new Image(), { src: h }) : h;
      const ready = () => { if (!dead && o.hat === h) { hatImg = img; wake(); } };
      if (img instanceof HTMLImageElement && !(img.complete && img.naturalWidth)) img.addEventListener("load", ready, { once: true });
      else ready();
    }

    setHead(o.head);
    setHat(o.hat);
    start();
    wake();

    const api = {
      // Stop the animation (he stays where he is) and start it again
      pause() { paused = true; },
      resume() { paused = false; wake(); },
      // Measure the text again, after you change the page
      refresh() { cache = new WeakMap(); measure(); },
      destroy() {
        dead = true;
        done(false);
        if (s.bubble) s.bubble.resolve();
        offs.forEach((off) => off());
        ro.disconnect();
        mo.disconnect();
        layer.remove();
        listeners.clear();
        if (hovering || dragging != null) setCursor("");
      },

      // Change options while he runs: behaviors, energy, adventure, color,
      // head, headSize, hat. (size is fixed once he's made.)
      set(opts = {}) {
        if (opts.behaviors) Object.assign(o.behaviors, opts.behaviors);
        for (const k of ["energy", "adventure"]) if (opts[k] != null) o[k] = clamp(+opts[k], 0, 1);
        if ("color" in opts) { o.color = opts.color; pickColor(); }
        if ("headShape" in opts) o.headShape = opts.headShape;
        if ("everyLine" in opts) o.everyLine = !!opts.everyLine;
        if ("hat" in opts) { o.hat = opts.hat; setHat(o.hat); }
        if ("head" in opts || "headShape" in opts) { if ("head" in opts) o.head = opts.head; setHead(o.head); }
        if ("head" in opts || "headSize" in opts) {
          if ("headSize" in opts) o.headSize = opts.headSize;
          sizeHead();
        }
        if ("skin" in opts) { o.skin = opts.skin; setSkin(o.skin); }
        if (("head" in opts || "headSize" in opts || "skin" in opts) &&
            (s.mode === "walk" || s.mode === "idle") && s.plat && !roomy(s.plat, s.x)) fallFree();
        wake();
        return api;
      },

      // Things to do. Each returns a promise: true once he's done it, false
      // if he couldn't or something stopped him (being picked up, a new task).
      // With reduced motion they do nothing and give false, except say().
      walkTo(target, { stay } = {}) { return ask("walkTo", { target, stay }); }, // an element, a selector, or {x, y} on the page
      sit(seconds) { return ask("sit", { dur: seconds }); }, // at the nearer end of his line
      jump() { return ask("jump"); }, // up to a line above if there's one near, or a hop
      cartwheel() { return ask("cartwheel"); }, // false if there isn't room on his line
      hook() { return ask("hook"); }, // up to a line too high to jump to. false if there isn't one in reach
      sprint() { return ask("sprint"); }, // false if his line is too short
      wave(seconds = 1.6) { return ask("wave", { dur: seconds }); },
      greet(seconds = 1.8) {
        const action = ask("wave", { dur: seconds });
        if (dead || reduce || !s.plat) return action;
        const said = speak("你好呀！", Math.max(1.4, seconds), "greeting");
        return action.then((ok) => said.then(() => ok));
      },
      dance(seconds = 3) { return ask("dance", { dur: seconds }); },
      read(seconds = 4.5) { return ask("read", { dur: seconds }); },
      sneeze() { return ask("sneeze", { dur: 1.6 }); },
      sleep(seconds = Infinity) { return ask("sleep", { dur: seconds }); },
      wake() { return wakeCharacter("api", true); },
      climb() { return ask("climb"); },
      runTo(target) { return runCharacterTo(target); },
      poke() { return pokeCharacter(); },
      say(text, seconds) { return speak(text, seconds, "api"); },

      // Events: mode, land, jump, climb, edge, sit, wave, arrive, grab, throw,
      // say, talk, poke, call, wake, dance, read, sneeze, sleep, cartwheel,
      // sprint, skid, trip, hook, swing, ragdoll, slide, dizzy, fidget,
      // startle, brace
      on(name, fn) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(fn);
        return () => api.off(name, fn);
      },
      off(name, fn) { listeners.get(name)?.delete(fn); return api; },

      // Where he is and what he's doing
      state() {
        return {
          mode: s.mode === "idle" ? s.kind : s.mode,
          action: s.mode === "idle" ? s.kind : s.mode,
          sleeping: sleeping(),
          x: s.x, y: s.y + LEG,
          element: s.plat?.el || null,
          facing: s.dir > 0 ? "right" : "left",
          tired: +s.tired.toFixed(2),
          busy: !!s.task,
          skin: o.skin || null,
        };
      },
    };
    return api;
  }

  let current = null;
  const littleGuy = {
    init(opts) {
      if (current) current.destroy();
      current = create(opts || {});
      return current;
    },
    destroy() {
      if (current) current.destroy();
      current = null;
    },
  };
  window.littleGuy = littleGuy;

  // Options from the script tag's data attributes, e.g.
  // <script src="little-guy.js" data-selector="article p" data-size="1.5" defer></script>
  // data-manual on the tag means: wait for littleGuy.init()
  const tag = document.currentScript;
  if (tag && !("manual" in tag.dataset)) {
    const d = tag.dataset, opts = {};
    if (d.selector) opts.selector = d.selector;
    if (d.color) opts.color = d.color;
    if (d.size) opts.size = parseFloat(d.size);
    if (d.reducedMotion) opts.reducedMotion = d.reducedMotion;
    if (d.draggable) opts.draggable = d.draggable !== "false";
    if (d.zIndex) opts.zIndex = d.zIndex;
    if (d.energy) opts.energy = parseFloat(d.energy);
    if (d.adventure) opts.adventure = parseFloat(d.adventure);
    if (d.head) opts.head = d.head;
    if (d.headSize) opts.headSize = parseFloat(d.headSize);
    if (d.headShape) opts.headShape = d.headShape;
    if (d.hat) opts.hat = d.hat;
    if (d.everyLine) opts.everyLine = d.everyLine !== "false";
    // data-disable="climb, hop-off"
    if (d.disable) {
      opts.behaviors = {};
      for (const b of d.disable.split(/[\s,]+/)) if (b) opts.behaviors[b.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = false;
    }
    const go = () => littleGuy.init(opts);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
    else go();
  }
})();
