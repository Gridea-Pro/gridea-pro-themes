/* ============================================================================
   palette-inner.js — Theme toggle, Blueprint index overlay (M / Space),
   Search filter, & Post vertical pigment-layer scroll ruler.
   Zero external CDN.
   ============================================================================ */
(function () {
  "use strict";

  var html = document.documentElement;
  var STORAGE_KEY = "palette-studio-theme";

  function applyTheme(mode) {
    html.setAttribute("data-theme", mode === "dark" ? "dark" : "light");
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {}
  }

  // Hydrate persisted mode
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      html.setAttribute("data-theme", saved);
    }
  } catch (e) {}

  document.querySelectorAll("[data-toggle-theme]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cur = html.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  });

  // Blueprint overlay
  var overlay = document.getElementById("palette-blueprint");
  var searchInput = document.getElementById("blueprint-search-input");

  function openBlueprint() {
    if (!overlay) return;
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    if (searchInput) {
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
    else openBlueprint();
  }

  document.querySelectorAll("[data-open-blueprint]").forEach(function (btn) {
    btn.addEventListener("click", function () { toggleBlueprint(); });
  });
  document.querySelectorAll("[data-close-blueprint]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeBlueprint(); });
  });
  if (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeBlueprint();
    });
  }

  // Blueprint live filter
  if (searchInput && overlay) {
    var cards = Array.prototype.slice.call(overlay.querySelectorAll("[data-blueprint-item]"));
    searchInput.addEventListener("input", function () {
      var q = (searchInput.value || "").trim().toLowerCase();
      cards.forEach(function (card) {
        var text = (card.textContent || "").toLowerCase();
        card.style.display = (!q || text.indexOf(q) !== -1) ? "" : "none";
      });
    });
  }

  // Keyboard shortcuts: M / Space toggle blueprint, Escape closes, shortcut opens search
  window.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var isInput = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);

    if (e.key === "Escape" && overlay && overlay.classList.contains("is-open")) {
      closeBlueprint();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openBlueprint();
      return;
    }
    if (isInput) return;
    if (e.key.toLowerCase() === "m" || e.code === "Space") {
      e.preventDefault();
      toggleBlueprint();
    }
  });

  // Post vertical pigment-layer / brushstroke scroll ruler
  var rulerFill = document.getElementById("brush-ruler-fill");
  var rulerPct = document.getElementById("brush-ruler-pct");
  var rulerStage = document.getElementById("brush-ruler-label");
  var mobileFill = document.getElementById("mobile-brush-fill");
  var STAGES = ["底料", "起稿", "罩染", "厚涂", "提亮", "上光"];

  function updateRuler() {
    var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
    var docH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    var pct = Math.max(0, Math.min(100, Math.round((scrollTop / docH) * 100)));
    if (rulerFill) rulerFill.style.height = pct + "%";
    if (rulerPct) rulerPct.textContent = pct + "%";
    if (mobileFill) mobileFill.style.width = pct + "%";
    if (rulerStage) {
      var idx = Math.min(STAGES.length - 1, Math.floor((pct / 100) * STAGES.length));
      rulerStage.textContent = STAGES[idx];
    }
  }

  if (rulerFill || mobileFill) {
    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler, { passive: true });
    updateRuler();
  }
})();
