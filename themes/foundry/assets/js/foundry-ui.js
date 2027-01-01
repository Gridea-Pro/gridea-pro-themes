/* ==========================================================================
   Foundry · 泥塑台 — UI Interactions (Blueprint, Theme, Search, Kiln Ruler)
   ========================================================================== */
(function () {
  "use strict";

  // 1. Theme (Plaster Day / Kiln Night)
  var STORAGE_KEY = "foundry-theme";
  function applyTheme(mode) {
    if (mode === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark");
    }
  } catch (e) {}

  function toggleTheme() {
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    var next = isDark ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
  }

  document.querySelectorAll("[data-foundry-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", toggleTheme);
  });

  // 2. Blueprint Overlay Drawer
  var overlay = document.getElementById("blueprint-overlay");
  var searchInput = document.getElementById("blueprint-search");
  var searchResults = document.getElementById("blueprint-search-results");

  function openBlueprint(focusSearch) {
    if (!overlay) return;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    if (focusSearch && searchInput) {
      setTimeout(function () { searchInput.focus(); }, 60);
    }
  }

  function closeBlueprint() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
  }

  function toggleBlueprint() {
    if (!overlay) return;
    if (overlay.classList.contains("is-open")) closeBlueprint();
    else openBlueprint(false);
  }

  document.querySelectorAll("[data-blueprint-open]").forEach(function (el) {
    el.addEventListener("click", function () {
      var shouldSearch = el.getAttribute("data-blueprint-search") === "1";
      openBlueprint(shouldSearch);
    });
  });

  document.querySelectorAll("[data-blueprint-close]").forEach(function (el) {
    el.addEventListener("click", closeBlueprint);
  });

  if (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeBlueprint();
    });
  }

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var isInput = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if (e.key === "Escape") {
      closeBlueprint();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openBlueprint(true);
      return;
    }
    if (isInput) return;
    if (e.key === "m" || e.key === "M" || e.code === "Space") {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // 3. Client-side search inside Blueprint
  var dataEl = document.getElementById("foundry-data");
  var allPosts = [];
  if (dataEl) {
    try {
      var obj = JSON.parse(dataEl.textContent || "{}");
      if (obj && Array.isArray(obj.posts)) allPosts = obj.posts;
    } catch (e) {}
  }

  if (searchInput && searchResults) {
    searchInput.addEventListener("input", function () {
      var q = (searchInput.value || "").trim().toLowerCase();
      searchResults.innerHTML = "";
      if (!q) return;
      var matched = allPosts.filter(function (p) {
        var t = (p.title || "").toLowerCase();
        var ex = (p.excerpt || "").toLowerCase();
        return t.indexOf(q) !== -1 || ex.indexOf(q) !== -1;
      }).slice(0, 6);

      if (matched.length === 0) {
        var empty = document.createElement("div");
        empty.className = "blueprint-search-item";
        empty.style.color = "var(--ink-mute)";
        empty.textContent = "窑中未见匹配试片";
        searchResults.appendChild(empty);
        return;
      }

      matched.forEach(function (p) {
        var a = document.createElement("a");
        a.className = "blueprint-search-item";
        a.href = p.link || (document.documentElement.dataset.postList || "/post/");
        var sp1 = document.createElement("span");
        sp1.textContent = p.title || "未命名试片";
        var sp2 = document.createElement("span");
        sp2.style.fontFamily = "var(--font-mono)";
        sp2.style.fontSize = "11px";
        sp2.style.color = "var(--ink-mute)";
        sp2.textContent = p.date || "";
        a.appendChild(sp1);
        a.appendChild(sp2);
        searchResults.appendChild(a);
      });
    });
  }

  // 4. Vertical Kiln-Temperature °C Scroll Ruler (post.html)
  var fill = document.getElementById("kiln-ruler-fill");
  var readout = document.getElementById("kiln-ruler-readout");
  if (fill && readout) {
    var minT = 800;
    var maxT = parseInt(readout.getAttribute("data-max-temp") || "1280", 10);
    if (isNaN(maxT) || maxT < 900) maxT = 1280;

    function updateKilnRuler() {
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      var docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      var pct = Math.max(4, Math.round(ratio * 100));
      var temp = Math.round(minT + ratio * (maxT - minT));
      fill.style.height = pct + "%";
      readout.style.bottom = pct + "%";
      readout.textContent = temp + "°C";
    }

    window.addEventListener("scroll", updateKilnRuler, { passive: true });
    window.addEventListener("resize", updateKilnRuler, { passive: true });
    updateKilnRuler();
  }
})();
