(() => {
  const recoveredTool = {
    '/profit-boost/': ['profit-boost', ['s', 'o', 'bp', 'mx', 'ho', 'demo']],
    '/bonus-bet/': ['bonus-bet', ['sz', 'bo', 'ho', 'demo']],
    '/no-vig/': ['no-vig', ['o1', 'o2']],
    '/income-estimator/': ['income-estimator', ['example']],
  }[location.pathname];
  if (recoveredTool) {
    const [tool, inputs] = recoveredTool;
    const query = new URLSearchParams(location.search);
    if (inputs.some((key) => query.has(key))) {
      const retained = new URLSearchParams([...query].filter(([key]) => inputs.includes(key)));
      location.replace(`/tools/${tool}?${retained}`);
      return;
    }
  }
  if ((location.hostname === 'promogrind.bet' || location.hostname === 'www.promogrind.bet') && document.querySelector('link[rel="canonical"]')?.pathname === location.pathname) {
    const analytics = document.createElement('script');
    analytics.src = '/js/pg-web-analytics.js';
    document.head.appendChild(analytics);
  }
  const root = document.documentElement;
  let theme = 'dark';
  try {
    const saved = localStorage.getItem('pg_theme');
    theme = saved === 'light' || saved === 'dark' ? saved : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  } catch { /* Reading a page still works when browser storage is unavailable. */ }
  root.dataset.pgTheme = theme;
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('[data-pg-theme-toggle]');
    if (!button) return;
    const updateLabel = () => {
      button.textContent = root.dataset.pgTheme === 'light' ? 'Dark theme' : 'Light theme';
      button.setAttribute('aria-label', `Switch to ${root.dataset.pgTheme === 'light' ? 'dark' : 'light'} theme`);
    };
    updateLabel();
    button.addEventListener('click', () => {
      root.dataset.pgTheme = root.dataset.pgTheme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('pg_theme', root.dataset.pgTheme); } catch { /* Theme works for this visit. */ }
      updateLabel();
    });
  });
})();
