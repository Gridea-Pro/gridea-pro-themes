/* Cali theme scripts — vanilla, no dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---- color scheme: system / light / dark, remembered ---- */
  var schemeBtn = $("[data-scheme-toggle]");
  function applyScheme(choice) {
    var dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.scheme = dark ? "dark" : "light";
    document.documentElement.dataset.schemeChoice = choice;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = choice === "system" ? "light dark" : choice;
    if (schemeBtn) schemeBtn.setAttribute("aria-label", "切换深浅色（当前" + ({ system: "跟随系统", light: "浅色", dark: "深色" }[choice]) + "）");
  }
  applyScheme(document.documentElement.dataset.schemeChoice || "system");
  if (schemeBtn) schemeBtn.addEventListener("click", function () {
    var order = ["system", "light", "dark"];
    var next = order[(order.indexOf(document.documentElement.dataset.schemeChoice || "system") + 1) % 3];
    try { localStorage.setItem("cali-scheme", next); } catch (e) {}
    applyScheme(next);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if ((document.documentElement.dataset.schemeChoice || "system") === "system") applyScheme("system");
  });
  window.addEventListener("storage", function (e) { if (e.key === "cali-scheme" && e.newValue) applyScheme(e.newValue); });

  /* ---- pill nav spotlight ---- */
  var nav = $("[data-spotlight]");
  if (nav) nav.addEventListener("pointermove", function (e) {
    var r = nav.getBoundingClientRect();
    nav.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
  });

  /* ---- mobile nav (aria-expanded stays in sync) ---- */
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

  /* ---- back to top ---- */
  var tops = $$("[data-back-top]");
  tops.forEach(function (b) { b.addEventListener("click", function () { scrollTo({ top: 0, behavior: "smooth" }); }); });
  var floatTop = $(".to-top");
  addEventListener("scroll", function () {
    if (floatTop) floatTop.classList.toggle("show", scrollY > 600);
    var bar = $("[data-read-bar]"), pct = $("[data-read-progress]");
    if (bar || pct) {
      var h = document.documentElement.scrollHeight - innerHeight;
      var p = h > 0 ? Math.min(100, Math.round(scrollY / h * 100)) : 100;
      if (bar) bar.style.width = p + "%";
      if (pct) pct.textContent = p + "%";
    }
  }, { passive: true });

  /* ---- search dialog (/api/search.json) ---- */
  var dialog = $("#cali-search"), input = $("#cali-search-input"),
      results = $("#cali-search-results"), status = $("#cali-search-status"), index = null, loading = null;
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!loading) loading = fetch("/api/search.json").then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { index = Array.isArray(d) ? d : []; return index; })
      .catch(function () { index = []; return index; });
    return loading;
  }
  function openSearch() {
    if (!dialog) return;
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
    var timer = null;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var q = input.value.trim().toLowerCase();
        if (!q) { results.innerHTML = ""; status.textContent = "输入关键词开始搜索"; return; }
        loadIndex().then(function (data) {
          if (input.value.trim().toLowerCase() !== q) return; /* stale */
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
  var lightbox = $("#cali-lightbox");
  function openLightbox(src, caption) {
    if (!lightbox || !src) return;
    var img = $("img", lightbox);
    img.src = src; img.alt = caption || "";
    $(".lightbox-caption", lightbox).textContent = caption || "";
    if (!lightbox.open) lightbox.showModal();
  }
  if (lightbox) {
    $("[data-lightbox-close]", lightbox).addEventListener("click", function () { lightbox.close(); });
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });
    $$(".prose img, .memo-body img").forEach(function (img) {
      img.addEventListener("click", function () { openLightbox(img.currentSrc || img.src, img.alt); });
    });
  }

  /* ---- code copy ---- */
  $$(".prose pre").forEach(function (pre) {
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

  /* ---- like (local only) + share ---- */
  var like = $("[data-like]");
  if (like) {
    var key = "cali-like:" + location.pathname;
    var setLike = function (on) { like.classList.toggle("liked", on); like.setAttribute("aria-pressed", String(on)); };
    try { setLike(localStorage.getItem(key) === "1"); } catch (e) {}
    like.addEventListener("click", function () {
      var on = !like.classList.contains("liked");
      setLike(on);
      try { on ? localStorage.setItem(key, "1") : localStorage.removeItem(key); } catch (e) {}
    });
  }
  var share = $("[data-share]");
  if (share) share.addEventListener("click", function () {
    var data = { title: document.title, url: location.href };
    if (navigator.share) navigator.share(data).catch(function () {});
    else navigator.clipboard.writeText(location.href).then(function () {
      share.setAttribute("aria-label", "链接已复制");
      setTimeout(function () { share.setAttribute("aria-label", "分享这篇文章"); }, 1600);
    });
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

  /* ---- footer clock ---- */
  var clock = $("[data-footer-clock]");
  if (clock) {
    var tick = function () {
      var d = new Date();
      clock.textContent = d.getFullYear() + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" +
        String(d.getDate()).padStart(2, "0") + " " + String(d.getHours()).padStart(2, "0") + ":" +
        String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
    };
    tick(); setInterval(tick, 1000);
  }

  /* ---- dock active state ---- */
  $$(".dock-link").forEach(function (a) {
    try {
      var p = new URL(a.href).pathname;
      if (p !== "/" && location.pathname.indexOf(p) === 0) a.style.background = "var(--muted)";
      if (p === "/" && location.pathname === "/") a.style.background = "var(--muted)";
    } catch (e) {}
  });

  /* ---- home vinyl shelf + bookshelf (config text lines) ---- */
  var labelColors = ["#e4572e", "#2e7d6b", "#31597f", "#8a5a2b", "#6b4e9e", "#b03a5b", "#3f7d2e"];
  var shelf = $("[data-records]");
  if (shelf) {
    shelf.innerHTML = (shelf.dataset.records || "").split("\n").filter(Boolean).map(function (line, i) {
      var parts = line.split("|");
      return '<figure class="vinyl"><div class="vinyl-disc" style="--label:' + labelColors[i % labelColors.length] +
        '" aria-hidden="true"></div><figcaption><strong>' + esc((parts[0] || "").trim()) + "</strong><span>" +
        esc((parts[1] || "").trim()) + "</span></figcaption></figure>";
    }).join("");
  }
  var bookshelf = $("[data-books]");
  if (bookshelf) {
    var spine = ["#31597f", "#b03a5b", "#2e7d6b", "#e4572e", "#6b4e9e", "#8a5a2b", "#3f3f46", "#7d2e3f"];
    bookshelf.innerHTML = (bookshelf.dataset.books || "").split("\n").filter(Boolean).map(function (line, i) {
      var parts = line.split("|");
      var h = 8.2 + ((i * 37) % 5) * 0.55;
      return '<div class="book" style="background:' + spine[i % spine.length] + ";height:" + h.toFixed(2) +
        'rem" title="' + esc(line.replace("|", " · ")) + '"><span>' + esc((parts[0] || "").trim()) + "</span></div>";
    }).join("");
  }

  /* ================= special pages =================
     External JSON source URL (config) + sample-data switch (default on).
     Shapes (array, or {items:[...]}):
       projects:   [{name,domain,description,url,year,icon}]
       photos:     [{group,title,image,description,emoji}]
       ama:        [{title,description,duration,price}]
       newsletter: [{title,date,summary,url}]
       resume:     {skills:[...],items:[{period,org,role,description}]} or [{period,org,role,description}]
  */
  var SAMPLE = {
    projects: [
      { name: "青禾的阳台", domain: "balcony.example", description: "记录番茄、薄荷和年糕的个人博客，静态生成，打开快得像翻一页纸。", url: "", year: "2026", icon: "🌱" },
      { name: "社区图书馆借阅板", domain: "library.example", description: "帮社区图书馆把纸质借阅记录搬上网，老读者也能一眼看懂。", url: "", year: "2025", icon: "📚" },
      { name: "小店独立站模板", domain: "shop.example", description: "给街边小店用的极简独立站：菜单、营业时间和一句人话。", url: "", year: "2025", icon: "🏪" },
      { name: "番茄成熟提醒", domain: "tomato.example", description: "按播种日期推算采摘窗口，成熟前三天在阳台门口亮一盏小灯。", url: "", year: "2024", icon: "🍅" }
    ],
    photos: [
      { group: "阳台", title: "黄昏时的阳台", image: "", emoji: "🌇", description: "薄荷、番茄，和睡着的年糕。" },
      { group: "阳台", title: "第一颗红番茄", image: "", emoji: "🍅", description: "等了七十天，红得理直气壮。" },
      { group: "成都", title: "玉林的清晨", image: "", emoji: "🚲", description: "骑车去买豆浆，街口的银杏刚落。" },
      { group: "成都", title: "旧书店的最后一箱书", image: "", emoji: "📦", description: "搬去社区图书馆那天拍的。" },
      { group: "年糕", title: "键盘上的年糕", image: "", emoji: "🐱", description: "七公斤的创作阻力。" },
      { group: "年糕", title: "薄荷外交破裂", image: "", emoji: "🌿", description: "叶子缺了一角，证据确凿。" }
    ],
    ama: [
      { title: "独立开发起步", description: "从接单到做自己的产品，聊聊节奏、定价和不把自己熬干的方法。", duration: "60 分钟", price: "免费 · 先到先得" },
      { title: "个人博客与写作", description: "静态博客怎么搭、怎么写得久，顺便聊聊为什么慢一点反而走得远。", duration: "45 分钟", price: "免费" },
      { title: "小店数字化", description: "给实体小店做独立站的经验：少即是多，先解决最痛的那一件事。", duration: "60 分钟", price: "按项目聊" }
    ],
    newsletter: [
      { title: "第 12 期 · 番茄红了", date: "2026-12-18", summary: "阳台的番茄终于红了，顺便聊聊今年做成的三件小事和没做成的一件。", url: "" },
      { title: "第 11 期 · 旧书店的雨", date: "2026-11-30", summary: "下雨天想起书店后巷，写给所有在小地方认真生活的人。", url: "" },
      { title: "第 10 期 · 给小店做网站", date: "2026-11-12", summary: "帮面包房上线独立站的全过程，以及阿棠教我的面团脾气。", url: "" }
    ],
    resume: {
      skills: ["前端开发", "产品设计", "静态站点", "独立开发", "写作", "阳台园艺"],
      items: [
        { period: "2021—现在", org: "独立工作室", role: "创始人 & 设计工程师", description: "为小店与社区做独立站和数字产品，细节做到刚刚好。" },
        { period: "2018—2020", org: "互联网公司", role: "软件工程师", description: "全栈开发，负责过从 0 到 1 的内部工具与对外产品。" },
        { period: "2014—2016", org: "开源社区", role: "独立开发者", description: "维护开源小工具，第一次体会到被陌生人感谢的快乐。" }
      ]
    }
  };
  function hue(i) {
    var hues = [18, 160, 210, 280, 330, 45, 120];
    return "background:linear-gradient(140deg,hsl(" + hues[i % hues.length] + " 45% 72%),hsl(" + ((hues[i % hues.length] + 40) % 360) + " 45% 55%))";
  }
  function toolbar(el, options, current, onPick) {
    if (!el) return;
    el.innerHTML = options.map(function (o) {
      return '<button type="button" class="chip' + (o.value === current ? " active" : "") + '" data-v="' + esc(o.value) + '">' + esc(o.label) + "</button>";
    }).join("");
    $$(".chip", el).forEach(function (b) { b.addEventListener("click", function () { onPick(b.dataset.v); }); });
  }
  var RENDER = {
    projects: function (root, items) {
      $("[data-special-toolbar]", root).innerHTML = "";
      $("[data-special-body]", root).innerHTML = items.map(function (p) {
        var inner = '<span class="project-icon" aria-hidden="true">' + (p.icon && /^https?:|^\/|^\./.test(p.icon) ? '<img src="' + esc(p.icon) + '" alt="">' : esc(p.icon || "✦")) + "</span>" +
          '<span class="project-main"><span class="project-name">' + esc(p.name) + "</span>" +
          (p.domain ? '<span class="project-domain">' + esc(p.domain) + "</span>" : "") +
          '<p class="project-desc">' + esc(p.description || "") + "</p></span>" +
          (p.year ? '<span class="project-year">' + esc(p.year) + "</span>" : "");
        return p.url ? '<a class="project-row" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + inner + "</a>"
                     : '<div class="project-row">' + inner + "</div>";
      }).join("");
    },
    photos: function (root, items) {
      var groups = ["全部"].concat(items.map(function (p) { return p.group; }).filter(function (g, i, a) { return g && a.indexOf(g) === i; }));
      var draw = function (g) {
        toolbar($("[data-special-toolbar]", root), groups.map(function (x) { return { label: x, value: x }; }), g, draw);
        var list = g === "全部" ? items : items.filter(function (p) { return p.group === g; });
        $("[data-special-body]", root).innerHTML = '<div class="photos-grid">' + list.map(function (p, i) {
          return '<figure class="photo-card">' + (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy">'
            : '<span class="photo-tile" style="' + hue(i) + '" aria-hidden="true">' + esc(p.emoji || "🖼") + "</span>") +
            "<figcaption><strong>" + esc(p.title) + "</strong>" + esc(p.description || "") + "</figcaption></figure>";
        }).join("") + "</div>";
      };
      draw("全部");
    },
    ama: function (root, items) {
      $("[data-special-toolbar]", root).innerHTML = "";
      $("[data-special-body]", root).innerHTML = '<div class="ama-grid">' + items.map(function (a) {
        return '<article class="ama-card"><h3>' + esc(a.title) + "</h3><p>" + esc(a.description || "") + "</p>" +
          '<div class="ama-meta">' + (a.duration ? "<span>" + esc(a.duration) + "</span>" : "") +
          (a.price ? "<span>" + esc(a.price) + "</span>" : "") + "</div></article>";
      }).join("") + "</div>";
    },
    newsletter: function (root, items) {
      $("[data-special-toolbar]", root).innerHTML = "";
      $("[data-special-body]", root).innerHTML = items.map(function (n) {
        var inner = '<span class="newsletter-date">' + esc(n.date || "") + "</span><span><h3>" + esc(n.title) +
          "</h3><p>" + esc(n.summary || "") + "</p></span>";
        return n.url ? '<a class="newsletter-row" href="' + esc(n.url) + '" target="_blank" rel="noopener">' + inner + "</a>"
                     : '<div class="newsletter-row">' + inner + "</div>";
      }).join("");
    },
    resume: function (root, data) {
      var items = Array.isArray(data) ? data : (data.items || []);
      var skills = Array.isArray(data) ? [] : (data.skills || []);
      $("[data-special-toolbar]", root).innerHTML = "";
      $("[data-special-body]", root).innerHTML =
        (skills.length ? '<div class="resume-skills">' + skills.map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</div>" : "") +
        items.map(function (r) {
          return '<div class="resume-row"><span class="resume-period">' + esc(r.period || "") + "</span><div><h3>" +
            esc(r.org || "") + '</h3><span class="resume-role">' + esc(r.role || "") + "</span><p>" +
            esc(r.description || "") + "</p></div></div>";
        }).join("");
    }
  };
  $$("[data-special]").forEach(function (root) {
    var kind = root.dataset.special, source = (root.dataset.source || "").trim();
    var useSample = root.dataset.sample !== "false" && root.dataset.sample !== "False";
    var empty = $("[data-special-empty]", root), body = $("[data-special-body]", root);
    var show = function (data) {
      var list = Array.isArray(data) ? data : (data && (data.items || data.skills) ? data : []);
      var count = Array.isArray(list) ? list.length : ((list.items || []).length);
      if (!count) { body.innerHTML = ""; if (empty) empty.hidden = false; return; }
      if (empty) empty.hidden = true;
      RENDER[kind](root, list);
    };
    if (source) {
      fetch(source).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); })
        .then(show).catch(function () { show(useSample ? SAMPLE[kind] : []); });
    } else {
      show(useSample ? SAMPLE[kind] : []);
    }
  });
})();
