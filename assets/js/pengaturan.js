/**
 * pengaturan.js
 * Pengaturan Identitas Sekolah & Gudep, Logo, Pengaturan Kas Mingguan,
 * Manajemen Akun Pengguna (Admin & Penarik Kas), Log Aktivitas, dan Backup Database.
 */

(function () {
  let pendingLogoBase64 = undefined;

  async function loadPengaturan() {
    const el = document.getElementById('view-pengaturan');
    pendingLogoBase64 = undefined;
    App.setLoading(true, 'Memuat pengaturan...');
    try {
      const [idnRes, kasRes, usrRes, logRes] = await Promise.all([
        ApiClient.request('getIdentitas'),
        ApiClient.request('getKasSettings'),
        ApiClient.request('listUsers'),
        ApiClient.request('getActivityLogs', { limit: 40 })
      ]);

      const idn = idnRes.identitas;
      const ks = kasRes.settings;
      const users = usrRes.users || [];
      const logs = logRes.logs || [];

      el.innerHTML = `
        <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);" class="mb-2">Pengaturan Aplikasi & Manajemen Akun</h2>

        <div class="form-grid form-grid-2 mb-3">
          <!-- Identitas Sekolah & Gugus Depan -->
          <div class="card">
            <h3 class="card-title">Identitas Sekolah & Gugus Depan</h3>
            <form id="form-identitas">
              <div class="form-group">
                <label class="form-label">Nama Sekolah / Pangkalan</label>
                <input type="text" id="set-sekolah" class="form-control" value="${App.escapeHtml(idn.nama_sekolah)}" required />
              </div>
              <div class="form-grid form-grid-2">
                <div class="form-group">
                  <label class="form-label">Nama Gugus Depan</label>
                  <input type="text" id="set-gudep" class="form-control" value="${App.escapeHtml(idn.nama_gudep)}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Nomor Gugus Depan</label>
                  <input type="text" id="set-nogudep" class="form-control" value="${App.escapeHtml(idn.nomor_gudep)}" required />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Alamat Gugus Depan</label>
                <input type="text" id="set-alamat" class="form-control" value="${App.escapeHtml(idn.alamat_gudep)}" />
              </div>
              <div class="form-grid form-grid-2">
                <div class="form-group">
                  <label class="form-label">Nama Pembina</label>
                  <input type="text" id="set-pembina" class="form-control" value="${App.escapeHtml(idn.nama_pembina)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Nama Petugas / Penarik Kas</label>
                  <input type="text" id="set-petugas" class="form-control" value="${App.escapeHtml(idn.nama_petugas)}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Logo Sekolah / Pramuka (PNG/JPG, otomatis dikompresi)</label>
                <input type="file" id="set-logo-file" class="form-control" accept="image/*" />
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Simpan Identitas</button>
            </form>
          </div>

          <!-- Pengaturan Kas Mingguan -->
          <div class="card">
            <h3 class="card-title">Pengaturan Kas Mingguan</h3>
            <form id="form-kas-settings">
              <div class="form-group">
                <label class="form-label">Nominal Kas Mingguan Berlaku (Rp)</label>
                <input type="number" id="kas-nom-baru" class="form-control" min="500" step="500" value="${ks.nominal_kas_baru}" required />
                <span class="text-muted" style="font-size:0.78rem;">Default Rp2.000. Perubahan hanya berlaku untuk periode mulai tanggal efektif.</span>
              </div>
              <div class="form-group">
                <label class="form-label">Tanggal Mulai Pemberlakuan Nominal Baru</label>
                <input type="date" id="kas-tgl-berlaku" class="form-control" value="${App.escapeHtml(ks.tanggal_berlaku_nominal)}" required />
              </div>
              <div class="form-grid form-grid-2">
                <div class="form-group">
                  <label class="form-label">Hari Penarikan Kas</label>
                  <select id="kas-hari" class="form-control">
                    ${['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'].map((h) => `<option value="${h}" ${ks.hari_penarikan === h ? 'selected' : ''}>${h}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Awal Periode Minggu</label>
                  <select id="kas-awal" class="form-control">
                    ${['Senin','Minggu'].map((h) => `<option value="${h}" ${ks.awal_periode_minggu === h ? 'selected' : ''}>${h}</option>`).join('')}
                  </select>
                </div>
              </div>
              <button type="submit" class="btn btn-gold btn-sm">Simpan Pengaturan Kas</button>
            </form>

            <hr style="margin:1.25rem 0; border:none; border-top:1px solid var(--border-color);" />
            <h3 class="card-title">Administrasi & Backup Database</h3>
            <div class="flex-gap">
              <button type="button" class="btn btn-outline btn-sm" id="btn-backup-db">💾 Download Backup JSON</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-reinit-db">🛠️ Verifikasi / Init Sheet DB</button>
            </div>
          </div>
        </div>

        <!-- Manajemen Akun Pengguna -->
        <div class="card mb-3">
          <div class="flex-between mb-2">
            <h3 class="card-title" style="margin-bottom:0;">Manajemen Akun Pengguna (Admin & Penarik Kas)</h3>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-user">+ Tambah Akun</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Username</th><th>Nama Lengkap</th><th>Role</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                ${users.map((u) => `
                  <tr>
                    <td><strong>${App.escapeHtml(u.username)}</strong></td>
                    <td>${App.escapeHtml(u.nama_lengkap)}</td>
                    <td><span class="badge ${u.role === 'ADMIN' ? 'badge-gold' : 'badge-info'}">${u.role === 'ADMIN' ? 'ADMIN (Pembina)' : 'USER (Penarik Kas)'}</span></td>
                    <td><span class="badge ${u.status === 'AKTIF' ? 'badge-success' : 'badge-danger'}">${u.status}</span></td>
                    <td>
                      <div class="flex-gap">
                        <button type="button" class="btn btn-outline btn-sm btn-edit-user" data-id="${u.id_user}">Edit / Reset Password</button>
                        ${u.id_user !== App.state.user.id_user ? `
                          <button type="button" class="btn btn-sm ${u.status === 'AKTIF' ? 'btn-danger' : 'btn-success'} btn-toggle-user" data-id="${u.id_user}" data-status="${u.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF'}">
                            ${u.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Log Aktivitas -->
        <div class="card">
          <h3 class="card-title">Log Aktivitas Pengguna (40 Terbaru)</h3>
          <div class="table-wrap" style="max-height:320px; overflow-y:auto;">
            <table>
              <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th></tr></thead>
              <tbody>
                ${logs.map((l) => `
                  <tr>
                    <td style="white-space:nowrap; font-size:0.78rem;">${App.escapeHtml(String(l.timestamp).replace('T', ' ').substring(0, 19))}</td>
                    <td><strong>${App.escapeHtml(l.username)}</strong> <span class="badge badge-brown">${App.escapeHtml(l.role)}</span></td>
                    <td><span class="badge badge-info">${App.escapeHtml(l.aksi)}</span></td>
                    <td style="font-size:0.82rem;">${App.escapeHtml(l.detail)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      // Kompresi logo di client canvas agar aman di Google Sheets (< 30KB)
      document.getElementById('set-logo-file')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxDim = 140;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            pendingLogoBase64 = canvas.toDataURL('image/png', 0.85);
            App.showToast('Logo siap disimpan. Klik "Simpan Identitas".', 'info');
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });

      document.getElementById('form-identitas')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        App.setLoading(true);
        try {
          const payload = {
            nama_sekolah: document.getElementById('set-sekolah').value.trim(),
            nama_gudep: document.getElementById('set-gudep').value.trim(),
            nomor_gudep: document.getElementById('set-nogudep').value.trim(),
            alamat_gudep: document.getElementById('set-alamat').value.trim(),
            nama_pembina: document.getElementById('set-pembina').value.trim(),
            nama_petugas: document.getElementById('set-petugas').value.trim()
          };
          if (pendingLogoBase64 !== undefined) payload.logo_base64 = pendingLogoBase64;
          await ApiClient.request('saveIdentitas', payload);
          const prof = await ApiClient.request('getSessionProfile');
          App.applyIdentityToHeader(prof.identitas);
          App.showToast('Identitas sekolah & Gugus Depan berhasil disimpan.', 'success');
        } catch (err) {
          App.showToast(err.message, 'error');
        } finally {
          App.setLoading(false);
        }
      });

      document.getElementById('form-kas-settings')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        App.setLoading(true);
        try {
          const r = await ApiClient.request('saveKasSettings', {
            nominal_kas_baru: Number(document.getElementById('kas-nom-baru').value),
            tanggal_berlaku_nominal: document.getElementById('kas-tgl-berlaku').value,
            hari_penarikan: document.getElementById('kas-hari').value,
            awal_periode_minggu: document.getElementById('kas-awal').value
          });
          App.showToast(r.message, 'success');
        } catch (err) {
          App.showToast(err.message, 'error');
        } finally {
          App.setLoading(false);
        }
      });

      document.getElementById('btn-backup-db')?.addEventListener('click', async () => {
        App.setLoading(true, 'Menyiapkan backup database...');
        try {
          const r = await ApiClient.request('backupDatabase');
          const blob = new Blob([JSON.stringify(r.backup, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Backup_DB_Kas_Pramuka_${App.state.serverToday}.json`;
          a.click();
          URL.revokeObjectURL(url);
          App.showToast('Backup database berhasil diunduh.', 'success');
        } catch (err) {
          App.showToast(err.message, 'error');
        } finally {
          App.setLoading(false);
        }
      });

      document.getElementById('btn-reinit-db')?.addEventListener('click', async () => {
        App.setLoading(true, 'Memeriksa struktur sheet...');
        try {
          const r = await ApiClient.request('initDatabase');
          App.showToast('Struktur database terverifikasi pada "' + r.spreadsheetName + '".', 'success');
        } catch (err) {
          App.showToast(err.message, 'error');
        } finally {
          App.setLoading(false);
        }
      });

      document.getElementById('btn-add-user')?.addEventListener('click', () => openUserModal(null));
      document.querySelectorAll('.btn-edit-user').forEach((btn) => {
        btn.addEventListener('click', () => {
          const u = users.find((x) => x.id_user === btn.getAttribute('data-id'));
          if (u) openUserModal(u);
        });
      });
      document.querySelectorAll('.btn-toggle-user').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const nextSt = btn.getAttribute('data-status');
          if (!App.confirmDialog(`Ubah status akun ini menjadi ${nextSt}?`)) return;
          App.setLoading(true);
          try {
            await ApiClient.request('updateUser', { id_user: btn.getAttribute('data-id'), status: nextSt });
            App.showToast('Status pengguna diperbarui.', 'success');
            await loadPengaturan();
          } catch (err) {
            App.showToast(err.message, 'error');
          } finally {
            App.setLoading(false);
          }
        });
      });
    } catch (err) {
      App.showToast(err.message, 'error');
    } finally {
      App.setLoading(false);
    }
  }

  function openUserModal(userItem) {
    const isEdit = Boolean(userItem);
    App.openModal(isEdit ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna', `
      <form id="form-user">
        <div class="form-group">
          <label class="form-label">Username</label>
          <input type="text" id="u-username" class="form-control" value="${isEdit ? App.escapeHtml(userItem.username) : ''}" ${isEdit ? 'disabled' : 'required'} minlength="3" />
        </div>
        <div class="form-group">
          <label class="form-label">Nama Lengkap</label>
          <input type="text" id="u-nama" class="form-control" value="${isEdit ? App.escapeHtml(userItem.nama_lengkap) : ''}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Role / Hak Akses</label>
          <select id="u-role" class="form-control">
            <option value="USER" ${isEdit && userItem.role === 'USER' ? 'selected' : ''}>USER (Penarik Kas)</option>
            <option value="ADMIN" ${isEdit && userItem.role === 'ADMIN' ? 'selected' : ''}>ADMIN (Pembina)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${isEdit ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password (min. 6 karakter)'}</label>
          <div class="password-wrapper">
            <input type="password" id="u-pass" class="form-control" ${isEdit ? '' : 'required minlength="6"'} />
            <button type="button" class="password-toggle-btn" id="btn-toggle-u-pass" aria-label="Tampilkan password" title="Tampilkan password"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg></button>
          </div>
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Simpan Perubahan' : 'Buat Akun'}</button>
        </div>
      </form>
    `);


    document.getElementById('btn-toggle-u-pass')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const input = document.getElementById('u-pass');
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.innerHTML = isHidden
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
      const label = isHidden ? 'Sembunyikan password' : 'Tampilkan password';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });

    document.getElementById('form-user').addEventListener('submit', async (e) => {
      e.preventDefault();
      App.setLoading(true);
      try {
        if (isEdit) {
          await ApiClient.request('updateUser', {
            id_user: userItem.id_user,
            nama_lengkap: document.getElementById('u-nama').value.trim(),
            role: document.getElementById('u-role').value,
            password: document.getElementById('u-pass').value
          });
          App.showToast('Akun pengguna diperbarui.', 'success');
        } else {
          await ApiClient.request('createUser', {
            username: document.getElementById('u-username').value.trim().toLowerCase(),
            nama_lengkap: document.getElementById('u-nama').value.trim(),
            role: document.getElementById('u-role').value,
            password: document.getElementById('u-pass').value
          });
          App.showToast('Akun pengguna baru berhasil dibuat.', 'success');
        }
        App.closeModal();
        await loadPengaturan();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  App.registerView('pengaturan', loadPengaturan);
})();
