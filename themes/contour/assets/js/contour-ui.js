/* ============================================================================
   contour-ui.js — Blueprint Topo-Legend Drawer, Theme Toggle, Search & Ruler
   ============================================================================ */

(function () {
  "use strict";

  const STORAGE_KEY = "contour-theme";

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
  }

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") || "light";
  }

  function toggleTheme() {
    applyTheme(currentTheme() === "dark" ? "light" : "dark");
  }

  // Init theme early
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    }
  } catch (e) {}

  document.addEventListener("DOMContentLoaded", () => {
    // Theme toggle buttons
    document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
      btn.addEventListener("click", toggleTheme);
    });

    // Blueprint topo-legend overlay
    const blueprint = document.getElementById("blueprint-overlay");
    const openBlueprint = () => {
      if (!blueprint) return;
      blueprint.classList.add("is-open");
      blueprint.setAttribute("aria-hidden", "false");
    };
    const closeBlueprint = () => {
      if (!blueprint) return;
      blueprint.classList.remove("is-open");
      blueprint.setAttribute("aria-hidden", "true");
    };
    const toggleBlueprint = () => {
      if (!blueprint) return;
      if (blueprint.classList.contains("is-open")) closeBlueprint();
      else openBlueprint();
    };

    document.querySelectorAll("[data-blueprint-open]").forEach(el => {
      el.addEventListener("click", toggleBlueprint);
    });
    document.querySelectorAll("[data-blueprint-close]").forEach(el => {
      el.addEventListener("click", closeBlueprint);
    });
    if (blueprint) {
      blueprint.addEventListener("click", (e) => {
        if (e.target === blueprint) closeBlueprint();
      });
    }

    // Quick search modal (Cmd/mod+k keyboard shortcut, accessible keyboard listener only)
    const searchOverlay = document.getElementById("search-overlay");
    const searchInput = document.getElementById("search-input");
    const searchResults = document.getElementById("search-results");
    let searchIndex = [];
    const idxEl = document.getElementById("contour-search-data");
    if (idxEl) {
      try { searchIndex = JSON.parse(idxEl.textContent) || []; } catch (e) {}
    }

    const renderSearch = (q) => {
      if (!searchResults) return;
      const term = (q || "").trim().toLowerCase();
      const list = term
        ? searchIndex.filter(it =>
            (it.title || "").toLowerCase().includes(term) ||
            (it.excerpt || "").toLowerCase().includes(term) ||
            (it.tags || "").toLowerCase().includes(term)
          )
        : searchIndex.slice(0, 8);
      if (!list.length) {
        searchResults.innerHTML = `<div class="search-empty">未在当前图幅中找到匹配路线。</div>`;
        return;
      }
      searchResults.innerHTML = list.map(it =>
        `<a class="search-result-item" href="${it.url}">
           <span>${it.title}</span>
           <span class="search-result-date">${it.date || ""}</span>
         </a>`
      ).join("");
    };

    const openSearch = () => {
      if (!searchOverlay) return;
      closeBlueprint();
      searchOverlay.classList.add("is-open");
      searchOverlay.setAttribute("aria-hidden", "false");
      renderSearch(searchInput ? searchInput.value : "");
      setTimeout(() => { if (searchInput) searchInput.focus(); }, 40);
    };
    const closeSearch = () => {
      if (!searchOverlay) return;
      searchOverlay.classList.remove("is-open");
      searchOverlay.setAttribute("aria-hidden", "true");
    };

    document.querySelectorAll("[data-search-open]").forEach(btn => {
      btn.addEventListener("click", openSearch);
    });
    if (searchOverlay) {
      searchOverlay.addEventListener("click", (e) => {
        if (e.target === searchOverlay) closeSearch();
      });
    }
    if (searchInput) {
      searchInput.addEventListener("input", () => renderSearch(searchInput.value));
    }

    // Global keyboard shortcuts: M / Space for blueprint on index, Cmd/mod+k for search, Esc to close
    document.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOverlay) openSearch();
        else toggleBlueprint();
        return;
      }
      if (e.key === "Escape") {
        closeBlueprint();
        closeSearch();
        return;
      }
      if (!typing && (e.key.toLowerCase() === "m" || (e.key === " " && document.body.classList.contains("is-map-home")))) {
        e.preventDefault();
        toggleBlueprint();
      }
    });

    // Post page vertical elevation (m) scroll ruler
    const ruler = document.getElementById("elevation-ruler");
    const rulerFill = document.getElementById("elevation-ruler-fill");
    const rulerReadout = document.getElementById("elevation-ruler-readout");
    if (ruler && rulerFill && rulerReadout) {
      const minElev = parseInt(ruler.getAttribute("data-min") || "2450", 10);
      const maxElev = parseInt(ruler.getAttribute("data-max") || "4045", 10);
      const updateRuler = () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(1, window.scrollY / docH));
        const elev = Math.round(minElev + (maxElev - minElev) * pct);
        rulerFill.style.height = (pct * 100).toFixed(1) + "%";
        rulerReadout.style.top = ((1 - pct) * 100).toFixed(1) + "%";
        rulerReadout.textContent = elev + "m";
      };
      window.addEventListener("scroll", updateRuler, { passive: true });
      window.addEventListener("resize", updateRuler);
      updateRuler();
    }
  });
})();
