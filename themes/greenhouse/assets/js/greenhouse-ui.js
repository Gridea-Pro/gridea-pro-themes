/*!
 * Greenhouse (温室) — Shared UI Controls
 * Theme toggle, Blueprint Plan Overlay (M / Space / Dot), Search (Cmd/Ctrl+K), Growth Ruler
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "gh-theme-mode";

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      // ignore storage errors
    }
    var evt;
    try {
      evt = new CustomEvent("gh:theme-changed", { detail: { theme: theme } });
    } catch (e) {
      evt = document.createEvent("CustomEvent");
      evt.initCustomEvent("gh:theme-changed", true, true, { theme: theme });
    }
    document.dispatchEvent(evt);
  }

  function initTheme() {
    var saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
    } else if (!root.getAttribute("data-theme")) {
      applyTheme("light");
    }
  }

  initTheme();

  // Blueprint Overlay
  var bp = document.getElementById("gh-blueprint");
  function openBlueprint() {
    if (!bp) return;
    bp.classList.add("is-open");
    bp.setAttribute("aria-hidden", "false");
  }
  function closeBlueprint() {
    if (!bp) return;
    bp.classList.remove("is-open");
    bp.setAttribute("aria-hidden", "true");
  }
  function toggleBlueprint() {
    if (!bp) return;
    if (bp.classList.contains("is-open")) closeBlueprint();
    else openBlueprint();
  }

  // Search Modal
  var searchModal = document.getElementById("gh-search-modal");
  var searchInput = document.getElementById("gh-search-input");
  var searchResults = document.getElementById("gh-search-results");
  var searchIndex = [];
  var searchDataEl = document.getElementById("gh-search-data");
  if (searchDataEl) {
    try {
      searchIndex = JSON.parse(searchDataEl.textContent || "[]");
    } catch (e) {
      searchIndex = [];
    }
  }

  function renderSearch(q) {
    if (!searchResults) return;
    var query = (q || "").trim().toLowerCase();
    var matched = searchIndex.filter(function (item) {
      if (!query) return true;
      return (item.title || "").toLowerCase().indexOf(query) !== -1 ||
        (item.tags || "").toLowerCase().indexOf(query) !== -1 ||
        (item.excerpt || "").toLowerCase().indexOf(query) !== -1;
    }).slice(0, 12);

    if (!matched.length) {
      searchResults.innerHTML = '<div class="gh-search-empty">未找到匹配的种子袋或标本记录</div>';
      return;
    }
    var html = matched.map(function (it) {
      var safeTitle = String(it.title || "").replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
      var safeMeta = String(it.date || "").replace(/[&<>"]/g, "");
      var safeUrl = String(it.url || "#").replace(/"/g, "&quot;");
      return '<a class="gh-search-item" href="' + safeUrl + '">' +
        '<div class="gh-search-item-title">' + safeTitle + '</div>' +
        (safeMeta ? '<div class="gh-search-item-meta">' + safeMeta + '</div>' : '') +
        '</a>';
    }).join("");
    searchResults.innerHTML = html;
  }

  function openSearch() {
    if (!searchModal) return;
    closeBlueprint();
    searchModal.classList.add("is-open");
    searchModal.setAttribute("aria-hidden", "false");
    renderSearch(searchInput ? searchInput.value : "");
    setTimeout(function () {
      if (searchInput) searchInput.focus();
    }, 40);
  }
  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove("is-open");
    searchModal.setAttribute("aria-hidden", "true");
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderSearch(searchInput.value);
    });
  }

  // Click bindings
  document.addEventListener("click", function (e) {
    var target = e.target.closest("[data-gh-action]");
    if (target) {
      var action = target.getAttribute("data-gh-action");
      if (action === "toggle-blueprint") toggleBlueprint();
      else if (action === "close-blueprint") closeBlueprint();
      else if (action === "open-search") openSearch();
      else if (action === "close-search") closeSearch();
      else if (action === "toggle-theme") {
        var cur = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(cur);
      }
      return;
    }
    if (bp && e.target === bp) closeBlueprint();
    if (searchModal && e.target === searchModal) closeSearch();
  });

  // Keyboard bindings (M / Space for blueprint, Cmd/Ctrl+K for search, Escape to close)
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var isInput = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      if (searchModal) {
        e.preventDefault();
        openSearch();
      }
      return;
    }
    if (e.key === "Escape") {
      closeBlueprint();
      closeSearch();
      return;
    }
    if (!isInput) {
      if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleBlueprint();
      } else if (e.code === "Space" && document.body.classList.contains("gh-index")) {
        e.preventDefault();
        toggleBlueprint();
      }
    }
  });

  // Post page vertical growth-height / season scroll ruler
  var stem = document.getElementById("gh-growth-stem");
  if (stem) {
    var updateRuler = function () {
      var doc = document.documentElement;
      var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
      stem.style.height = pct.toFixed(1) + "%";
    };
    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler);
    updateRuler();
  }
})();
