(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "ap-theme";

  function preferredTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") return saved;
    } catch (e) {}
    return root.getAttribute("data-default-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(next) {
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {}
  }

  applyTheme(preferredTheme());

  document.addEventListener("DOMContentLoaded", function () {
    /* ---------- Theme toggle ---------- */
    var toggleBtn = document.querySelector("[data-ap-theme-toggle]");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        var cur = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
        applyTheme(cur === "dark" ? "light" : "dark");
      });
    }

    /* ---------- Formula Blueprint Overlay ---------- */
    var blueprint = document.getElementById("ap-blueprint");
    var bpSearch = document.getElementById("ap-bp-search");
    var bpPosts = document.querySelectorAll("[data-ap-bp-post]");
    var openers = document.querySelectorAll("[data-ap-open-blueprint]");
    var closers = document.querySelectorAll("[data-ap-close-blueprint]");

    function setBlueprint(open, focusSearch) {
      if (!blueprint) return;
      blueprint.classList.toggle("is-open", open);
      blueprint.setAttribute("aria-hidden", open ? "false" : "true");
      if (open && focusSearch && bpSearch) {
        setTimeout(function () { bpSearch.focus(); }, 60);
      }
    }

    openers.forEach(function (el) {
      el.addEventListener("click", function () {
        var wantsSearch = el.hasAttribute("data-ap-focus-search");
        setBlueprint(true, wantsSearch);
      });
    });

    closers.forEach(function (el) {
      el.addEventListener("click", function () {
        setBlueprint(false, false);
      });
    });

    if (blueprint) {
      blueprint.addEventListener("click", function (ev) {
        if (ev.target === blueprint) setBlueprint(false, false);
      });
    }

    if (bpSearch && bpPosts.length) {
      bpSearch.addEventListener("input", function () {
        var q = bpSearch.value.trim().toLowerCase();
        bpPosts.forEach(function (li) {
          var hay = (li.getAttribute("data-ap-bp-post") || "").toLowerCase();
          li.style.display = !q || hay.indexOf(q) !== -1 ? "" : "none";
        });
      });
    }

    document.addEventListener("keydown", function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      var typing = tag === "input" || tag === "textarea" || tag === "select" || (ev.target && ev.target.isContentEditable);

      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        var isOpen = blueprint && blueprint.classList.contains("is-open");
        setBlueprint(!isOpen, true);
        return;
      }

      if (ev.key === "Escape") {
        setBlueprint(false, false);
        return;
      }

      if (!typing && (ev.key === "m" || ev.key === "M")) {
        ev.preventDefault();
        var curOpen = blueprint && blueprint.classList.contains("is-open");
        setBlueprint(!curOpen, false);
        return;
      }

      if (!typing && ev.code === "Space" && document.body.classList.contains("ap-stage-body")) {
        ev.preventDefault();
        var sOpen = blueprint && blueprint.classList.contains("is-open");
        setBlueprint(!sOpen, false);
      }
    });

    /* ---------- Vertical Evaporation / Scent-Time Scroll Ruler (post.html) ---------- */
    var ruler = document.getElementById("ap-evap-ruler");
    var article = document.getElementById("ap-article-prose");
    if (ruler && article) {
      var fill = ruler.querySelector(".ap-evap-fill");
      var dot = ruler.querySelector(".ap-evap-dot");
      var stops = ruler.querySelectorAll(".ap-evap-stop");
      var ticking = false;

      function updateRuler() {
        var rect = article.getBoundingClientRect();
        var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.55);
        var passed = Math.max(0, Math.min(total, -rect.top + window.innerHeight * 0.25));
        var ratio = passed / total;
        var trackH = Math.max(1, ruler.clientHeight - 12);

        if (fill) fill.style.height = (ratio * 96).toFixed(1) + "%";
        if (dot) dot.style.top = (6 + ratio * trackH - 4).toFixed(1) + "px";

        stops.forEach(function (st, idx) {
          var active = false;
          if (idx === 0 && ratio < 0.34) active = true;
          else if (idx === 1 && ratio >= 0.34 && ratio < 0.72) active = true;
          else if (idx === 2 && ratio >= 0.72) active = true;
          st.classList.toggle("is-active", active);
        });
        ticking = false;
      }

      window.addEventListener("scroll", function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateRuler);
        }
      }, { passive: true });
      updateRuler();
    }
  });
})();
