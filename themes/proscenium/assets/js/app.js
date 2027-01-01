/* app.js — proscenium 《舞台》 inner page interactions & blueprint drawer */
(function () {
  'use strict';

  const root = document.documentElement;
  const THEME_KEY = 'proscenium-theme';

  // Restore saved theme (dark backstage obsidian is default)
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  } else if (!root.getAttribute('data-theme')) {
    root.setAttribute('data-theme', 'dark');
  }

  function toggleTheme() {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', toggleTheme);
  });

  // Blueprint overlay (prompt-book navigation)
  const blueprint = document.getElementById('cue-blueprint');
  const cueButtons = document.querySelectorAll('[data-cue-toggle]');

  function setBlueprint(open) {
    if (!blueprint) return;
    blueprint.hidden = !open;
    blueprint.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('blueprint-open', open);
    cueButtons.forEach((b) => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
  }

  cueButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      setBlueprint(blueprint ? blueprint.hidden : false);
    });
  });

  if (blueprint) {
    blueprint.addEventListener('click', (e) => {
      if (e.target === blueprint || e.target.hasAttribute('data-blueprint-close')) {
        setBlueprint(false);
      }
    });
  }

  // Search overlay
  const searchModal = document.getElementById('stage-search');
  const searchInput = document.getElementById('stage-search-input');
  const searchResults = document.getElementById('stage-search-results');

  function setSearch(open) {
    if (!searchModal) return;
    searchModal.hidden = !open;
    if (open && searchInput) {
      setTimeout(() => searchInput.focus(), 40);
    }
  }

  document.querySelectorAll('[data-search-toggle]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      setSearch(searchModal ? searchModal.hidden : false);
    });
  });

  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal || e.target.hasAttribute('data-search-close')) {
        setSearch(false);
      }
    });
  }

  function renderSearch(query) {
    if (!searchResults) return;
    const data = (window.__PROSCENIUM_DATA__ && window.__PROSCENIUM_DATA__.posts) || [];
    const q = (query || '').trim().toLowerCase();
    const matched = q
      ? data.filter((p) => (p.title || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q) || (p.summary || '').toLowerCase().includes(q))
      : data.slice(0, 8);

    searchResults.innerHTML = '';
    if (matched.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'search-empty';
      empty.textContent = '未检索到匹配场次。';
      searchResults.appendChild(empty);
      return;
    }

    matched.slice(0, 10).forEach((p, idx) => {
      const a = document.createElement('a');
      a.className = 'search-item';
      a.href = p.url || ('/post/' + p.slug + '/');
      const code = document.createElement('span');
      code.className = 'search-cue';
      code.textContent = 'Q' + (101 + idx);
      const title = document.createElement('span');
      title.className = 'search-title';
      title.textContent = p.title || '';
      const meta = document.createElement('span');
      meta.className = 'search-meta';
      meta.textContent = p.date || '';
      a.appendChild(code);
      a.appendChild(title);
      a.appendChild(meta);
      searchResults.appendChild(a);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => renderSearch(searchInput.value));
    renderSearch('');
  }

  // Global keyboard shortcuts (no visible kbd badges in UI)
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setBlueprint(false);
      setSearch(searchModal ? searchModal.hidden : false);
      return;
    }

    if (e.key === 'Escape') {
      setBlueprint(false);
      setSearch(false);
      return;
    }

    if (typing) return;

    if (e.key.toLowerCase() === 'm' || e.key === ' ') {
      if (blueprint) {
        e.preventDefault();
        setSearch(false);
        setBlueprint(blueprint.hidden);
      }
    }
  });

  // Vertical Act / Scene / Cue Scroll Ruler on post.html
  const cueRuler = document.getElementById('cue-ruler');
  const scriptBody = document.getElementById('script-body');
  if (cueRuler && scriptBody) {
    const progressBar = cueRuler.querySelector('.cue-ruler-progress');
    const cueList = cueRuler.querySelector('.cue-ruler-list');
    const headings = Array.from(scriptBody.querySelectorAll('h2, h3'));

    if (cueList && headings.length > 0) {
      headings.forEach((h, idx) => {
        if (!h.id) h.id = 'cue-section-' + (idx + 1);
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + h.id;
        a.className = 'cue-ruler-link';
        const code = document.createElement('span');
        code.className = 'cue-code';
        code.textContent = (h.tagName === 'H2' ? 'ACT ' : 'SC ') + (idx + 1);
        const txt = document.createElement('span');
        txt.className = 'cue-text';
        txt.textContent = h.textContent.trim();
        a.appendChild(code);
        a.appendChild(txt);
        li.appendChild(a);
        cueList.appendChild(li);
      });
    } else if (cueList) {
      const li = document.createElement('li');
      li.className = 'cue-ruler-static';
      li.textContent = '全幕 · 单场';
      cueList.appendChild(li);
    }

    const links = Array.from(cueRuler.querySelectorAll('.cue-ruler-link'));
    function updateRuler() {
      const rect = scriptBody.getBoundingClientRect();
      const total = Math.max(1, scriptBody.scrollHeight - window.innerHeight * 0.55);
      const passed = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.25));
      const pct = (passed / total) * 100;
      if (progressBar) progressBar.style.height = pct.toFixed(1) + '%';

      let activeIdx = 0;
      headings.forEach((h, i) => {
        if (h.getBoundingClientRect().top <= 180) activeIdx = i;
      });
      links.forEach((link, i) => link.classList.toggle('is-active', i === activeIdx));
    }

    window.addEventListener('scroll', updateRuler, { passive: true });
    window.addEventListener('resize', updateRuler, { passive: true });
    updateRuler();
  }
})();
