/* ==========================================================================
   cockpit-inner.js — Shared Cockpit Chrome, Checklist, Search & FL Ruler
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "cockpit-theme";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme === "light" ? "light" : "dark");
    try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    });
  }

  // Sync saved theme preference
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      root.setAttribute("data-theme", saved);
    }
  } catch (e) {}

  document.addEventListener("click", function (e) {
    var themeBtn = e.target.closest("[data-theme-toggle]");
    if (themeBtn) {
      e.preventDefault();
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      return;
    }

    var chkOpen = e.target.closest("[data-checklist-open]");
    if (chkOpen) {
      e.preventDefault();
      toggleChecklist();
      return;
    }

    var chkClose = e.target.closest("[data-checklist-close]");
    if (chkClose) {
      e.preventDefault();
      closeChecklist();
      return;
    }

    var searchOpen = e.target.closest("[data-search-open]");
    if (searchOpen) {
      e.preventDefault();
      openSearch();
      return;
    }

    var searchClose = e.target.closest("[data-search-close]");
    if (searchClose) {
      e.preventDefault();
      closeSearch();
    }
  });

  var checklist = document.getElementById("checklist-overlay");
  var searchOverlay = document.getElementById("search-overlay");
  var searchInput = document.getElementById("search-input");
  var searchResults = document.getElementById("search-results");

  function openChecklist() {
    if (!checklist) return;
    closeSearch();
    checklist.classList.add("is-open");
    checklist.setAttribute("aria-hidden", "false");
  }

  function closeChecklist() {
    if (!checklist) return;
    checklist.classList.remove("is-open");
    checklist.setAttribute("aria-hidden", "true");
  }

  function toggleChecklist() {
    if (!checklist) return;
    if (checklist.classList.contains("is-open")) closeChecklist();
    else openChecklist();
  }

  if (checklist) {
    checklist.addEventListener("click", function (e) {
      if (e.target === checklist) closeChecklist();
    });
  }

  function renderSearch(q) {
    if (!searchResults) return;
    var items = window.COCKPIT_SEARCH_INDEX || [];
    var term = (q || "").trim().toLowerCase();
    var matched = items.filter(function (it) {
      if (!term) return true;
      return (it.title || "").toLowerCase().indexOf(term) !== -1 ||
             (it.excerpt || "").toLowerCase().indexOf(term) !== -1;
    }).slice(0, 14);

    if (matched.length === 0) {
      searchResults.innerHTML = '<div class="search-empty">NO SIGNAL · 未检索到匹配航路</div>';
      return;
    }
    searchResults.innerHTML = matched.map(function (it) {
      var title = (it.title || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      var date = (it.date || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return '<a class="search-result-item" href="' + (it.url || "#") + '">' +
        '<span>' + title + '</span>' +
        '<span class="search-result-date">' + date + '</span>' +
        '</a>';
    }).join("");
  }

  function openSearch() {
    if (!searchOverlay) return;
    closeChecklist();
    searchOverlay.classList.add("is-open");
    searchOverlay.setAttribute("aria-hidden", "false");
    renderSearch(searchInput ? searchInput.value : "");
    if (searchInput) setTimeout(function () { searchInput.focus(); }, 60);
  }

  function closeSearch() {
    if (!searchOverlay) return;
    searchOverlay.classList.remove("is-open");
    searchOverlay.setAttribute("aria-hidden", "true");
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

  // Keyboard shortcuts: Cmd/Ctrl+K (search), M/Space (checklist), Esc (close)
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName || "").toLowerCase();
    var typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
      return;
    }
    if (e.key === "Escape") {
      closeChecklist();
      closeSearch();
      return;
    }
    if (!typing && (e.key.toLowerCase() === "m" || e.code === "Space")) {
      // Allow Space to toggle checklist on home panel or when explicitly pressing M
      if (e.key.toLowerCase() === "m" || document.body.classList.contains("cockpit-home")) {
        e.preventDefault();
        toggleChecklist();
      }
    }
  });

  // Live vertical altitude FL scroll ruler on post.html
  var flFill = document.getElementById("fl-ruler-fill");
  var flBug = document.getElementById("fl-ruler-bug");
  var flMobile = document.getElementById("fl-mobile-fill");
  var cruiseBase = parseInt(root.getAttribute("data-cruise-fl") || "360", 10);
  if (isNaN(cruiseBase) || cruiseBase < 10) cruiseBase = 360;

  function updateAltitude() {
    var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var prog = Math.min(1, Math.max(0, window.scrollY / docH));
    var pct = (prog * 100).toFixed(1) + "%";
    var flVal = Math.round(cruiseBase * (1 - prog));
    var flStr = "FL" + String(Math.max(0, flVal)).padStart(3, "0");

    if (flFill) flFill.style.height = pct;
    if (flBug) {
      flBug.style.top = pct;
      flBug.textContent = flStr;
    }
    if (flMobile) flMobile.style.width = pct;
  }

  if (flFill || flBug || flMobile) {
    window.addEventListener("scroll", updateAltitude, { passive: true });
    window.addEventListener("resize", updateAltitude, { passive: true });
    updateAltitude();
  }
})();
