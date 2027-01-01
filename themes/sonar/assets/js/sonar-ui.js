/*!
 * sonar-ui.js — Blueprint overlay, search modal, theme toggle & depth scroll ruler
 * Theme: sonar《声呐》 by 陈知予 (Chloe) — Zero external CDN
 */
(function () {
  "use strict";

  const root = document.documentElement;
  const STORAGE_KEY = "sonar-theme-mode";

  // 1. Apply saved or default appearance on inner pages
  function applyTheme(mode) {
    if (mode === "light") root.setAttribute("data-theme", "light");
    else root.setAttribute("data-theme", "dark");
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (_) {}
  }

  if (document.body && document.body.classList.contains("page-inner")) {
    let initial = document.body.getAttribute("data-default-theme") || "dark";
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") initial = saved;
    } catch (_) {}
    applyTheme(initial);
  }

  const themeBtn = document.querySelector("[data-sonar-theme-toggle]");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      applyTheme(cur === "light" ? "dark" : "light");
    });
  }

  // 2. Blueprint Index Overlay
  const blueprint = document.getElementById("sonar-blueprint");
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

  document.querySelectorAll("[data-sonar-blueprint-open]").forEach((el) => {
    el.addEventListener("click", toggleBlueprint);
  });
  document.querySelectorAll("[data-sonar-blueprint-close]").forEach((el) => {
    el.addEventListener("click", closeBlueprint);
  });
  if (blueprint) {
    blueprint.addEventListener("click", (e) => {
      if (e.target === blueprint) closeBlueprint();
    });
  }

  // 3. Search Modal (client-side over embedded __SONAR_SEARCH_INDEX__)
  const searchModal = document.getElementById("sonar-search-modal");
  const searchInput = document.getElementById("sonar-search-input");
  const searchResults = document.getElementById("sonar-search-results");

  function renderSearchHits(q) {
    if (!searchResults) return;
    const index = Array.isArray(window.__SONAR_SEARCH_INDEX__)
      ? window.__SONAR_SEARCH_INDEX__
      : [];
    const term = (q || "").trim().toLowerCase();
    const hits = term
      ? index.filter(
          (item) =>
            (item.title || "").toLowerCase().includes(term) ||
            (item.excerpt || "").toLowerCase().includes(term) ||
            (item.tags || "").toLowerCase().includes(term)
        )
      : index.slice(0, 8);

    if (!hits.length) {
      searchResults.innerHTML = '<div class="search-empty">NO ECHO · 未检索到匹配的航次记录</div>';
      return;
    }
    searchResults.innerHTML = hits
      .slice(0, 14)
      .map((h) => {
        const title = String(h.title || "").replace(/</g, "&lt;");
        const date = String(h.date || "").replace(/</g, "&lt;");
        const url = String(h.url || "#").replace(/"/g, "&quot;");
        return (
          '<a class="search-hit" href="' +
          url +
          '">' +
          '<span class="search-hit-title">' +
          title +
          "</span>" +
          '<span class="search-hit-meta">' +
          date +
          "</span>" +
          "</a>"
        );
      })
      .join("");
  }

  function openSearch() {
    if (!searchModal) return;
    closeBlueprint();
    searchModal.classList.add("is-open");
    searchModal.setAttribute("aria-hidden", "false");
    renderSearchHits(searchInput ? searchInput.value : "");
    setTimeout(() => {
      if (searchInput) searchInput.focus();
    }, 40);
  }
  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove("is-open");
    searchModal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll("[data-sonar-search-open]").forEach((el) => {
    el.addEventListener("click", openSearch);
  });
  document.querySelectorAll("[data-sonar-search-close]").forEach((el) => {
    el.addEventListener("click", closeSearch);
  });
  if (searchModal) {
    searchModal.addEventListener("click", (e) => {
      if (e.target === searchModal) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", (e) => renderSearchHits(e.target.value));
  }

  // 4. Keyboard shortcuts (NO visible <kbd> or ⌘K badges in UI)
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const inField = tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      if (searchModal) {
        e.preventDefault();
        if (searchModal.classList.contains("is-open")) closeSearch();
        else openSearch();
      }
      return;
    }

    if (e.key === "Escape") {
      closeBlueprint();
      closeSearch();
      return;
    }

    if (inField) return;

    if (e.key.toLowerCase() === "m" || (e.code === "Space" && document.body.classList.contains("page-console"))) {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // 5. Post Page Vertical Depth (m) Scroll Ruler
  const rulerFill = document.getElementById("depth-ruler-fill");
  const rulerMarker = document.getElementById("depth-ruler-marker");
  if (rulerFill && rulerMarker) {
    const maxDepth = parseInt(rulerMarker.getAttribute("data-max-depth"), 10) || 4000;
    const updateDepth = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / docH));
      const pStr = (pct * 100).toFixed(1) + "%";
      rulerFill.style.height = pStr;
      rulerMarker.style.top = pStr;
      rulerMarker.textContent = Math.round(pct * maxDepth) + "m";
    };
    window.addEventListener("scroll", updateDepth, { passive: true });
    window.addEventListener("resize", updateDepth);
    updateDepth();
  }
})();
