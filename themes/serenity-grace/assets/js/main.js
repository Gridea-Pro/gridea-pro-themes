(function () {
  const root = document.documentElement;
  const THEME_KEY = root.dataset.themeKey || "chloe-theme-mode";
  const modes = (root.dataset.themeModes || "light,dark").split(",");

  function applyTheme(mode) {
    if (mode === "dark") {
      root.setAttribute("data-theme", "dark");
      root.setAttribute("data-color-scheme", "dark");
      root.classList.add("dark");
    } else if (mode === "dim") {
      root.setAttribute("data-theme", "dim");
      root.setAttribute("data-color-scheme", "dark");
      root.classList.add("dark");
    } else {
      root.setAttribute("data-theme", "light");
      root.setAttribute("data-color-scheme", "light");
      root.classList.remove("dark");
    }
    try { localStorage.setItem(THEME_KEY, mode); } catch (_) {}
  }

  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved && modes.includes(saved)) applyTheme(saved);
  } catch (_) {}

  document.addEventListener("click", (e) => {
    const themeBtn = e.target.closest("[data-theme-toggle]");
    if (themeBtn) {
      const cur = root.getAttribute("data-theme") || modes[0];
      const next = modes[(modes.indexOf(cur) + 1) % modes.length];
      applyTheme(next);
      themeBtn.setAttribute("aria-pressed", next !== "light" ? "true" : "false");
    }

    const searchBtn = e.target.closest("[data-search-open]");
    if (searchBtn) {
      const dlg = document.getElementById("site-search-dialog");
      if (dlg && typeof dlg.showModal === "function") {
        dlg.showModal();
        const inp = dlg.querySelector("input");
        if (inp) inp.focus();
      }
    }

    const closeBtn = e.target.closest("[data-search-close]");
    if (closeBtn) {
      const dlg = document.getElementById("site-search-dialog");
      if (dlg && dlg.open) dlg.close();
    }

    const menuBtn = e.target.closest("[data-menu-toggle]");
    if (menuBtn) {
      const nav = document.getElementById("mobile-drawer");
      if (nav) {
        const open = nav.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      }
    }
  });

  // 静默快捷键监听：不在页面显示 ⌘K / Ctrl+K 徽章
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const dlg = document.getElementById("site-search-dialog");
      if (dlg && typeof dlg.showModal === "function") {
        if (dlg.open) dlg.close();
        else {
          dlg.showModal();
          const inp = dlg.querySelector("input");
          if (inp) inp.focus();
        }
      }
    }
  });

  // 点击遮罩关闭 native dialog
  const dlg = document.getElementById("site-search-dialog");
  if (dlg) {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  }

  // 搜索过滤
  const searchInput = document.getElementById("site-search-input");
  const searchResults = document.getElementById("site-search-results");
  if (searchInput && searchResults) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      const items = searchResults.querySelectorAll("[data-search-item]");
      items.forEach((el) => {
        const text = (el.dataset.searchText || el.textContent || "").toLowerCase();
        el.hidden = q.length > 0 && !text.includes(q);
      });
    });
  }
})();
