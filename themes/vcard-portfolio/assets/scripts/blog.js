/*
 * vCard Portfolio · Gridea Pro 博客脚本
 * 全局搜索、技术栈标签折叠、顶栏二级菜单、文章目录与正文增强、闪念热力图与筛选。
 * 原主题的交互（配色、明暗、作品筛选、AI 用量等）仍由 main.js 负责。
 */
(function () {
  "use strict";

  var doc = document;
  var html = doc.documentElement;

  function $(sel, root) {
    return (root || doc).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(sel));
  }
  function escapeHTML(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function onReady(fn) {
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  /* ---------- 全局搜索 ---------- */
  function initSearch() {
    var root = $("[data-search]");
    if (!root) return;
    var input = $("[data-search-input]", root);
    var status = $("[data-search-status]", root);
    var list = $("[data-search-results]", root);
    var index = null;
    var loading = null;
    var activeIndex = -1;
    var lastFocus = null;
    var timer = 0;

    function setStatus(text) {
      status.textContent = text;
    }

    function load() {
      if (index) return Promise.resolve(index);
      if (loading) return loading;
      setStatus("正在加载搜索索引…");
      loading = fetch("/api/search.json", { credentials: "same-origin" })
        .then(function (res) {
          if (!res.ok) throw new Error(String(res.status));
          return res.json();
        })
        .then(function (data) {
          index = (Array.isArray(data) ? data : []).map(function (item) {
            var tags = Array.isArray(item.tags) ? item.tags : [];
            return {
              title: String(item.title || ""),
              link: String(item.link || "#"),
              date: String(item.date || ""),
              tags: tags,
              content: String(item.content || ""),
              hay: (String(item.title || "") + "\n" + tags.join(" ") + "\n" + String(item.content || "")).toLowerCase(),
            };
          });
          return index;
        })
        .catch(function (err) {
          loading = null;
          throw err;
        });
      return loading;
    }

    function highlight(text, terms) {
      if (!terms.length) return escapeHTML(text);
      var re = new RegExp("(" + terms.map(escapeRegExp).join("|") + ")", "gi");
      return String(text)
        .split(re)
        .map(function (part, i) {
          return i % 2 ? "<mark>" + escapeHTML(part) + "</mark>" : escapeHTML(part);
        })
        .join("");
    }

    function snippet(content, terms) {
      var lower = content.toLowerCase();
      var pos = -1;
      for (var i = 0; i < terms.length && pos < 0; i += 1) pos = lower.indexOf(terms[i]);
      var start = Math.max(0, pos - 30);
      var text = content.slice(start, start + 120).replace(/\s+/g, " ").trim();
      return (start > 0 ? "…" : "") + text + (start + 120 < content.length ? "…" : "");
    }

    function setActive(i) {
      var items = $$(".vc-search__item", list);
      if (!items.length) {
        activeIndex = -1;
        input.removeAttribute("aria-activedescendant");
        input.setAttribute("aria-expanded", "false");
        return;
      }
      activeIndex = (i + items.length) % items.length;
      input.setAttribute("aria-expanded", "true");
      items.forEach(function (el, n) {
        var on = n === activeIndex;
        el.classList.toggle("is-active", on);
        el.setAttribute("aria-selected", on ? "true" : "false");
        if (on) {
          input.setAttribute("aria-activedescendant", el.id);
          if (el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
        }
      });
    }

    function render(query) {
      var q = query.trim().toLowerCase();
      list.innerHTML = "";
      setActive(-1);
      if (!q) {
        setStatus("输入关键词开始搜索");
        return;
      }
      var terms = q.split(/\s+/).filter(Boolean);
      load()
        .then(function (data) {
          if (input.value.trim().toLowerCase() !== q) return;
          var hits = data.filter(function (item) {
            return terms.every(function (t) { return item.hay.indexOf(t) !== -1; });
          });
          hits.sort(function (a, b) {
            var at = a.title.toLowerCase().indexOf(terms[0]) !== -1 ? 0 : 1;
            var bt = b.title.toLowerCase().indexOf(terms[0]) !== -1 ? 0 : 1;
            return at - bt;
          });
          if (!hits.length) {
            setStatus("没有找到相关文章");
            return;
          }
          setStatus("找到 " + hits.length + " 篇文章");
          var frag = doc.createDocumentFragment();
          hits.slice(0, 30).forEach(function (item, n) {
            var li = doc.createElement("li");
            li.className = "vc-search__item";
            li.id = "vc-search-hit-" + n;
            li.setAttribute("role", "option");
            li.setAttribute("aria-selected", "false");
            var meta = [item.date].concat(item.tags.map(function (t) { return "#" + t; })).filter(Boolean).join(" · ");
            li.innerHTML =
              '<a href="' + escapeHTML(item.link) + '">' +
              '<span class="vc-search__item-title">' + highlight(item.title, terms) + "</span>" +
              (meta ? '<span class="vc-search__item-meta">' + highlight(meta, terms) + "</span>" : "") +
              '<span class="vc-search__item-snippet">' + highlight(snippet(item.content, terms), terms) + "</span>" +
              "</a>";
            frag.appendChild(li);
          });
          list.appendChild(frag);
          if (root.hidden) activeIndex = 0;
          else setActive(0);
        })
        .catch(function () {
          setStatus("搜索索引加载失败，请稍后重试");
        });
    }

    function open() {
      if (!root.hidden) return;
      lastFocus = doc.activeElement;
      root.hidden = false;
      html.classList.add("vc-search-open");
      input.focus();
      input.select();
      if ($$(".vc-search__item", list).length) setActive(Math.max(activeIndex, 0));
      load().catch(function () {
        setStatus("搜索索引加载失败，请稍后重试");
      });
    }

    function close() {
      if (root.hidden) return;
      root.hidden = true;
      html.classList.remove("vc-search-open");
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    }

    list.setAttribute("role", "listbox");
    $$("[data-search-open]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        open();
      });
    });
    $$("[data-search-close]", root).forEach(function (btn) {
      btn.addEventListener("click", close);
    });
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { render(input.value); }, 120);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive(activeIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(activeIndex - 1);
      } else if (e.key === "Enter") {
        var item = $$(".vc-search__item", list)[activeIndex];
        var link = item && $("a", item);
        if (link) {
          e.preventDefault();
          window.location.href = link.href;
        }
      }
    });
    doc.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (root.hidden) open();
        else close();
      } else if (e.key === "Escape" && !root.hidden) {
        e.preventDefault();
        close();
      } else if (e.key === "Tab" && !root.hidden) {
        // 焦点留在搜索面板内
        var focusables = $$("input, button, a[href]", root).filter(function (el) {
          return el.offsetParent !== null;
        });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && doc.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && doc.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ---------- 作品卡片的技术栈：超出数量时折叠为 +N ---------- */
  function initChipLimit() {
    $$("[data-chip-limit]").forEach(function (listEl) {
      var limit = parseInt(listEl.getAttribute("data-chip-limit"), 10) || 0;
      var chips = $$(":scope > li", listEl);
      if (!limit || chips.length <= limit) return;
      var hidden = chips.slice(limit);
      hidden.forEach(function (li) {
        li.hidden = true;
      });
      var more = doc.createElement("li");
      more.className = "tech-chip tech-chip--more";
      more.textContent = "+" + hidden.length;
      more.title = hidden.map(function (li) { return li.textContent.trim(); }).join(" / ");
      listEl.appendChild(more);
    });
  }

  /* ---------- 顶栏二级菜单：触屏首次点按展开，键盘与 Esc 收起 ---------- */
  function initNavDropdown() {
    var items = $$("[data-nav-dropdown]");
    if (!items.length) return;
    function setOpen(item, on) {
      item.classList.toggle("is-open", on);
      var trigger = item.firstElementChild;
      if (trigger) trigger.setAttribute("aria-expanded", on ? "true" : "false");
    }
    // 记录最近一次指针类型：触屏轻触会补发 mouseenter，不能让它抢先展开菜单
    var lastPointer = "mouse";
    function notePointer(e) { lastPointer = e.pointerType || "mouse"; }
    doc.addEventListener("pointerdown", notePointer, true);
    doc.addEventListener("pointermove", notePointer, true);
    doc.addEventListener("keydown", function () { lastPointer = "keyboard"; }, true);
    items.forEach(function (item) {
      var trigger = item.firstElementChild;
      // 按下时记录菜单是否已展开：部分浏览器轻触会先聚焦链接，focusin 会在 click 前展开菜单
      var openAtPress = null;
      trigger.addEventListener("pointerdown", function () {
        openAtPress = item.classList.contains("is-open");
      });
      trigger.addEventListener("click", function (e) {
        var wasOpen = openAtPress === null ? item.classList.contains("is-open") : openAtPress;
        openAtPress = null;
        if (lastPointer === "touch" && !wasOpen) {
          e.preventDefault();
          items.forEach(function (other) { setOpen(other, other === item); });
        }
      });
      item.addEventListener("mouseenter", function () {
        if (lastPointer === "touch") return;
        if (!item.classList.contains("is-dismissed")) setOpen(item, true);
      });
      trigger.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowDown") return;
        e.preventDefault();
        item.classList.remove("is-dismissed");
        setOpen(item, true);
        var first = item.querySelector(".vc-nav-dropdown a");
        if (first) first.focus();
      });
      item.addEventListener("mouseleave", function () {
        item.classList.remove("is-dismissed");
        setOpen(item, false);
      });
      item.addEventListener("focusin", function () {
        if (!item.classList.contains("is-dismissed")) setOpen(item, true);
      });
      item.addEventListener("focusout", function (e) {
        if (item.contains(e.relatedTarget)) return;
        item.classList.remove("is-dismissed");
        setOpen(item, false);
      });
    });
    doc.addEventListener("click", function (e) {
      items.forEach(function (item) {
        if (!item.contains(e.target)) setOpen(item, false);
      });
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      items.forEach(function (item) {
        var focused = item.contains(doc.activeElement);
        var hovered = item.matches(":hover");
        if (!item.classList.contains("is-open") && !focused && !hovered) return;
        item.classList.add("is-dismissed");
        setOpen(item, false);
        if (focused) item.firstElementChild.focus();
      });
    });
  }

  /* ---------- 文章目录：窄屏默认收起，滚动时高亮当前章节 ---------- */
  function initToc() {
    var toc = $("[data-toc]");
    if (!toc) return;
    if (window.matchMedia("(max-width: 1080px)").matches) toc.open = false;
    var links = $$("a[href^='#']", toc);
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = new Map();
    links.forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      var target = id && doc.getElementById(id);
      if (target) map.set(target, a);
    });
    if (!map.size) return;
    var visible = new Set();
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) visible.add(en.target);
          else visible.delete(en.target);
        });
        var current = null;
        map.forEach(function (a, heading) {
          if (!current && visible.has(heading)) current = heading;
        });
        if (!current) return;
        links.forEach(function (a) { a.classList.remove("is-active"); });
        map.get(current).classList.add("is-active");
      },
      { rootMargin: "-88px 0px -65% 0px" }
    );
    map.forEach(function (_a, heading) { io.observe(heading); });
  }

  /* ---------- 正文：表格横向滚动、代码块复制 ---------- */
  function initProse() {
    $$(".vc-prose").forEach(function (prose) {
      $$("table", prose).forEach(function (table) {
        var parent = table.parentElement;
        if (parent && parent.classList.contains("vc-table-wrap")) return;
        var wrap = doc.createElement("div");
        wrap.className = "vc-table-wrap";
        parent.insertBefore(wrap, table);
        wrap.appendChild(table);
      });
      if (!navigator.clipboard) return;
      $$("pre", prose).forEach(function (pre) {
        if ($(".vc-code-copy", pre)) return;
        var btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "vc-code-copy";
        btn.textContent = "复制";
        btn.setAttribute("aria-label", "复制代码");
        btn.addEventListener("click", function () {
          var code = $("code", pre) || pre;
          var text = code.innerText.replace(/\n$/, "");
          navigator.clipboard.writeText(text).then(
            function () {
              btn.textContent = "已复制 ✓";
              setTimeout(function () { btn.textContent = "复制"; }, 1600);
            },
            function () {
              btn.textContent = "复制失败";
              setTimeout(function () { btn.textContent = "复制"; }, 1600);
            }
          );
        });
        pre.appendChild(btn);
      });
    });
  }

  /* ---------- 闪念：热力图、统计、按日期或标签筛选 ---------- */
  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }
  function dayKey(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function initMemos() {
    var listEl = $("[data-memo-list]");
    if (!listEl) return;
    var memos = $$("[data-memo]", listEl);
    var filterBar = $("[data-memo-filter]");
    var indicator = $("[data-memo-filter-indicator]");
    var statusEl = $("[data-memo-status]");
    var grid = $("[data-memo-grid]");
    var months = $("[data-memo-months]");
    var card = $("[data-memo-heatmap]");
    var state = { tag: "", date: "" };

    var counts = new Map();
    memos.forEach(function (m) {
      var key = (m.getAttribute("data-memo-date") || "").slice(0, 10);
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });

    // 统计：记录天数、最长连续天数
    var days = Array.from(counts.keys()).sort();
    var longest = 0;
    var run = 0;
    var prev = null;
    days.forEach(function (key) {
      var d = new Date(key + "T12:00:00");
      if (prev && Math.round((d - prev) / 864e5) === 1) run += 1;
      else run = 1;
      if (run > longest) longest = run;
      prev = d;
    });
    var kDays = $("[data-memo-kpi='days']");
    var kStreak = $("[data-memo-kpi='streak']");
    if (kDays) kDays.textContent = String(days.length);
    if (kStreak) kStreak.textContent = longest + "d";

    function apply() {
      var shown = 0;
      memos.forEach(function (m) {
        var tags = (m.getAttribute("data-memo-tags") || "").split(",").filter(Boolean);
        var date = (m.getAttribute("data-memo-date") || "").slice(0, 10);
        var ok = (!state.tag || tags.indexOf(state.tag) !== -1) && (!state.date || date === state.date);
        m.hidden = !ok;
        if (ok) shown += 1;
      });
      $$("[data-memo-tag]").forEach(function (btn) {
        btn.classList.toggle("is-active", !!state.tag && btn.getAttribute("data-memo-tag") === state.tag);
      });
      if (filterBar) {
        $$("[data-memo-filter-tag]", filterBar).forEach(function (tab) {
          tab.setAttribute("aria-selected", tab.getAttribute("data-memo-filter-tag") === state.tag ? "true" : "false");
        });
        moveIndicator();
      }
      if (grid) {
        $$(".ai-cell[data-date]", grid).forEach(function (cell) {
          var on = cell.getAttribute("data-date") === state.date;
          cell.classList.toggle("is-selected", on);
          cell.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
      if (!statusEl) return;
      if (!state.tag && !state.date) {
        statusEl.hidden = true;
        statusEl.textContent = "";
        return;
      }
      var parts = [];
      if (state.date) parts.push(state.date);
      if (state.tag) parts.push("#" + state.tag);
      statusEl.hidden = false;
      statusEl.innerHTML = "";
      var span = doc.createElement("span");
      span.textContent = parts.join(" · ") + "：" + (shown ? "共 " + shown + " 条闪念" : "没有闪念");
      var clear = doc.createElement("button");
      clear.type = "button";
      clear.textContent = "清除筛选";
      clear.addEventListener("click", function () {
        state.tag = "";
        state.date = "";
        apply();
      });
      statusEl.appendChild(span);
      statusEl.appendChild(clear);
    }

    function moveIndicator() {
      if (!indicator || !filterBar || filterBar.hidden) return;
      var current = $("[data-memo-filter-tag][aria-selected='true']", filterBar);
      if (!current) return;
      var bar = filterBar.getBoundingClientRect();
      var r = current.getBoundingClientRect();
      indicator.style.width = r.width + "px";
      indicator.style.transform = "translateX(" + (r.left - bar.left + filterBar.scrollLeft) + "px)";
      indicator.classList.add("is-visible");
    }

    // 标签筛选栏
    var allTags = [];
    memos.forEach(function (m) {
      (m.getAttribute("data-memo-tags") || "").split(",").forEach(function (t) {
        if (t && allTags.indexOf(t) === -1) allTags.push(t);
      });
    });
    if (filterBar && allTags.length) {
      allTags.forEach(function (t) {
        var tab = doc.createElement("button");
        tab.type = "button";
        tab.className = "hairline-tab";
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", "false");
        tab.setAttribute("data-memo-filter-tag", t);
        tab.textContent = "#" + t;
        filterBar.insertBefore(tab, indicator);
      });
      filterBar.hidden = false;
      filterBar.addEventListener("click", function (e) {
        var tab = e.target.closest("[data-memo-filter-tag]");
        if (!tab) return;
        state.tag = tab.getAttribute("data-memo-filter-tag");
        apply();
      });
      window.addEventListener("resize", moveIndicator, { passive: true });
    }
    listEl.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-memo-tag]");
      if (!btn) return;
      var t = btn.getAttribute("data-memo-tag");
      state.tag = state.tag === t ? "" : t;
      apply();
      if (filterBar && !filterBar.hidden) filterBar.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });

    // 热力图：近 365 天，按周排列，第一行为周日
    if (grid && months && card) {
      var total = 365;
      var today = new Date();
      today.setHours(12, 0, 0, 0);
      var start = new Date(today);
      start.setDate(today.getDate() - (total - 1));
      var cells = [];
      for (var p = 0; p < start.getDay(); p += 1) cells.push({ pad: true, col: 0 });
      var cursor = new Date(start);
      var idx = start.getDay();
      while (cursor <= today) {
        var key = dayKey(cursor);
        var n = counts.get(key) || 0;
        cells.push({ date: key, col: Math.floor(idx / 7), count: n });
        cursor.setDate(cursor.getDate() + 1);
        idx += 1;
      }
      var weeks = Math.ceil(cells.length / 7);
      card.style.setProperty("--ai-weeks", String(weeks));
      // 每天 1 到 4 条及以上对应 4 级色阶
      function level(v) {
        return v <= 0 ? 0 : Math.min(4, v);
      }
      var monthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
      var lastMonth = -1;
      months.innerHTML = "";
      for (var c = 0; c < weeks; c += 1) {
        var label = doc.createElement("span");
        for (var j = 0; j < cells.length; j += 1) {
          if (cells[j].col === c && !cells[j].pad) {
            var mIdx = Number(cells[j].date.slice(5, 7)) - 1;
            if (mIdx !== lastMonth && (c === 0 || c > 1)) {
              label.textContent = monthNames[mIdx];
              lastMonth = mIdx;
            }
            break;
          }
        }
        months.appendChild(label);
      }
      var frag = doc.createDocumentFragment();
      cells.forEach(function (cell) {
        if (cell.pad) {
          var padEl = doc.createElement("span");
          padEl.className = "ai-cell ai-cell--pad";
          padEl.setAttribute("aria-hidden", "true");
          frag.appendChild(padEl);
          return;
        }
        var btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "ai-cell ai-cell--l" + level(cell.count);
        btn.setAttribute("data-date", cell.date);
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", cell.date + "：" + cell.count + " 条闪念");
        btn.title = cell.date + " · " + cell.count + " 条闪念";
        btn.style.setProperty("--col", String(cell.col));
        if (!cell.count) btn.disabled = true;
        frag.appendChild(btn);
      });
      grid.innerHTML = "";
      grid.appendChild(frag);
      grid.addEventListener("click", function (e) {
        var cell = e.target.closest(".ai-cell[data-date]");
        if (!cell || cell.disabled) return;
        var d = cell.getAttribute("data-date");
        state.date = state.date === d ? "" : d;
        apply();
      });
      // 默认滚动到最近一周
      var scroller = $("[data-memo-heatmap-scroll]");
      if (scroller) scroller.scrollLeft = scroller.scrollWidth;
    }

    apply();
  }

  onReady(function () {
    initSearch();
    initChipLimit();
    initNavDropdown();
    initToc();
    initProse();
    initMemos();
  });
})();
