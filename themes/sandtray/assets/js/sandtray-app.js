(function () {
  "use strict";

  var html = document.documentElement;
  var storageKey = "sandtray-theme";

  function getPreferredTheme() {
    try {
      var saved = localStorage.getItem(storageKey);
      if (saved === "light" || saved === "dark") return saved;
    } catch (e) {}
    var def = html.getAttribute("data-default-theme");
    if (def === "dark") return "dark";
    return "light";
  }

  function applyTheme(mode) {
    html.setAttribute("data-theme", mode);
    try {
      localStorage.setItem(storageKey, mode);
    } catch (e) {}
    var btns = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      var isDark = mode === "dark";
      btns[i].setAttribute("aria-label", isDark ? "切换为午后日光" : "切换为晚间台灯");
      btns[i].setAttribute("title", isDark ? "切换为午后日光" : "切换为晚间台灯");
      var sun = btns[i].querySelector(".icon-sun");
      var moon = btns[i].querySelector(".icon-moon");
      if (sun && moon) {
        sun.style.display = isDark ? "block" : "none";
        moon.style.display = isDark ? "none" : "block";
      }
    }
    window.dispatchEvent(new CustomEvent("sandtray:themechange", { detail: { theme: mode } }));
  }

  applyTheme(getPreferredTheme());

  document.addEventListener("click", function (ev) {
    var toggle = ev.target.closest("[data-theme-toggle]");
    if (toggle) {
      var cur = html.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    }
  });

  // Blueprint drawer (Pebble dot, M, Space, or search icon)
  var backdrop = document.getElementById("blueprint-backdrop");
  var searchInput = document.getElementById("blueprint-search-input");

  function openBlueprint(focusSearch) {
    if (!backdrop) return;
    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    if (focusSearch && searchInput) {
      setTimeout(function () { searchInput.focus(); }, 60);
    }
  }

  function closeBlueprint() {
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
  }

  function toggleBlueprint() {
    if (!backdrop) return;
    if (backdrop.classList.contains("is-open")) closeBlueprint();
    else openBlueprint(false);
  }

  document.addEventListener("click", function (ev) {
    if (ev.target.closest("[data-blueprint-open]")) {
      ev.preventDefault();
      var shouldFocus = ev.target.closest("[data-blueprint-focus]") !== null;
      openBlueprint(shouldFocus);
      return;
    }
    if (ev.target.closest("[data-blueprint-close]")) {
      closeBlueprint();
      return;
    }
    if (backdrop && ev.target === backdrop) {
      closeBlueprint();
    }
  });

  document.addEventListener("keydown", function (ev) {
    var tag = (ev.target && ev.target.tagName || "").toLowerCase();
    var inInput = tag === "input" || tag === "textarea" || tag === "select";

    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
      ev.preventDefault();
      openBlueprint(true);
      return;
    }
    if (ev.key === "Escape" && backdrop && backdrop.classList.contains("is-open")) {
      closeBlueprint();
      return;
    }
    if (!inInput && (ev.key.toLowerCase() === "m" || (ev.key === " " && document.body.classList.contains("is-tray")))) {
      ev.preventDefault();
      toggleBlueprint();
    }
  });

  // Live filter inside blueprint
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var q = searchInput.value.trim().toLowerCase();
      var items = document.querySelectorAll("[data-search-item]");
      for (var i = 0; i < items.length; i++) {
        var text = (items[i].getAttribute("data-search-text") || items[i].textContent || "").toLowerCase();
        items[i].style.display = (!q || text.indexOf(q) !== -1) ? "" : "none";
      }
    });
  }

  // Vertical breath / tide reading ruler on post.html
  var rulerFill = document.querySelector(".breath-ruler-fill");
  var rulerPebble = document.querySelector(".breath-ruler-pebble");
  var rulerPct = document.querySelector(".breath-ruler-pct");
  if (rulerFill && rulerPebble) {
    function updateRuler() {
      var doc = document.documentElement;
      var scrollTop = window.pageYOffset || doc.scrollTop || 0;
      var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      var pct = Math.max(0, Math.min(100, Math.round((scrollTop / maxScroll) * 100)));
      rulerFill.style.height = pct + "%";
      rulerPebble.style.top = pct + "%";
      if (rulerPct) rulerPct.textContent = pct + "%";
    }
    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler, { passive: true });
    updateRuler();
  }
})();
