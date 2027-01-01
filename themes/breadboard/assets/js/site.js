/* breadboard (《电路台》) — Shared Site Interaction Script
 * Zero external CDN. Handles theme toggle, schematic blueprint overlay,
 * Cmd/Ctrl+K search, and post.html vertical bus scroll gauge.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var THEME_KEY = "breadboard-theme";

  function applyTheme(mode) {
    var m = mode === "light" ? "light" : "dark";
    root.setAttribute("data-theme", m);
    try { localStorage.setItem(THEME_KEY, m); } catch (e) {}
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    var initial = saved || root.getAttribute("data-default-theme") || "dark";
    applyTheme(initial);

    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var cur = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        applyTheme(cur);
      });
    }
  }

  function initSchematicOverlay() {
    var overlay = document.getElementById("schematic-overlay");
    if (!overlay) return;

    var openers = document.querySelectorAll("[data-open-schematic]");
    var closers = document.querySelectorAll("[data-close-schematic]");

    function open() {
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
    }

    function close() {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
    }

    function toggle() {
      if (overlay.classList.contains("is-open")) close();
      else open();
    }

    openers.forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        toggle();
      });
    });

    closers.forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        close();
      });
    });

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      var typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

      if (e.key === "Escape") {
        if (overlay.classList.contains("is-open")) close();
        var sOverlay = document.getElementById("search-overlay");
        if (sOverlay && sOverlay.classList.contains("is-open")) {
          sOverlay.classList.remove("is-open");
          sOverlay.setAttribute("aria-hidden", "true");
        }
        return;
      }

      if (typing) return;

      if (e.key === "m" || e.key === "M" || (e.code === "Space" && document.body.classList.contains("workbench-home"))) {
        e.preventDefault();
        toggle();
      }
    });
  }

  function initSearch() {
    var overlay = document.getElementById("search-overlay");
    if (!overlay) return;

    var input = document.getElementById("search-input");
    var resultsEl = document.getElementById("search-results");
    var openers = document.querySelectorAll("[data-open-search]");
    var data = [];

    var rawDataEl = document.getElementById("breadboard-search-data");
    if (rawDataEl) {
      try {
        data = JSON.parse(rawDataEl.textContent || "[]");
      } catch (e) {
        data = [];
      }
    }

    function render(query) {
      if (!resultsEl) return;
      var q = (query || "").trim().toLowerCase();
      var list = q
        ? data.filter(function (item) {
            return (item.title || "").toLowerCase().indexOf(q) !== -1 ||
                   (item.excerpt || "").toLowerCase().indexOf(q) !== -1;
          })
        : data.slice(0, 8);

      if (!list.length) {
        resultsEl.innerHTML = '<div class="search-empty">NO MATCHING SIGNAL · 未检出匹配节点</div>';
        return;
      }

      resultsEl.innerHTML = list.map(function (item) {
        var safeTitle = String(item.title || "").replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
        var safeDate = String(item.date || "").replace(/[&<>]/g, "");
        var safeUrl = String(item.url || "#");
        return '<a class="search-item" href="' + safeUrl + '"><span class="title">' + safeTitle + '</span><span class="date">' + safeDate + '</span></a>';
      }).join("");
    }

    function open() {
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
      render(input ? input.value : "");
      if (input) setTimeout(function () { input.focus(); }, 30);
    }

    function close() {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
    }

    openers.forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        open();
      });
    });

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });

    if (input) {
      input.addEventListener("input", function () {
        render(input.value);
      });
    }

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (overlay.classList.contains("is-open")) close();
        else open();
      }
    });
  }

  function initBusGauge() {
    var fill = document.getElementById("bus-gauge-fill");
    var head = document.getElementById("bus-gauge-head");
    var num = document.getElementById("bus-gauge-num");
    var article = document.getElementById("post-article");
    if (!fill || !head || !num || !article) return;

    function update() {
      var rect = article.getBoundingClientRect();
      var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.65);
      var scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.22));
      var pct = Math.min(100, Math.max(0, (scrolled / total) * 100));
      var lineNo = Math.max(1, Math.round(pct * 2.4));
      fill.style.height = pct.toFixed(1) + "%";
      head.style.top = pct.toFixed(1) + "%";
      num.textContent = "L" + String(lineNo).padStart(3, "0");
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initSchematicOverlay();
    initSearch();
    initBusGauge();
  });
})();
