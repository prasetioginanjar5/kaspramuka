/**
 * kas-mingguan.js
 * Modul Dashboard User (Penarik Kas) yang terbatas hari ini + Modul Penarikan Kas Mingguan.
 */

(function () {
  let selectedKelas = '';
  let selectedPeriodeId = '';
  let searchQuery = '';

  // =========================================================================
  // 1. DASHBOARD USER (PENARIK KAS) — HANYA DATA HARI INI
  // =========================================================================
  async function loadUserDashboard() {
    const el = document.getElementById('view-user-dashboard');
    App.setLoading(true, 'Memuat ringkasan penarikan hari ini...');
    try {
      const res = await ApiClient.request('getUserDashboard');
      const r = res.ringkasan_hari_ini;
      const tglStr = App.formatTanggalId(res.tanggal_penarikan);

      el.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Beranda Penarik Kas</h2>
            <p class="text-muted">Tanggal Penarikan: <strong>${App.escapeHtml(tglStr)}</strong> • Tahun Pelajaran <strong>${App.escapeHtml(res.tahun_pelajaran.nama_tahun)}</strong></p>
          </div>
          <div class="flex-gap">
            <button type="button" class="btn btn-primary" onclick="App.navigate('kas-mingguan')">💵 Tarik Kas Mingguan</button>
            <button type="button" class="btn btn-gold" onclick="App.navigate('insidental')">🎟️ Tarik Iuran Insidental</button>
          </div>
        </div>

        <div class="card mb-2" style="background: var(--scout-gold-100); border-color: #FCD34D;">
          <div style="font-size:0.88rem; color: var(--warning-text); font-weight:600;">
            Periode Aktif: ${App.escapeHtml(res.periode_aktif.label_periode)} — Nominal: <strong>${App.formatRupiah(res.periode_aktif.nominal_berlaku)}</strong>/anggota
          </div>
        </div>

        <div class="stats-grid mb-3">
          <div class="stat-card success">
            <div class="stat-label">Anggota Membayar Hari Ini</div>
            <div class="stat-value">${r.anggota_membayar_hari_ini} orang</div>
            <div class="stat-sub">Tercatat pada ${App.escapeHtml(tglStr)}</div>
          </div>
          <div class="stat-card danger">
            <div class="stat-label">Belum Bayar Periode Aktif</div>
            <div class="stat-value">${r.anggota_belum_bayar_periode_aktif} orang</div>
            <div class="stat-sub">Kas mingguan minggu ini</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Kas Mingguan Hari Ini</div>
            <div class="stat-value">${App.formatRupiah(r.total_kas_mingguan_hari_ini)}</div>
            <div class="stat-sub">${res.rincian_kas_hari_ini.length} transaksi</div>
          </div>
          <div class="stat-card gold">
            <div class="stat-label">Iuran Insidental Hari Ini</div>
            <div class="stat-value">${App.formatRupiah(r.total_iuran_insidental_hari_ini)}</div>
            <div class="stat-sub">${res.rincian_insidental_hari_ini.length} transaksi</div>
          </div>
          <div class="stat-card success" style="border-left-width:6px;">
            <div class="stat-label">Total Uang Diterima Hari Ini</div>
            <div class="stat-value" style="color:var(--success-text);">${App.formatRupiah(r.total_uang_hari_ini)}</div>
            <div class="stat-sub">Khusus penarikan hari ini</div>
          </div>
        </div>

        <div class="form-grid form-grid-2">
          <div class="card">
            <h3 class="card-title">Rincian Kas Mingguan Hari Ini</h3>
            ${renderTodayTable(res.rincian_kas_hari_ini, 'Belum ada pembayaran kas mingguan hari ini.')}
          </div>
          <div class="card">
            <h3 class="card-title">Rincian Iuran Insidental Hari Ini</h3>
            ${renderTodayTable(res.rincian_insidental_hari_ini, 'Belum ada pembayaran iuran insidental hari ini.')}
          </div>
        </div>
      `;
    } catch (err) {
      App.showToast(err.message, 'error');
    } finally {
      App.setLoading(false);
    }
  }

  function renderTodayTable(rows, emptyMsg) {
    if (!rows || rows.length === 0) {
      return `<p class="text-muted">${emptyMsg}</p>`;
    }
    return `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama Anggota</th>
              <th>Kelas</th>
              <th class="text-right">Nominal</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td><strong>${App.escapeHtml(r.nama_anggota)}</strong><br><span class="text-muted" style="font-size:0.75rem;">${App.escapeHtml(r.tanggal_waktu.substring(11, 16))} WIB</span></td>
                <td><span class="badge badge-brown">${App.escapeHtml(r.kelas)}</span></td>
                <td class="text-right fw-bold">${App.formatRupiah(r.nominal)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // 2. PENARIKAN KAS MINGGUAN
  // =========================================================================
  async function loadKasMingguan() {
    const el = document.getElementById('view-kas-mingguan');
    App.setLoading(true, 'Memuat data kas mingguan...');
    try {
      const pRes = await ApiClient.request('getActivePeriodsForUser');
      if (!selectedPeriodeId && pRes.current_periode) {
        selectedPeriodeId = pRes.current_periode.id_periode;
      }

      const dataRes = await ApiClient.request('getAnggotaForPenarikan', {
        id_periode: selectedPeriodeId,
        kelas: selectedKelas,
        search: searchQuery
      });

      const periode = dataRes.periode;
      const anggota = dataRes.anggota || [];
      const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;

      const lunasCount = anggota.filter((a) => a.status_bayar === 'LUNAS').length;
      const belumCount = anggota.length - lunasCount;

      el.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Penarikan Kas Mingguan</h2>
            <p class="text-muted">Tahun Pelajaran <strong>${App.escapeHtml(pRes.tahun_pelajaran.nama_tahun)}</strong> • Nominal: <strong>${App.formatRupiah(periode.nominal_berlaku)}</strong>/minggu</p>
          </div>
          <div style="min-width:260px;">
            <select id="kas-periode-select" class="form-control">
              ${pRes.periode_list.map((p) => `
                <option value="${App.escapeHtml(p.id_periode)}" ${p.id_periode === periode.id_periode ? 'selected' : ''}>
                  ${App.escapeHtml(p.label_periode)} (${App.formatRupiah(p.nominal_berlaku)})
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="card mb-2">
          <div class="chip-bar" id="kas-kelas-chips">
            <button type="button" class="chip ${selectedKelas === '' ? 'active' : ''}" data-kelas="">Semua Kelas</button>
            ${kelasList.map((k) => `
              <button type="button" class="chip ${selectedKelas === k ? 'active' : ''}" data-kelas="${k}">${k}</button>
            `).join('')}
          </div>
          <div class="flex-between">
            <input type="search" id="kas-search-input" class="form-control" style="max-width:340px;" placeholder="Cari nama anggota..." value="${App.escapeHtml(searchQuery)}" />
            <div class="flex-gap">
              <span class="badge badge-lunas">LUNAS: ${lunasCount}</span>
              <span class="badge badge-belum">BELUM BAYAR: ${belumCount}</span>
            </div>
          </div>
        </div>

        <div class="member-pay-list">
          ${anggota.length === 0 ? '<div class="card"><p class="text-muted">Tidak ada anggota aktif yang cocok dengan filter.</p></div>' : ''}
          ${anggota.map((a) => {
            const isLunas = a.status_bayar === 'LUNAS';
            return `
              <div class="member-pay-item ${isLunas ? 'lunas' : ''}">
                <div>
                  <div style="font-weight:700; font-size:0.96rem;">${App.escapeHtml(a.nama)}</div>
                  <div class="flex-gap mt-1">
                    <span class="badge badge-brown">${App.escapeHtml(a.kelas)}</span>
                    <span class="badge ${isLunas ? 'badge-lunas' : 'badge-belum'}">${isLunas ? 'LUNAS' : 'BELUM BAYAR'}</span>
                  </div>
                  ${isLunas && a.pembayaran ? `<div class="text-muted" style="font-size:0.75rem; margin-top:4px;">Petugas: ${App.escapeHtml(a.pembayaran.nama_petugas)}</div>` : ''}
                </div>
                <div>
                  ${isLunas
                    ? `<button type="button" class="btn btn-outline btn-sm" disabled>Sudah Lunas</button>`
                    : `<button type="button" class="btn btn-success btn-bayar-kas" data-id="${App.escapeHtml(a.id_anggota)}" data-nama="${App.escapeHtml(a.nama)}" data-kelas="${App.escapeHtml(a.kelas)}" data-nominal="${periode.nominal_berlaku}">
                        SIMPAN PEMBAYARAN
                      </button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      document.getElementById('kas-periode-select')?.addEventListener('change', (e) => {
        selectedPeriodeId = e.target.value;
        loadKasMingguan();
      });

      document.querySelectorAll('#kas-kelas-chips .chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          selectedKelas = chip.getAttribute('data-kelas');
          loadKasMingguan();
        });
      });

      let searchTimer = null;
      document.getElementById('kas-search-input')?.addEventListener('input', (e) => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          searchQuery = e.target.value;
          loadKasMingguan();
        }, 350);
      });

      document.querySelectorAll('.btn-bayar-kas').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idAnggota = btn.getAttribute('data-id');
          const nama = btn.getAttribute('data-nama');
          const kelas = btn.getAttribute('data-kelas');
          const nom = btn.getAttribute('data-nominal');

          if (!App.confirmDialog(`Catat pembayaran kas mingguan untuk ${nama} (${kelas}) sebesar ${App.formatRupiah(nom)}?`)) {
            return;
          }

          btn.disabled = true;
          btn.textContent = 'Menyimpan...';
          const idempKey = App.newIdempotencyKey();

          try {
            const res = await ApiClient.request('bayarKasMingguan', {
              id_anggota: idAnggota,
              id_periode: selectedPeriodeId,
              idempotency_key: idempKey
            });
            App.showToast(res.message || 'Pembayaran berhasil disimpan.', 'success');
            await loadKasMingguan();
          } catch (err) {
            App.showToast(err.message, 'error');
            await loadKasMingguan();
          }
        });
      });
    } catch (err) {
      App.showToast(err.message, 'error');
    } finally {
      App.setLoading(false);
    }
  }

  App.registerView('user-dashboard', loadUserDashboard);
  App.registerView('kas-mingguan', loadKasMingguan);
})();
