/* Solace theme scripts — vanilla, no dependencies. By Loria (MIT). */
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
  }
  applyScheme(document.documentElement.dataset.schemeChoice || "light");
  if (schemeBtn) schemeBtn.addEventListener("click", function () {
    var order = ["light", "dark", "system"];
    var next = order[(order.indexOf(document.documentElement.dataset.schemeChoice || "light") + 1) % 3];
    try { localStorage.setItem("solace-scheme", next); } catch (e) {}
    applyScheme(next);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if ((document.documentElement.dataset.schemeChoice || "light") === "system") applyScheme("system");
  });
  window.addEventListener("storage", function (e) { if (e.key === "solace-scheme" && e.newValue) applyScheme(e.newValue); });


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
  var dialog = $("#solace-search"), input = $("#solace-search-input"),
      results = $("#solace-search-results"), status = $("#solace-search-status"),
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
  var lightbox = $("#solace-lightbox");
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
