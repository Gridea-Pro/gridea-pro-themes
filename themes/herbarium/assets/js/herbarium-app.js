/* ============================================================================
   Herbarium — Global Interactive Logic (Theme Toggle, Blueprint Overlay, Search,
   Stem Scroll Gauge, Mini Inner-Page Specimen Stamps)
   Author: 陈知予 (Chloe) — https://chloe-card.vercel.app/
   ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'herbarium-theme';

  function getPreferredTheme() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    const preset = document.documentElement.getAttribute('data-default-theme');
    if (preset === 'dark' || preset === 'light') return preset;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
    if (window.herbariumTable && typeof window.herbariumTable.setTheme === 'function') {
      window.herbariumTable.setTheme(theme);
    }
    renderMiniSpecimens();
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', theme === 'dark' ? '切换到昼间标本台' : '切换到夜间档案室');
      btn.setAttribute('title', theme === 'dark' ? '昼间模式' : '夜间模式');
    });
  }

  function toggleTheme() {
    const curr = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(curr === 'dark' ? 'light' : 'dark');
  }

  /* Render mini pressed botanical specimens on inner page folio sheets */
  function renderMiniSpecimens() {
    if (!window.HerbariumSpecimens) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const pal = isDark ? {
      vein: '#d2bfa6', stem: '#9e8870', bark: '#8b735c', blotch: '#6b4d32',
      specimenShadow: 'rgba(0,0,0,0.32)',
      ginkgoBase: '#b89c62', ginkgoMid: '#947c4b', ginkgoEdge: '#665432',
      sageLight: '#889678', sageMid: '#68765b', sageDark: '#4a553f', oliveEdge: '#394230',
      eucLight: '#919e8b', mapleBase: '#b57254', mapleMid: '#8f5239', mapleEdge: '#5e3525',
      blossomCore: '#d9ccb9', blossomPetal: '#c2b29f', blossomEdge: '#8a6f5e', brass: '#c4a46b'
    } : {
      vein: '#4b3f33', stem: '#5c4b3c', bark: '#4e3c2f', blotch: '#85603e',
      specimenShadow: 'rgba(52,42,32,0.12)',
      ginkgoBase: '#d6ba78', ginkgoMid: '#b99f61', ginkgoEdge: '#8b7346',
      sageLight: '#97a386', sageMid: '#748165', sageDark: '#525f46', oliveEdge: '#474f3b',
      eucLight: '#a6b1a0', mapleBase: '#c67d5b', mapleMid: '#a15b40', mapleEdge: '#6e3f2d',
      blossomCore: '#f2e8da', blossomPetal: '#e7d7c5', blossomEdge: '#b79782', brass: '#b39458'
    };

    document.querySelectorAll('canvas[data-specimen]').forEach((cv) => {
      const w = Number(cv.getAttribute('data-width')) || 120;
      const h = Number(cv.getAttribute('data-height')) || 120;
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const kind = cv.getAttribute('data-specimen') || 'ginkgo';
      const seed = Number(cv.getAttribute('data-seed')) || window.HerbariumSpecimens.hashString(kind);
      const size = Number(cv.getAttribute('data-size')) || Math.min(w, h) * 0.62;
      ctx.save();
      ctx.translate(w / 2, h / 2 + 2);
      ctx.rotate(Number(cv.getAttribute('data-rot')) || 0);
      window.HerbariumSpecimens.drawSpecimen(ctx, kind, size, pal, seed);
      ctx.restore();
    });
  }

  /* Blueprint Index Overlay */
  function setBlueprintOpen(open) {
    const bp = document.getElementById('herb-blueprint');
    if (!bp) return;
    if (open) {
      bp.hidden = false;
      requestAnimationFrame(() => bp.classList.add('is-open'));
    } else {
      bp.classList.remove('is-open');
      setTimeout(() => { if (!bp.classList.contains('is-open')) bp.hidden = true; }, 220);
    }
  }

  /* Local Search Dialog */
  function setSearchOpen(open) {
    const dlg = document.getElementById('herb-search-dialog');
    if (!dlg) return;
    if (open) {
      dlg.hidden = false;
      requestAnimationFrame(() => {
        dlg.classList.add('is-open');
        const input = dlg.querySelector('input[type="search"]');
        if (input) {
          input.focus();
          filterSearch(input.value);
        }
      });
    } else {
      dlg.classList.remove('is-open');
      setTimeout(() => { if (!dlg.classList.contains('is-open')) dlg.hidden = true; }, 180);
    }
  }

  function filterSearch(query) {
    const q = String(query || '').trim().toLowerCase();
    const list = document.querySelectorAll('#herb-search-results .herb-search-item');
    let shown = 0;
    list.forEach((el) => {
      const text = (el.getAttribute('data-search-text') || el.textContent || '').toLowerCase();
      const match = !q || text.indexOf(q) !== -1;
      el.hidden = !match;
      if (match) shown++;
    });
    const empty = document.getElementById('herb-search-empty');
    if (empty) empty.hidden = shown > 0;
  }

  /* Reading Stem Scroll Progress Gauge */
  function initStemGauge() {
    const gauge = document.getElementById('herb-stem-fill');
    const bud = document.getElementById('herb-stem-bud');
    if (!gauge) return;
    function update() {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / docH));
      gauge.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      if (bud) bud.style.top = (p * 100).toFixed(2) + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const initialTheme = document.documentElement.getAttribute('data-theme') || getPreferredTheme();
    applyTheme(initialTheme);

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });

    document.querySelectorAll('[data-blueprint-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bp = document.getElementById('herb-blueprint');
        setBlueprintOpen(bp ? bp.hidden || !bp.classList.contains('is-open') : false);
      });
    });

    document.querySelectorAll('[data-blueprint-close]').forEach((btn) => {
      btn.addEventListener('click', () => setBlueprintOpen(false));
    });

    document.querySelectorAll('[data-search-open]').forEach((btn) => {
      btn.addEventListener('click', () => setSearchOpen(true));
    });

    document.querySelectorAll('[data-search-close]').forEach((btn) => {
      btn.addEventListener('click', () => setSearchOpen(false));
    });

    const searchInput = document.getElementById('herb-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => filterSearch(e.target.value));
    }

    const mobileBtn = document.querySelector('[data-mobile-menu]');
    const mobileDrawer = document.getElementById('herb-mobile-drawer');
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener('click', () => {
        const isOpen = !mobileDrawer.hidden;
        mobileDrawer.hidden = isOpen;
      });
    }

    /* Keyboard shortcuts (kept active, NO visible shortcut badge in UI) */
    let spaceHolding = false;
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        setBlueprintOpen(false);
        setSearchOpen(false);
        if (mobileDrawer) mobileDrawer.hidden = true;
        return;
      }
      if (e.code === 'Space' && !typing && document.body.classList.contains('herb-home') && !e.repeat) {
        e.preventDefault();
        spaceHolding = true;
        setBlueprintOpen(true);
      }
    });

    document.addEventListener('keyup', (e) => {
      if (e.code === 'Space' && spaceHolding) {
        spaceHolding = false;
        setBlueprintOpen(false);
      }
    });

    initStemGauge();

    /* Initialize homepage canvas table if present */
    const homeCanvas = document.getElementById('herbarium-canvas');
    if (homeCanvas && window.HerbariumTable && window.__HERBARIUM_DATA__) {
      window.herbariumTable = new window.HerbariumTable(homeCanvas, window.__HERBARIUM_DATA__);
    }

    window.HerbariumApp = {
      applyTheme,
      toggleTheme,
      setBlueprintOpen,
      setSearchOpen,
      renderMiniSpecimens
    };
  });
})();
