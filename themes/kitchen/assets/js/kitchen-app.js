(function () {
  "use strict";

  var html = document.documentElement;
  var body = document.body;

  // Theme preference (inner pages + comment widgets)
  var savedTheme = null;
  try {
    savedTheme = localStorage.getItem("kitchen-theme");
  } catch (e) {}
  if (savedTheme === "dark") {
    html.setAttribute("data-theme", "dark");
  } else if (savedTheme === "light") {
    html.setAttribute("data-theme", "light");
  }

  function toggleTheme() {
    var cur = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", cur);
    try {
      localStorage.setItem("kitchen-theme", cur);
    } catch (e) {}
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", toggleTheme);
  });

  // Blueprint overlay / drawer
  var bp = document.getElementById("kitchen-blueprint");
  var bpToggleBtns = document.querySelectorAll("[data-bp-toggle]");
  var bpCloseBtns = document.querySelectorAll("[data-bp-close]");
  var bpSearch = document.getElementById("bp-search-input");

  function openBp() {
    if (!bp) return;
    bp.classList.add("is-open");
    bp.setAttribute("aria-hidden", "false");
    body.classList.add("bp-open");
    if (bpSearch) {
      setTimeout(function () { bpSearch.focus(); }, 80);
    }
  }

  function closeBp() {
    if (!bp) return;
    bp.classList.remove("is-open");
    bp.setAttribute("aria-hidden", "true");
    body.classList.remove("bp-open");
  }

  function toggleBp() {
    if (!bp) return;
    if (bp.classList.contains("is-open")) closeBp();
    else openBp();
  }

  bpToggleBtns.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      toggleBp();
    });
  });
  bpCloseBtns.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      closeBp();
    });
  });

  if (bp) {
    bp.addEventListener("click", function (e) {
      if (e.target === bp) closeBp();
    });
  }

  // Live filter inside blueprint overlay
  if (bpSearch) {
    bpSearch.addEventListener("input", function () {
      var q = bpSearch.value.trim().toLowerCase();
      bp.querySelectorAll("[data-bp-item]").forEach(function (el) {
        var text = (el.getAttribute("data-bp-item") || "").toLowerCase();
        el.style.display = (!q || text.indexOf(q) !== -1) ? "" : "none";
      });
    });
  }

  // Keyboard shortcuts (M / Space / Cmd+K / Ctrl+K / Escape) — NO visible badges
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var isInput = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);

    if (e.key === "Escape") {
      closeBp();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      if (bp) {
        e.preventDefault();
        openBp();
      }
      return;
    }
    if (isInput) return;

    if (body.classList.contains("page-index") && (e.key.toLowerCase() === "m" || e.code === "Space")) {
      e.preventDefault();
      toggleBp();
    }
  });

  // Post vertical cooking-timer / step scroll ruler
  var ruler = document.getElementById("cooking-timer-ruler");
  var rulerFill = document.getElementById("timer-ruler-fill");
  var rulerKnob = document.getElementById("timer-ruler-knob");
  var rulerReadout = document.getElementById("timer-ruler-readout");
  var articleBody = document.getElementById("recipe-article-body");

  if (ruler && articleBody) {
    var totalMinutes = parseInt(ruler.getAttribute("data-prep-minutes") || "25", 10);
    if (!totalMinutes || totalMinutes < 1) totalMinutes = 25;

    function updateRuler() {
      var rect = articleBody.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      var scrollable = Math.max(1, articleBody.offsetHeight - vh * 0.55);
      var scrolled = Math.min(Math.max(0, -rect.top + vh * 0.25), scrollable);
      var ratio = scrolled / scrollable;
      var pct = Math.round(ratio * 100);
      if (rulerFill) rulerFill.style.height = pct + "%";
      if (rulerKnob) rulerKnob.style.top = pct + "%";
      if (rulerReadout) {
        var elapsed = Math.round(totalMinutes * ratio);
        rulerReadout.textContent = String(elapsed).padStart(2, "0") + "m / " + String(totalMinutes).padStart(2, "0") + "m";
      }
    }
    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler);
    updateRuler();
  }
})();
