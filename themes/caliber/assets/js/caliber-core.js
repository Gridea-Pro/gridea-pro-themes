/* caliber · 《机芯》 — Blueprint Overlay, Search, Theme Switcher & Beat-Rate Ruler */
(function () {
  "use strict";

  const root = document.documentElement;
  const savedTheme = localStorage.getItem("caliber-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  } else if (!root.getAttribute("data-theme")) {
    root.setAttribute("data-theme", "dark");
  }

  function toggleTheme() {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    localStorage.setItem("caliber-theme", next);
  }

  document.querySelectorAll("[data-caliber-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", toggleTheme);
  });

  // Blueprint overlay
  const overlay = document.getElementById("caliber-blueprint-overlay");
  const searchInput = document.getElementById("caliber-bp-search");
  const searchResults = document.getElementById("caliber-bp-search-results");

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

  document.querySelectorAll("[data-caliber-blueprint-trigger]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      openBlueprint(btn.hasAttribute("data-focus-search"));
    });
  });

  document.querySelectorAll("[data-caliber-blueprint-close]").forEach(function (btn) {
    btn.addEventListener("click", closeBlueprint);
  });

  if (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeBlueprint();
    });
  }

  document.addEventListener("keydown", function (e) {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openBlueprint(true);
      return;
    }

    if (e.key === "Escape") {
      closeBlueprint();
      return;
    }

    if (!typing && (e.key.toLowerCase() === "m" || e.code === "Space")) {
      if (document.body.classList.contains("caliber-bench-body") || e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleBlueprint();
      }
    }
  });

  // Live blueprint search
  const posts = (window.CALIBER_DATA && Array.isArray(window.CALIBER_DATA.posts)) ? window.CALIBER_DATA.posts : [];
  if (searchInput && searchResults) {
    searchInput.addEventListener("input", function () {
      const q = searchInput.value.trim().toLowerCase();
      searchResults.innerHTML = "";
      if (!q) {
        searchResults.classList.remove("has-results");
        return;
      }
      const matches = posts.filter(function (p) {
        return (p.title || "").toLowerCase().includes(q) || (p.excerpt || "").toLowerCase().includes(q);
      }).slice(0, 8);

      if (matches.length === 0) {
        const empty = document.createElement("div");
        empty.className = "caliber-bp-search-item";
        empty.textContent = "未检得匹配的机芯零件或文章";
        searchResults.appendChild(empty);
      } else {
        matches.forEach(function (m) {
          const a = document.createElement("a");
          a.className = "caliber-bp-search-item";
          a.href = m.url || (document.documentElement.dataset.postList || "/post/");
          const spanT = document.createElement("span");
          spanT.textContent = m.title;
          const spanD = document.createElement("span");
          spanD.className = "date";
          spanD.textContent = m.date || "";
          a.appendChild(spanT);
          a.appendChild(spanD);
          searchResults.appendChild(a);
        });
      }
      searchResults.classList.add("has-results");
    });
  }

  // Post vertical tick / beat-rate scroll ruler
  const needle = document.getElementById("caliber-ruler-needle");
  const readout = document.getElementById("caliber-ruler-readout");
  if (needle) {
    function updateRuler() {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.max(0, Math.min(100, (window.scrollY / docH) * 100)) : 0;
      needle.style.top = pct.toFixed(2) + "%";
      if (readout) {
        readout.style.top = pct.toFixed(2) + "%";
        readout.textContent = Math.round(pct) + "%";
      }
    }
    window.addEventListener("scroll", updateRuler, { passive: true });
    updateRuler();
  }
})();
