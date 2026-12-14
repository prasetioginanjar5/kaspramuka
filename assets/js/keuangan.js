/**
 * keuangan.js
 * Modul Pemasukan & Pengeluaran (Khusus Admin):
 * Tambah Pemasukan Lainnya, CRUD Pengeluaran, dan Koreksi/Pembatalan tercatat tanpa hapus permanen.
 */

(function () {
  let selectedTahunId = '';

  async function loadKeuangan() {
    const el = document.getElementById('view-keuangan');
    App.setLoading(true, 'Memuat data keuangan...');
    try {
      const tpRes = await ApiClient.request('listTahunPelajaran');
      const tpList = tpRes.tahun_pelajaran || [];
      if (!selectedTahunId) {
        const activeTp = tpList.find((t) => t.is_aktif) || tpList[0];
        selectedTahunId = activeTp ? activeTp.id_tahun : '';
      }

      const [dashRes, trxRes, outRes] = await Promise.all([
        ApiClient.request('getAdminDashboard', { id_tahun: selectedTahunId }),
        ApiClient.request('listTransaksi', { id_tahun: selectedTahunId }),
        ApiClient.request('listPengeluaran', { id_tahun: selectedTahunId })
      ]);

      const k = dashRes.keuangan;
      const transaksi = trxRes.transaksi || [];
      const pengeluaran = outRes.pengeluaran || [];

      el.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Pemasukan & Pengeluaran</h2>
            <p class="text-muted">Pemasukan kas mingguan & iuran insidental tercatat otomatis dari transaksi</p>
          </div>
          <div class="flex-gap">
            <select id="keu-filter-tahun" class="form-control" style="width:auto;">
              ${tpList.map((t) => `<option value="${t.id_tahun}" ${t.id_tahun === selectedTahunId ? 'selected' : ''}>TP ${App.escapeHtml(t.nama_tahun)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-success btn-sm" id="btn-add-pemasukan">+ Pemasukan Lainnya</button>
            <button type="button" class="btn btn-danger btn-sm" id="btn-add-pengeluaran">+ Catat Pengeluaran</button>
          </div>
        </div>

        <div class="stats-grid mb-3">
          <div class="stat-card">
            <div class="stat-label">Kas Mingguan</div>
            <div class="stat-value">${App.formatRupiah(k.total_kas_mingguan)}</div>
          </div>
          <div class="stat-card gold">
            <div class="stat-label">Iuran Insidental</div>
            <div class="stat-value">${App.formatRupiah(k.total_iuran_insidental)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Pemasukan Lainnya</div>
            <div class="stat-value">${App.formatRupiah(k.total_pemasukan_lain)}</div>
          </div>
          <div class="stat-card success">
            <div class="stat-label">Total Pemasukan</div>
            <div class="stat-value">${App.formatRupiah(k.total_pemasukan)}</div>
          </div>
          <div class="stat-card danger">
            <div class="stat-label">Total Pengeluaran</div>
            <div class="stat-value">${App.formatRupiah(k.total_pengeluaran)}</div>
          </div>
          <div class="stat-card success" style="border-left-width:6px;">
            <div class="stat-label">Saldo Akhir</div>
            <div class="stat-value" style="color:var(--success-text);">${App.formatRupiah(k.saldo_akhir)}</div>
          </div>
        </div>

        <div class="card mb-3">
          <h3 class="card-title">Daftar Pengeluaran</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID & Tanggal</th>
                  <th>Kategori</th>
                  <th>Keterangan & Penerima</th>
                  <th class="text-right">Jumlah</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${pengeluaran.length === 0 ? '<tr><td colspan="6" class="text-center text-muted">Belum ada pengeluaran tercatat.</td></tr>' : pengeluaran.map((p) => `
                  <tr>
                    <td>
                      <div style="font-size:0.75rem; color:var(--text-muted);">${App.escapeHtml(p.id_pengeluaran)}</div>
                      <strong>${App.formatTanggalId(p.tanggal_pengeluaran)}</strong>
                    </td>
                    <td><span class="badge badge-brown">${App.escapeHtml(p.kategori)}</span></td>
                    <td>
                      <div>${App.escapeHtml(p.keterangan)}</div>
                      <div class="text-muted" style="font-size:0.78rem;">Penerima: ${App.escapeHtml(p.penerima)} • Admin: ${App.escapeHtml(p.nama_admin)}</div>
                    </td>
                    <td class="text-right fw-bold">${App.formatRupiah(p.jumlah)}</td>
                    <td><span class="badge ${p.status_pengeluaran === 'SAH' ? 'badge-success' : 'badge-danger'}">${p.status_pengeluaran}</span></td>
                    <td>
                      ${p.status_pengeluaran === 'SAH' ? `
                        <div class="flex-gap">
                          <button type="button" class="btn btn-outline btn-sm btn-edit-out" data-id="${p.id_pengeluaran}">Edit</button>
                          <button type="button" class="btn btn-danger btn-sm btn-koreksi-out" data-id="${p.id_pengeluaran}">Batalkan</button>
                        </div>
                      ` : '<span class="text-muted">Dibatalkan</span>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">Riwayat Transaksi Pemasukan Terbaru (Maks. 50 Terakhir)</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Jenis</th>
                  <th>Anggota / Referensi</th>
                  <th class="text-right">Nominal</th>
                  <th>Petugas</th>
                  <th>Status</th>
                  <th>Koreksi</th>
                </tr>
              </thead>
              <tbody>
                ${transaksi.length === 0 ? '<tr><td colspan="7" class="text-center text-muted">Belum ada transaksi pemasukan.</td></tr>' : transaksi.slice(0, 50).map((t) => `
                  <tr>
                    <td>${App.formatTanggalId(t.tanggal_ymd)}<div class="text-muted" style="font-size:0.72rem;">${App.escapeHtml(t.id_transaksi)}</div></td>
                    <td><span class="badge badge-info">${App.escapeHtml(t.jenis_transaksi)}</span></td>
                    <td>
                      <strong>${App.escapeHtml(t.nama_anggota || t.label_referensi)}</strong>
                      ${t.kelas ? `<span class="badge badge-brown">${App.escapeHtml(t.kelas)}</span>` : ''}
                      <div class="text-muted" style="font-size:0.76rem;">${App.escapeHtml(t.keterangan)}</div>
                    </td>
                    <td class="text-right fw-bold">${App.formatRupiah(t.nominal)}</td>
                    <td>${App.escapeHtml(t.nama_petugas)}</td>
                    <td><span class="badge ${t.status_transaksi === 'SAH' ? 'badge-success' : 'badge-danger'}">${t.status_transaksi}</span></td>
                    <td>
                      ${t.status_transaksi === 'SAH'
                        ? `<button type="button" class="btn btn-outline btn-sm btn-koreksi-trx" data-id="${t.id_transaksi}">Koreksi</button>`
                        : '<span class="text-muted">Dibatalkan</span>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('keu-filter-tahun')?.addEventListener('change', (e) => {
        selectedTahunId = e.target.value;
        loadKeuangan();
      });
      document.getElementById('btn-add-pemasukan')?.addEventListener('click', openPemasukanModal);
      document.getElementById('btn-add-pengeluaran')?.addEventListener('click', () => openPengeluaranModal(null));

      document.querySelectorAll('.btn-edit-out').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = pengeluaran.find((x) => x.id_pengeluaran === btn.getAttribute('data-id'));
          if (item) openPengeluaranModal(item);
        });
      });

      document.querySelectorAll('.btn-koreksi-out').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const alasan = prompt('Masukkan alasan pembatalan pengeluaran (tercatat di log aktivitas):');
          if (!alasan || !alasan.trim()) return;
          App.setLoading(true);
          try {
            const res = await ApiClient.request('koreksiPengeluaran', {
              id_pengeluaran: btn.getAttribute('data-id'),
              alasan: alasan.trim()
            });
            App.showToast(res.message, 'success');
            await loadKeuangan();
          } catch (err) {
            App.showToast(err.message, 'error');
          } finally {
            App.setLoading(false);
          }
        });
      });

      document.querySelectorAll('.btn-koreksi-trx').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const alasan = prompt('Masukkan alasan koreksi/pembatalan transaksi (histori tetap tercatat):');
          if (!alasan || !alasan.trim()) return;
          App.setLoading(true);
          try {
            const res = await ApiClient.request('koreksiTransaksi', {
              id_transaksi: btn.getAttribute('data-id'),
              alasan: alasan.trim()
            });
            App.showToast(res.message, 'success');
            await loadKeuangan();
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

  function openPemasukanModal() {
    App.openModal('Catat Pemasukan Lainnya', `
      <form id="form-pemasukan-lain">
        <div class="form-group">
          <label class="form-label">Sumber Pemasukan</label>
          <input type="text" id="in-sumber" class="form-control" placeholder="Contoh: Dana Sekolah / Donatur / Usaha Dana" required />
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-group">
            <label class="form-label">Tanggal</label>
            <input type="date" id="in-tgl" class="form-control" value="${App.state.serverToday}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Nominal (Rp)</label>
            <input type="number" id="in-nom" class="form-control" min="500" step="500" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan</label>
          <textarea id="in-ket" class="form-control" rows="2" required></textarea>
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-success">Simpan Pemasukan</button>
        </div>
      </form>
    `);

    document.getElementById('form-pemasukan-lain').addEventListener('submit', async (e) => {
      e.preventDefault();
      App.setLoading(true);
      try {
        await ApiClient.request('createPemasukanLain', {
          id_tahun: selectedTahunId,
          sumber: document.getElementById('in-sumber').value.trim(),
          tanggal_ymd: document.getElementById('in-tgl').value,
          nominal: Number(document.getElementById('in-nom').value),
          keterangan: document.getElementById('in-ket').value.trim(),
          idempotency_key: App.newIdempotencyKey()
        });
        App.closeModal();
        App.showToast('Pemasukan lainnya berhasil dicatat.', 'success');
        await loadKeuangan();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  function openPengeluaranModal(item) {
    const isEdit = Boolean(item);
    App.openModal(isEdit ? 'Edit Pengeluaran' : 'Catat Pengeluaran Baru', `
      <form id="form-pengeluaran">
        <div class="form-grid form-grid-2">
          <div class="form-group">
            <label class="form-label">Tanggal Pengeluaran</label>
            <input type="date" id="out-tgl" class="form-control" value="${isEdit ? item.tanggal_pengeluaran : App.state.serverToday}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <input type="text" id="out-kat" class="form-control" placeholder="Contoh: Perlengkapan / Konsumsi / Lomba" value="${isEdit ? App.escapeHtml(item.kategori) : ''}" required />
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-group">
            <label class="form-label">Jumlah Uang (Rp)</label>
            <input type="number" id="out-jml" class="form-control" min="500" step="500" value="${isEdit ? item.jumlah : ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Penerima / Pihak Terkait</label>
            <input type="text" id="out-pen" class="form-control" value="${isEdit ? App.escapeHtml(item.penerima) : ''}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Keterangan Pengeluaran</label>
          <textarea id="out-ket" class="form-control" rows="2" required>${isEdit ? App.escapeHtml(item.keterangan) : ''}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan Tambahan</label>
          <input type="text" id="out-cat" class="form-control" value="${isEdit ? App.escapeHtml(item.catatan) : ''}" />
        </div>
        <div class="flex-gap mt-2" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline" onclick="App.closeModal()">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}</button>
        </div>
      </form>
    `);

    document.getElementById('form-pengeluaran').addEventListener('submit', async (e) => {
      e.preventDefault();
      App.setLoading(true);
      try {
        const payload = {
          id_tahun: selectedTahunId,
          tanggal_pengeluaran: document.getElementById('out-tgl').value,
          kategori: document.getElementById('out-kat').value.trim(),
          jumlah: Number(document.getElementById('out-jml').value),
          penerima: document.getElementById('out-pen').value.trim(),
          keterangan: document.getElementById('out-ket').value.trim(),
          catatan: document.getElementById('out-cat').value.trim()
        };
        if (isEdit) {
          payload.id_pengeluaran = item.id_pengeluaran;
          await ApiClient.request('updatePengeluaran', payload);
          App.showToast('Pengeluaran berhasil diperbarui.', 'success');
        } else {
          await ApiClient.request('createPengeluaran', payload);
          App.showToast('Pengeluaran berhasil dicatat.', 'success');
        }
        App.closeModal();
        await loadKeuangan();
      } catch (err) {
        App.showToast(err.message, 'error');
      } finally {
        App.setLoading(false);
      }
    });
  }

  App.registerView('keuangan', loadKeuangan);
})();
