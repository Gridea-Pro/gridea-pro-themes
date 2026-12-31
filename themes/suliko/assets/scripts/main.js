(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  if (saved) root.setAttribute("data-theme", saved);
  const tgl = document.querySelector("[data-theme-toggle]");
  if (tgl) tgl.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });
  const mbtn = document.querySelector("[data-menu-toggle]");
  const drw = document.querySelector("[data-drawer]");
  if (mbtn && drw) mbtn.addEventListener("click", () => {
    if (drw.hasAttribute("hidden")) drw.removeAttribute("hidden");
    else drw.setAttribute("hidden", "");
  });
  const dlg = document.getElementById("site-search-dialog");
  const obtn = document.querySelector("[data-search-open]");
  const inp = document.getElementById("site-search-input");
  const res = document.getElementById("site-search-results");
  if (dlg && obtn) {
    obtn.addEventListener("click", () => { if (dlg.showModal) dlg.showModal(); if (inp) inp.focus(); });
    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dlg.showModal) dlg.showModal();
        if (inp) inp.focus();
      }
    });
  }
  if (inp && res) {
    let idx = null;
    inp.addEventListener("input", async () => {
      const q = inp.value.trim().toLowerCase();
      if (!q) { res.innerHTML = ""; return; }
      if (!idx) {
        try { const r = await fetch("/data/search.json"); idx = await r.json(); } catch (_) { idx = []; }
      }
      const hits = idx.filter(x => (x.title + " " + (x.abstract || "")).toLowerCase().includes(q)).slice(0, 6);
      res.innerHTML = hits.length
        ? hits.map(h => `<div><a href="${h.link}">${h.title}</a></div>`).join("")
        : "<div>未找到匹配内容</div>";
    });
  }
})();
