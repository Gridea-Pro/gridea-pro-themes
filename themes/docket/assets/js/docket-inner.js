/* ==========================================================================
   Docket Inner Pages — Lamp Mode Toggle, Folio Numbering Scroll Ruler, Blueprint
   ========================================================================== */
(function () {
  "use strict";

  const root = document.documentElement;
  const STORAGE_KEY = "docket-lamp-mode";

  // Restore saved lamp mode (default set by data-lamp on <html>)
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "lamp" || saved === "daylight") {
      root.setAttribute("data-lamp", saved);
    }
  } catch (e) {}

  function updateLampIcon() {
    const btn = document.getElementById("docket-lamp-toggle");
    if (!btn) return;
    const isDay = root.getAttribute("data-lamp") === "daylight";
    btn.setAttribute("aria-label", isDay ? "切换至绿绒灯下模式" : "切换至卷宗晨光模式");
    btn.setAttribute("title", isDay ? "切换至绿绒灯下模式" : "切换至卷宗晨光模式");
    const sun = btn.querySelector(".icon-sun");
    const moon = btn.querySelector(".icon-moon");
    if (sun && moon) {
      sun.style.display = isDay ? "none" : "block";
      moon.style.display = isDay ? "block" : "none";
    }
  }

  const lampBtn = document.getElementById("docket-lamp-toggle");
  if (lampBtn) {
    updateLampIcon();
    lampBtn.addEventListener("click", function () {
      const next = root.getAttribute("data-lamp") === "daylight" ? "lamp" : "daylight";
      root.setAttribute("data-lamp", next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
      updateLampIcon();
    });
  }

  // Blueprint drawer (search / index)
  const blueprint = document.getElementById("docket-blueprint");
  const openBtn = document.getElementById("docket-menu-toggle");
  const searchBtn = document.getElementById("docket-search-toggle");
  const closeBtn = document.getElementById("docket-bp-close");
  const searchInput = document.getElementById("docket-bp-search");

  function setDrawer(open, focusSearch) {
    if (!blueprint) return;
    blueprint.classList.toggle("is-open", open);
    blueprint.setAttribute("aria-hidden", open ? "false" : "true");
    if (open && focusSearch && searchInput) {
      setTimeout(() => searchInput.focus(), 60);
    }
  }

  if (openBtn) openBtn.addEventListener("click", () => setDrawer(true, false));
  if (searchBtn) searchBtn.addEventListener("click", () => setDrawer(true, true));
  if (closeBtn) closeBtn.addEventListener("click", () => setDrawer(false));
  if (blueprint) {
    blueprint.addEventListener("click", (e) => {
      if (e.target === blueprint) setDrawer(false);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      setDrawer(false);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setDrawer(true, true);
    }
  });

  // Search filter in blueprint
  const resultsEl = document.getElementById("docket-bp-results");
  const posts = (window.DOCKET_DATA && Array.isArray(window.DOCKET_DATA.posts))
    ? window.DOCKET_DATA.posts
    : [];
  if (searchInput && resultsEl) {
    searchInput.addEventListener("input", function () {
      const q = this.value.trim().toLowerCase();
      resultsEl.innerHTML = "";
      if (!q) {
        resultsEl.classList.remove("has-results");
        return;
      }
      const matched = posts.filter((p) =>
        `${p.title || ""} ${p.category || ""} ${p.date || ""}`.toLowerCase().includes(q)
      );
      if (!matched.length) {
        resultsEl.innerHTML = '<li style="padding:8px 10px;color:#bfb59e;font-size:13px;">未检索到匹配案卷</li>';
      } else {
        matched.slice(0, 6).forEach((p) => {
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = p.link || `/post/${p.slug}/`;
          a.innerHTML = `<span>${p.title}</span><span class="bp-date">${p.date || ""}</span>`;
          li.appendChild(a);
          resultsEl.appendChild(li);
        });
      }
      resultsEl.classList.add("has-results");
    });
  }

  // Vertical paragraph / folio numbering scroll ruler (post.html)
  const prose = document.getElementById("brief-prose");
  const ruler = document.getElementById("folio-ruler");
  if (prose && ruler) {
    const paras = Array.from(prose.querySelectorAll("p")).filter(
      (p) => p.textContent.trim().length > 0
    );
    const ticks = [];
    paras.forEach((p, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      p.setAttribute("data-folio", num);
      if (!p.id) p.id = "folio-" + num;

      if (idx < 18) {
        const a = document.createElement("a");
        a.href = "#" + p.id;
        a.className = "folio-ruler__tick" + (idx === 0 ? " is-active" : "");
        a.textContent = "¶" + num;
        a.setAttribute("aria-label", `跳至第 ${num} 段`);
        ruler.appendChild(a);
        ticks.push({ el: p, tick: a });
      }
    });

    if (ticks.length > 0) {
      function updateActive() {
        let activeIdx = 0;
        const probeY = window.innerHeight * 0.3;
        for (let i = 0; i < ticks.length; i++) {
          const rect = ticks[i].el.getBoundingClientRect();
          if (rect.top <= probeY) activeIdx = i;
        }
        ticks.forEach((t, i) => t.tick.classList.toggle("is-active", i === activeIdx));
      }
      window.addEventListener("scroll", updateActive, { passive: true });
      updateActive();
    } else {
      ruler.style.display = "none";
    }
  }
})();
