/* =====================================================================
 * cupping-ui.js — Theme toggle, Blueprint overlay, Search modal,
 * Blog live filter, and Post vertical brew-ratio/extraction scroll ruler.
 * ===================================================================== */
(function () {
  "use strict";

  const THEME_KEY = "cupping-theme";

  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (e) {}
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    }
  }

  initTheme();

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    applyTheme(isDark ? "light" : "dark");
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Theme buttons
    document.querySelectorAll("[data-toggle-theme]").forEach(function (btn) {
      btn.addEventListener("click", toggleTheme);
    });

    // Blueprint overlay drawer
    const blueprint = document.getElementById("blueprint-overlay");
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
      if (blueprint.classList.contains("is-open")) closeBlueprint();
      else openBlueprint();
    }

    document.querySelectorAll("[data-open-blueprint]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        toggleBlueprint();
      });
    });

    document.querySelectorAll("[data-close-blueprint]").forEach(function (btn) {
      btn.addEventListener("click", closeBlueprint);
    });

    if (blueprint) {
      blueprint.addEventListener("click", function (e) {
        if (e.target === blueprint) closeBlueprint();
      });
    }

    // Search overlay modal
    const searchOverlay = document.getElementById("search-overlay");
    const searchInput = document.getElementById("search-modal-input");
    const searchResults = document.getElementById("search-modal-results");
    const searchDataEl = document.getElementById("cupping-search-data");
    let searchItems = [];
    if (searchDataEl) {
      try {
        searchItems = JSON.parse(searchDataEl.textContent || "[]");
      } catch (e) {
        searchItems = [];
      }
    }

    function renderSearch(query) {
      if (!searchResults) return;
      const q = (query || "").trim().toLowerCase();
      const matched = q
        ? searchItems.filter(function (it) {
            return (it.title || "").toLowerCase().includes(q) ||
                   (it.excerpt || "").toLowerCase().includes(q);
          })
        : searchItems.slice(0, 8);

      if (!matched.length) {
        searchResults.innerHTML = '<div class="search-empty">未找到匹配的杯测记录</div>';
        return;
      }

      searchResults.innerHTML = matched.slice(0, 12).map(function (it) {
        const title = String(it.title || "").replace(/[<>&"]/g, "");
        const date = String(it.date || "").replace(/[<>&"]/g, "");
        const link = String(it.link || "#");
        return (
          '<a class="search-result-item" href="' + link + '">' +
          '<span class="search-result-title">' + title + '</span>' +
          '<span class="search-result-meta">' + date + '</span>' +
          '</a>'
        );
      }).join("");
    }

    function openSearch() {
      if (!searchOverlay) return;
      closeBlueprint();
      searchOverlay.classList.add("is-open");
      searchOverlay.setAttribute("aria-hidden", "false");
      renderSearch(searchInput ? searchInput.value : "");
      if (searchInput) setTimeout(function () { searchInput.focus(); }, 40);
    }

    function closeSearch() {
      if (!searchOverlay) return;
      searchOverlay.classList.remove("is-open");
      searchOverlay.setAttribute("aria-hidden", "true");
    }

    document.querySelectorAll("[data-open-search]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        openSearch();
      });
    });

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

    // Silent keyboard shortcuts: M / Space (blueprint), Cmd/Ctrl+K (search), Escape
    document.addEventListener("keydown", function (e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      const typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOverlay && searchOverlay.classList.contains("is-open")) closeSearch();
        else openSearch();
        return;
      }

      if (e.key === "Escape") {
        closeBlueprint();
        closeSearch();
        return;
      }

      if (!typing && (e.key === "m" || e.key === "M" || (e.code === "Space" && document.body.classList.contains("is-table-home")))) {
        e.preventDefault();
        toggleBlueprint();
      }
    });

    // Blog ledger live filter
    const lotFilter = document.getElementById("lot-filter-input");
    if (lotFilter) {
      const rows = Array.prototype.slice.call(document.querySelectorAll("[data-lot-row]"));
      lotFilter.addEventListener("input", function () {
        const q = lotFilter.value.trim().toLowerCase();
        rows.forEach(function (row) {
          const text = (row.textContent || "").toLowerCase();
          row.style.display = (!q || text.includes(q)) ? "" : "none";
        });
      });
    }

    // Post vertical brew-ratio / extraction-time scroll ruler
    const fill = document.getElementById("brew-ruler-fill");
    const timeLabel = document.getElementById("brew-ruler-time");
    if (fill && timeLabel) {
      function updateRuler() {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(1, window.scrollY / max));
        fill.style.height = (pct * 100).toFixed(1) + "%";
        const totalSec = Math.round(pct * 180); // 0:00 -> 3:00 extraction window
        const mm = Math.floor(totalSec / 60);
        const ss = String(totalSec % 60).padStart(2, "0");
        timeLabel.textContent = mm + ":" + ss;
      }
      window.addEventListener("scroll", updateRuler, { passive: true });
      window.addEventListener("resize", updateRuler, { passive: true });
      updateRuler();
    }
  });
})();
