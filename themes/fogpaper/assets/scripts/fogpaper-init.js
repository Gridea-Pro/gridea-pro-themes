try {
  if (localStorage.getItem('fogpaper.theme') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch (_) { /* Default to light when storage is unavailable. */ }
