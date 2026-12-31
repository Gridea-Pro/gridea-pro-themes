/* =========================================================================
   barometer-inner.js
   Inner-page station chrome: theme toggle, silent Cmd/Ctrl+K telegraph search,
   menu drawer, and mercury column scroll gauge. Zero external dependencies.
   ========================================================================= */
(function () {
  "use strict";

  var STORAGE_KEY = "barometer-theme";

  /* -------------------- Day/Night Blueprint Mode -------------------- */
  function applyTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (_) {}
  }

  var toggleBtn = document.querySelector("[data-theme-toggle]");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  }

  /* -------------------- Instrument Menu Drawer -------------------- */
  var drawer = document.getElementById("station-drawer");
  var menuBtn = document.querySelector("[data-menu-toggle]");
  var drawerClose = document.querySelector("[data-drawer-close]");
  function openDrawer(open) {
    if (!drawer) return;
    if (open) drawer.classList.add("is-open");
    else drawer.classList.remove("is-open");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      openDrawer(true);
    });
  }
  if (drawerClose) {
    drawerClose.addEventListener("click", function () {
      openDrawer(false);
    });
  }
  if (drawer) {
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer) openDrawer(false);
    });
  }

  /* -------------------- Silent Cmd/Ctrl+K Telegraph Search -------------------- */
  var searchDialog = document.getElementById("telegraph-search-dialog");
  var searchBtn = document.querySelector("[data-search-toggle]");
  var searchInput = document.getElementById("telegraph-search-input");
  var searchList = document.getElementById("telegraph-search-results");

  function renderSearch(q) {
    if (!searchList) return;
    var index = window.__BAROMETER_SEARCH_INDEX__ || [];
    var term = String(q || "").trim().toLowerCase();
    var hits = term
      ? index.filter(function (it) {
          return (
            String(it.title || "").toLowerCase().indexOf(term) !== -1 ||
            String(it.tags || "").toLowerCase().indexOf(term) !== -1 ||
            String(it.desc || "").toLowerCase().indexOf(term) !== -1
          );
        })
      : index.slice(0, 8);

    searchList.innerHTML = "";
    if (!hits.length) {
      var empty = document.createElement("li");
      empty.className = "bm-search-empty";
      empty.textContent = "未检索到匹配的气象报文。";
      searchList.appendChild(empty);
      return;
    }
    hits.slice(0, 12).forEach(function (it) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = it.link || "#";
      var t = document.createElement("span");
      t.className = "bm-search-title";
      t.textContent = it.title || "无题";
      var m = document.createElement("span");
      m.className = "bm-search-meta";
      m.textContent = (it.date || "") + (it.words ? " · " + it.words + " 字" : "");
      a.appendChild(t);
      a.appendChild(m);
      li.appendChild(a);
      searchList.appendChild(li);
    });
  }

  function openSearch() {
    if (!searchDialog) return;
    if (typeof searchDialog.showModal === "function") {
      if (!searchDialog.open) searchDialog.showModal();
    } else {
      searchDialog.setAttribute("open", "");
    }
    renderSearch("");
    if (searchInput) {
      searchInput.value = "";
      setTimeout(function () {
        searchInput.focus();
      }, 20);
    }
  }

  function closeSearch() {
    if (!searchDialog) return;
    if (typeof searchDialog.close === "function") {
      if (searchDialog.open) searchDialog.close();
    } else {
      searchDialog.removeAttribute("open");
    }
  }

  if (searchBtn) searchBtn.addEventListener("click", openSearch);
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderSearch(searchInput.value);
    });
  }
  if (searchDialog) {
    searchDialog.addEventListener("click", function (e) {
      if (e.target === searchDialog || e.target.closest("[data-search-close]")) {
        closeSearch();
      }
    });
  }

  window.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      openSearch();
    } else if (e.key === "Escape") {
      openDrawer(false);
    }
  });

  /* -------------------- Post Mercury Column Scroll Gauge -------------------- */
  var mercuryFill = document.getElementById("mercury-scroll-fill");
  var mercuryLabel = document.getElementById("mercury-scroll-pct");
  if (mercuryFill) {
    var updateMercury = function () {
      var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var pct = Math.max(0, Math.min(100, Math.round((window.scrollY / docH) * 100)));
      mercuryFill.style.height = pct + "%";
      if (mercuryLabel) {
        var hpa = (1024 - (pct / 100) * 28).toFixed(1);
        mercuryLabel.textContent = hpa;
      }
    };
    window.addEventListener("scroll", updateMercury, { passive: true });
    updateMercury();
  }

  /* -------------------- Neighboring Station Live Pressure Ticker -------------------- */
  var badges = document.querySelectorAll("[data-station-pressure]");
  if (badges.length) {
    badges.forEach(function (el, idx) {
      var base = 1002 + ((idx * 7) % 19) + ((idx * 3) % 10) * 0.1;
      el.textContent = base.toFixed(1) + " hPa";
    });
  }
})();
