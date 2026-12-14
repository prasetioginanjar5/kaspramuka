/**
 * anggota.js
 * Manajemen Data Anggota Pramuka (Khusus Admin):
 * CRUD, Filter (Tahun Pelajaran, Kelas, Jenis Kelamin), Pencarian, Pagination,
 * Download Template Excel (.xlsx), Import Excel (.xlsx) dengan preview & validasi,
 * dan Export Data Anggota (.xlsx).
 */

(function () {
  let filterTahunId = '';
  let filterKelas = '';
  let filterJk = '';
  let searchQuery = '';
  let currentPage = 1;
  const PAGE_SIZE = 20;
  let cachedAnggota = [];
  let cachedTahunList = [];

  async function loadAnggota() {
    const el = document.getElementById('view-anggota');
    App.setLoading(true, 'Memuat data anggota...');
    try {
      const tpRes = await ApiClient.request('listTahunPelajaran');
      cachedTahunList = tpRes.tahun_pelajaran || [];
      if (!filterTahunId) {
        const activeTp = cachedTahunList.find((t) => t.is_aktif) || cachedTahunList[0];
        filterTahunId = activeTp ? activeTp.id_tahun : '';
      }

      const res = await ApiClient.request('listAnggota', {
        id_tahun: filterTahunId,
        kelas: filterKelas,
        jenis_kelamin: filterJk,
        search: searchQuery
      });
      cachedAnggota = res.anggota || [];

      const totalPages = Math.max(1, Math.ceil(cachedAnggota.length / PAGE_SIZE));
      if (currentPage > totalPages) currentPage = totalPages;
      const startIdx = (currentPage - 1) * PAGE_SIZE;
      const pageRows = cachedAnggota.slice(startIdx, startIdx + PAGE_SIZE);

      const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;

      el.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Manajemen Data Anggota</h2>
            <p class="text-muted">Kelola anggota per tahun pelajaran, import & export Excel (.xlsx)</p>
          </div>
          <div class="flex-gap">
            <button type="button" class="btn btn-outline btn-sm" id="btn-dl-template">📥 Template Excel</button>
            <button type="button" class="btn btn-gold btn-sm" id="btn-import-excel">📤 Import Excel</button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-export-anggota">📊 Export XLSX</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-add-anggota">+ Tambah Anggota</button>
          </div>
        </div>

        <div class="card mb-2">
          <div class="form-grid form-grid-3">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Tahun Pelajaran</label>
              <select id="ang-filter-tahun" class="form-control">
                ${cachedTahunList.map((t) => `<option value="${t.id_tahun}" ${t.id_tahun === filterTahunId ? 'selected' : ''}>${App.escapeHtml(t.nama_tahun)} ${t.is_aktif ? '(Aktif)' : '(Arsip)'}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Kelas</label>
              <select id="ang-filter-kelas" class="form-control">
                <option value="">Semua Kelas</option>
                ${kelasList.map((k) => `<option value="${k}" ${filterKelas === k ? 'selected' : ''}>${k}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Jenis Kelamin</label>
              <select id="ang-filter-jk" class="form-control">
                <option value="">Semua</option>
                <option value="Laki-laki" ${filterJk === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
                <option value="Perempuan" ${filterJk === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
              </select>
            </div>
          </div>
          <div class="mt-2 flex-between">
            <input type="search" id="ang-search" class="form-control" style="max-width:360px;" placeholder="Cari nama anggota atau kelas..." value="${App.escapeHtml(searchQuery)}" />
            <span class="text-muted">Total: <strong>${cachedAnggota.length}</strong> anggota</span>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama Anggota</th>
                  <th>Jenis Kelamin</th>
                  <th>Kelas</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${pageRows.length === 0 ? `<tr><td colspan="6" class="text-center text-muted">Tidak ada data anggota.</td></tr>` : pageRows.map((a, idx) => `
                  <tr>
                    <td>${startIdx + idx + 1}</td>
                    <td><strong>${App.escapeHtml(a.nama)}</strong></td>
                    <td>${App.escapeHtml(a.jenis_kelamin)}</td>
                    <td><span class="badge badge-brown">${App.escapeHtml(a.kelas)}</span></td>
                    <td><span class="badge ${a.status === 'AKTIF' ? 'badge-success' : 'badge-danger'}">${a.status}</span></td>
                    <td>
                      <div class="flex-gap">
                        <button type="button" class="btn btn-outline btn-sm btn-edit-ang" data-id="${a.id_anggota}">Edit</button>
                        ${a.status === 'AKTIF'
                          ? `<button type="button" class="btn btn-danger btn-sm btn-del-ang" data-id="${a.id_anggota}" data-nama="${App.escapeHtml(a.nama)}">Nonaktifkan</button>`
                          : `<button type="button" class="btn btn-success btn-sm btn-act-ang" data-id="${a.id_anggota}">Aktifkan</button>`
                        }
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <span>Halaman ${currentPage} dari ${totalPages}</span>
            <div class="flex-gap">
              <button type="button" class="btn btn-outline btn-sm" id="ang-prev-page" ${currentPage <= 1 ? 'disabled' : ''}>Sebelumnya</button>
              <button type="button" class="btn btn-outline btn-sm" id="ang-next-page" ${currentPage >= totalPages ? 'disabled' : ''}>Berikutnya</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('ang-filter-tahun')?.addEventListener('change', (e) => { filterTahunId = e.target.value; currentPage = 1; loadAnggota(); });
      document.getElementById('ang-filter-kelas')?.addEventListener('change', (e) => { filterKelas = e.target.value; currentPage = 1; loadAnggota(); });
      document.getElementById('ang-filter-jk')?.addEventListener('change', (e) => { filterJk = e.target.value; currentPage = 1; loadAnggota(); });

      let timer = null;
      document.getElementById('ang-search')?.addEventListener('input', (e) => {
        clearTimeout(timer);
        timer = setTimeout(() => { searchQuery = e.target.value; currentPage = 1; loadAnggota(); }, 350);
      });

      document.getElementById('ang-prev-page')?.addEventListener('click', () => { if (currentPage > 1) { currentPage--; loadAnggota(); } });
      document.getElementById('ang-next-page')?.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; loadAnggota(); } });

      document.getElementById('btn-add-anggota')?.addEventListener('click', () => openAnggotaModal(null));
      document.getElementById('btn-dl-template')?.addEventListener('click', downloadTemplateExcel);
      document.getElementById('btn-import-excel')?.addEventListener('click', openImportModal);
      document.getElementById('btn-export-anggota')?.addEventListener('click', exportAnggotaExcel);

      document.querySelectorAll('.btn-edit-ang').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = cachedAnggota.find((x) => x.id_anggota === btn.getAttribute('data-id'));
          if (item) openAnggotaModal(item);
        });
      });

      document.querySelectorAll('.btn-del-ang').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!App.confirmDialog(`Nonaktifkan anggota "${btn.getAttribute('data-nama')}"? Riwayat transaksi lama tetap tersimpan.`)) return;
          App.setLoading(true);
          try {
            const res = await ApiClient.request('deleteAnggota', { id_anggota: btn.getAttribute('data-id') });
            App.showToast(res.message, 'success');
            await loadAnggota();
          } catch (err) {
            App.showToast(err.message, 'error');
          } finally {
            App.setLoading(false);
          }
        });
      });

      document.querySelectorAll('.btn-act-ang').forEach((btn) => {
        btn.addEventListener('click', async () => {
          App.setLoading(true);
          try {
            await ApiClient.request('updateAnggota', { id_anggota: btn.getAttribute('data-id'), status: 'AKTIF' });
            App.showToast('Anggota diaktifkan kembali.', 'success');
            await loadAnggota();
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

  function openAnggotaModal(item) {
    const isEdit = Boolean(item);
    const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;
    App.openModal(isEdit ? 'Edit Data Anggota' : 'Tambah Anggota Baru', `
      <form id="form-anggota">
        <div class="form-group">
          <label class="form-label">Nama Lengkap Anggota</label>
          <input type="text" id="m-ang-nama" class="form-control" value="${isEdit ? App.escapeHtml(item.nama) : ''}" required />
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-group">
            <label class="form-label">Jenis Kelamin</label>
            <select id="m-ang-jk" class="form-control" required>
              <option value="Laki-laki" ${isEdit && item.jenis_kelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
              <option value="Perempuan" ${isEdit && item.jenis_kelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Kelas</label>
            <select id="m-ang-kelas" class="form-control" required>
              ${kelasList.map((k) => `<option value="${k}" ${isEdit && item.kelas === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Simpan Perubahan' : 'Tambah Anggota'}</button>
        </div>
      </form>
    `);

    document.getElementById('form-anggota').addEventListener('submit', async (e) => {
      e.preventDefault();
      App.setLoading(true);
      try {
        if (isEdit) {
          await ApiClient.request('updateAnggota', {
            id_anggota: item.id_anggota,
            nama: document.getElementById('m-ang-nama').value.trim(),
            jenis_kelamin: document.getElementById('m-ang-jk').value,
            kelas: document.getElementById('m-ang-kelas').value
          });
          App.showToast('Data anggota berhasil diperbarui.', 'success');
        } else {
          await ApiClient.request('createAnggota', {
            id_tahun: filterTahunId,
            nama: document.getElementById('m-ang-nama').value.trim(),
            jenis_kelamin: document.getElementById('m-ang-jk').value,
            kelas: document.getElementById('m-ang-kelas').value
          });
          App.showToast('Anggota baru berhasil ditambahkan.', 'success');
        }
        App.closeModal();
        await loadAnggota();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  // =========================================================================
  // EXCEL TEMPLATE DOWNLOAD, IMPORT PREVIEW & EXPORT
  // =========================================================================
  function downloadTemplateExcel() {
    if (typeof XLSX === 'undefined') {
      App.showToast('Library Excel (SheetJS) belum termuat.', 'error');
      return;
    }
    const wb = XLSX.utils.book_new();
    const dataRows = [
      ['No', 'Nama', 'Jenis Kelamin', 'Kelas'],
      [1, 'Ahmad Fauzi', 'Laki-laki', '7A'],
      [2, 'Siti Aminah', 'Perempuan', '7B'],
      [3, 'Bima Pratama', 'Laki-laki', 'DP-8'],
      [4, 'Nadia Putri', 'Perempuan', 'DP-9']
    ];
    const wsData = XLSX.utils.aoa_to_sheet(dataRows);
    wsData['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 16 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsData, 'Data_Anggota');

    const guideRows = [
      ['PETUNJUK PENGISIAN TEMPLATE ANGGOTA PRAMUKA'],
      ['1. Jangan mengubah nama header pada baris 1 (No, Nama, Jenis Kelamin, Kelas).'],
      ['2. Kolom Nama wajib diisi nama lengkap anggota.'],
      ['3. Kolom Jenis Kelamin isi dengan: Laki-laki atau Perempuan (boleh L / P).'],
      ['4. Kolom Kelas isi dengan salah satu: 7A, 7B, 7C, 7D, 7E, 7F, 7G, 7H, 7I, DP-8, DP-9.'],
      ['5. Hapus baris contoh sebelum atau sesudah mengisi data anggota sebenarnya.']
    ];
    const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
    wsGuide['!cols'] = [{ wch: 80 }];
    XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk_Pengisian');

    XLSX.writeFile(wb, 'Template_Import_Anggota_Kas_Pramuka.xlsx');
    App.showToast('Template Excel (.xlsx) berhasil diunduh.', 'success');
  }

  function normalizeJkClient(v) {
    const s = String(v || '').trim().toLowerCase();
    if (s === 'l' || s === 'laki-laki' || s === 'laki laki' || s === 'pria') return 'Laki-laki';
    if (s === 'p' || s === 'perempuan' || s === 'wanita') return 'Perempuan';
    return '';
  }

  function normalizeKelasClient(v) {
    let s = String(v || '').trim().toUpperCase().replace(/\s+/g, '');
    if (s === 'DP8') s = 'DP-8';
    if (s === 'DP9') s = 'DP-9';
    return window.KAS_PRAMUKA_CONFIG.KELAS_LIST.includes(s) ? s : '';
  }

  function openImportModal() {
    const targetTp = cachedTahunList.find((t) => t.id_tahun === filterTahunId);
    App.openModal('Import Data Anggota dari Excel (.xlsx)', `
      <p class="text-muted mb-2">Tahun pelajaran tujuan: <strong>${App.escapeHtml(targetTp ? targetTp.nama_tahun : '-')}</strong></p>
      <div class="form-group">
        <label class="form-label">Pilih File Excel (.xlsx)</label>
        <input type="file" id="import-xlsx-file" class="form-control" accept=".xlsx,.xls" />
      </div>
      <div id="import-preview-area"></div>
    `, true);

    document.getElementById('import-xlsx-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (evt) {
        try {
          const data = new Uint8Array(evt.target.result);
          const wb = XLSX.read(data, { type: 'array' });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          const rawRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });

          if (rawRows.length < 2) {
            document.getElementById('import-preview-area').innerHTML = `<p class="text-danger">File Excel kosong atau tidak memiliki baris data.</p>`;
            return;
          }

          // Cek duplikat dengan data yang sudah ada di tahun pelajaran ini
          const existingSet = new Set(
            cachedAnggota.map((a) => a.nama.trim().toLowerCase() + '|' + a.kelas.toUpperCase())
          );
          const inFileSet = new Set();
          const parsed = [];
          let validCount = 0;
          let errorCount = 0;
          let dupCount = 0;

          for (let i = 1; i < rawRows.length; i++) {
            const r = rawRows[i];
            if (!r || r.every((cell) => String(cell).trim() === '')) continue;

            const rowNum = i + 1;
            const nama = String(r[1] !== undefined ? r[1] : '').trim();
            const jkRaw = String(r[2] !== undefined ? r[2] : '').trim();
            const kelasRaw = String(r[3] !== undefined ? r[3] : '').trim();

            const jk = normalizeJkClient(jkRaw);
            const kelas = normalizeKelasClient(kelasRaw);
            const errs = [];
            if (!nama) errs.push('Nama kosong');
            if (!jk) errs.push('Jenis kelamin tidak valid (' + (jkRaw || 'kosong') + ')');
            if (!kelas) errs.push('Kelas tidak valid (' + (kelasRaw || 'kosong') + ')');

            let isDup = false;
            if (errs.length === 0) {
              const key = nama.toLowerCase() + '|' + kelas;
              if (existingSet.has(key) || inFileSet.has(key)) {
                isDup = true;
                dupCount++;
              } else {
                inFileSet.add(key);
                validCount++;
              }
            } else {
              errorCount++;
            }

            parsed.push({
              rowNumber: rowNum,
              nama: nama,
              jenis_kelamin: jk || jkRaw,
              kelas: kelas || kelasRaw,
              errors: errs,
              isDuplicate: isDup,
              isValid: errs.length === 0 && !isDup
            });
          }

          document.getElementById('import-preview-area').innerHTML = `
            <div class="flex-gap mb-2">
              <span class="badge badge-success">Valid & Siap: ${validCount}</span>
              <span class="badge badge-warning">Duplikat Dilewati: ${dupCount}</span>
              <span class="badge badge-danger">Error: ${errorCount}</span>
            </div>
            <div class="table-wrap" style="max-height:280px; overflow-y:auto;">
              <table>
                <thead>
                  <tr><th>Baris</th><th>Nama</th><th>Jenis Kelamin</th><th>Kelas</th><th>Status Validasi</th></tr>
                </thead>
                <tbody>
                  ${parsed.map((p) => `
                    <tr>
                      <td>${p.rowNumber}</td>
                      <td>${App.escapeHtml(p.nama || '-')}</td>
                      <td>${App.escapeHtml(p.jenis_kelamin || '-')}</td>
                      <td>${App.escapeHtml(p.kelas || '-')}</td>
                      <td>
                        ${p.isValid ? '<span class="badge badge-success">Valid</span>' : ''}
                        ${p.isDuplicate ? '<span class="badge badge-warning">Duplikat (dilewati)</span>' : ''}
                        ${p.errors.length > 0 ? `<span class="badge badge-danger">${App.escapeHtml(p.errors.join(', '))}</span>` : ''}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div class="flex-gap mt-2" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal Import</button>
              <button type="button" class="btn btn-primary" id="btn-confirm-import" ${validCount === 0 ? 'disabled' : ''}>
                Lanjutkan Import (${validCount} Anggota Valid)
              </button>
            </div>
          `;

          document.getElementById('btn-confirm-import')?.addEventListener('click', async () => {
            const validRows = parsed.filter((p) => p.isValid).map((p) => ({
              rowNumber: p.rowNumber,
              nama: p.nama,
              jenis_kelamin: p.jenis_kelamin,
              kelas: p.kelas
            }));
            App.setLoading(true, 'Mengimpor data anggota ke database...');
            try {
              const res = await ApiClient.request('importAnggotaBatch', {
                id_tahun: filterTahunId,
                rows: validRows
              });
              App.closeModal();
              App.showToast(res.message, 'success');
              await loadAnggota();
            } catch (err) {
              App.showToast(err.message, 'error');
            } finally {
              App.setLoading(false);
            }
          });
        } catch (err) {
          document.getElementById('import-preview-area').innerHTML = `<p class="text-danger">Gagal membaca file Excel: ${App.escapeHtml(err.message)}</p>`;
        }
      };
      reader.readAsArrayBuffer(file);
    });
  }

  function exportAnggotaExcel() {
    if (typeof XLSX === 'undefined') {
      App.showToast('Library Excel belum termuat.', 'error');
      return;
    }
    const idn = App.state.identitas || {};
    const tp = cachedTahunList.find((t) => t.id_tahun === filterTahunId);
    const tpName = tp ? tp.nama_tahun : '-';

    const rows = [
      [idn.nama_sekolah || 'KAS PRAMUKA'],
      [(idn.nama_gudep || 'Gugus Depan') + ' (' + (idn.nomor_gudep || '-') + ')'],
      ['DAFTAR ANGGOTA PRAMUKA - TAHUN PELAJARAN ' + tpName + (filterKelas ? ' - KELAS ' + filterKelas : '')],
      [],
      ['No', 'ID Anggota', 'Nama Lengkap', 'Jenis Kelamin', 'Kelas', 'Status']
    ];
    cachedAnggota.forEach((a, i) => {
      rows.push([i + 1, a.id_anggota, a.nama, a.jenis_kelamin, a.kelas, a.status]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 6 }, { wch: 24 }, { wch: 30 }, { wch: 15 }, { wch: 10 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Data_Anggota');
    const fname = `Data_Anggota_Pramuka_${tpName.replace('/', '-')}${filterKelas ? '_' + filterKelas : ''}.xlsx`;
    XLSX.writeFile(wb, fname);
    App.showToast('Data anggota berhasil diekspor ke ' + fname, 'success');
  }

  App.registerView('anggota', loadAnggota);
})();
