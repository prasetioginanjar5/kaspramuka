/**
 * auth.js
 * Logika halaman login, setup Admin pertama kali, uji koneksi Apps Script, dan share link.
 */

(function () {
  function showToast(msg, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  // Jika sudah login, langsung ke dashboard
  if (ApiClient.getToken() && ApiClient.getStoredUser()) {
    window.location.replace('dashboard.html');
    return;
  }

  const loginForm = document.getElementById('login-form');
  const setupForm = document.getElementById('setup-admin-form');
  const backendWarning = document.getElementById('backend-warning');
  const cfgPanel = document.getElementById('backend-cfg-panel');
  const inputApiUrl = document.getElementById('input-api-url');
  const statusText = document.getElementById('api-status-text');

  if (inputApiUrl) {
    inputApiUrl.value = ApiClient.getApiUrl();
  }

  document.getElementById('btn-toggle-cfg')?.addEventListener('click', () => {
    cfgPanel.classList.toggle('hidden');
  });
  document.getElementById('btn-open-backend-cfg')?.addEventListener('click', () => {
    cfgPanel.classList.remove('hidden');
    inputApiUrl?.focus();
  });

  document.getElementById('btn-copy-share-link')?.addEventListener('click', () => {
    const url = inputApiUrl.value.trim();
    if (!url) {
      showToast('Isi URL Web App terlebih dahulu.', 'error');
      return;
    }
    const shareUrl = window.location.origin + window.location.pathname.replace('login.html', 'index.html') + '?api=' + encodeURIComponent(url);
    navigator.clipboard?.writeText(shareUrl).then(() => {
      showToast('Link koneksi perangkat disalin! Bagikan ke HP petugas.', 'success');
    }).catch(() => {
      prompt('Salin link ini untuk dibagikan ke perangkat lain:', shareUrl);
    });
  });

  async function initLoginState() {
    const apiUrl = ApiClient.getApiUrl();
    if (!apiUrl) {
      backendWarning?.classList.remove('hidden');
      return;
    }
    backendWarning?.classList.add('hidden');
    try {
      const [setupRes, pubRes] = await Promise.all([
        ApiClient.request('checkSetup', {}, { skipAuthRedirect: true }),
        ApiClient.request('getPublicIdentity', {}, { skipAuthRedirect: true })
      ]);

      if (pubRes.identitas) {
        const idn = pubRes.identitas;
        document.getElementById('login-app-title').textContent = idn.nama_sekolah || 'KAS PRAMUKA';
        document.getElementById('login-school-subtitle').textContent =
          (idn.nama_gudep || 'Gugus Depan') + (idn.nomor_gudep ? ' (' + idn.nomor_gudep + ')' : '');
        if (idn.logo_base64) {
          document.getElementById('school-logo').src = idn.logo_base64;
        }
      }

      if (!setupRes.setupCompleted) {
        loginForm.classList.add('hidden');
        setupForm.classList.remove('hidden');
      } else {
        setupForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
      }
      if (statusText) statusText.textContent = 'Terhubung ke backend Google Apps Script.';
    } catch (err) {
      if (statusText) statusText.textContent = 'Gagal terhubung: ' + err.message;
      showToast('Koneksi backend gagal: ' + err.message, 'error');
    }
  }

  document.getElementById('btn-save-api-url')?.addEventListener('click', async () => {
    const val = inputApiUrl.value.trim();
    if (!val || !val.startsWith('https://script.google.com/')) {
      showToast('URL harus diawali https://script.google.com/...', 'error');
      return;
    }
    ApiClient.setApiUrl(val);
    if (statusText) statusText.textContent = 'Menguji koneksi...';
    try {
      const ping = await ApiClient.request('ping', {}, { overrideUrl: val, skipAuthRedirect: true });
      showToast('Koneksi berhasil! Server: ' + ping.app, 'success');
      await initLoginState();
    } catch (err) {
      if (statusText) statusText.textContent = 'Uji koneksi gagal: ' + err.message;
      showToast('Uji koneksi gagal: ' + err.message, 'error');
    }
  });

  setupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-setup-submit');
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    try {
      const res = await ApiClient.request('setupInitialAdmin', {
        nama_lengkap: document.getElementById('setup-nama').value.trim(),
        username: document.getElementById('setup-username').value.trim().toLowerCase(),
        password: document.getElementById('setup-password').value
      }, { skipAuthRedirect: true });
      showToast(res.message || 'Admin awal berhasil dibuat!', 'success');
      setupForm.classList.add('hidden');
      loginForm.classList.remove('hidden');
      document.getElementById('login-username').value = document.getElementById('setup-username').value.trim().toLowerCase();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Buat Akun Admin & Mulai';
    }
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-login-submit');
    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
      const res = await ApiClient.request('login', {
        username: document.getElementById('login-username').value.trim().toLowerCase(),
        password: document.getElementById('login-password').value
      }, { skipAuthRedirect: true });
      ApiClient.setSession(res.token, res.user);
      showToast('Login berhasil! Mengalihkan...', 'success');
      window.location.replace('dashboard.html');
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Masuk ke Aplikasi';
    }
  });

  initLoginState();
})();
