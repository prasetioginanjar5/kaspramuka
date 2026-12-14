/**
 * tahun-pelajaran.js
 * Pengelolaan Tahun Pelajaran (Khusus Admin):
 * Tambah tahun pelajaran baru, aktifkan tahun pelajaran, dan salin anggota dari tahun sebelumnya.
 */

(function () {
  async function loadTahunPelajaran() {
    const el = document.getElementById('view-tahun-pelajaran');
    App.setLoading(true, 'Memuat data tahun pelajaran...');
    try {
      const res = await ApiClient.request('listTahunPelajaran');
      const list = res.tahun_pelajaran || [];

      el.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Pengelolaan Tahun Pelajaran</h2>
            <p class="text-muted">Setiap tahun pelajaran memiliki daftar anggota & arsip transaksi terpisah</p>
          </div>
          <div class="flex-gap">
            <button type="button" class="btn btn-gold btn-sm" id="btn-copy-anggota-tp">📋 Salin Anggota dari Tahun Lain</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-tp">+ Tambah Tahun Pelajaran</button>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tahun Pelajaran</th>
                  <th>Periode</th>
                  <th>Anggota Aktif / Total</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((t) => `
                  <tr>
                    <td><strong>${App.escapeHtml(t.nama_tahun)}</strong><div class="text-muted" style="font-size:0.75rem;">${App.escapeHtml(t.id_tahun)}</div></td>
                    <td>${App.escapeHtml(t.tanggal_mulai || '-')} s.d. ${App.escapeHtml(t.tanggal_selesai || '-')}</td>
                    <td><strong>${t.jumlah_anggota_aktif}</strong> / ${t.jumlah_anggota}</td>
                    <td>
                      ${t.is_aktif
                        ? '<span class="badge badge-success">AKTIF</span>'
                        : '<span class="badge badge-brown">ARSIP</span>'}
                    </td>
                    <td>
                      ${t.is_aktif
                        ? '<span class="text-muted">Sedang Aktif</span>'
                        : `<button type="button" class="btn btn-outline btn-sm btn-set-tp-aktif" data-id="${t.id_tahun}" data-nama="${App.escapeHtml(t.nama_tahun)}">Jadikan Aktif</button>`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('btn-add-tp')?.addEventListener('click', openAddTpModal);
      document.getElementById('btn-copy-anggota-tp')?.addEventListener('click', () => openCopyAnggotaModal(list));

      document.querySelectorAll('.btn-set-tp-aktif').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const nama = btn.getAttribute('data-nama');
          if (!App.confirmDialog(`Aktifkan tahun pelajaran ${nama}? Data transaksi tahun sebelumnya tetap tersimpan utuh sebagai arsip.`)) return;
          App.setLoading(true);
          try {
            const r = await ApiClient.request('setTahunAktif', { id_tahun: btn.getAttribute('data-id') });
            App.showToast(r.message, 'success');
            const prof = await ApiClient.request('getSessionProfile');
            App.applyIdentityToHeader(prof.identitas);
            await loadTahunPelajaran();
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

  function openAddTpModal() {
    App.openModal('Tambah Tahun Pelajaran', `
      <form id="form-add-tp">
        <div class="form-group">
          <label class="form-label">Nama Tahun Pelajaran</label>
          <input type="text" id="tp-nama" class="form-control" placeholder="Contoh: 2027/2028" pattern="\\d{4}/\\d{4}" required />
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-group">
            <label class="form-label">Tanggal Mulai</label>
            <input type="date" id="tp-mulai" class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal Selesai</label>
            <input type="date" id="tp-selesai" class="form-control" />
          </div>
        </div>
        <div class="form-group">
          <label style="display:flex;align-items:center;gap:8px;font-size:0.88rem;">
            <input type="checkbox" id="tp-aktif" /> Langsung jadikan tahun pelajaran aktif
          </label>
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan</button>
        </div>
      </form>
    `);

    document.getElementById('form-add-tp').addEventListener('submit', async (e) => {
      e.preventDefault();
      App.setLoading(true);
      try {
        const r = await ApiClient.request('createTahunPelajaran', {
          nama_tahun: document.getElementById('tp-nama').value.trim(),
          tanggal_mulai: document.getElementById('tp-mulai').value,
          tanggal_selesai: document.getElementById('tp-selesai').value,
          jadikan_aktif: document.getElementById('tp-aktif').checked
        });
        App.closeModal();
        App.showToast(r.message, 'success');
        const prof = await ApiClient.request('getSessionProfile');
        App.applyIdentityToHeader(prof.identitas);
        await loadTahunPelajaran();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  function openCopyAnggotaModal(list) {
    if (list.length < 2) {
      App.showToast('Buat minimal 2 tahun pelajaran terlebih dahulu untuk menyalin data anggota.', 'info');
      return;
    }
    App.openModal('Salin Anggota ke Tahun Pelajaran Baru', `
      <form id="form-copy-anggota">
        <div class="form-group">
          <label class="form-label">Dari Tahun Pelajaran (Sumber)</label>
          <select id="cp-from" class="form-control">
            ${list.map((t) => `<option value="${t.id_tahun}">${App.escapeHtml(t.nama_tahun)} (${t.jumlah_anggota_aktif} aktif)</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Ke Tahun Pelajaran (Tujuan)</label>
          <select id="cp-to" class="form-control">
            ${list.map((t, i) => `<option value="${t.id_tahun}" ${i === list.length - 1 ? 'selected' : ''}>${App.escapeHtml(t.nama_tahun)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label style="display:flex;align-items:center;gap:8px;font-size:0.88rem;">
            <input type="checkbox" id="cp-naik" /> Naikkan kelas otomatis (7A-7I → DP-8, DP-8 → DP-9)
          </label>
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-gold">Salin Anggota</button>
        </div>
      </form>
    `);

    document.getElementById('form-copy-anggota').addEventListener('submit', async (e) => {
      e.preventDefault();
      App.setLoading(true, 'Menyalin daftar anggota...');
      try {
        const r = await ApiClient.request('copyAnggotaTahun', {
          from_id_tahun: document.getElementById('cp-from').value,
          to_id_tahun: document.getElementById('cp-to').value,
          naik_kelas_otomatis: document.getElementById('cp-naik').checked
        });
        App.closeModal();
        App.showToast(r.message, 'success');
        await loadTahunPelajaran();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  App.registerView('tahun-pelajaran', loadTahunPelajaran);
})();
