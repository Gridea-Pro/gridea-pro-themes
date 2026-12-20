/* Aurora — Gridea Pro port by Loria (MIT, see LICENSE).
   Scheme toggle / mobile menu / search (/api/search.json) / heatmap /
   TOC progress / lightbox / bangumi special page / misc tools.
   Comments are bootstrapped inline by partials/comments.html from the
   site's own commentSetting — nothing is hardcoded here. */
(function () {
  "use strict";
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---- color scheme: system / light / dark, remembered, no flash
         (first paint is set by the inline script in partials/head.html) ---- */
  var root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  function applyScheme(choice) {
    var dark = choice === "dark" || (choice === "system" && media.matches);
    root.dataset.scheme = dark ? "dark" : "light";
    root.dataset.schemeChoice = choice;
    var meta = $('meta[name="color-scheme"]');
    if (meta) meta.content = choice === "system" ? "light dark" : choice;
    var btn = $("[data-scheme-toggle]");
    if (btn) {
      var label = choice === "system" ? "跟随系统" : choice === "dark" ? "深色" : "浅色";
      btn.setAttribute("aria-label", "切换深浅色（当前" + label + "）");
      btn.title = "配色：" + label;
    }
  }
  applyScheme(root.dataset.schemeChoice || "system");
  var toggle = $("[data-scheme-toggle]");
  if (toggle) toggle.addEventListener("click", function () {
    var order = ["system", "light", "dark"];
    var next = order[(order.indexOf(root.dataset.schemeChoice || "system") + 1) % 3];
    try { localStorage.setItem("aurora-scheme", next); } catch (e) {}
    applyScheme(next);
  });
  if (media.addEventListener) media.addEventListener("change", function () {
    if ((root.dataset.schemeChoice || "system") === "system") applyScheme("system");
  });
  window.addEventListener("storage", function (e) {
    if (e.key === "aurora-scheme" && e.newValue) applyScheme(e.newValue);
  });

  /* ---- mobile menu ---- */
  var menuBtn = $("[data-mobile-menu]"), mobileNav = $("#mobile-nav");
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", function () {
      var open = mobileNav.hidden;
      mobileNav.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    });
    document.addEventListener("click", function (e) {
      if (!mobileNav.hidden && !e.target.closest(".site-header")) {
        mobileNav.hidden = true;
        menuBtn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mobileNav.hidden) {
        mobileNav.hidden = true;
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.focus();
      }
    });
  }

  /* ---- search dialog (/api/search.json) ---- */
  var dialog = $("#aurora-search"), input = $("#aurora-search-input"),
      results = $("#aurora-search-results"), status = $("#aurora-search-status"),
      index = null, loading = null, lastFocus = null;
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (!loading) loading = fetch("/api/search.json")
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { index = Array.isArray(d) ? d : []; return index; })
      .catch(function () { index = []; return index; });
    return loading;
  }
  function openSearch() {
    if (!dialog || dialog.open) return;
    lastFocus = document.activeElement;
    dialog.showModal();
    loadIndex();
    requestAnimationFrame(function () { input.focus(); input.select(); });
  }
  $$("[data-search-open]").forEach(function (b) { b.addEventListener("click", openSearch); });
  document.addEventListener("keydown", function (e) {
    var el = document.activeElement || {};
    var typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    else if (e.key === "/" && !typing && !(dialog && dialog.open)) { e.preventDefault(); openSearch(); }
  });
  if (dialog) {
    dialog.addEventListener("close", function () { if (lastFocus) lastFocus.focus(); });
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
          if (input.value.trim().toLowerCase() !== q) return;
          var hits = data.filter(function (p) {
            return ((p.title || "") + " " + (p.content || "") + " " + (p.tags || []).join(" "))
              .toLowerCase().indexOf(q) > -1;
          }).slice(0, 12);
          status.textContent = hits.length ? "找到 " + hits.length + " 篇" : "没有找到「" + input.value.trim() + "」";
          results.innerHTML = hits.map(function (p) {
            return '<li><a href="' + esc(p.link) + '"><span class="r-meta">' + esc(p.date || "") +
              ((p.tags || []).length ? " · " + esc(p.tags.join(" / ")) : "") + "</span><strong>" +
              esc(p.title) + "</strong><small>" + esc((p.content || "").slice(0, 110)) + "</small></a></li>";
          }).join("");
        });
      }, 140);
    });
  }

  /* ---- memos heatmap: 53 weeks on desktop, monthly bars on mobile ---- */
  var heat = $("[data-heatmap]");
  if (heat) {
    var counts = {};
    (heat.dataset.dates || "").split(",").forEach(function (d) {
      d = d.trim().slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) counts[d] = (counts[d] || 0) + 1;
    });
    var total = Object.keys(counts).reduce(function (n, k) { return n + counts[k]; }, 0);
    var totalEl = $("[data-heatmap-total]");
    if (totalEl) totalEl.textContent = total ? "共 " + total + " 条" : "还没有闪念";
    function key(dt) {
      return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" +
        String(dt.getDate()).padStart(2, "0");
    }
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var start = new Date(today);
    start.setDate(start.getDate() - (52 * 7 + today.getDay()));
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 53 * 7; i++) {
      var day = new Date(start); day.setDate(start.getDate() + i);
      var cell = document.createElement("i");
      if (day <= today) {
        var n = counts[key(day)] || 0;
        cell.className = n === 0 ? "" : "lv" + Math.min(4, n);
        cell.title = key(day) + " · " + n + " 条";
      } else cell.style.visibility = "hidden";
      frag.appendChild(cell);
    }
    heat.appendChild(frag);
    var monthly = $("[data-heatmap-monthly]");
    if (monthly) {
      var months = [];
      for (var m = 11; m >= 0; m--) {
        var ref = new Date(today.getFullYear(), today.getMonth() - m, 1);
        var mk = ref.getFullYear() + "-" + String(ref.getMonth() + 1).padStart(2, "0");
        var sum = Object.keys(counts).reduce(function (n, k) {
          return k.slice(0, 7) === mk ? n + counts[k] : n;
        }, 0);
        months.push({ label: (ref.getMonth() + 1) + "月", n: sum });
      }
      var max = Math.max.apply(null, months.map(function (x) { return x.n; }).concat([1]));
      monthly.innerHTML = months.map(function (x) {
        return "<figure><i style=\"height:" + Math.max(4, Math.round(x.n / max * 62)) +
          "px\" title=\"" + x.label + " · " + x.n + " 条\"></i><figcaption>" + x.label + "</figcaption></figure>";
      }).join("");
    }
  }

  /* ---- TOC highlight + reading progress ---- */
  var tocLinks = $$(".toc a[href^='#']");
  var bar = $("[data-read-bar]"), pct = $("[data-read-progress]");
  if (tocLinks.length || bar) {
    var headings = tocLinks.map(function (a) {
      try { return document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); }
      catch (e) { return null; }
    }).filter(Boolean);
    var onScroll = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
      if (pct) pct.textContent = Math.round(p * 100) + "%";
      var current = null;
      headings.forEach(function (h) { if (h.getBoundingClientRect().top <= 120) current = h; });
      tocLinks.forEach(function (a) {
        var on = current && a.getAttribute("href") === "#" + current.id;
        a.classList.toggle("active", !!on);
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---- back to top ---- */
  var toTop = $("[data-back-top]");
  if (toTop) {
    addEventListener("scroll", function () {
      toTop.classList.toggle("show", scrollY > 560);
    }, { passive: true });
    toTop.addEventListener("click", function () {
      scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }

  /* ---- lightbox for prose / memo images ---- */
  var lightbox = $("#aurora-lightbox");
  if (lightbox) {
    var lbImg = $("img", lightbox), lbCap = $(".lightbox-caption", lightbox);
    $$(".prose img, .memo-body img").forEach(function (img) {
      img.addEventListener("click", function () {
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt || "";
        lbCap.textContent = img.alt || "";
        if (!lightbox.open) lightbox.showModal();
      });
    });
    $("[data-lightbox-close]", lightbox).addEventListener("click", function () { lightbox.close(); });
    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });
  }

  /* ---- code copy ---- */
  $$(".prose pre").forEach(function (pre) {
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "code-copy"; btn.textContent = "复制";
    btn.addEventListener("click", function () {
      var code = $("code", pre);
      var text = code ? code.innerText : pre.innerText;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () {
        btn.textContent = "已复制";
        setTimeout(function () { btn.textContent = "复制"; }, 1600);
      });
    });
    pre.appendChild(btn);
  });

  /* ---- like (local only) + share ---- */
  var like = $("[data-like]");
  if (like) {
    var likeKey = "aurora-like:" + location.pathname;
    try { like.setAttribute("aria-pressed", String(localStorage.getItem(likeKey) === "1")); } catch (e) {}
    like.addEventListener("click", function () {
      var on = like.getAttribute("aria-pressed") !== "true";
      like.setAttribute("aria-pressed", String(on));
      try { on ? localStorage.setItem(likeKey, "1") : localStorage.removeItem(likeKey); } catch (e) {}
    });
  }
  var share = $("[data-share]");
  if (share) share.addEventListener("click", function () {
    var data = { title: document.title, url: location.href };
    if (navigator.share) navigator.share(data).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () {
      share.title = "链接已复制";
      setTimeout(function () { share.title = ""; }, 1600);
    });
  });

  /* ---- random friend link ---- */
  var randomBtn = $("[data-random-link]");
  if (randomBtn) randomBtn.addEventListener("click", function () {
    var cards = $$(".link-card[href]");
    if (cards.length) open(cards[Math.floor(Math.random() * cards.length)].href, "_blank", "noopener");
  });

  /* ---- bangumi special page: external JSON source + sample switch ----
     Source format (see theme README):
     [{ "title": "...", "cover": "https://…", "status": "watching|wish|done",
        "progress": 8, "total": 12, "note": "…" }]  (or { "items": [...] }) */
  var special = $('[data-special="bangumi"]');
  if (special) {
    var toolbar = $("[data-special-toolbar]", special),
        body = $("[data-special-body]", special),
        empty = $("[data-special-empty]", special);
    var STATUS = { wish: "想看", watching: "在看", done: "看过" };
    var SAMPLE = [
      { title: "示例番剧 · 极光下的日常", status: "watching", progress: 8, total: 12, note: "示例数据，在主题设置里换成你的外部 JSON 源" },
      { title: "示例番剧 · 夏日列车", status: "watching", progress: 3, total: 13, note: "画风很舒服，慢慢追" },
      { title: "示例番剧 · 星图与茶", status: "wish", progress: 0, total: 24, note: "等完结再一口气看" },
      { title: "示例番剧 · 旧书店的猫", status: "done", progress: 12, total: 12, note: "看完还惦记的那种" },
      { title: "示例番剧 · 海边电台", status: "done", progress: 26, total: 26, note: "配乐满分" },
      { title: "示例番剧 · 云端邮局", status: "wish", progress: 0, total: 12, note: "朋友强烈安利" }
    ];
    function normalize(raw) {
      var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.items) ? raw.items : []);
      return list.filter(function (x) { return x && x.title; }).map(function (x) {
        var st = STATUS[x.status] ? x.status :
          (x.status === "想看" ? "wish" : x.status === "看过" || x.status === "已看" ? "done" : "watching");
        return {
          title: String(x.title), cover: x.cover || x.image || "", status: st,
          progress: Number(x.progress) || 0, total: Number(x.total) || 0,
          note: x.note || x.description || "", url: x.url || ""
        };
      });
    }
    function render(items, filter) {
      var shown = filter === "all" ? items : items.filter(function (x) { return x.status === filter; });
      if (!shown.length) {
        body.innerHTML = '<p class="empty-state">这个分类下还没有条目。</p>';
        return;
      }
      body.innerHTML = '<div class="special-grid">' + shown.map(function (x) {
        var pctv = x.total > 0 ? Math.min(100, Math.round(x.progress / x.total * 100)) : 0;
        var cover = x.cover
          ? '<img src="' + esc(x.cover) + '" alt="' + esc(x.title) + '" loading="lazy">'
          : '<span class="thumb-fallback" aria-hidden="true">✦</span>';
        var inner =
          '<span class="cover">' + cover + '<span class="thumbnail-screen" aria-hidden="true"></span></span>' +
          '<span class="meta"><span class="special-status">' + STATUS[x.status] + "</span>" +
          "<strong>" + esc(x.title) + "</strong>" +
          (x.note ? "<small>" + esc(x.note) + "</small>" : "") +
          (x.total > 0
            ? '<small>进度 ' + x.progress + " / " + x.total + '</small><span class="special-progress"><i style="width:' + pctv + '%"></i></span>'
            : "") +
          "</span>";
        return x.url
          ? '<a class="special-card" href="' + esc(x.url) + '" target="_blank" rel="noopener">' + inner + "</a>"
          : '<article class="special-card">' + inner + "</article>";
      }).join("") + "</div>";
    }
    function setup(items) {
      if (!items.length) { body.innerHTML = ""; empty.hidden = false; return; }
      empty.hidden = true;
      var filters = [["all", "全部"], ["watching", "在看"], ["wish", "想看"], ["done", "看过"]];
      toolbar.innerHTML = filters.map(function (f, i) {
        return '<button type="button" data-filter="' + f[0] + '" aria-pressed="' + (i === 0) + '">' + f[1] + "</button>";
      }).join("");
      $$("button", toolbar).forEach(function (b) {
        b.addEventListener("click", function () {
          $$("button", toolbar).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          render(items, b.dataset.filter);
        });
      });
      render(items, "all");
    }
    var source = (special.dataset.source || "").trim();
    var useSample = special.dataset.sample === "true" || special.dataset.sample === "True";
    if (source) {
      fetch(source).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { setup(normalize(d)); })
        .catch(function () {
          body.innerHTML = '<p class="empty-state">外部数据源加载失败，请检查主题设置里的 JSON 源地址。</p>';
        });
    } else if (useSample) setup(normalize(SAMPLE));
    else { body.innerHTML = ""; empty.hidden = false; }
  }
})();
