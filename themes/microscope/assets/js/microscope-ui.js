/* ==========================================================================
   Microscope · 玻片台 — Core UI Interactions
   Theme toggle, blueprint stage-map overlay, search modal & µm scroll ruler.
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "microscope-theme";

  function applyTheme(mode) {
    if (mode === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (saved) {
      applyTheme(saved);
    } else if (document.documentElement.getAttribute("data-default-dark") === "true") {
      applyTheme("dark");
    }

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-toggle-theme]");
      if (!btn) return;
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (err) {}
    });
  }

  function initOverlays() {
    const bp = document.getElementById("blueprint-overlay");
    const search = document.getElementById("search-overlay");
    const searchInput = document.getElementById("search-input");
    const searchResults = document.getElementById("search-results");

    function closeAll() {
      if (bp) bp.classList.remove("is-open");
      if (search) search.classList.remove("is-open");
    }

    function openBlueprint() {
      if (search) search.classList.remove("is-open");
      if (bp) bp.classList.add("is-open");
    }

    function toggleBlueprint() {
      if (!bp) return;
      if (bp.classList.contains("is-open")) {
        bp.classList.remove("is-open");
      } else {
        openBlueprint();
      }
    }

    function openSearch() {
      if (bp) bp.classList.remove("is-open");
      if (search) {
        search.classList.add("is-open");
        if (searchInput) {
          setTimeout(() => searchInput.focus(), 60);
          renderSearch(searchInput.value);
        }
      }
    }

    function renderSearch(q) {
      if (!searchResults) return;
      const items = Array.isArray(window.__MICROSCOPE_SEARCH__) ? window.__MICROSCOPE_SEARCH__ : [];
      const kw = (q || "").trim().toLowerCase();
      const matched = kw
        ? items.filter((it) => ((it.title || "") + " " + (it.category || "") + " " + (it.date || "")).toLowerCase().includes(kw))
        : items.slice(0, 8);

      if (!matched.length) {
        searchResults.innerHTML = '<div class="search-empty">未检索到匹配的玻片标本</div>';
        return;
      }

      searchResults.innerHTML = matched
        .map((it) => {
          const title = String(it.title || "").replace(/[<>&"]/g, "");
          const date = String(it.date || "").replace(/[<>&"]/g, "");
          const link = String(it.link || "#");
          return (
            '<a class="search-result-item" href="' + link + '">' +
            '<span class="search-result-title">' + title + '</span>' +
            '<span class="search-result-meta">' + date + '</span>' +
            '</a>'
          );
        })
        .join("");
    }

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-blueprint]")) {
        toggleBlueprint();
        return;
      }
      if (e.target.closest("[data-open-search]")) {
        openSearch();
        return;
      }
      if (e.target.closest("[data-close-overlay]")) {
        closeAll();
        return;
      }
      if (e.target === bp || e.target === search) {
        closeAll();
      }
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => renderSearch(searchInput.value));
    }

    document.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (document.activeElement && document.activeElement.isContentEditable);

      if (e.key === "Escape") {
        closeAll();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
        return;
      }
      if (!typing && (e.key.toLowerCase() === "m" || e.code === "Space") && bp) {
        if (document.body.classList.contains("stage-body") || e.key.toLowerCase() === "m") {
          e.preventDefault();
          toggleBlueprint();
        }
      }
    });
  }

  function initMicrometer() {
    const ruler = document.getElementById("micrometer-ruler");
    if (!ruler) return;
    const fill = ruler.querySelector(".micrometer-fill");
    const needle = ruler.querySelector(".micrometer-needle");
    const val = ruler.querySelector(".micrometer-label-val");

    function update() {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, scrollTop / max));
      const isMobile = window.innerWidth <= 768;

      if (fill) {
        if (isMobile) {
          fill.style.width = (pct * 100).toFixed(1) + "%";
          fill.style.height = "3px";
        } else {
          fill.style.height = (pct * 100).toFixed(1) + "%";
          fill.style.width = "2px";
        }
      }
      if (needle) {
        needle.style.top = (pct * 100).toFixed(1) + "%";
      }
      if (val) {
        val.textContent = Math.round(pct * 1000) + " µm";
      }
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initTheme();
      initOverlays();
      initMicrometer();
    });
  } else {
    initTheme();
    initOverlays();
    initMicrometer();
  }
})();
