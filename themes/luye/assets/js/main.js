(() => {
  const root = document.documentElement;
  const storageKey = 'ly-theme';
  const defaultTheme = root.dataset.defaultTheme || 'light';

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    root.setAttribute('data-color-scheme', t);
    const btn = document.querySelector('[data-theme-toggle]');
    if (btn) btn.setAttribute('aria-pressed', String(t === 'dark'));
  }

  const saved = (() => { try { return localStorage.getItem(storageKey); } catch (e) { return null; } })();
  const initial = saved || defaultTheme;
  applyTheme(initial);

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (toggle) {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(storageKey, next); } catch (_) {}
      return;
    }
    const menuBtn = e.target.closest('[data-menu-toggle]');
    if (menuBtn) {
      const nav = document.querySelector('[data-mobile-nav]');
      if (nav) {
        const open = nav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', String(open));
      }
      return;
    }
    const searchBtn = e.target.closest('[data-search-open]');
    if (searchBtn) {
      openSearch();
    }
  });

  const dlg = document.getElementById('lySearchDialog');
  const inp = document.getElementById('lySearchInput');
  const res = document.getElementById('lySearchResults');

  function openSearch() {
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    if (inp) {
      inp.focus();
      renderResults(inp.value);
    }
  }

  function renderResults(q) {
    if (!res) return;
    const kw = (q || '').trim().toLowerCase();
    const items = window.__POST_INDEX__ || [];
    const matched = kw
      ? items.filter((p) => (p.title + ' ' + (p.abstract || '') + ' ' + (p.category || '')).toLowerCase().includes(kw))
      : items.slice(0, 6);
    if (!matched.length) {
      res.innerHTML = '<li class="ly-search-empty">未找到匹配的文章。</li>';
      return;
    }
    res.innerHTML = matched.slice(0, 8).map((p) =>
      '<li><a href="' + p.link + '"><strong>' + p.title + '</strong><span>' + (p.date || '') + '</span></a></li>'
    ).join('');
  }

  if (inp) inp.addEventListener('input', () => renderResults(inp.value));
  if (dlg) {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  
  const canvas = document.getElementById('lyWeatherCanvas');
  const weatherBtn = document.querySelector('[data-weather-toggle]');
  const modes = ['rain', 'sun', 'snow'];
  const labels = { rain: '雨丝', sun: '晴光', snow: '微雪' };
  let modeIdx = 0;
  if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const pts = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1 + Math.random() * 2.2,
      s: 0.6 + Math.random() * 2.1,
    }));
    const draw = () => {
      const m = modes[modeIdx];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      ctx.strokeStyle = isDark ? 'rgba(125,217,166,0.28)' : 'rgba(31,122,83,0.18)';
      ctx.fillStyle = isDark ? 'rgba(232,185,110,0.34)' : 'rgba(158,110,33,0.18)';
      pts.forEach((p) => {
        if (m === 'rain') {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2, p.y + 12); ctx.stroke();
          p.y += p.s * 3.2; p.x -= 0.5;
        } else if (m === 'snow') {
          ctx.fillStyle = isDark ? 'rgba(234,243,236,0.36)' : 'rgba(31,122,83,0.18)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          p.y += p.s * 0.7; p.x += Math.sin(p.y * 0.02) * 0.4;
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2); ctx.fill();
          p.y -= p.s * 0.3;
        }
        if (p.y > canvas.height + 16) p.y = -12;
        if (p.y < -16) p.y = canvas.height + 12;
        if (p.x < -12) p.x = canvas.width + 12;
      });
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }
  if (weatherBtn) {
    weatherBtn.addEventListener('click', () => {
      modeIdx = (modeIdx + 1) % modes.length;
      weatherBtn.textContent = labels[modes[modeIdx]];
    });
  }

})();
