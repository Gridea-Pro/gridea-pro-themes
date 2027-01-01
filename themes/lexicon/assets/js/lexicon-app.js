(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "lexicon-theme";

  function applyTheme(mode) {
    if (mode === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    var btns = document.querySelectorAll("[data-lexicon-theme-toggle]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
    }
  }

  // Initial theme restore
  var saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
  if (saved === "dark" || saved === "light") {
    applyTheme(saved);
  }

  function toggleTheme() {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
  }

  document.addEventListener("click", function (e) {
    var themeBtn = e.target.closest("[data-lexicon-theme-toggle]");
    if (themeBtn) {
      e.preventDefault();
      toggleTheme();
      return;
    }

    var bpBtn = e.target.closest("[data-lexicon-blueprint-toggle]");
    if (bpBtn) {
      e.preventDefault();
      toggleBlueprint();
      return;
    }

    var bpClose = e.target.closest("[data-lexicon-blueprint-close]");
    if (bpClose) {
      e.preventDefault();
      setBlueprint(false);
      return;
    }

    var searchBtn = e.target.closest("[data-lexicon-search-toggle]");
    if (searchBtn) {
      e.preventDefault();
      setSearch(true);
      return;
    }

    var searchClose = e.target.closest("[data-lexicon-search-close]");
    if (searchClose) {
      e.preventDefault();
      setSearch(false);
      return;
    }

    var menuBtn = e.target.closest("[data-lexicon-menu-toggle]");
    if (menuBtn) {
      e.preventDefault();
      var nav = document.getElementById("lexicon-mobile-drawer");
      if (nav) {
        var open = nav.classList.toggle("is-open");
        nav.setAttribute("aria-hidden", open ? "false" : "true");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      }
      return;
    }

    var bpOverlay = document.getElementById("lexicon-blueprint");
    if (bpOverlay && e.target === bpOverlay) {
      setBlueprint(false);
    }
    var searchOverlay = document.getElementById("lexicon-search-modal");
    if (searchOverlay && e.target === searchOverlay) {
      setSearch(false);
    }
  });

  function setBlueprint(open) {
    var el = document.getElementById("lexicon-blueprint");
    if (!el) return;
    el.classList.toggle("is-open", open);
    el.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("lex-lock", open);
    if (open) {
      var firstLink = el.querySelector("a, button");
      if (firstLink) firstLink.focus();
    }
  }

  function toggleBlueprint() {
    var el = document.getElementById("lexicon-blueprint");
    if (!el) return;
    setBlueprint(!el.classList.contains("is-open"));
  }

  function setSearch(open) {
    var el = document.getElementById("lexicon-search-modal");
    if (!el) return;
    el.classList.toggle("is-open", open);
    el.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("lex-lock", open);
    if (open) {
      var input = el.querySelector("input");
      if (input) {
        input.value = "";
        renderSearchResults("");
        input.focus();
      }
    }
  }

  function renderSearchResults(query) {
    var list = document.getElementById("lexicon-search-results");
    if (!list) return;
    var items = Array.isArray(window.__LEXICON_SEARCH__) ? window.__LEXICON_SEARCH__ : [];
    var q = (query || "").trim().toLowerCase();
    var matched = q
      ? items.filter(function (it) {
          return (
            (it.title || "").toLowerCase().indexOf(q) !== -1 ||
            (it.excerpt || "").toLowerCase().indexOf(q) !== -1 ||
            (it.category || "").toLowerCase().indexOf(q) !== -1
          );
        })
      : items.slice(0, 8);

    list.innerHTML = "";
    if (!matched.length) {
      var empty = document.createElement("li");
      empty.className = "lex-search-empty";
      empty.textContent = "未检得相符词条。";
      list.appendChild(empty);
      return;
    }
    for (var i = 0; i < matched.length; i++) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = matched[i].url || "#";
      var t = document.createElement("span");
      t.className = "lex-sr-title";
      t.textContent = matched[i].title || "无题词条";
      var m = document.createElement("span");
      m.className = "lex-sr-meta";
      m.textContent = matched[i].date || matched[i].category || "";
      a.appendChild(t);
      a.appendChild(m);
      li.appendChild(a);
      list.appendChild(li);
    }
  }

  var searchInput = document.getElementById("lexicon-search-input");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderSearchResults(searchInput.value);
    });
  }

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    var isTyping = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setSearch(true);
      return;
    }

    if (e.key === "Escape") {
      setBlueprint(false);
      setSearch(false);
      var nav = document.getElementById("lexicon-mobile-drawer");
      if (nav) {
        nav.classList.remove("is-open");
        nav.setAttribute("aria-hidden", "true");
      }
      return;
    }

    if (!isTyping && (e.key.toLowerCase() === "m" || e.code === "Space")) {
      var bp = document.getElementById("lexicon-blueprint");
      if (bp) {
        e.preventDefault();
        toggleBlueprint();
      }
    }
  });

  // Post page vertical alphabetical/page-entry scroll ruler
  var ruler = document.getElementById("lexicon-entry-ruler");
  var article = document.getElementById("lexicon-article-body");
  if (ruler && article) {
    var marker = document.getElementById("lexicon-ruler-marker");
    var pctLabel = document.getElementById("lexicon-ruler-pct");
    function updateRuler() {
      var rect = article.getBoundingClientRect();
      var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.55);
      var scrolled = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.22));
      var ratio = scrolled / total;
      if (marker) marker.style.top = (ratio * 100).toFixed(1) + "%";
      if (pctLabel) pctLabel.textContent = Math.round(ratio * 100) + "%";
    }
    window.addEventListener("scroll", updateRuler, { passive: true });
    window.addEventListener("resize", updateRuler);
    updateRuler();
  }
})();
