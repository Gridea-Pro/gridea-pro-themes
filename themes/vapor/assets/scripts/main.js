/* Vapor theme scripts — vanilla, no dependencies. */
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
    try { localStorage.setItem("vapor-scheme", next); } catch (e) {}
    applyScheme(next);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if ((document.documentElement.dataset.schemeChoice || "system") === "system") applyScheme("system");
  });
  window.addEventListener("storage", function (e) { if (e.key === "vapor-scheme" && e.newValue) applyScheme(e.newValue); });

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
  var dialog = $("#vapor-search"), input = $("#vapor-search-input"),
      results = $("#vapor-search-results"), status = $("#vapor-search-status"), index = null, loading = null;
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
  var lightbox = $("#vapor-lightbox");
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
    var key = "vapor-like:" + location.pathname;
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

  /* ================= special pages =================
     Each page: external JSON source URL (config) + sample-data switch.
     Shapes (array, or {items:[...]} / {groups:[...]}):
       photos:     [{group,title,image,description}]   (image may be empty -> gradient tile)
       douban:     [{type:"book|movie|music",status:"wish|doing|done",title,cover,rating,meta,comment}]
       equipments: [{group,name,spec,description,image}] or [{group,items:[...]}]
       footprint:  [{name,lng,lat,date,description}]
  */
  var HUES = [["#a3e635", "#4d7c0f"], ["#fbbf24", "#b45309"], ["#38bdf8", "#0369a1"], ["#f472b6", "#9d174d"], ["#a78bfa", "#6d28d9"], ["#34d399", "#065f46"], ["#fb923c", "#9a3412"], ["#94a3b8", "#334155"]];
  function hue(i) { var h = HUES[i % HUES.length]; return "--h1:" + h[0] + ";--h2:" + h[1]; }
  var SAMPLE = {
    photos: [
      { group: "日常", title: "清晨的阳台", emoji: "🌿", description: "薄荷又窜高了一截" },
      { group: "日常", title: "窗边的猫", emoji: "🐱", description: "年糕的固定座位" },
      { group: "城市", title: "骑车去买花", emoji: "🚲", description: "花市在河对岸" },
      { group: "城市", title: "老街的傍晚", emoji: "🌇", description: "路灯刚亮起来" },
      { group: "日常", title: "第一颗番茄", emoji: "🍅", description: "等了两个月" },
      { group: "远方", title: "山里的雾", emoji: "⛰️", description: "去年秋天" },
      { group: "远方", title: "海边的风", emoji: "🌊", description: "鞋里全是沙" },
      { group: "城市", title: "巷口的馄饨摊", emoji: "🍜", description: "深夜食堂" }
    ],
    douban: [
      { type: "book", status: "done", title: "小王子", emoji: "🦊", rating: "★★★★★", meta: "圣埃克苏佩里", comment: "工牌夹在这一页里。" },
      { type: "book", status: "doing", title: "夜晚的潜水艇", emoji: "🌊", rating: "★★★★☆", meta: "陈春成", comment: "睡前读一篇。" },
      { type: "book", status: "wish", title: "置身事内", emoji: "🏙️", rating: "", meta: "兰小欢", comment: "朋友推荐的。" },
      { type: "movie", status: "done", title: "完美的日子", emoji: "🌳", rating: "★★★★★", meta: "2023 · 维姆·文德斯", comment: "下次是下次，现在是现在。" },
      { type: "movie", status: "wish", title: "机器人之梦", emoji: "🤖", rating: "", meta: "2023 · 动画", comment: "据说很好哭。" },
      { type: "music", status: "doing", title: "冀西南林路行", emoji: "🎧", rating: "★★★★☆", meta: "万能青年旅店", comment: "骑车时听。" }
    ],
    equipments: [
      { group: "桌面", name: "机械键盘", spec: "87 键 · 茶轴", emoji: "⌨️", description: "年糕最爱的床，顺便打字。" },
      { group: "桌面", name: "27 寸显示器", spec: "4K · IPS", emoji: "🖥️", description: "写代码和看番茄照片都够用。" },
      { group: "桌面", name: "台灯", spec: "暖光 · 可调", emoji: "💡", description: "深夜写东西的伙伴。" },
      { group: "随身", name: "胶片相机", spec: "35mm 定焦", emoji: "📷", description: "一卷拍一个月，慢慢来。" },
      { group: "随身", name: "帆布包", spec: "能装下两本书", emoji: "👜", description: "买花买菜都靠它。" },
      { group: "阳台", name: "园艺剪", spec: "不锈钢", emoji: "✂️", description: "修薄荷专用。" },
      { group: "阳台", name: "陶土花盆", spec: "大号 × 3", emoji: "🪴", description: "番茄的家。" },
      { group: "随身", name: "保温杯", spec: "500ml", emoji: "🍵", description: "茶在桌上，也在包里。" }
    ],
    footprint: [
      { name: "成都", lng: 104.07, lat: 30.67, date: "常驻", description: "阳台和年糕都在这里。" },
      { name: "眉山", lng: 103.85, lat: 30.08, date: "常去", description: "妈妈家，每周视频两次。" },
      { name: "重庆", lng: 106.55, lat: 29.56, date: "2025", description: "爬坡上坎，火锅真辣。" },
      { name: "大理", lng: 100.27, lat: 25.61, date: "2024", description: "在洱海边骑了一整天。" },
      { name: "西安", lng: 108.94, lat: 34.34, date: "2023", description: "城墙上看日落。" },
      { name: "厦门", lng: 118.09, lat: 24.48, date: "2023", description: "海边的风，鞋里全是沙。" },
      { name: "北京", lng: 116.4, lat: 39.9, date: "2022", description: "逛了三天书店。" }
    ]
  };
  function normalize(kind, data) {
    var items = Array.isArray(data) ? data : (data && (data.items || data.data)) || [];
    if (kind === "equipments" && data && Array.isArray(data.groups)) {
      items = [];
      data.groups.forEach(function (g) { (g.items || []).forEach(function (it) { it.group = it.group || g.group || g.name; items.push(it); }); });
    }
    return items;
  }
  function toolbar(el, labels, active, onPick) {
    el.innerHTML = labels.map(function (l) {
      return '<button type="button" class="filter-pill' + (l.value === active ? " active" : "") + '" data-v="' + esc(l.value) + '">' + esc(l.label) + "</button>";
    }).join("");
    $$("button", el).forEach(function (b) { b.addEventListener("click", function () { onPick(b.dataset.v); }); });
  }
  var RENDER = {
    photos: function (root, items) {
      var groups = ["全部"].concat(items.map(function (i) { return i.group; }).filter(function (g, i, a) { return g && a.indexOf(g) === i; }));
      var draw = function (g) {
        toolbar($("[data-special-toolbar]", root), groups.map(function (x) { return { label: x, value: x }; }), g, draw);
        var list = items.filter(function (i) { return g === "全部" || i.group === g; });
        $("[data-special-body]", root).innerHTML = '<div class="photos-grid">' + list.map(function (p, i) {
          return '<figure class="photo-item" tabindex="0" style="' + hue(i) + '" data-photo="' + esc(p.image || "") + '" data-caption="' + esc(p.title || "") + '">' +
            (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.title || "照片") + '" loading="lazy">' : '<span class="photo-emoji" aria-hidden="true">' + esc(p.emoji || "🖼️") + "</span>") +
            "<figcaption>" + esc(p.title || "") + (p.description ? " · " + esc(p.description) : "") + "</figcaption></figure>";
        }).join("") + "</div>";
        $$("[data-photo]", root).forEach(function (f) {
          var open = function () { if (f.dataset.photo) openLightbox(f.dataset.photo, f.dataset.caption); };
          f.addEventListener("click", open);
          f.addEventListener("keydown", function (e) { if (e.key === "Enter") open(); });
        });
      };
      draw("全部");
    },
    douban: function (root, items) {
      var types = [{ label: "全部", value: "all" }, { label: "书", value: "book" }, { label: "电影", value: "movie" }, { label: "音乐", value: "music" }];
      var statuses = [{ label: "全部状态", value: "all" }, { label: "想看", value: "wish" }, { label: "在看", value: "doing" }, { label: "看过", value: "done" }];
      var state = { type: "all", status: "all" };
      var statusLabel = { wish: "想看", doing: "在看", done: "看过" };
      var draw = function () {
        var bar = $("[data-special-toolbar]", root);
        bar.innerHTML = "";
        var mk = function (labels, key) {
          var span = document.createElement("span");
          span.style.display = "contents";
          bar.appendChild(span);
          toolbar(span, labels, state[key], function (v) { state[key] = v; draw(); });
        };
        mk(types, "type"); mk(statuses, "status");
        var list = items.filter(function (i) {
          return (state.type === "all" || i.type === state.type) && (state.status === "all" || i.status === state.status);
        });
        $("[data-special-body]", root).innerHTML = list.length ? '<div class="douban-grid">' + list.map(function (d, i) {
          return '<article class="douban-card">' +
            (d.cover ? '<img class="douban-cover" src="' + esc(d.cover) + '" alt="' + esc(d.title) + '" loading="lazy">' : '<span class="douban-cover" style="' + hue(i) + '" aria-hidden="true">' + esc(d.emoji || "📚") + "</span>") +
            '<div class="douban-info"><h3>' + esc(d.title) + "</h3>" +
            (d.meta ? "<p>" + esc(d.meta) + "</p>" : "") + (d.comment ? "<p>" + esc(d.comment) + "</p>" : "") +
            '<div class="douban-tags"><span class="status">' + esc(statusLabel[d.status] || d.status || "") + "</span>" +
            (d.rating ? "<span>" + esc(d.rating) + "</span>" : "") + "</div></div></article>";
        }).join("") + "</div>" : '<p class="empty-state">这个筛选下还没有条目。</p>';
      };
      draw();
    },
    equipments: function (root, items) {
      var groups = [];
      items.forEach(function (i) { var g = i.group || "其他"; if (groups.indexOf(g) < 0) groups.push(g); });
      $("[data-special-toolbar]", root).innerHTML = "";
      $("[data-special-body]", root).innerHTML = groups.map(function (g) {
        return '<section class="equip-group"><h2>' + esc(g) + '</h2><div class="equip-grid">' +
          items.filter(function (i) { return (i.group || "其他") === g; }).map(function (e, i) {
            return '<article class="equip-card"><div class="equip-cover" style="' + hue(i + g.length) + '">' +
              (e.image ? '<img src="' + esc(e.image) + '" alt="' + esc(e.name) + '" loading="lazy">' : '<span aria-hidden="true">' + esc(e.emoji || "🧰") + "</span>") +
              '</div><div class="equip-info"><h3>' + esc(e.name) + "</h3>" +
              (e.spec ? '<span class="equip-spec">' + esc(e.spec) + "</span>" : "") +
              (e.description ? "<p>" + esc(e.description) + "</p>" : "") + "</div></article>";
          }).join("") + "</div></section>";
      }).join("");
    },
    footprint: function (root, items) {
      $("[data-special-toolbar]", root).innerHTML = "";
      var body = $("[data-special-body]", root);
      body.innerHTML =
        '<div class="footprint-wrap" data-fp-wrap><div class="footprint-map"><div class="footprint-canvas" data-fp-canvas>' +
        (function () {
          var lngs = items.map(function (p) { return Number(p.lng); }), lats = items.map(function (p) { return Number(p.lat); });
          var minX = Math.min.apply(null, lngs), maxX = Math.max.apply(null, lngs);
          var minY = Math.min.apply(null, lats), maxY = Math.max.apply(null, lats);
          var padX = Math.max(2, (maxX - minX) * 0.35), padY = Math.max(2, (maxY - minY) * 0.4);
          return items.map(function (p, i) {
          var x = (Number(p.lng) - (minX - padX)) / ((maxX + padX) - (minX - padX)) * 100;
          var y = ((maxY + padY) - Number(p.lat)) / ((maxY + padY) - (minY - padY)) * 100;
          return '<button type="button" class="map-point" style="left:' + x + "%;top:" + y + '%" data-fp="' + i + '" aria-label="' + esc(p.name) + '"><i><b>✦</b></i><span>' + esc(p.name) + "</span></button>";
          }).join("");
        })() +
        '</div></div><div class="footprint-controls" role="group" aria-label="地图控件">' +
        '<button type="button" class="active" data-fp-mode="standard">标准</button>' +
        '<button type="button" data-fp-mode="satellite">卫星</button>' +
        '<button type="button" data-fp-zoom="out" aria-label="缩小">−</button>' +
        '<button type="button" data-fp-zoom="in" aria-label="放大">＋</button></div></div>' +
        '<div class="footprint-list">' + items.map(function (p, i) {
          return '<button type="button" data-fp="' + i + '">📍 ' + esc(p.name) + (p.date ? " · " + esc(p.date) : "") + "</button>";
        }).join("") + '</div><p class="footprint-detail" data-fp-detail>点一个地点，看看那次的故事。接入真实地图（高德 / Leaflet 等）的方法见主题 README，需自备 key。</p>';
      var zoom = 1, canvas = $("[data-fp-canvas]", root), wrap = $("[data-fp-wrap]", root);
      $$("[data-fp-zoom]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          zoom = Math.min(2.6, Math.max(1, zoom + (b.dataset.fpZoom === "in" ? 0.35 : -0.35)));
          canvas.style.transform = "scale(" + zoom + ")";
        });
      });
      $$("[data-fp-mode]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          $$("[data-fp-mode]", root).forEach(function (x) { x.classList.toggle("active", x === b); });
          wrap.classList.toggle("satellite", b.dataset.fpMode === "satellite");
        });
      });
      $$("[data-fp]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          var p = items[Number(b.dataset.fp)];
          $("[data-fp-detail]", root).innerHTML = "<strong>" + esc(p.name) + "</strong>" +
            (p.date ? " · " + esc(p.date) : "") + (p.description ? " — " + esc(p.description) : "");
        });
      });
    }
  };
  $$("[data-special]").forEach(function (root) {
    var kind = root.dataset.special, source = (root.dataset.source || "").trim();
    var useSample = String(root.dataset.sample).toLowerCase() !== "false";
    var empty = $("[data-special-empty]", root), body = $("[data-special-body]", root);
    var show = function (items) {
      if (!items || !items.length) { body.innerHTML = ""; empty.hidden = false; return; }
      empty.hidden = true;
      RENDER[kind](root, items);
    };
    if (source) {
      fetch(source).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { show(normalize(kind, d)); })
        .catch(function () { show(useSample ? SAMPLE[kind] : []); });
    } else {
      show(useSample ? SAMPLE[kind] : []);
    }
  });
})();
