/**
 * insidental.js
 * Modul Iuran Insidental: Admin dapat membuat/mengelola jenis iuran & sasaran,
 * User & Admin dapat mencatat pembayaran iuran insidental aktif secara terpisah.
 */

(function () {
  let selectedIuranId = '';
  let selectedKelas = '';

  async function loadInsidental() {
    const el = document.getElementById('view-insidental');
    const isAdmin = App.state.user.role === 'ADMIN';
    App.setLoading(true, 'Memuat data iuran insidental...');

    try {
      const activeRes = await ApiClient.request('getActiveIncidentalForUser');
      const activeList = activeRes.iuran_aktif || [];

      let adminList = [];
      if (isAdmin) {
        const admRes = await ApiClient.request('listIuranInsidental');
        adminList = admRes.iuran || [];
      }

      if (!selectedIuranId && activeList.length > 0) {
        selectedIuranId = activeList[0].id_iuran;
      }
      const selectedActive = activeList.find((x) => x.id_iuran === selectedIuranId) || activeList[0] || null;

      el.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Iuran Insidental</h2>
            <p class="text-muted">Pungutan kegiatan khusus (terpisah dari kas mingguan)</p>
          </div>
          ${isAdmin ? `<button type="button" class="btn btn-primary" id="btn-add-iuran">+ Buat Iuran Insidental</button>` : ''}
        </div>

        ${isAdmin ? renderAdminIuranTable(adminList) : ''}

        <div class="card mt-2">
          <div class="flex-between mb-2">
            <h3 class="card-title" style="margin-bottom:0;">Penarikan Iuran Insidental Aktif</h3>
            ${activeList.length > 0 ? `
              <select id="select-active-iuran" class="form-control" style="max-width:340px;">
                ${activeList.map((iu) => `
                  <option value="${App.escapeHtml(iu.id_iuran)}" ${selectedActive && iu.id_iuran === selectedActive.id_iuran ? 'selected' : ''}>
                    ${App.escapeHtml(iu.nama_iuran)} (${App.formatRupiah(iu.nominal)})
                  </option>
                `).join('')}
              </select>
            ` : ''}
          </div>

          ${!selectedActive ? '<p class="text-muted">Tidak ada iuran insidental yang sedang aktif.</p>' : renderIncidentalCollection(selectedActive)}
        </div>
      `;

      document.getElementById('select-active-iuran')?.addEventListener('change', (e) => {
        selectedIuranId = e.target.value;
        loadInsidental();
      });

      document.querySelectorAll('#insidental-kelas-chips .chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          selectedKelas = chip.getAttribute('data-kelas');
          loadInsidental();
        });
      });

      document.querySelectorAll('.btn-bayar-insidental').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idAnggota = btn.getAttribute('data-id');
          const nama = btn.getAttribute('data-nama');
          const idIuran = btn.getAttribute('data-iuran');
          const nom = btn.getAttribute('data-nominal');

          if (!App.confirmDialog(`Catat pembayaran iuran insidental untuk ${nama} sebesar ${App.formatRupiah(nom)}?`)) return;
          btn.disabled = true;
          btn.textContent = 'Menyimpan...';
          try {
            const res = await ApiClient.request('bayarIuranInsidental', {
              id_iuran: idIuran,
              id_anggota: idAnggota,
              idempotency_key: App.newIdempotencyKey()
            });
            App.showToast(res.message || 'Pembayaran iuran berhasil disimpan.', 'success');
            await loadInsidental();
          } catch (err) {
            App.showToast(err.message, 'error');
            await loadInsidental();
          }
        });
      });

      if (isAdmin) {
        document.getElementById('btn-add-iuran')?.addEventListener('click', openCreateIuranModal);
        document.querySelectorAll('.btn-toggle-iuran-status').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            const nextStatus = btn.getAttribute('data-status');
            if (!App.confirmDialog(`Ubah status iuran menjadi ${nextStatus}?`)) return;
            App.setLoading(true);
            try {
              await ApiClient.request('updateIuranInsidental', { id_iuran: id, status: nextStatus });
              App.showToast('Status iuran diperbarui.', 'success');
              await loadInsidental();
            } catch (err) {
              App.showToast(err.message, 'error');
            } finally {
              App.setLoading(false);
            }
          });
        });
      }
    } catch (err) {
      App.showToast(err.message, 'error');
    } finally {
      App.setLoading(false);
    }
  }

  function renderAdminIuranTable(list) {
    return `
      <div class="card mb-2">
        <h3 class="card-title">Daftar & Rekapitulasi Iuran Insidental (Admin)</h3>
        ${list.length === 0 ? '<p class="text-muted">Belum ada iuran insidental dibuat.</p>' : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama Kegiatan / Iuran</th>
                  <th>Nominal</th>
                  <th>Sasaran</th>
                  <th>Sudah / Belum</th>
                  <th class="text-right">Total Diterima</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((iu) => `
                  <tr>
                    <td>
                      <strong>${App.escapeHtml(iu.nama_iuran)}</strong>
                      <div class="text-muted" style="font-size:0.78rem;">${App.escapeHtml(iu.keterangan || '-')}</div>
                    </td>
                    <td>${App.formatRupiah(iu.nominal)}</td>
                    <td><span class="badge badge-info">${App.escapeHtml(iu.sasaran_tipe)}</span></td>
                    <td><span class="text-success fw-bold">${iu.jumlah_sudah_bayar}</span> / <span class="text-danger fw-bold">${iu.jumlah_belum_bayar}</span></td>
                    <td class="text-right fw-bold">${App.formatRupiah(iu.total_penerimaan)}</td>
                    <td><span class="badge ${iu.status === 'AKTIF' ? 'badge-success' : 'badge-warning'}">${iu.status}</span></td>
                    <td>
                      ${iu.status === 'AKTIF'
                        ? `<button type="button" class="btn btn-outline btn-sm btn-toggle-iuran-status" data-id="${iu.id_iuran}" data-status="SELESAI">Tandai Selesai</button>`
                        : `<button type="button" class="btn btn-outline btn-sm btn-toggle-iuran-status" data-id="${iu.id_iuran}" data-status="AKTIF">Aktifkan</button>`
                      }
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderIncidentalCollection(iu) {
    const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;
    const filtered = iu.anggota.filter((a) => !selectedKelas || a.kelas === selectedKelas);

    return `
      <p class="text-muted mb-2">${App.escapeHtml(iu.keterangan || 'Iuran insidental')} • Nominal: <strong>${App.formatRupiah(iu.nominal)}</strong></p>
      <div class="chip-bar" id="insidental-kelas-chips">
        <button type="button" class="chip ${selectedKelas === '' ? 'active' : ''}" data-kelas="">Semua</button>
        ${kelasList.map((k) => `<button type="button" class="chip ${selectedKelas === k ? 'active' : ''}" data-kelas="${k}">${k}</button>`).join('')}
      </div>
      <div class="member-pay-list">
        ${filtered.length === 0 ? '<p class="text-muted">Tidak ada anggota sasaran pada filter ini.</p>' : filtered.map((a) => {
          const isLunas = a.status_bayar === 'LUNAS';
          return `
            <div class="member-pay-item ${isLunas ? 'lunas' : ''}">
              <div>
                <div style="font-weight:700;">${App.escapeHtml(a.nama)}</div>
                <div class="flex-gap mt-1">
                  <span class="badge badge-brown">${App.escapeHtml(a.kelas)}</span>
                  <span class="badge ${isLunas ? 'badge-lunas' : 'badge-belum'}">${isLunas ? 'LUNAS' : 'BELUM BAYAR'}</span>
                </div>
              </div>
              <div>
                ${isLunas
                  ? `<button type="button" class="btn btn-outline btn-sm" disabled>Lunas</button>`
                  : `<button type="button" class="btn btn-gold btn-bayar-insidental" data-iuran="${iu.id_iuran}" data-id="${a.id_anggota}" data-nama="${App.escapeHtml(a.nama)}" data-nominal="${iu.nominal}">Bayar</button>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  async function openCreateIuranModal() {
    const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;
    let anggotaList = [];
    try {
      const aRes = await ApiClient.request('listAnggota', { status: 'AKTIF' });
      anggotaList = aRes.anggota || [];
    } catch (e) {}

    App.openModal('Buat Iuran Insidental Baru', `
      <form id="form-create-iuran">
        <div class="form-group">
          <label class="form-label">Nama Iuran / Kegiatan</label>
          <input type="text" id="iu-nama" class="form-control" placeholder="Contoh: Perkemahan Sabtu Minggu (Persami)" required />
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan / Tujuan</label>
          <textarea id="iu-ket" class="form-control" rows="2" placeholder="Contoh: Konsumsi dan perlengkapan lomba"></textarea>
        </div>
        <div class="form-grid form-grid-3">
          <div class="form-group">
            <label class="form-label">Nominal (Rp)</label>
            <input type="number" id="iu-nominal" class="form-control" min="500" step="500" required />
          </div>
          <div class="form-group">
            <label class="form-label">Tanggal Mulai</label>
            <input type="date" id="iu-mulai" class="form-control" value="${App.state.serverToday}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Batas Akhir</label>
            <input type="date" id="iu-batas" class="form-control" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Sasaran Pembayaran</label>
          <select id="iu-sasaran-tipe" class="form-control">
            <option value="SEMUA">Seluruh Anggota Aktif</option>
            <option value="KELAS">Kelas Tertentu</option>
            <option value="ANGGOTA">Anggota Dipilih Khusus</option>
          </select>
        </div>
        <div id="iu-sasaran-kelas-box" class="form-group hidden">
          <label class="form-label">Pilih Kelas Sasaran</label>
          <div class="flex-gap">
            ${kelasList.map((k) => `<label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" name="iu-kelas" value="${k}" /> ${k}</label>`).join('')}
          </div>
        </div>
        <div id="iu-sasaran-anggota-box" class="form-group hidden">
          <label class="form-label">Pilih Anggota Khusus</label>
          <div style="max-height:180px; overflow-y:auto; border:1px solid var(--border-color); padding:0.5rem; border-radius:8px;">
            ${anggotaList.map((a) => `<div><label style="display:flex;align-items:center;gap:6px;font-size:0.85rem;"><input type="checkbox" name="iu-anggota" value="${a.id_anggota}" /> ${App.escapeHtml(a.nama)} (${a.kelas})</label></div>`).join('')}
          </div>
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Iuran</button>
        </div>
      </form>
    `);

    const tipeEl = document.getElementById('iu-sasaran-tipe');
    tipeEl.addEventListener('change', () => {
      document.getElementById('iu-sasaran-kelas-box').classList.toggle('hidden', tipeEl.value !== 'KELAS');
      document.getElementById('iu-sasaran-anggota-box').classList.toggle('hidden', tipeEl.value !== 'ANGGOTA');
    });

    document.getElementById('form-create-iuran').addEventListener('submit', async (e) => {
      e.preventDefault();
      const tipe = tipeEl.value;
      let sasaranNilai = [];
      if (tipe === 'KELAS') {
        sasaranNilai = Array.from(document.querySelectorAll('input[name="iu-kelas"]:checked')).map((c) => c.value);
      } else if (tipe === 'ANGGOTA') {
        sasaranNilai = Array.from(document.querySelectorAll('input[name="iu-anggota"]:checked')).map((c) => c.value);
      }

      App.setLoading(true);
      try {
        await ApiClient.request('createIuranInsidental', {
          nama_iuran: document.getElementById('iu-nama').value.trim(),
          keterangan: document.getElementById('iu-ket').value.trim(),
          nominal: Number(document.getElementById('iu-nominal').value),
          tanggal_mulai: document.getElementById('iu-mulai').value,
          batas_akhir: document.getElementById('iu-batas').value,
          sasaran_tipe: tipe,
          sasaran_nilai: sasaranNilai
        });
        App.closeModal();
        App.showToast('Iuran insidental berhasil dibuat.', 'success');
        await loadInsidental();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  App.registerView('insidental', loadInsidental);
})();
