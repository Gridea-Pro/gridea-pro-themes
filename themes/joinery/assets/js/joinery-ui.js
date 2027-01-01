/* ==========================================================================
   木作台 · Joinery — UI Controls, Blueprint Drawer, Search & mm Tape Ruler
   Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "joinery-color-mode";

  function getPreferredTheme() {
    var saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (saved === "light" || saved === "dark") return saved;
    var rootDefault = document.documentElement.getAttribute("data-default-theme");
    if (rootDefault === "dark" || rootDefault === "light") return rootDefault;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent("joinery-theme-change", { detail: { theme: theme } }));
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark");
  }

  applyTheme(getPreferredTheme());

  function init() {
    var blueprint = document.getElementById("blueprint-overlay");
    var searchOverlay = document.getElementById("search-overlay");
    var searchInput = document.getElementById("search-input");
    var searchResults = document.getElementById("search-results");

    function openBlueprint() {
      if (!blueprint) return;
      blueprint.classList.add("is-open");
      blueprint.setAttribute("aria-hidden", "false");
    }

    function closeBlueprint() {
      if (!blueprint) return;
      blueprint.classList.remove("is-open");
      blueprint.setAttribute("aria-hidden", "true");
    }

    function toggleBlueprint() {
      if (!blueprint) return;
      if (blueprint.classList.contains("is-open")) {
        closeBlueprint();
      } else {
        openBlueprint();
      }
    }

    function openSearch() {
      if (!searchOverlay) return;
      closeBlueprint();
      searchOverlay.classList.add("is-open");
      searchOverlay.setAttribute("aria-hidden", "false");
      if (searchInput) {
        setTimeout(function () { searchInput.focus(); }, 30);
        renderSearch(searchInput.value || "");
      }
    }

    function closeSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.remove("is-open");
      searchOverlay.setAttribute("aria-hidden", "true");
    }

    var searchData = Array.isArray(window.JOINERY_SEARCH_DATA) ? window.JOINERY_SEARCH_DATA : [];

    function renderSearch(query) {
      if (!searchResults) return;
      var q = String(query || "").trim().toLowerCase();
      var matches = q
        ? searchData.filter(function (item) {
            var hay = ((item.title || "") + " " + (item.excerpt || "") + " " + (item.tags || "")).toLowerCase();
            return hay.indexOf(q) !== -1;
          })
        : searchData.slice(0, 8);

      searchResults.innerHTML = "";
      if (!matches.length) {
        var emptyLi = document.createElement("li");
        emptyLi.className = "search-result-item";
        emptyLi.style.padding = "14px 12px";
        emptyLi.style.color = "var(--ink-muted)";
        emptyLi.style.fontSize = "14px";
        emptyLi.textContent = "木料架上未找到匹配的笔记。";
        searchResults.appendChild(emptyLi);
        return;
      }

      matches.forEach(function (item) {
        var li = document.createElement("li");
        li.className = "search-result-item";
        var a = document.createElement("a");
        a.href = item.link || "#";
        var t = document.createElement("p");
        t.className = "search-result-title";
        t.textContent = item.title || "未命名工单";
        var m = document.createElement("div");
        m.className = "search-result-meta";
        m.textContent = item.date || "";
        a.appendChild(t);
        if (item.date) a.appendChild(m);
        li.appendChild(a);
        searchResults.appendChild(li);
      });
    }

    document.querySelectorAll("[data-toggle-blueprint]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        toggleBlueprint();
      });
    });

    document.querySelectorAll("[data-close-blueprint]").forEach(function (el) {
      el.addEventListener("click", closeBlueprint);
    });

    document.querySelectorAll("[data-toggle-theme]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        toggleTheme();
      });
    });

    document.querySelectorAll("[data-open-search]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        openSearch();
      });
    });

    document.querySelectorAll("[data-close-search]").forEach(function (el) {
      el.addEventListener("click", closeSearch);
    });

    if (blueprint) {
      blueprint.addEventListener("click", function (e) {
        if (e.target === blueprint) closeBlueprint();
      });
    }

    if (searchOverlay) {
      searchOverlay.addEventListener("click", function (e) {
        if (e.target === searchOverlay) closeSearch();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        renderSearch(searchInput.value);
      });
    }

    /* Keyboard shortcuts (kept accessible without visible shortcut badges) */
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      var isTyping = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOverlay && searchOverlay.classList.contains("is-open")) {
          closeSearch();
        } else {
          openSearch();
        }
        return;
      }

      if (e.key === "Escape") {
        closeBlueprint();
        closeSearch();
        return;
      }

      if (!isTyping && (e.key.toLowerCase() === "m" || e.key === " ")) {
        if (e.key === " " && !document.body.classList.contains("is-workbench")) {
          return;
        }
        e.preventDefault();
        toggleBlueprint();
      }
    });

    /* Vertical mm Tape-Measure Scroll Ruler on post.html */
    var rulerCursor = document.getElementById("tape-ruler-cursor");
    var rulerReadout = document.getElementById("tape-ruler-readout");
    if (rulerCursor && rulerReadout) {
      var totalMm = 1200;
      function updateRuler() {
        var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var ratio = Math.min(1, Math.max(0, window.scrollY / docH));
        rulerCursor.style.top = (ratio * 100).toFixed(2) + "%";
        rulerReadout.textContent = Math.round(ratio * totalMm) + " mm";
      }
      window.addEventListener("scroll", updateRuler, { passive: true });
      window.addEventListener("resize", updateRuler);
      updateRuler();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
