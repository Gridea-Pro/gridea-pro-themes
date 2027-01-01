/* ==========================================================================
   ledger-ui.js — Blueprint overlay, lighting mode toggle, search, scroll ruler
   Zero external CDN · Zero visible shortcut badges
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'ledger-theme-mode';

  function applyTheme(mode) {
    const valid = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', valid);
    try { localStorage.setItem(STORAGE_KEY, valid); } catch (e) { /* ignore */ }
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', valid === 'dark' ? '切换到日光象牙浅色' : '切换到台灯青灰深色');
    });
  }

  // Initial theme sync
  const stored = (() => { try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } })();
  if (stored) {
    applyTheme(stored);
  } else {
    const def = document.documentElement.getAttribute('data-default-theme');
    if (def === 'dark' || def === 'light') applyTheme(def);
  }

  document.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-theme-toggle]');
    if (toggleBtn) {
      const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(cur === 'dark' ? 'light' : 'dark');
      return;
    }

    const bpOpen = e.target.closest('[data-blueprint-open]');
    if (bpOpen) {
      setBlueprint(true);
      return;
    }

    const bpClose = e.target.closest('[data-blueprint-close]');
    if (bpClose) {
      setBlueprint(false);
      return;
    }

    const sOpen = e.target.closest('[data-search-open]');
    if (sOpen) {
      setSearch(true);
      return;
    }

    const sClose = e.target.closest('[data-search-close]');
    if (sClose) {
      setSearch(false);
      return;
    }
  });

  const blueprint = document.getElementById('ledger-blueprint');
  function setBlueprint(open) {
    if (!blueprint) return;
    blueprint.classList.toggle('is-open', open);
    blueprint.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  if (blueprint) {
    blueprint.addEventListener('click', (e) => {
      if (e.target === blueprint) setBlueprint(false);
    });
  }

  const searchOverlay = document.getElementById('ledger-search');
  const searchInput = document.getElementById('ledger-search-input');
  const searchResults = document.getElementById('ledger-search-results');
  let searchIndex = [];
  const searchDataEl = document.getElementById('ledger-search-data');
  try {
    if (searchDataEl && searchDataEl.textContent.trim()) {
      searchIndex = JSON.parse(searchDataEl.textContent);
    }
  } catch (e) { searchIndex = []; }

  function renderSearch(q) {
    if (!searchResults) return;
    const term = String(q || '').trim().toLowerCase();
    const list = term
      ? searchIndex.filter((it) => (it.title || '').toLowerCase().includes(term) || (it.abstract || '').toLowerCase().includes(term))
      : searchIndex.slice(0, 10);
    if (!list.length) {
      searchResults.innerHTML = '<li class="search-empty">未检索到匹配的凭证记录</li>';
      return;
    }
    searchResults.innerHTML = list.map((it) => {
      const safeTitle = String(it.title || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const safeDate = String(it.date || '').slice(0, 10);
      return `<li><a href="${it.link || (document.documentElement.dataset.postList || "/post/")}"><span>${safeTitle}</span><span class="bp-folio">${safeDate}</span></a></li>`;
    }).join('');
  }

  function setSearch(open) {
    if (!searchOverlay) return;
    searchOverlay.classList.toggle('is-open', open);
    searchOverlay.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) {
      renderSearch('');
      setTimeout(() => { if (searchInput) searchInput.focus(); }, 40);
    }
  }

  if (searchOverlay) {
    searchOverlay.addEventListener('click', (e) => {
      if (e.target === searchOverlay) setSearch(false);
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', () => renderSearch(searchInput.value));
  }

  // Keyboard shortcuts (hidden — zero visible <kbd> badges)
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (searchOverlay) {
        e.preventDefault();
        setSearch(!searchOverlay.classList.contains('is-open'));
      }
      return;
    }
    if (e.key === 'Escape') {
      setBlueprint(false);
      setSearch(false);
      return;
    }
    if (!typing && blueprint && (e.key.toLowerCase() === 'm' || e.code === 'Space')) {
      e.preventDefault();
      setBlueprint(!blueprint.classList.contains('is-open'));
    }
  });

  // Vertical folio scroll ruler progress on post.html
  const rulerFill = document.getElementById('folio-ruler-progress');
  if (rulerFill) {
    const updateScroll = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / docH) * 100));
      rulerFill.style.height = pct.toFixed(1) + '%';
    };
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();
  }
})();
