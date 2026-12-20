/* Sakura — 深浅三态 / 搜索 / 目录 / 热力图 / 复制链接 */
(function () {
  "use strict";
  var root = document.documentElement;

  /* 当前页橙色下划线 */
  var path = location.pathname;
  document.querySelectorAll(".header-menu a").forEach(function (a) {
    try {
      var p = new URL(a.href).pathname;
      if (p === path || (p !== "/" && path.indexOf(p) === 0)) a.classList.add("is-current");
    } catch (e) {}
  });

  /* 深浅三态：light（原主题默认）→ dark → system，记忆选择 */
  var order = ["light", "dark", "system"];
  var labels = { light: "浅色", dark: "深色", system: "跟随系统" };
  function apply(choice) {
    var dark = choice === "dark" ||
      (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.scheme = dark ? "dark" : "light";
    root.dataset.schemeChoice = choice;
    var btn = document.querySelector("[data-scheme-toggle]");
    if (btn) btn.setAttribute("aria-label", "深浅模式：" + labels[choice] + "，点击切换");
  }
  var choice = "light";
  try { choice = localStorage.getItem("sakura-scheme") || "light"; } catch (e) {}
  if (order.indexOf(choice) < 0) choice = "light";
  apply(choice);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if (choice === "system") apply(choice);
  });
  var toggle = document.querySelector("[data-scheme-toggle]");
  if (toggle) toggle.addEventListener("click", function () {
    choice = order[(order.indexOf(choice) + 1) % order.length];
    try { localStorage.setItem("sakura-scheme", choice); } catch (e) {}
    apply(choice);
  });


  /* 顶栏滚动白底（原主题 .yya）+ 回到顶部 */
  var header = document.querySelector("[data-header]");
  var backTop = document.querySelector("[data-back-top]");
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle("is-scrolled", y > 40);
    if (backTop) backTop.classList.toggle("is-visible", y > 600);
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (backTop) backTop.addEventListener("click", function () {
    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  /* 移动端菜单 */
  var navToggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-nav]");
  if (navToggle && nav) navToggle.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
  });

  /* 全局搜索：原生 dialog + /api/search.json */
  var dialog = document.querySelector("[data-search-dialog]");
  var input = document.querySelector("[data-search-input]");
  var results = document.querySelector("[data-search-results]");
  var index = null, active = -1;
  function openSearch() {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    if (input) { input.value = ""; input.focus(); }
    if (results) results.innerHTML = "";
    if (!index) {
      fetch("/api/search.json").then(function (r) { return r.json(); })
        .then(function (data) { index = Array.isArray(data) ? data : (data.posts || []); })
        .catch(function () { index = []; });
    }
  }
  document.querySelectorAll("[data-search-open]").forEach(function (b) {
    b.addEventListener("click", openSearch);
  });
  document.addEventListener("keydown", function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) ||
      document.activeElement.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); openSearch(); }
  });
  if (dialog) dialog.addEventListener("click", function (e) {
    var r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  function render(list) {
    active = list.length ? 0 : -1;
    results.innerHTML = list.slice(0, 12).map(function (item, i) {
      var title = String(item.title || "").replace(/</g, "&lt;");
      var meta = [item.date || item.dateFormat || "", (item.tags || []).join(" · ")]
        .filter(Boolean).join(" · ").replace(/</g, "&lt;");
      return '<li><a href="' + (item.link || item.url || "#") + '"' +
        (i === active ? ' class="is-active"' : "") +
        '><span class="sr-title">' + title + '</span>' +
        (meta ? '<span class="sr-meta">' + meta + "</span>" : "") + "</a></li>";
    }).join("") || '<li class="empty">樱花树下没有找到。</li>';
  }
  if (input) {
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      if (!q || !index) { results.innerHTML = ""; return; }
      render(index.filter(function (item) {
        return ((item.title || "") + " " + (item.content || item.abstract || "") + " " +
          (item.tags || []).join(" ")).toLowerCase().indexOf(q) >= 0;
      }));
    });
    input.addEventListener("keydown", function (e) {
      var links = results.querySelectorAll("a");
      if (!links.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach(function (a, i) { a.classList.toggle("is-active", i === active); });
      } else if (e.key === "Enter" && active >= 0) {
        e.preventDefault(); location.href = links[active].href;
      }
    });
  }

  /* 文章目录：由正文 h2/h3 生成 */
  var toc = document.querySelector("[data-toc]");
  var content = document.querySelector(".post-content");
  if (toc && content) {
    var heads = content.querySelectorAll("h2, h3");
    if (heads.length > 1) {
      toc.classList.add("has-items");
      heads.forEach(function (h, i) {
        if (!h.id) h.id = "sakura-h-" + i;
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent;
        if (h.tagName === "H3") a.className = "toc-h3";
        toc.appendChild(a);
      });
    }
  }

  /* 复制链接 + 代码复制 */
  var copyBtn = document.querySelector("[data-copy-link]");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    var done = function () { copyBtn.textContent = "已复制 🌸"; setTimeout(function () { copyBtn.textContent = "♥ 复制链接"; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, done);
    else done();
  });

  /* 闪念热力图：53 周网格 + 移动端月度条形 */
  var grid = document.querySelector("[data-heatmap]");
  if (grid) {
    var counts = {};
    (grid.dataset.dates || "").split(";").forEach(function (d) {
      if (!d) return;
      var day = d.slice(0, 10);
      counts[day] = (counts[day] || 0) + 1;
    });
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var start = new Date(today);
    start.setDate(start.getDate() - 364 - start.getDay());
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 371; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var key = d.toISOString().slice(0, 10);
      var n = counts[key] || 0;
      var cell = document.createElement("i");
      if (n > 0) cell.className = "l" + Math.min(3, n);
      cell.title = key + " · " + n + " 条";
      frag.appendChild(cell);
    }
    grid.appendChild(frag);
    grid.scrollLeft = grid.scrollWidth;
    var months = document.querySelector("[data-heatmap-months]");
    if (months) {
      var byMonth = new Array(12).fill(0);
      Object.keys(counts).forEach(function (k) {
        var m = parseInt(k.slice(5, 7), 10) - 1;
        if (m >= 0) byMonth[m] += counts[k];
      });
      var max = Math.max.apply(null, byMonth.concat([1]));
      byMonth.forEach(function (n, i) {
        var bar = document.createElement("i");
        bar.style.height = Math.max(4, Math.round(n / max * 100)) + "%";
        bar.title = (i + 1) + " 月 · " + n + " 条";
        months.appendChild(bar);
      });
    }
  }
})();
