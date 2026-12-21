/* Dawning（缉熙）— runtime ported from the source site's components:
   theme toggle (follows system until the reader picks, localStorage key "theme"),
   nav aria-current, category lane pigments + waterfall axis (shared ruler, gridlines,
   dimension spans), home mix bar + section legends, start-page picks, post reading
   chain / h2 section spans / contents waterfall + scrollspy / compact TOC, seal stamp,
   code header + copy + line numbers, figure/table wrappers, title segmentation,
   dialog search, memo heatmap. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- theme toggle ---- */
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  function storedTheme() { try { var t = localStorage.getItem("theme"); return t === "dark" || t === "light" ? t : null; } catch (e) { return null; } }
  function effective() { return document.documentElement.getAttribute("data-theme") || (mq.matches ? "dark" : "light"); }
  function syncToggle() {
    var btn = document.querySelector("[data-theme-toggle]"); if (!btn) return;
    var dark = effective() === "dark";
    btn.setAttribute("aria-pressed", String(dark));
    btn.setAttribute("aria-label", dark ? "切换到浅色主题" : "切换到深色主题");
    btn.setAttribute("title", dark ? "切换到浅色主题" : "切换到深色主题");
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#11161C" : "#F5F6F3");
  }
  function applyTheme(t) { document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("theme", t); } catch (e) {} syncToggle(); document.dispatchEvent(new CustomEvent("dawning:theme", { detail: t })); }
  var toggleBtn = document.querySelector("[data-theme-toggle]");
  if (toggleBtn) toggleBtn.addEventListener("click", function () { applyTheme(effective() === "dark" ? "light" : "dark"); });
  var onMq = function () { if (!storedTheme()) syncToggle(); };
  if (mq.addEventListener) mq.addEventListener("change", onMq);
  syncToggle();

  /* ---- nav aria-current ---- */
  var path = location.pathname.replace(/\/+$/, "") || "/";
  $$(".site-nav a").forEach(function (a) {
    var href = (a.getAttribute("href") || "").replace(/\/+$/, "") || "/";
    if (href === "/" ? path === "/" : path === href || path.indexOf(href + "/") === 0) a.setAttribute("aria-current", "page");
  });

  /* ---- category lanes (mineral pigments, stable per slug) ---- */
  var laneCache = {};
  function laneFor(slug) {
    if (!slug) return 5;
    if (slug in laneCache) return laneCache[slug];
    var h = 0; for (var i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
    return (laneCache[slug] = h % 6);
  }
  function paintLane(el) {
    var slug = el.getAttribute("data-category");
    if (slug !== null) el.style.setProperty("--lane", "var(--lane-" + laneFor(slug) + ")");
  }
  $$("[data-category]").forEach(paintLane);
  var sheet = $("article.sheet[data-category]");
  if (sheet && sheet.getAttribute("data-category")) sheet.style.setProperty("--lane", "var(--lane-" + laneFor(sheet.getAttribute("data-category")) + ")");

  /* ---- waterfall axis: shared ruler + gridlines + spans ---- */
  function niceAxis(max) {
    var steps = [1, 2, 2.5, 5, 10, 15, 20, 30, 60], step = steps[steps.length - 1];
    for (var i = 0; i < steps.length; i++) { if (max / 4 <= steps[i]) { step = steps[i]; break; } }
    return { step: step, axisMax: Math.max(step * 4, 1) };
  }
  function fmtTick(v) { return v % 1 === 0 ? String(v) : String(Math.round(v * 10) / 10); }
  function unitOf(wf) { var u = wf.querySelector(".ruler .unit"); return u ? u.textContent : "min"; }
  function layoutWaterfall(wf) {
    var rows = $$(".wf-row[data-minutes]", wf);
    if (!rows.length) return 0;
    var max = 1, total = 0;
    rows.forEach(function (r) {
      var m = Math.max(0, parseFloat(r.getAttribute("data-minutes")) || 0);
      total += m; if (m > max) max = m;
      r.style.setProperty("--dur", m);
    });
    var axis = niceAxis(max), unit = unitOf(wf);
    wf.style.setProperty("--axis-max", axis.axisMax);
    wf.style.setProperty("--intervals", 4);
    var ruler = wf.querySelector("[data-ruler]");
    if (ruler) {
      var html = "";
      for (var i = 0; i <= 4; i++) {
        var v = axis.step * i, at = (i / 4) * 100;
        html += '<span style="--at:' + at + '%">' + fmtTick(v) + (i === 4 ? '<span class="unit">' + unit + "</span>" : "") + "</span>";
      }
      ruler.innerHTML = html;
    }
    return total;
  }
  var pageTotal = 0, pageCount = 0;
  $$("[data-wf]").forEach(function (wf) { layoutWaterfall(wf); });
  $$(".wf-row[data-minutes]").forEach(function (r) { pageTotal += parseFloat(r.getAttribute("data-minutes")) || 0; pageCount++; });
  var dek = $("[data-list-dek]");
  if (dek && pageCount > 0 && !dek.hasAttribute("data-keep")) {
    var base = dek.textContent.replace(/[。.]$/, "");
    dek.textContent = base + "。本页共 " + pageCount + " 篇，读完约需 " + Math.round(pageTotal) + " min。";
  }

  /* ---- home: per-category truncation, legends, mix bar ---- */
  var mixTotals = {}, mixGrand = 0;
  $$("[data-home-cat]").forEach(function (sec) {
    var show = parseInt(sec.getAttribute("data-show"), 10); if (!(show >= 0)) show = 3;
    var rows = $$(".wf-row", sec), totalMin = 0;
    rows.forEach(function (r, i) {
      totalMin += parseFloat(r.getAttribute("data-minutes")) || 0;
      if (i >= show) r.hidden = true;
    });
    var legend = sec.querySelector("[data-cat-legend]");
    if (legend) legend.textContent = rows.length + " 篇，共 " + Math.round(totalMin) + " min";
    var after = sec.querySelector("[data-after-list]");
    if (after && rows.length > show) after.hidden = false;
    if (!rows.length) {
      var empty = document.createElement("p"); empty.className = "cat-empty"; empty.textContent = "写好后放在这里。";
      sec.appendChild(empty);
    }
    mixTotals[sec.getAttribute("data-home-cat")] = totalMin;
    mixGrand += totalMin;
  });
  $$("[data-mix-seg]").forEach(function (seg) {
    var slug = seg.getAttribute("data-mix-seg"), v = mixTotals[slug] || 0;
    seg.style.setProperty("--v", Math.max(v, 0.001));
    seg.style.setProperty("--lane", "var(--lane-" + laneFor(slug) + ")");
  });
  $$(".mix-key li[data-category]").forEach(function (li) {
    var v = mixTotals[li.getAttribute("data-category")] || 0;
    var num = li.querySelector("[data-mix-minutes]");
    if (num) num.textContent = Math.round(v) + " min";
  });

  /* ---- start page: config picks first, else newest 3 ---- */
  var startList = $("[data-start-list]");
  if (startList) {
    var slugs = (startList.getAttribute("data-start-slugs") || "").split(/[\s,，]+/).filter(Boolean);
    var rows = $$(".wf-row", startList), picks = [];
    if (slugs.length) {
      slugs.forEach(function (s) { var hit = rows.filter(function (r) { return r.getAttribute("data-slug") === s; })[0]; if (hit) picks.push(hit); });
    }
    if (!picks.length) picks = rows.slice(0, 3);
    var list = startList.querySelector(".wf-rows");
    picks.forEach(function (r) { list.appendChild(r); });
    rows.forEach(function (r) { if (picks.indexOf(r) === -1) r.hidden = true; });
    var total = 0; picks.forEach(function (r) { total += parseFloat(r.getAttribute("data-minutes")) || 0; });
    var sdek = $("[data-start-dek]");
    if (sdek && picks.length) sdek.textContent = "第一次来，可以先从这 " + picks.length + " 篇读起，读完约需 " + Math.round(total) + " min。成系列的文章列在后面，每个系列都按阅读顺序排好了。";
    layoutWaterfall(startList);
  }

  /* ---- prev/next minutes from the search index ---- */
  var navItems = $$("[data-nav-minutes]");
  function fillNavDurations(index) {
    var byLink = {};
    (index || []).forEach(function (p) { byLink[(p.link || "").replace(/\/+$/, "")] = p; });
    var max = 1, vals = navItems.map(function (item) {
      var p = byLink[(item.getAttribute("data-link") || "").replace(/\/+$/, "")];
      var m = p && p.stats ? p.stats.minutes : null;
      if (m && m > max) max = m;
      return m;
    });
    var axis = niceAxis(max);
    navItems.forEach(function (item, i) {
      var m = vals[i]; if (!m) return;
      item.style.setProperty("--dur", m);
      item.style.setProperty("--axis-max", axis.axisMax);
      var dur = item.querySelector("[data-nav-dur]"); if (dur) dur.textContent = m + " min";
    });
  }

  /* ---- search (native dialog + /api/search.json) ---- */
  var dialog = $("#dawning-search"), input = $("#dawning-search-input"), results = $("#dawning-search-results"), status = $("#dawning-search-status");
  var searchIndex = null, searchLoading = null;
  function loadIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    if (!searchLoading) searchLoading = fetch("/api/search.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { searchIndex = d.posts || d || []; return searchIndex; });
    return searchLoading;
  }
  if (navItems.length) loadIndex().then(fillNavDurations).catch(function () {});
  function renderResults(q) {
    if (!results) return;
    q = (q || "").trim().toLowerCase();
    if (!q) { results.innerHTML = ""; if (status) status.textContent = searchIndex ? "共 " + searchIndex.length + " 篇，输入关键词搜索。" : "输入关键词搜索。"; return; }
    var hits = (searchIndex || []).filter(function (p) {
      return [p.title, p.description, p.content].join(" ").toLowerCase().indexOf(q) !== -1;
    }).slice(0, 12);
    if (status) status.textContent = hits.length ? "找到 " + hits.length + " 篇。" : "没有找到「" + q + "」。";
    results.innerHTML = hits.map(function (p) {
      var desc = (p.description || "").slice(0, 90);
      return '<li><a href="' + p.link + '"><strong>' + p.title + "</strong>" + (desc ? "<small>" + desc + "</small>" : "") + '<span class="num">' + (p.dateFormat || "") + "</span></a></li>";
    }).join("");
  }
  function openSearch() {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    loadIndex().then(function () { renderResults(input.value); }).catch(function () { if (status) status.textContent = "搜索索引加载失败。"; });
    setTimeout(function () { input.focus(); }, 0);
  }
  $$("[data-search-open]").forEach(function (b) { b.addEventListener("click", openSearch); });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
  });
  if (input) input.addEventListener("input", function () { renderResults(input.value); });
  if (dialog) dialog.addEventListener("click", function (e) {
    var r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });

  /* ---- heatmap ---- */
  $$("[data-heatmap]").forEach(function (box) {
    var times = [];
    try { times = JSON.parse(box.getAttribute("data-times") || "[]"); } catch (e) {}
    var counts = {};
    times.forEach(function (t) { var d = String(t).slice(0, 10); counts[d] = (counts[d] || 0) + 1; });
    var grid = box.querySelector("[data-heatmap-grid]"), monthly = box.querySelector("[data-heatmap-monthly]");
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var start = new Date(today); start.setDate(start.getDate() - (52 * 7 + today.getDay()));
    function key(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
    var html = "";
    for (var i = 0; i < 53 * 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      if (d > today) { html += "<i></i>"; continue; }
      var c = counts[key(d)] || 0, lv = c === 0 ? 0 : c === 1 ? 1 : c === 2 ? 2 : c <= 4 ? 3 : 4;
      html += '<i class="' + (lv ? "lv" + lv : "") + '" title="' + key(d) + " · " + c + ' 条"></i>';
    }
    if (grid) grid.innerHTML = html;
    if (monthly) {
      var year = today.getFullYear(), sums = [], maxM = 1;
      for (var m = 0; m < 12; m++) {
        var sum = 0;
        Object.keys(counts).forEach(function (k) { if (+k.slice(0, 4) === year && +k.slice(5, 7) === m + 1) sum += counts[k]; });
        sums.push(sum); if (sum > maxM) maxM = sum;
      }
      monthly.innerHTML = sums.map(function (s, i) {
        return '<figure><i style="height:' + Math.max(2, Math.round(s / maxM * 52)) + 'px" title="' + (i + 1) + " 月 · " + s + ' 条"></i><figcaption>' + (i + 1) + "</figcaption></figure>";
      }).join("");
    }
  });

  /* ---- post: sections, chain, TOC waterfall, seal, code, figures ---- */
  var prose = $("[data-prose]");
  if (prose && sheet) {
    var totalMinutes = Math.max(1, parseFloat(sheet.getAttribute("data-minutes")) || 1);
    var titleEl = $("#post-title");
    var headings = $$("h2, h3, h4", prose).filter(function (h) { return !h.classList.contains("sr-only") && h.textContent.trim(); });
    var counters = [0, 0, 0];
    var sections = headings.map(function (h) {
      var depth = +h.tagName[1] - 2;
      counters[depth]++; for (var i = depth + 1; i < 3; i++) counters[i] = 0;
      if (!h.id) h.id = "sec-" + counters.slice(0, depth + 1).join("-");
      return { el: h, depth: depth, number: counters.slice(0, depth + 1).join("."), title: h.textContent.trim(), start: 0, len: 0 };
    });
    /* reading shares by text length between headings */
    var weights = [], totalWeight = 0;
    sections.forEach(function (sec, i) {
      var w = sec.title.length, node = sec.el.nextElementSibling;
      while (node && !/^H[234]$/.test(node.tagName)) { w += (node.textContent || "").trim().length; node = node.nextElementSibling; }
      weights.push(w); totalWeight += w;
    });
    var acc = 0;
    sections.forEach(function (sec, i) {
      sec.len = totalWeight ? weights[i] / totalWeight : 1 / Math.max(sections.length, 1);
      sec.start = acc; acc += sec.len;
      sec.minutes = Math.max(1, Math.round(sec.len * totalMinutes));
    });
    /* h2 section span under heading */
    sections.forEach(function (sec) {
      if (sec.depth !== 0) return;
      sec.el.setAttribute("data-span", sec.minutes + " min");
      sec.el.style.setProperty("--start", (sec.start * 100).toFixed(2) + "%");
      sec.el.style.setProperty("--len", (sec.len * 100).toFixed(2) + "%");
    });
    /* title segmentation at the colon, like the source */
    if (titleEl && !titleEl.querySelector(".seg")) {
      var text = titleEl.textContent;
      var m = text.match(/^(.+?[：:])\s*(.+)$/);
      if (m) titleEl.innerHTML = '<span class="seg">' + m[1] + '</span><span class="seg">' + m[2] + "</span>";
    }
    /* reading chain */
    var chain = $("[data-chain]");
    var h2s = sections.filter(function (s) { return s.depth === 0; });
    if (chain) {
      if (h2s.length) {
        chain.innerHTML = h2s.map(function (sec, i) {
          return '<a class="chain-piece" href="#' + sec.el.id + '" style="--start:' + (sec.start * 100).toFixed(2) + "%;--len:" + (sec.len * 100).toFixed(2) + '%" aria-label="第 ' + (i + 1) + " 节：" + sec.title + "，" + sec.minutes + ' 分钟"><span class="chain-n' + (i + 1 > 9 ? " n2" : "") + '">' + (i + 1) + "</span></a>";
        }).join("");
      } else {
        chain.innerHTML = '<span class="chain-piece" style="--start:0%;--len:100%" aria-hidden="true"></span>';
      }
    }
    /* contents waterfall (rail + compact) */
    var tocNavs = $$("[data-toc-nav]");
    if (sections.length && tocNavs.length) {
      var axis = niceAxis(totalMinutes);
      var rulerHtml = '<div class="toc-ruler" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (i) {
        return '<span style="--at:' + (i * 25) + '%">' + fmtTick(axis.step * i) + (i === 4 ? " min" : "") + "</span>";
      }).join("") + "</div>";
      var listHtml = '<ol class="toc-list">' + sections.map(function (sec) {
        var left = (sec.start * totalMinutes / axis.axisMax * 100).toFixed(2);
        var width = Math.max(sec.len * totalMinutes / axis.axisMax * 100, 0.4).toFixed(2);
        return '<li><a class="toc-link d' + sec.depth + '" href="#' + sec.el.id + '" data-toc-for="' + sec.el.id + '" style="--depth:' + sec.depth + '"><span class="n">' + sec.number + '</span><span class="t">' + sec.title + '</span><span class="d">' + sec.minutes + ' min</span><span class="track" style="--start:' + left + "%;--len:" + width + '%"></span></a></li>';
      }).join("") + "</ol>" + '<p class="toc-note">每条线段表示一节从文章的哪里开始、读完要多久。</p>';
      tocNavs.forEach(function (nav) {
        nav.innerHTML = rulerHtml + listHtml;
        var list = nav.querySelector(".toc-list");
        if (list) {
          var stops = [0, 25, 50, 75, 100].map(function (p) { return "linear-gradient(var(--grid),var(--grid))"; });
          list.style.setProperty("--grid-img", stops.join(","));
          list.style.setProperty("--grid-pos", [0, 25, 50, 75].map(function (p) { return p + "% 0"; }).concat(["100% 0"]).join(","));
        }
      });
      $$("[data-toc-count]").forEach(function (c) { c.textContent = sections.length + " 节"; });
      var rail = $("[data-rail]"); if (rail) rail.hidden = false;
      var compact = $("[data-toc-compact]"); if (compact) compact.hidden = false;
      /* scrollspy */
      var links = $$("[data-toc-for]");
      if ("IntersectionObserver" in window) {
        var spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            links.forEach(function (a) { if (a.getAttribute("data-toc-for") === en.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
          });
        }, { rootMargin: "-15% 0px -70% 0px" });
        sections.forEach(function (s) { spy.observe(s.el); });
      }
    }
    /* seal at the end of the text */
    var sign = document.createElement("p");
    sign.className = "sign unstamped";
    sign.innerHTML = '<span class="seal" aria-hidden="true">' + (sheet.getAttribute("data-seal") || "缉熙") + "</span>";
    prose.appendChild(sign);
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { sign.classList.remove("unstamped"); sign.classList.add("stamped"); so.disconnect(); } });
      }, { threshold: 0.6 });
      so.observe(sign);
    } else { sign.classList.remove("unstamped"); }
    /* code blocks: header strip + copy + line numbers */
    $$("pre", prose).forEach(function (pre) {
      if (pre.closest(".code-block")) return;
      var code = pre.querySelector("code");
      var lang = "";
      if (code) { var mm = (code.className || "").match(/language-([\w-]+)/); if (mm) lang = mm[1]; }
      var wrap = document.createElement("div"); wrap.className = "code-block";
      var head = document.createElement("div"); head.className = "code-head";
      head.innerHTML = (lang ? '<span class="code-lang">' + lang + "</span>" : "") + '<button type="button" class="copy">复制</button>';
      pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(head); wrap.appendChild(pre);
      if (code && !code.querySelector(".line")) {
        var lines = code.innerHTML.replace(/\n$/, "").split("\n");
        if (lines.length > 1) { wrap.classList.add("has-lines"); code.innerHTML = lines.map(function (l) { return '<span class="line">' + (l || " ") + "</span>"; }).join(""); }
      }
      var btn = head.querySelector(".copy");
      btn.addEventListener("click", function () {
        var text = code ? code.innerText : pre.innerText;
        function done(ok) { btn.textContent = ok ? "已复制" : "复制失败"; btn.setAttribute("data-state", ok ? "ok" : "err"); setTimeout(function () { btn.textContent = "复制"; btn.removeAttribute("data-state"); }, 1600); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        else done(false);
      });
    });
    /* figures + table wrappers */
    $$("img", prose).forEach(function (img) {
      if (img.closest("figure") || img.closest("a")) return;
      var fig = document.createElement("figure"); fig.className = "figure";
      var body = document.createElement("div"); body.className = "figure-body";
      var p = img.parentNode;
      if (p.tagName === "P" && p.childNodes.length === 1) { p.parentNode.insertBefore(fig, p); p.remove(); }
      else p.insertBefore(fig, img);
      body.appendChild(img); fig.appendChild(body);
      if (img.getAttribute("title")) { var cap = document.createElement("figcaption"); cap.textContent = img.getAttribute("title"); fig.appendChild(cap); }
    });
    $$("table", prose).forEach(function (table) {
      if (table.parentNode.classList.contains("table-wrap")) return;
      var wrap = document.createElement("div"); wrap.className = "table-wrap";
      table.parentNode.insertBefore(wrap, table); wrap.appendChild(table);
    });
    /* blockquote attribution: last short paragraph starting with — */
    $$("blockquote", prose).forEach(function (bq) {
      var ps = $$("p", bq), last = ps[ps.length - 1];
      if (last && ps.length > 1 && /^\s*(—|–|--)/.test(last.textContent)) last.classList.add("attribution");
    });
  }
})();
