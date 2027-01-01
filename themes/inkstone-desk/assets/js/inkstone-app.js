/* inkstone-app.js — Theme toggle, blueprint drawer, live search, post ink-density scroll ruler */
(function () {
  "use strict";

  var html = document.documentElement;
  var savedTheme = null;
  try { savedTheme = localStorage.getItem("inkstone-theme"); } catch (e) {}
  if (savedTheme === "dark" || savedTheme === "light") {
    html.setAttribute("data-theme", savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    html.setAttribute("data-theme", "dark");
  } else {
    html.setAttribute("data-theme", "light");
  }

  function toggleTheme() {
    var next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    try { localStorage.setItem("inkstone-theme", next); } catch (e) {}
    syncThemeButtons();
  }

  function syncThemeButtons() {
    var dark = html.getAttribute("data-theme") === "dark";
    document.querySelectorAll("[data-action='toggle-theme']").forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? "切换为宣纸浅色模式" : "切换为夜读深色模式");
    });
  }

  // Blueprint scholar-index drawer
  var blueprint = document.getElementById("ink-blueprint");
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

  // Search overlay (live filtering from embedded post index JSON)
  var searchModal = document.getElementById("ink-search-modal");
  var searchInput = document.getElementById("ink-search-input");
  var searchResults = document.getElementById("ink-search-results");
  var searchIndex = [];

  function loadSearchIndex() {
    if (searchIndex.length) return;
    var el = document.getElementById("inkstone-search-data");
    if (!el) return;
    try { searchIndex = JSON.parse(el.textContent || "[]"); } catch (e) { searchIndex = []; }
  }

  function openSearch() {
    if (!searchModal) return;
    loadSearchIndex();
    closeBlueprint();
    searchModal.classList.add("is-open");
    searchModal.setAttribute("aria-hidden", "false");
    renderSearchResults(searchInput ? searchInput.value : "");
    setTimeout(function () { if (searchInput) searchInput.focus(); }, 30);
  }
  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove("is-open");
    searchModal.setAttribute("aria-hidden", "true");
  }

  function renderSearchResults(q) {
    if (!searchResults) return;
    var query = String(q || "").trim().toLowerCase();
    var matches = searchIndex.filter(function (item) {
      if (!query) return true;
      return (item.title || "").toLowerCase().indexOf(query) !== -1 ||
             (item.excerpt || "").toLowerCase().indexOf(query) !== -1 ||
             (item.tags || "").toLowerCase().indexOf(query) !== -1;
    }).slice(0, 12);

    searchResults.innerHTML = "";
    if (!matches.length) {
      var empty = document.createElement("div");
      empty.className = "ink-search-empty";
      empty.textContent = "未寻得相关墨迹，不妨换一字再试。";
      searchResults.appendChild(empty);
      return;
    }
    matches.forEach(function (item) {
      var a = document.createElement("a");
      a.className = "ink-search-item";
      a.href = item.link || (document.documentElement.dataset.postList || "/post/");
      var t = document.createElement("span");
      t.className = "ink-search-title";
      t.textContent = item.title || "无题";
      var d = document.createElement("span");
      d.className = "ink-search-date";
      d.textContent = item.date || "";
      a.appendChild(t);
      a.appendChild(d);
      searchResults.appendChild(a);
    });
  }

  // Bind UI buttons
  document.addEventListener("click", function (e) {
    var target = e.target.closest("[data-action]");
    if (!target) return;
    var act = target.getAttribute("data-action");
    if (act === "toggle-theme") { e.preventDefault(); toggleTheme(); }
    else if (act === "open-blueprint") { e.preventDefault(); openBlueprint(); }
    else if (act === "close-blueprint") { e.preventDefault(); closeBlueprint(); }
    else if (act === "toggle-blueprint") { e.preventDefault(); toggleBlueprint(); }
    else if (act === "open-search") { e.preventDefault(); openSearch(); }
    else if (act === "close-search") { e.preventDefault(); closeSearch(); }
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderSearchResults(searchInput.value);
    });
  }

  // Close overlays on backdrop click
  if (blueprint) {
    blueprint.addEventListener("click", function (e) {
      if (e.target === blueprint) closeBlueprint();
    });
  }
  if (searchModal) {
    searchModal.addEventListener("click", function (e) {
      if (e.target === searchModal) closeSearch();
    });
  }

  // Keyboard shortcuts (hidden — zero visible <kbd> badges in UI)
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var typing = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (searchModal && searchModal.classList.contains("is-open")) closeSearch();
      else openSearch();
      return;
    }
    if (e.key === "Escape") {
      closeBlueprint();
      closeSearch();
      return;
    }
    if (typing) return;
    if (e.key === "m" || e.key === "M" || (e.key === " " && document.body.classList.contains("is-desk-home"))) {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // Post vertical ink-density / verse scroll ruler
  var article = document.getElementById("post-article-body");
  var rulerFill = document.getElementById("ink-ruler-fill");
  var topBar = document.getElementById("ink-top-progress");
  var rulerMarks = document.getElementById("ink-ruler-marks");
  var rulerLabel = document.getElementById("ink-ruler-percent");

  if (article && (rulerFill || topBar)) {
    var headings = article.querySelectorAll("h2, h3");
    if (rulerMarks && headings.length) {
      headings.forEach(function (hd, i) {
        if (!hd.id) hd.id = "verse-" + (i + 1);
        var btn = document.createElement("a");
        btn.href = "#" + hd.id;
        btn.className = "ink-ruler-dot";
        btn.title = hd.textContent.trim();
        btn.setAttribute("aria-label", hd.textContent.trim());
        rulerMarks.appendChild(btn);
      });
    }

    function updateProgress() {
      var rect = article.getBoundingClientRect();
      var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.5);
      var passed = Math.max(0, -rect.top + window.innerHeight * 0.18);
      var ratio = Math.max(0, Math.min(1, passed / total));
      var pct = Math.round(ratio * 100);
      if (rulerFill) rulerFill.style.height = pct + "%";
      if (topBar) topBar.style.width = pct + "%";
      if (rulerLabel) rulerLabel.textContent = pct + "%";

      if (rulerMarks && headings.length) {
        var dots = rulerMarks.querySelectorAll(".ink-ruler-dot");
        headings.forEach(function (hd, idx) {
          var top = hd.getBoundingClientRect().top;
          if (dots[idx]) {
            dots[idx].classList.toggle("is-active", top < window.innerHeight * 0.4);
          }
        });
      }
    }
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }

  syncThemeButtons();
})();
