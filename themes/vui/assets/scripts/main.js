/* Vui theme scripts — vanilla, no dependencies. By Loria (MIT). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---- color scheme: dark / light / system, remembered ---- */
  var schemeBtn = $("[data-scheme-toggle]");
  function applyScheme(choice) {
    var dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.scheme = dark ? "dark" : "light";
    document.documentElement.dataset.schemeChoice = choice;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = choice === "system" ? "light dark" : choice;
    if (schemeBtn) schemeBtn.setAttribute("aria-label", "切换深浅色（当前" + ({ system: "跟随系统", light: "浅色", dark: "深色" }[choice]) + "）");
    if (window.__vuiCosmos) window.__vuiCosmos.refresh();
  }
  applyScheme(document.documentElement.dataset.schemeChoice || "dark");
  if (schemeBtn) schemeBtn.addEventListener("click", function () {
    var order = ["dark", "light", "system"];
    var next = order[(order.indexOf(document.documentElement.dataset.schemeChoice || "dark") + 1) % 3];
    try { localStorage.setItem("vui-scheme", next); } catch (e) {}
    applyScheme(next);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if ((document.documentElement.dataset.schemeChoice || "dark") === "system") applyScheme("system");
  });
  window.addEventListener("storage", function (e) { if (e.key === "vui-scheme" && e.newValue) applyScheme(e.newValue); });

  /* ================================================================
     Cosmos — starfield + slowly rotating stardust vortex (canvas).
     The one bold thing in this theme; everything else stays quiet.
     - pointer-events:none, never blocks text
     - prefers-reduced-motion: one static frame, no rAF loop
     - pauses when tab hidden or via the footer toggle (remembered)
     - fewer particles on small screens, DPR capped, ~30fps throttle
     ================================================================ */
  (function cosmos() {
    var canvas = $("#vui-cosmos");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var intensity = canvas.dataset.intensity || "normal";
    var density = intensity === "sparse" ? 0.55 : intensity === "dense" ? 1.5 : 1;
    var W = 0, H = 0, stars = [], dust = [], raf = 0, running = false, last = 0, t = 0;
    var mouseX = 0, mouseY = 0, parX = 0, parY = 0;
    var paused = false;
    try { paused = localStorage.getItem("vui-cosmos-paused") === "1"; } catch (e) {}
    var toggleBtn = $("[data-cosmos-toggle]");

    function palette() {
      var light = document.documentElement.dataset.scheme === "light";
      return light
        ? { star: "70,92,128", dust: "92,120,165", core: "120,148,190", alpha: 0.5 }
        : { star: "226,234,248", dust: "198,214,238", core: "240,245,252", alpha: 1 };
    }
    function center() {
      /* vortex sits upper-right on desktop, centred near the top on mobile */
      return W < 760 ? { x: W * 0.5, y: H * 0.27, r: W * 0.78 }
                     : { x: W * 0.69, y: H * 0.37, r: Math.min(W, H) * 0.66 };
    }
    function build() {
      var area = W * H;
      var nStars = Math.round(Math.min(260, area / 9000) * density);
      var nDust = Math.round(Math.min(1700, Math.max(560, area / 1300)) * density);
      if (W < 760) { nStars = Math.round(nStars * 0.6); nDust = Math.round(nDust * 0.55); }
      stars = []; dust = [];
      var i;
      for (i = 0; i < nStars; i++) stars.push({
        x: Math.random(), y: Math.random(),
        r: Math.random() * 1.3 + 0.3, tw: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.1, depth: 0.3 + Math.random() * 0.7
      });
      /* logarithmic-spiral arms: angle grows with log(radius), plus scatter */
      for (i = 0; i < nDust; i++) {
        var u = Math.pow(Math.random(), 0.78); if (i % 7 === 0) u *= 0.32;            /* 0 core → 1 rim */
        var arm = (i % 2) * Math.PI;                      /* two arms */
        var ang = arm + u * 5.2 + (Math.random() - 0.5) * (0.35 + u * 1.15);
        dust.push({
          u: u, ang: ang,
          scatter: (Math.random() - 0.5) * 0.34,
          r: (1 - u) * 1.7 + Math.random() * 1.35 + 0.3,
          tw: Math.random() * Math.PI * 2,
          sp: 0.5 + Math.random() * 1.4,
          warm: Math.random() < 0.08
        });
      }
    }
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (!running) draw(0);
    }
    function draw(now) {
      var p = palette(), c = center(), i, s, a, x, y;
      ctx.clearRect(0, 0, W, H);
      /* soft core glow */
      var glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 0.85);
      glow.addColorStop(0, "rgba(" + p.core + "," + (0.11 * p.alpha) + ")");
      glow.addColorStop(0.45, "rgba(" + p.dust + "," + (0.055 * p.alpha) + ")");
      glow.addColorStop(1, "rgba(" + p.dust + ",0)");
      ctx.fillStyle = glow;
      ctx.fillRect(c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
      /* starfield with parallax */
      for (i = 0; i < stars.length; i++) {
        s = stars[i];
        a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.tw + t * s.sp))) * p.alpha;
        x = s.x * W + parX * 14 * s.depth;
        y = s.y * H + parY * 10 * s.depth;
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.2832);
        ctx.fillStyle = "rgba(" + p.star + "," + (a * 0.85).toFixed(3) + ")";
        ctx.fill();
      }
      /* stardust vortex: inner particles orbit faster (differential rotation) */
      var rot = t * 0.021;
      for (i = 0; i < dust.length; i++) {
        s = dust[i];
        var rad = (0.035 + s.u * 0.965) * c.r * (1 + s.scatter);
        var ang = s.ang + rot * (1.6 - s.u * 1.05);
        x = c.x + Math.cos(ang) * rad * 1.18 + parX * 22;
        y = c.y + Math.sin(ang) * rad * 0.82 + parY * 16;
        if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
        a = (1 - s.u * 0.55) * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(s.tw + t * s.sp))) * p.alpha;
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.2832);
        ctx.fillStyle = s.warm && p.alpha === 1
          ? "rgba(238,226,205," + (a * 0.8).toFixed(3) + ")"
          : "rgba(" + p.dust + "," + (a * 0.9).toFixed(3) + ")";
        ctx.fill();
      }
    }
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return;               /* ~30fps is plenty for dust */
      t += Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      parX += (mouseX - parX) * 0.04;
      parY += (mouseY - parY) * 0.04;
      draw(now);
    }
    function start() {
      if (running || paused || document.hidden) return;
      if (reducedMotion.matches) { draw(0); return; }
      running = true; last = 0;
      raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function syncToggle() {
      if (!toggleBtn) return;
      toggleBtn.textContent = paused ? "恢复星尘" : "暂停星尘";
      toggleBtn.setAttribute("aria-pressed", String(paused));
    }
    if (toggleBtn) toggleBtn.addEventListener("click", function () {
      paused = !paused;
      try { localStorage.setItem("vui-cosmos-paused", paused ? "1" : "0"); } catch (e) {}
      syncToggle();
      if (paused) { stop(); draw(0); } else start();
    });
    addEventListener("pointermove", function (e) {
      mouseX = e.clientX / innerWidth - 0.5;
      mouseY = e.clientY / innerHeight - 0.5;
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
    if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", function () {
      if (reducedMotion.matches) { stop(); draw(0); } else start();
    });
    var resizeTimer = null;
    addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    });
    window.__vuiCosmos = { refresh: function () { if (!running) draw(0); } };
    resize(); syncToggle(); start();
  })();

  /* ---- header shadow on scroll + back to top + reading progress ---- */
  var header = $(".site-header"), floatTop = $(".to-top");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", scrollY > 24);
    if (floatTop) floatTop.classList.toggle("show", scrollY > 600);
    var bar = $("[data-read-bar]"), pct = $("[data-read-progress]");
    if (bar || pct) {
      var h = document.documentElement.scrollHeight - innerHeight;
      var p = h > 0 ? Math.min(100, Math.round(scrollY / h * 100)) : 100;
      if (bar) bar.style.width = p + "%";
      if (pct) pct.textContent = p + "%";
    }
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $$("[data-back-top]").forEach(function (b) {
    b.addEventListener("click", function () { scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" }); });
  });

  /* ---- mobile nav ---- */
  var menuBtn = $("[data-mobile-menu]"), mobileNav = $("#mobile-nav");
  if (menuBtn && mobileNav) {
    var setMenu = function (open) {
      mobileNav.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", function () { setMenu(mobileNav.hidden); });
    mobileNav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !mobileNav.hidden) { setMenu(false); menuBtn.focus(); } });
    document.addEventListener("pointerdown", function (e) {
      if (!mobileNav.hidden && !mobileNav.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
  }

  /* ---- search dialog (/api/search.json), Ctrl+K / slash, Esc, focus ---- */
  var dialog = $("#vui-search"), input = $("#vui-search-input"),
      results = $("#vui-search-results"), status = $("#vui-search-status"),
      index = null, loading = null, lastFocus = null;
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!loading) loading = fetch("/api/search.json").then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { index = Array.isArray(d) ? d : []; return index; })
      .catch(function () { index = []; return index; });
    return loading;
  }
  function openSearch() {
    if (!dialog) return;
    lastFocus = document.activeElement;
    if (!dialog.open) dialog.showModal();
    loadIndex();
    requestAnimationFrame(function () { input.focus(); input.select(); });
  }
  $$("[data-search-open]").forEach(function (b) { b.addEventListener("click", openSearch); });
  document.addEventListener("keydown", function (e) {
    var tag = (document.activeElement || {}).tagName;
    var typing = tag === "INPUT" || tag === "TEXTAREA" || (document.activeElement || {}).isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); openSearch(); }
  });
  if (dialog) {
    dialog.addEventListener("click", function (e) {
      var r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener("close", function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
    var timer = null;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var q = input.value.trim().toLowerCase();
        if (!q) { results.innerHTML = ""; status.textContent = "输入关键词开始搜索"; return; }
        loadIndex().then(function (data) {
          if (input.value.trim().toLowerCase() !== q) return;
          var hits = data.filter(function (p) {
            return (p.title + " " + (p.content || "") + " " + (p.tags || []).join(" ")).toLowerCase().indexOf(q) > -1;
          }).slice(0, 12);
          status.textContent = hits.length ? "找到 " + hits.length + " 篇" : "没有找到「" + input.value.trim() + "」";
          results.innerHTML = hits.map(function (p) {
            return '<li><a href="' + esc(p.link) + '"><span class="r-meta">' + esc(p.date || "") +
              ((p.tags || []).length ? " · " + esc(p.tags.join(" / ")) : "") + "</span><strong>" + esc(p.title) +
              "</strong><small>" + esc((p.content || "").slice(0, 110)) + "</small></a></li>";
          }).join("");
        });
      }, 140);
    });
  }

  /* ---- lightbox ---- */
  var lightbox = $("#vui-lightbox");
  if (lightbox) {
    $("[data-lightbox-close]", lightbox).addEventListener("click", function () { lightbox.close(); });
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });
    $$(".prose img").forEach(function (img) {
      img.addEventListener("click", function () {
        var big = $("img", lightbox);
        big.src = img.currentSrc || img.src; big.alt = img.alt || "";
        $(".lightbox-caption", lightbox).textContent = img.alt || "";
        if (!lightbox.open) lightbox.showModal();
      });
    });
  }

  /* ---- code copy ---- */
  if (navigator.clipboard) $$(".prose pre").forEach(function (pre) {
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "code-copy"; btn.textContent = "复制";
    btn.setAttribute("aria-label", "复制代码");
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code");
      navigator.clipboard.writeText(code ? code.innerText : pre.innerText).then(function () {
        btn.textContent = "已复制 ✓";
        setTimeout(function () { btn.textContent = "复制"; }, 1600);
      });
    });
    pre.appendChild(btn);
  });

  /* ---- TOC scrollspy ---- */
  var tocLinks = $$(".toc a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[decodeURIComponent(a.getAttribute("href").slice(1))] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove("active"); });
          byId[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-15% 0px -70% 0px" });
    tocLinks.forEach(function (a) {
      var el = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
      if (el) spy.observe(el);
    });
  }

  /* ---- memos heatmap: 53 weeks (PC) + monthly bars (mobile) ---- */
  var heat = $("[data-heatmap]");
  if (heat) {
    var counts = {};
    (heat.dataset.dates || "").split(",").forEach(function (d) { if (d) counts[d] = (counts[d] || 0) + 1; });
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var start = new Date(today); start.setDate(start.getDate() - (52 * 7 + today.getDay()));
    var total = 0, html = "";
    for (var i = 0; i < 53 * 7; i++) {
      var day = new Date(start); day.setDate(start.getDate() + i);
      if (day > today) { html += '<i style="visibility:hidden"></i>'; continue; }
      var iso = day.getFullYear() + "-" + String(day.getMonth() + 1).padStart(2, "0") + "-" + String(day.getDate()).padStart(2, "0");
      var n = counts[iso] || 0; total += n;
      html += '<i class="lv' + Math.min(4, n) + '" title="' + iso + "：" + n + ' 条闪念"></i>';
    }
    heat.innerHTML = html;
    var totalEl = $("[data-heatmap-total]");
    if (totalEl) totalEl.textContent = "过去一年共 " + total + " 条";
    var monthly = $("[data-heatmap-monthly]");
    if (monthly) {
      var months = new Array(12).fill(0);
      Object.keys(counts).forEach(function (d) {
        var dt = new Date(d + "T00:00:00");
        if ((today - dt) / 864e5 <= 365) months[dt.getMonth()] += counts[d];
      });
      var max = Math.max.apply(null, months.concat([1]));
      monthly.innerHTML = months.map(function (n, m) {
        return '<div class="m-col"><div class="m-bar" style="height:' + Math.max(4, n / max * 58) + 'px" title="' + (m + 1) + " 月：" + n + ' 条"></div><span>' + (m + 1) + "月</span></div>";
      }).join("");
    }
  }
})();
