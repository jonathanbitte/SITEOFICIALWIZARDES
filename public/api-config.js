// A API fica no Render, enquanto as páginas do site ficam na UOL Host.
(() => {
  const base = 'https://api.wizardes.com.br';
  const REQUEST_TIMEOUT_MS = 15000;
  window.WIZARD_API_BASE = base;
  window.apiUrl = (path) => `${base}${path.startsWith('/') ? path : `/${path}`}`;
  window.apiFetch = (path, options = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const signal = options.signal || controller.signal;
    return fetch(window.apiUrl(path), {
      ...options,
      credentials: 'include',
      signal,
    }).finally(() => clearTimeout(timer));
  };
})();
