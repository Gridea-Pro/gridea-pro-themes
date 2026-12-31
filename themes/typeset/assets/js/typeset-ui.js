/* ============================================================================
 * Typeset (《活字盘》) — Global UI Chrome, Theme Toggle, Search & Pica Gauge
 * ============================================================================ */
(function () {
  'use strict';

  // ---- Theme Toggle (Daylight Proofing Table / Midnight Typesetting Room) ----
  const root = document.documentElement;
  const saved = localStorage.getItem('typeset-theme');
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('typeset-theme', next); } catch (e) { /* ignore */ }
    });
  });

  // ---- Blueprint Overlay Dialog ----
  const bpDialog = document.getElementById('typeset-blueprint');
  document.querySelectorAll('[data-blueprint-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!bpDialog) return;
      if (bpDialog.open) bpDialog.close();
      else bpDialog.showModal();
    });
  });
  if (bpDialog) {
    bpDialog.addEventListener('click', (e) => {
      if (e.target === bpDialog) bpDialog.close();
    });
  }

  // ---- Search Modal Dialog (Cmd/Ctrl+K listener without visible badge) ----
  const searchDialog = document.getElementById('typeset-search');
  const searchInput = document.getElementById('typeset-search-input');
  const searchList = document.getElementById('typeset-search-results');
  const searchIndexEl = document.getElementById('typeset-search-index');
  let searchItems = [];
  if (searchIndexEl) {
    try {
      searchItems = JSON.parse(searchIndexEl.textContent || '[]');
    } catch (e) { searchItems = []; }
  }

  function renderSearch(q) {
    if (!searchList) return;
    const kw = (q || '').trim().toLowerCase();
    const matched = kw
      ? searchItems.filter((item) =>
          (item.title || '').toLowerCase().includes(kw) ||
          (item.excerpt || '').toLowerCase().includes(kw) ||
          (item.category || '').toLowerCase().includes(kw)
        )
      : searchItems.slice(0, 8);
    if (!matched.length) {
      searchList.innerHTML = '<li class="search-empty">字盘中未检得此条校样。</li>';
      return;
    }
    searchList.innerHTML = matched
      .slice(0, 12)
      .map((item) => {
        const t = String(item.title || '').replace(/</g, '&lt;');
        const d = String(item.date || '').replace(/</g, '&lt;');
        const u = String(item.url || '#').replace(/"/g, '&quot;');
        return `<li><a href="${u}"><span>${t}</span><time>${d}</time></a></li>`;
      })
      .join('');
  }

  document.querySelectorAll('[data-search-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!searchDialog) return;
      if (!searchDialog.open) {
        searchDialog.showModal();
        renderSearch(searchInput ? searchInput.value : '');
        if (searchInput) setTimeout(() => searchInput.focus(), 20);
      } else {
        searchDialog.close();
      }
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => renderSearch(e.target.value));
  }
  if (searchDialog) {
    searchDialog.addEventListener('click', (e) => {
      if (e.target === searchDialog) searchDialog.close();
    });
  }

  // Keep Cmd/Ctrl+K shortcut listener active (zero visible badge in UI)
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (!searchDialog) return;
      e.preventDefault();
      if (!searchDialog.open) {
        searchDialog.showModal();
        renderSearch(searchInput ? searchInput.value : '');
        if (searchInput) setTimeout(() => searchInput.focus(), 20);
      } else {
        searchDialog.close();
      }
    }
  });

  // ---- Dialog Close Buttons ----
  document.querySelectorAll('[data-dialog-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg && dlg.open) dlg.close();
    });
  });

  // ---- Vertical Pica-Gauge Scroll Progress Rule (post.html) ----
  const picaFill = document.querySelector('[data-pica-fill]');
  if (picaFill) {
    const updateGauge = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.max(0, Math.min(100, (window.scrollY / docH) * 100)) : 0;
      picaFill.style.height = pct.toFixed(1) + '%';
    };
    window.addEventListener('scroll', updateGauge, { passive: true });
    updateGauge();
  }
})();
