(function () {
  "use strict";

  const root = document.documentElement;
  const STORAGE_KEY = "loupe-appearance";

  function applyAppearance(mode) {
    const resolved = mode === "light" ? "light" : "dark";
    root.setAttribute("data-theme", resolved);
    try {
      localStorage.setItem(STORAGE_KEY, resolved);
    } catch (e) {}
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", resolved === "dark" ? "切换至钻包纸浅色模式" : "切换至暗绒深色模式");
    });
  }

  // Initialize saved appearance if not on zero-skeleton index
  if (!document.body.classList.contains("loupe-home-body")) {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (saved === "light" || saved === "dark") {
      applyAppearance(saved);
    }
  }

  document.addEventListener("click", (e) => {
    const themeBtn = e.target.closest("[data-theme-toggle]");
    if (themeBtn) {
      const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
      applyAppearance(current === "dark" ? "light" : "dark");
      return;
    }

    const bpToggle = e.target.closest("[data-blueprint-toggle]");
    if (bpToggle) {
      toggleBlueprint();
      return;
    }

    const bpClose = e.target.closest("[data-blueprint-close]");
    if (bpClose) {
      closeBlueprint();
      return;
    }

    const searchOpen = e.target.closest("[data-search-toggle]");
    if (searchOpen) {
      toggleSearch();
      return;
    }

    const searchClose = e.target.closest("[data-search-close]");
    if (searchClose) {
      closeSearch();
      return;
    }

    const menuToggle = e.target.closest("[data-menu-toggle]");
    if (menuToggle) {
      toggleMobileMenu();
      return;
    }
  });

  // Blueprint grading sheet overlay (index.html)
  function toggleBlueprint() {
    const el = document.getElementById("loupe-blueprint");
    if (!el) return;
    const isOpen = el.classList.toggle("is-open");
    el.setAttribute("aria-hidden", isOpen ? "false" : "true");
    if (isOpen) {
      document.body.classList.add("loupe-modal-open");
    } else {
      document.body.classList.remove("loupe-modal-open");
    }
  }

  function closeBlueprint() {
    const el = document.getElementById("loupe-blueprint");
    if (!el) return;
    el.classList.remove("is-open");
    el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("loupe-modal-open");
  }

  // Search overlay (inner pages, silent Cmd/Ctrl+K listener — NO visible badges)
  function toggleSearch() {
    const el = document.getElementById("loupe-search-modal");
    if (!el) return;
    const open = el.classList.toggle("is-open");
    el.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) {
      const input = el.querySelector("#loupe-search-input");
      if (input) setTimeout(() => input.focus(), 40);
    }
  }

  function closeSearch() {
    const el = document.getElementById("loupe-search-modal");
    if (!el) return;
    el.classList.remove("is-open");
    el.setAttribute("aria-hidden", "true");
  }

  function toggleMobileMenu() {
    const drawer = document.getElementById("loupe-mobile-drawer");
    if (!drawer) return;
    const open = drawer.classList.toggle("is-open");
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
  }

  // Keyboard shortcuts: M / Space for blueprint on index, Cmd/Ctrl+K for search, Escape to close
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if (e.key === "Escape") {
      closeBlueprint();
      closeSearch();
      const drawer = document.getElementById("loupe-mobile-drawer");
      if (drawer) {
        drawer.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      const modal = document.getElementById("loupe-search-modal");
      if (modal) {
        e.preventDefault();
        toggleSearch();
      }
      return;
    }

    if (!typing && document.body.classList.contains("loupe-home-body")) {
      if (e.key.toLowerCase() === "m" || e.code === "Space") {
        e.preventDefault();
        toggleBlueprint();
      }
    }
  });

  // Client-side search filtering inside search modal
  const searchInput = document.getElementById("loupe-search-input");
  const searchResults = document.getElementById("loupe-search-results");
  if (searchInput && searchResults) {
    const items = Array.from(searchResults.querySelectorAll(".loupe-search-item"));
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      items.forEach((item) => {
        const text = (item.textContent || "").toLowerCase();
        item.style.display = !q || text.includes(q) ? "" : "none";
      });
    });
  }

  // Vertical millimeter / carat gauge scroll ruler on post.html
  const gaugeFill = document.getElementById("loupe-gauge-fill");
  const gaugeMarker = document.getElementById("loupe-gauge-marker");
  const gaugeReadout = document.getElementById("loupe-gauge-readout");
  if (gaugeFill && gaugeMarker) {
    function updateGauge() {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / max));
      const mm = (pct * 100).toFixed(1);
      gaugeFill.style.height = (pct * 100) + "%";
      gaugeMarker.style.top = (pct * 100) + "%";
      if (gaugeReadout) {
        gaugeReadout.textContent = (pct * 3.0).toFixed(2) + " ct";
      }
      gaugeMarker.setAttribute("data-mm", mm + " mm");
    }
    window.addEventListener("scroll", updateGauge, { passive: true });
    window.addEventListener("resize", updateGauge, { passive: true });
    updateGauge();
  }
})();
