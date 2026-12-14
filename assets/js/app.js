/**
 * app.js
 * Inti aplikasi dashboard: manajemen sesi, navigasi berbasis role (Admin vs User),
 * format Rupiah & tanggal Indonesia, toast, modal, dan loading overlay.
 */

const App = (function () {
  let state = {
    user: null,
    identitas: null,
    serverToday: '',
    currentView: ''
  };

  const viewLoaders = {};

  function registerView(viewId, loaderFn) {
    viewLoaders[viewId] = loaderFn;
  }

  function formatRupiah(angka) {
    const n = Number(angka || 0);
    return 'Rp' + n.toLocaleString('id-ID');
  }

  function formatTanggalId(ymdOrIso) {
    if (!ymdOrIso) return '-';
    const ymd = String(ymdOrIso).substring(0, 10);
    const parts = ymd.split('-');
    if (parts.length !== 3) return ymdOrIso;
    const bulan = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const mIdx = parseInt(parts[1], 10) - 1;
    return parseInt(parts[2], 10) + ' ' + (bulan[mIdx] || parts[1]) + ' ' + parts[0];
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }

  function setLoading(show, text = 'Memproses database...') {
    const overlay = document.getElementById('loading-overlay');
    const label = document.getElementById('loading-text');
    if (!overlay) return;
    if (label) label.textContent = text;
    overlay.classList.toggle('hidden', !show);
  }

  function openModal(title, bodyHtml, isLarge = false) {
    const overlay = document.getElementById('app-modal');
    const box = overlay.querySelector('.modal-box');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    box.classList.toggle('modal-lg', Boolean(isLarge));
    overlay.classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('app-modal')?.classList.add('hidden');
  }

  function confirmDialog(message) {
    return window.confirm(message);
  }

  function newIdempotencyKey() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'IDEMP-' + Date.now() + '-' + Math.random().toString(36).substring(2, 10);
  }

  function buildNavigation(role) {
    const navEl = document.getElementById('sidebar-nav');
    const mobileNavEl = document.getElementById('mobile-bottom-nav');

    const userMenus = [
      { id: 'user-dashboard', label: 'Beranda Hari Ini', icon: '🏠' },
      { id: 'kas-mingguan', label: 'Kas Mingguan', icon: '💵' },
      { id: 'insidental', label: 'Iuran Insidental', icon: '🎟️' }
    ];

    const adminMenus = [
      { section: 'Utama' },
      { id: 'admin-dashboard', label: 'Dashboard Admin', icon: '📊' },
      { id: 'kas-mingguan', label: 'Kas Mingguan', icon: '💵' },
      { id: 'insidental', label: 'Iuran Insidental', icon: '🎟️' },
      { section: 'Data & Keuangan' },
      { id: 'anggota', label: 'Data Anggota', icon: '👥' },
      { id: 'keuangan', label: 'Pemasukan & Pengeluaran', icon: '📒' },
      { id: 'laporan', label: 'Laporan & Export XLSX', icon: '📑' },
      { section: 'Administrasi' },
      { id: 'tahun-pelajaran', label: 'Tahun Pelajaran', icon: '📅' },
      { id: 'pengaturan', label: 'Pengaturan & Akun', icon: '⚙️' }
    ];

    const items = role === 'ADMIN' ? adminMenus : userMenus;
    let html = '';
    items.forEach((item) => {
      if (item.section) {
        html += `<div class="nav-section-label">${item.section}</div>`;
      } else {
        html += `<button type="button" class="nav-item" data-view="${item.id}"><span>${item.icon}</span><span>${item.label}</span></button>`;
      }
    });
    navEl.innerHTML = html;

    // Mobile bottom nav (maks 4 item utama)
    const mobileItems = role === 'ADMIN'
      ? [
          { id: 'admin-dashboard', label: 'Dashboard', icon: '📊' },
          { id: 'kas-mingguan', label: 'Kas', icon: '💵' },
          { id: 'keuangan', label: 'Keuangan', icon: '📒' },
          { id: 'laporan', label: 'Laporan', icon: '📑' }
        ]
      : userMenus;

    mobileNavEl.innerHTML = mobileItems.map((m) =>
      `<button type="button" class="mobile-nav-btn" data-view="${m.id}"><span style="font-size:1.15rem">${m.icon}</span><span>${m.label}</span></button>`
    ).join('');

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.getAttribute('data-view'));
        closeSidebar();
      });
    });
  }

  function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.add('hidden');
  }

  function navigate(viewId) {
    // Proteksi sisi klien tambahan (backend tetap memblokir jika role USER)
    const adminOnlyViews = ['admin-dashboard', 'anggota', 'keuangan', 'laporan', 'tahun-pelajaran', 'pengaturan'];
    if (state.user.role !== 'ADMIN' && adminOnlyViews.includes(viewId)) {
      viewId = 'user-dashboard';
    }

    state.currentView = viewId;
    document.querySelectorAll('.view-section').forEach((sec) => sec.classList.add('hidden'));
    const target = document.getElementById('view-' + viewId);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
    });

    if (viewLoaders[viewId]) {
      viewLoaders[viewId]();
    }
  }

  function applyIdentityToHeader(idn) {
    state.identitas = idn;
    document.getElementById('brand-school-name').textContent = idn.nama_sekolah || 'KAS PRAMUKA';
    document.getElementById('brand-gudep-name').textContent = (idn.nama_gudep || 'Gudep') + (idn.nomor_gudep ? ' • ' + idn.nomor_gudep : '');
    document.getElementById('topbar-tp-badge').textContent = 'TP ' + (idn.tahun_pelajaran_aktif_nama || '-');
    if (idn.logo_base64) {
      document.getElementById('brand-logo').src = idn.logo_base64;
    }
  }

  async function init() {
    if (!ApiClient.getToken()) {
      window.location.replace('login.html');
      return;
    }

    document.getElementById('btn-menu-toggle')?.addEventListener('click', () => {
      document.getElementById('sidebar')?.classList.add('open');
      document.getElementById('sidebar-backdrop')?.classList.remove('hidden');
    });
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);
    document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
    document.getElementById('app-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'app-modal') closeModal();
    });

    document.getElementById('btn-logout')?.addEventListener('click', async () => {
      if (!confirmDialog('Keluar dari aplikasi KAS PRAMUKA?')) return;
      try {
        await ApiClient.request('logout', {}, { skipAuthRedirect: true });
      } catch (e) {}
      ApiClient.clearSession();
      window.location.replace('login.html');
    });

    setLoading(true, 'Memuat sesi pengguna...');
    try {
      const profile = await ApiClient.request('getSessionProfile');
      state.user = profile.user;
      state.serverToday = profile.serverToday;
      applyIdentityToHeader(profile.identitas);

      document.getElementById('topbar-user-name').textContent = state.user.nama_lengkap;
      document.getElementById('topbar-user-role').textContent = state.user.role === 'ADMIN' ? 'Admin (Pembina)' : 'Penarik Kas';

      buildNavigation(state.user.role);
      navigate(state.user.role === 'ADMIN' ? 'admin-dashboard' : 'user-dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return {
    state,
    init,
    navigate,
    registerView,
    applyIdentityToHeader,
    formatRupiah,
    formatTanggalId,
    escapeHtml,
    showToast,
    setLoading,
    openModal,
    closeModal,
    confirmDialog,
    newIdempotencyKey
  };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
