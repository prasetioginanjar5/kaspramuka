/**
 * api.js
 * Klien API terpusat antara GitHub Pages (Frontend) dan Google Apps Script Web App (Backend).
 * Menggunakan Content-Type: text/plain;charset=utf-8 agar tidak memicu CORS preflight OPTIONS.
 */

const ApiClient = (function () {
  const STORAGE_API_URL = 'kaspramuka_api_url';
  const STORAGE_TOKEN = 'kaspramuka_token';
  const STORAGE_USER = 'kaspramuka_user';

  // Dukungan auto-konfigurasi dari parameter URL ?api=...
  (function checkUrlParamApi() {
    try {
      const params = new URLSearchParams(window.location.search);
      const apiParam = params.get('api');
      if (apiParam && apiParam.startsWith('https://script.google.com/')) {
        localStorage.setItem(STORAGE_API_URL, apiParam.trim());
      }
    } catch (e) {
      // Abaikan
    }
  })();

  function getApiUrl() {
    const saved = localStorage.getItem(STORAGE_API_URL);
    if (saved && saved.trim()) return saved.trim();
    if (window.KAS_PRAMUKA_CONFIG && window.KAS_PRAMUKA_CONFIG.DEFAULT_API_URL) {
      return window.KAS_PRAMUKA_CONFIG.DEFAULT_API_URL.trim();
    }
    return '';
  }

  function setApiUrl(url) {
    localStorage.setItem(STORAGE_API_URL, String(url || '').trim());
  }

  function getToken() {
    return localStorage.getItem(STORAGE_TOKEN) || '';
  }

  function setSession(token, user) {
    localStorage.setItem(STORAGE_TOKEN, token);
    localStorage.setItem(STORAGE_USER, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_TOKEN);
    localStorage.removeItem(STORAGE_USER);
  }

  function getStoredUser() {
    try {
      const raw = localStorage.getItem(STORAGE_USER);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  async function request(action, payload = {}, options = {}) {
    const apiUrl = options.overrideUrl || getApiUrl();
    if (!apiUrl) {
      throw new Error('URL Backend Google Apps Script belum diatur. Buka Pengaturan Koneksi Backend.');
    }

    const maxRetries = options.retries !== undefined ? options.retries : 1;
    let lastError = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8'
          },
          body: JSON.stringify({
            action: action,
            token: getToken(),
            payload: payload
          })
        });

        if (!res.ok) {
          throw new Error('HTTP Error ' + res.status);
        }

        const data = await res.json();
        if (!data.ok) {
          if (data.code === 'UNAUTHORIZED' || data.code === 'SESSION_EXPIRED') {
            clearSession();
            if (!options.skipAuthRedirect && !window.location.pathname.endsWith('login.html')) {
              window.location.href = 'login.html';
            }
          }
          const err = new Error(data.message || 'Permintaan gagal.');
          err.code = data.code || 'API_ERROR';
          throw err;
        }
        return data;
      } catch (err) {
        lastError = err;
        // Retry hanya untuk error jaringan sementara atau LOCK_TIMEOUT
        const isTransient = err.code === 'LOCK_TIMEOUT' || err.name === 'TypeError';
        if (attempt < maxRetries && isTransient) {
          await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  }

  return {
    getApiUrl,
    setApiUrl,
    getToken,
    setSession,
    clearSession,
    getStoredUser,
    request
  };
})();
