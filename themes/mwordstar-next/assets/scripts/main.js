(() => {
  const root = document.documentElement;
  const saved = localStorage.getItem("mwordstar-next-theme");
  if (saved) root.setAttribute("data-theme", saved);
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-theme-toggle]")) {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("mwordstar-next-theme", next);
    }
    if (e.target.closest("[data-menu-toggle]")) {
      const d = document.querySelector("[data-menu-drawer]");
      if (d) d.hidden = !d.hidden;
    }
    if (e.target.closest("[data-search-open]")) {
      const dlg = document.getElementById("search-dialog");
      if (dlg && typeof dlg.showModal === "function") dlg.showModal();
    }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const dlg = document.getElementById("search-dialog");
      if (dlg && !dlg.open && typeof dlg.showModal === "function") dlg.showModal();
    }
  });
})();
