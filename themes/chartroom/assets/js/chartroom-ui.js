/* ==========================================================================
   海图室 · Chartroom — Watch Mode, Blueprint Overlay & Latitude Scroll Ruler
   Zero external CDN · Pure Vanilla JS
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "chartroom_watch_mode";

  // 1. Lighting / Watch Mode (lamp | night)
  function applyWatch(mode) {
    var next = mode === "night" ? "night" : "lamp";
    root.setAttribute("data-watch", next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    if (typeof window.__CHARTROOM_REDRAW__ === "function") {
      window.__CHARTROOM_REDRAW__();
    }
  }

  var saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
  if (saved === "night" || saved === "lamp") {
    root.setAttribute("data-watch", saved);
  } else if (!root.getAttribute("data-watch")) {
    root.setAttribute("data-watch", "lamp");
  }

  var toggleBtns = document.querySelectorAll("[data-watch-toggle]");
  toggleBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cur = root.getAttribute("data-watch") === "night" ? "night" : "lamp";
      applyWatch(cur === "night" ? "lamp" : "night");
    });
  });

  // 2. Chinese Nautical-Chart Blueprint Overlay (brass dot / M / Space / Cmd+K)
  var overlay = document.getElementById("blueprint-overlay");
  var searchInput = document.getElementById("blueprint-search");
  var resultsBox = document.getElementById("blueprint-results");
  var DATA = window.__CHARTROOM_DATA__ || {};
  var allPosts = Array.isArray(DATA.posts) ? DATA.posts : [];

  function openBlueprint(focusSearch) {
    if (!overlay) return;
    overlay.classList.add("is-open");
    renderResults(searchInput ? searchInput.value : "");
    if (focusSearch && searchInput) {
      setTimeout(function () { searchInput.focus(); }, 60);
    }
  }

  function closeBlueprint() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
  }

  function renderResults(q) {
    if (!resultsBox) return;
    var query = (q || "").trim().toLowerCase();
    var matched = query
      ? allPosts.filter(function (p) {
          return (p.title || "").toLowerCase().indexOf(query) !== -1 ||
                 (p.excerpt || "").toLowerCase().indexOf(query) !== -1;
        })
      : allPosts.slice(0, 6);

    if (!matched.length) {
      resultsBox.innerHTML = "<div class=\"blueprint-results-title\">未检索到对应航点</div>";
      return;
    }
    var html = "<div class=\"blueprint-results-title\">" + (query ? "检索结果" : "近期航志航点") + "</div>";
    matched.slice(0, 8).forEach(function (p) {
      var t = String(p.title || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      var d = String(p.date || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      var u = String(p.url || "#").replace(/"/g, "&quot;");
      html += "<a class=\"blueprint-result-item\" href=\"" + u + "\"><span>" + t + "</span><span class=\"blueprint-result-date\">" + d + "</span></a>";
    });
    resultsBox.innerHTML = html;
  }

  document.querySelectorAll("[data-blueprint-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { openBlueprint(false); });
  });
  document.querySelectorAll("[data-search-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { openBlueprint(true); });
  });
  document.querySelectorAll("[data-blueprint-close]").forEach(function (btn) {
    btn.addEventListener("click", closeBlueprint);
  });
  if (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeBlueprint();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderResults(searchInput.value);
    });
  }

  // Keyboard shortcuts (accessible listener, ZERO visible keycap  badges in UI)
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var isInput = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (overlay && overlay.classList.contains("is-open")) {
        closeBlueprint();
      } else {
        openBlueprint(true);
      }
      return;
    }
    if (e.key === "Escape") {
      closeBlueprint();
      return;
    }
    if (isInput) return;
    if (e.key === "m" || e.key === "M" || e.code === "Space") {
      if (overlay) {
        e.preventDefault();
        if (overlay.classList.contains("is-open")) closeBlueprint();
        else openBlueprint(false);
      }
    }
  });

  // 3. Vertical Latitude / Nautical-Mile Scroll Ruler (post.html)
  var rulerMarker = document.getElementById("lat-ruler-marker");
  var rulerReadout = document.getElementById("lat-ruler-readout");
  if (rulerMarker && rulerReadout) {
    function updateRuler() {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
      rulerMarker.style.top = (pct * 100).toFixed(2) + "%";
      var nm = (pct * 42.6).toFixed(1);
      rulerReadout.textContent = nm + " NM";
    }
    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler);
    updateRuler();
  }
})();
