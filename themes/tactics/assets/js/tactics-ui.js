/* =========================================================================
   Tactics · 《棋盘与战术板》 — Shared UI Controls
   Theme toggle, Blueprint Overlay (M / Space / Brass Dot), Search (Cmd/Ctrl+K),
   Post vertical move-number 1–N scroll ruler.
   ========================================================================= */
(function () {
  "use strict";

  // Theme Toggle
  var root = document.documentElement;
  function getTheme() {
    return root.getAttribute("data-theme") || "light";
  }
  function setTheme(next) {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("tactics-theme", next); } catch (e) {}
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTheme(getTheme() === "dark" ? "light" : "dark");
    });
  });

  // Blueprint Overlay (index & inner pages)
  var bp = document.getElementById("blueprint-overlay");
  var bpToggle = document.getElementById("brass-clock-dot");
  function setBlueprint(open) {
    if (!bp) return;
    bp.classList.toggle("is-open", open);
    bp.setAttribute("aria-hidden", open ? "false" : "true");
    if (bpToggle) {
      bpToggle.classList.toggle("is-open", open);
      bpToggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
  }
  if (bpToggle) {
    bpToggle.addEventListener("click", function () {
      setBlueprint(!(bp && bp.classList.contains("is-open")));
    });
  }
  document.querySelectorAll("[data-blueprint-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { setBlueprint(true); });
  });
  document.querySelectorAll("[data-blueprint-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { setBlueprint(false); });
  });
  if (bp) {
    bp.addEventListener("click", function (e) {
      if (e.target === bp) setBlueprint(false);
    });
  }

  // Search Modal
  var searchOverlay = document.getElementById("search-overlay");
  var searchInput = document.getElementById("search-input");
  var searchResults = document.getElementById("search-results");
  var searchIndex = [];
  var idxEl = document.getElementById("tactics-search-data");
  if (idxEl) {
    try { searchIndex = JSON.parse(idxEl.textContent || "[]") || []; } catch (e) { searchIndex = []; }
  }

  function renderSearch(q) {
    if (!searchResults) return;
    var term = (q || "").trim().toLowerCase();
    var matches = searchIndex.filter(function (item) {
      if (!term) return true;
      return (item.title || "").toLowerCase().indexOf(term) !== -1 ||
             (item.excerpt || "").toLowerCase().indexOf(term) !== -1;
    }).slice(0, 12);

    searchResults.innerHTML = "";
    if (!matches.length) {
      var empty = document.createElement("li");
      empty.style.padding = "18px";
      empty.style.textAlign = "center";
      empty.style.color = "var(--muted)";
      empty.textContent = "未检索到匹配棋谱";
      searchResults.appendChild(empty);
      return;
    }
    matches.forEach(function (item) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = item.link || (document.documentElement.dataset.postList || "/post/");
      var title = document.createElement("span");
      title.textContent = item.title || "未命名";
      var dt = document.createElement("span");
      dt.className = "sr-date";
      dt.textContent = item.date || "";
      a.appendChild(title);
      a.appendChild(dt);
      li.appendChild(a);
      searchResults.appendChild(li);
    });
  }

  function setSearch(open) {
    if (!searchOverlay) return;
    searchOverlay.classList.toggle("is-open", open);
    searchOverlay.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) {
      renderSearch(searchInput ? searchInput.value : "");
      if (searchInput) setTimeout(function () { searchInput.focus(); }, 40);
    }
  }

  document.querySelectorAll("[data-search-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { setSearch(true); });
  });
  if (searchOverlay) {
    searchOverlay.addEventListener("click", function (e) {
      if (e.target === searchOverlay) setSearch(false);
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderSearch(searchInput.value);
    });
  }

  // Global keyboard shortcuts (no visible <kbd> / ⌘K badges in UI)
  document.addEventListener("keydown", function (e) {
    var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
    var typing = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      if (searchOverlay) {
        e.preventDefault();
        setSearch(!searchOverlay.classList.contains("is-open"));
      }
      return;
    }

    if (e.key === "Escape") {
      setBlueprint(false);
      setSearch(false);
      return;
    }

    if (!typing && bp) {
      if (e.key.toLowerCase() === "m" || (e.code === "Space" && document.body.classList.contains("is-board-home"))) {
        e.preventDefault();
        setBlueprint(!bp.classList.contains("is-open"));
      }
    }
  });

  // Post page vertical move-number 1–N scroll ruler
  var rulerTrack = document.getElementById("move-ruler-track");
  var prose = document.getElementById("post-prose");
  if (rulerTrack && prose) {
    var blocks = prose.querySelectorAll("h2, h3, p");
    var maxTicks = Math.min(blocks.length, 32);
    var ticks = [];
    if (maxTicks > 0) {
      for (var i = 0; i < maxTicks; i++) {
        (function (idx, el) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "move-ruler__tick";
          btn.textContent = String(idx + 1) + ".";
          btn.setAttribute("aria-label", "跳转至第 " + (idx + 1) + " 回合段落");
          btn.addEventListener("click", function () {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          });
          rulerTrack.appendChild(btn);
          ticks.push({ btn: btn, el: el });
        })(i, blocks[i]);
      }

      function syncRuler() {
        var active = 0;
        var anchor = window.innerHeight * 0.3;
        for (var j = 0; j < ticks.length; j++) {
          var rect = ticks[j].el.getBoundingClientRect();
          if (rect.top <= anchor) active = j;
        }
        ticks.forEach(function (t, idx) {
          t.btn.classList.toggle("is-current", idx === active);
        });
      }
      window.addEventListener("scroll", syncRuler, { passive: true });
      syncRuler();
    }
  }
})();
