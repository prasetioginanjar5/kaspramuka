/**
 * laporan.js
 * Dashboard Admin (dengan grafik Chart.js) + Sistem Laporan & Export Excel (.xlsx) asli.
 */

(function () {
  let dashTahunId = '';
  let dashKelas = '';
  let dashBulan = '';
  let barChartInstance = null;
  let pieChartInstance = null;

  // =========================================================================
  // 1. DASHBOARD ADMIN
  // =========================================================================
  async function loadAdminDashboard() {
    const el = document.getElementById('view-admin-dashboard');
    App.setLoading(true, 'Memuat Dashboard Admin...');
    try {
      const tpRes = await ApiClient.request('listTahunPelajaran');
      const tpList = tpRes.tahun_pelajaran || [];
      if (!dashTahunId) {
        const activeTp = tpList.find((t) => t.is_aktif) || tpList[0];
        dashTahunId = activeTp ? activeTp.id_tahun : '';
      }

      const res = await ApiClient.request('getAdminDashboard', {
        id_tahun: dashTahunId,
        kelas: dashKelas,
        bulan: dashBulan
      });

      const idn = res.identitas;
      const st = res.statistik_anggota;
      const rm = res.rekap_minggu_berjalan;
      const k = res.keuangan;
      const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;

      el.innerHTML = `
        <div class="card mb-2" style="background: linear-gradient(120deg, #3E2723, #5D4037); color:#FFFFFF;">
          <div class="flex-between">
            <div>
              <div style="font-size:0.8rem; color:#FDE68A; font-weight:700;">DASHBOARD PEMBINA / ADMIN</div>
              <h2 style="font-size:1.35rem; font-weight:800; margin-top:2px;">${App.escapeHtml(idn.nama_sekolah)}</h2>
              <div style="font-size:0.88rem; color:#E7E5E4;">
                ${App.escapeHtml(idn.nama_gudep)} (${App.escapeHtml(idn.nomor_gudep)}) • Tahun Pelajaran: <strong>${App.escapeHtml(res.tahun_pelajaran ? res.tahun_pelajaran.nama_tahun : '-')}</strong>
              </div>
            </div>
            <div class="flex-gap">
              <select id="dash-filter-tahun" class="form-control" style="width:auto; min-width:140px;">
                ${tpList.map((t) => `<option value="${t.id_tahun}" ${t.id_tahun === dashTahunId ? 'selected' : ''}>TP ${App.escapeHtml(t.nama_tahun)}</option>`).join('')}
              </select>
              <select id="dash-filter-kelas" class="form-control" style="width:auto;">
                <option value="">Semua Kelas</option>
                ${kelasList.map((kl) => `<option value="${kl}" ${dashKelas === kl ? 'selected' : ''}>${kl}</option>`).join('')}
              </select>
              <input type="month" id="dash-filter-bulan" class="form-control" style="width:auto;" value="${App.escapeHtml(dashBulan)}" />
            </div>
          </div>
        </div>

        <div class="stats-grid mb-2">
          <div class="stat-card">
            <div class="stat-label">Anggota Aktif</div>
            <div class="stat-value">${st.total_aktif}</div>
            <div class="stat-sub">L: ${st.laki_laki} • P: ${st.perempuan}</div>
          </div>
          <div class="stat-card gold">
            <div class="stat-label">Kas Minggu Berjalan</div>
            <div class="stat-value">${rm.sudah_bayar} / ${st.total_aktif}</div>
            <div class="stat-sub">Lunas: ${rm.sudah_bayar} • Belum: ${rm.belum_bayar}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Pemasukan Kas Mingguan</div>
            <div class="stat-value">${App.formatRupiah(k.total_kas_mingguan)}</div>
          </div>
          <div class="stat-card gold">
            <div class="stat-label">Pemasukan Iuran Insidental</div>
            <div class="stat-value">${App.formatRupiah(k.total_iuran_insidental)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Pemasukan Lainnya</div>
            <div class="stat-value">${App.formatRupiah(k.total_pemasukan_lain)}</div>
          </div>
          <div class="stat-card danger">
            <div class="stat-label">Total Pengeluaran</div>
            <div class="stat-value">${App.formatRupiah(k.total_pengeluaran)}</div>
          </div>
          <div class="stat-card success" style="border-left-width:6px;">
            <div class="stat-label">Saldo Kas Saat Ini</div>
            <div class="stat-value" style="color:var(--success-text);">${App.formatRupiah(k.saldo_akhir)}</div>
          </div>
        </div>

        <div class="charts-grid mb-2">
          <div class="card">
            <h3 class="card-title">Grafik Pemasukan vs Pengeluaran Bulanan</h3>
            <canvas id="chart-bulanan" height="140"></canvas>
          </div>
          <div class="card">
            <h3 class="card-title">Komposisi Anggota per Kelas</h3>
            <canvas id="chart-kelas" height="200"></canvas>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">Jumlah Anggota Aktif per Kelas</h3>
          <div class="flex-gap">
            ${kelasList.map((kl) => `<span class="badge badge-brown">${kl}: <strong>${st.per_kelas[kl] || 0}</strong></span>`).join('')}
          </div>
        </div>
      `;

      document.getElementById('dash-filter-tahun')?.addEventListener('change', (e) => { dashTahunId = e.target.value; loadAdminDashboard(); });
      document.getElementById('dash-filter-kelas')?.addEventListener('change', (e) => { dashKelas = e.target.value; loadAdminDashboard(); });
      document.getElementById('dash-filter-bulan')?.addEventListener('change', (e) => { dashBulan = e.target.value; loadAdminDashboard(); });

      renderDashboardCharts(res.chart_bulanan || [], st.per_kelas || {});
    } catch (err) {
      App.showToast(err.message, 'error');
    } finally {
      App.setLoading(false);
    }
  }

  function renderDashboardCharts(chartBulanan, perKelas) {
    if (typeof Chart === 'undefined') return;
    if (barChartInstance) barChartInstance.destroy();
    if (pieChartInstance) pieChartInstance.destroy();

    const ctxBar = document.getElementById('chart-bulanan');
    if (ctxBar) {
      barChartInstance = new Chart(ctxBar, {
        type: 'bar',
        data: {
          labels: chartBulanan.length ? chartBulanan.map((c) => c.bulan) : ['Belum ada data'],
          datasets: [
            { label: 'Pemasukan', data: chartBulanan.length ? chartBulanan.map((c) => c.pemasukan) : [0], backgroundColor: '#059669' },
            { label: 'Pengeluaran', data: chartBulanan.length ? chartBulanan.map((c) => c.pengeluaran) : [0], backgroundColor: '#DC2626' }
          ]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
      });
    }

    const ctxPie = document.getElementById('chart-kelas');
    if (ctxPie) {
      const labels = Object.keys(perKelas).filter((k) => perKelas[k] > 0);
      const values = labels.map((k) => perKelas[k]);
      pieChartInstance = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
          labels: labels.length ? labels : ['Kosong'],
          datasets: [{
            data: values.length ? values : [1],
            backgroundColor: ['#5D4037', '#D97706', '#059669', '#2563EB', '#7C3AED', '#DB2777', '#0D9488', '#EA580C', '#4B5563', '#B45309', '#3E2723']
          }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
      });
    }
  }

  // =========================================================================
  // 2. HALAMAN LAPORAN & EXPORT XLSX (8 JENIS EXPORT)
  // =========================================================================
  let lapState = {
    id_tahun: '',
    jenis_laporan: 'KEUANGAN',
    id_periode: '',
    id_iuran: '',
    kelas: '',
    jenis_kelamin: '',
    bulan: '',
    start_date: '',
    end_date: '',
    jenis_transaksi: ''
  };
  let lastReportData = null;

  async function loadLaporan() {
    const el = document.getElementById('view-laporan');
    App.setLoading(true, 'Memuat laporan keuangan...');
    try {
      const tpRes = await ApiClient.request('listTahunPelajaran');
      const tpList = tpRes.tahun_pelajaran || [];
      if (!lapState.id_tahun) {
        const activeTp = tpList.find((t) => t.is_aktif) || tpList[0];
        lapState.id_tahun = activeTp ? activeTp.id_tahun : '';
      }

      const [perRes, iurRes, lapRes] = await Promise.all([
        ApiClient.request('listPeriodeMingguan', { id_tahun: lapState.id_tahun }),
        ApiClient.request('listIuranInsidental', { id_tahun: lapState.id_tahun }),
        ApiClient.request('getLaporan', lapState)
      ]);

      lastReportData = lapRes;
      const periodList = perRes.periode || [];
      const iuranList = iurRes.iuran || [];
      const kelasList = window.KAS_PRAMUKA_CONFIG.KELAS_LIST;
      const r = lapRes.ringkasan;
      const idn = lapRes.identitas;

      el.innerHTML = `
        <div class="print-header">
          <h2>${App.escapeHtml(idn.nama_sekolah)}</h2>
          <p>${App.escapeHtml(idn.nama_gudep)} • Nomor Gudep: ${App.escapeHtml(idn.nomor_gudep)}</p>
          <p>${App.escapeHtml(idn.alamat_gudep)} | Tahun Pelajaran: ${App.escapeHtml(lapRes.tahun_pelajaran ? lapRes.tahun_pelajaran.nama_tahun : '-')}</p>
        </div>

        <div class="flex-between mb-2 no-print">
          <div>
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--scout-brown-800);">Laporan & Export Excel (.xlsx)</h2>
            <p class="text-muted">Laporan keuangan terpisah per tahun pelajaran dengan export .xlsx asli</p>
          </div>
          <div class="flex-gap">
            <button type="button" class="btn btn-outline btn-sm" onclick="window.print()">🖨️ Cetak Laporan</button>
            <button type="button" class="btn btn-success btn-sm" id="btn-export-laporan-xlsx">📥 Export Excel (.xlsx)</button>
          </div>
        </div>

        <div class="card mb-2 no-print">
          <div class="form-grid form-grid-3">
            <div class="form-group">
              <label class="form-label">Jenis Laporan</label>
              <select id="lap-jenis" class="form-control">
                <option value="KEUANGAN" ${lapState.jenis_laporan === 'KEUANGAN' ? 'selected' : ''}>Laporan Keuangan Keseluruhan</option>
                <option value="KAS_MINGGUAN" ${lapState.jenis_laporan === 'KAS_MINGGUAN' ? 'selected' : ''}>Rekap Kas Mingguan</option>
                <option value="IURAN_INSIDENTAL" ${lapState.jenis_laporan === 'IURAN_INSIDENTAL' ? 'selected' : ''}>Rekap Iuran Insidental</option>
                <option value="PEMASUKAN" ${lapState.jenis_laporan === 'PEMASUKAN' ? 'selected' : ''}>Laporan Pemasukan</option>
                <option value="PENGELUARAN" ${lapState.jenis_laporan === 'PENGELUARAN' ? 'selected' : ''}>Laporan Pengeluaran</option>
                <option value="REKAP_KELAS" ${lapState.jenis_laporan === 'REKAP_KELAS' ? 'selected' : ''}>Rekap Pembayaran per Kelas</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Tahun Pelajaran</label>
              <select id="lap-tahun" class="form-control">
                ${tpList.map((t) => `<option value="${t.id_tahun}" ${t.id_tahun === lapState.id_tahun ? 'selected' : ''}>${App.escapeHtml(t.nama_tahun)} ${t.is_aktif ? '(Aktif)' : '(Arsip)'}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Kelas</label>
              <select id="lap-kelas" class="form-control">
                <option value="">Semua Kelas</option>
                ${kelasList.map((k) => `<option value="${k}" ${lapState.kelas === k ? 'selected' : ''}>${k}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Bulan</label>
              <input type="month" id="lap-bulan" class="form-control" value="${App.escapeHtml(lapState.bulan)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Dari Tanggal</label>
              <input type="date" id="lap-start" class="form-control" value="${App.escapeHtml(lapState.start_date)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Sampai Tanggal</label>
              <input type="date" id="lap-end" class="form-control" value="${App.escapeHtml(lapState.end_date)}" />
            </div>
          </div>

          <div class="form-grid form-grid-3 mt-1">
            ${lapState.jenis_laporan === 'KAS_MINGGUAN' ? `
              <div class="form-group">
                <label class="form-label">Periode Minggu</label>
                <select id="lap-periode" class="form-control">
                  ${periodList.map((p) => `<option value="${p.id_periode}" ${p.id_periode === lapState.id_periode ? 'selected' : ''}>${App.escapeHtml(p.label_periode)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            ${lapState.jenis_laporan === 'IURAN_INSIDENTAL' ? `
              <div class="form-group">
                <label class="form-label">Kegiatan Iuran Insidental</label>
                <select id="lap-iuran" class="form-control">
                  ${iuranList.map((iu) => `<option value="${iu.id_iuran}" ${iu.id_iuran === lapState.id_iuran ? 'selected' : ''}>${App.escapeHtml(iu.nama_iuran)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            <div class="form-group">
              <label class="form-label">Jenis Kelamin</label>
              <select id="lap-jk" class="form-control">
                <option value="">Semua</option>
                <option value="Laki-laki" ${lapState.jenis_kelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
                <option value="Perempuan" ${lapState.jenis_kelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
              </select>
            </div>
          </div>
          <div class="flex-gap mt-1">
            <button type="button" class="btn btn-primary btn-sm" id="btn-apply-lap-filter">Terapkan Filter</button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-reset-lap-filter">Reset Filter</button>
          </div>
        </div>

        <div class="stats-grid mb-2">
          <div class="stat-card"><div class="stat-label">Kas Mingguan</div><div class="stat-value">${App.formatRupiah(r.total_kas_mingguan)}</div></div>
          <div class="stat-card gold"><div class="stat-label">Iuran Insidental</div><div class="stat-value">${App.formatRupiah(r.total_iuran_insidental)}</div></div>
          <div class="stat-card"><div class="stat-label">Pemasukan Lain</div><div class="stat-value">${App.formatRupiah(r.total_pemasukan_lain)}</div></div>
          <div class="stat-card success"><div class="stat-label">Total Pemasukan</div><div class="stat-value">${App.formatRupiah(r.total_pemasukan)}</div></div>
          <div class="stat-card danger"><div class="stat-label">Total Pengeluaran</div><div class="stat-value">${App.formatRupiah(r.total_pengeluaran)}</div></div>
          <div class="stat-card success"><div class="stat-label">Saldo Akhir</div><div class="stat-value">${App.formatRupiah(r.saldo_akhir)}</div></div>
        </div>

        <div class="card">
          ${renderReportTable(lapRes)}
        </div>
      `;

      document.getElementById('lap-jenis')?.addEventListener('change', (e) => { lapState.jenis_laporan = e.target.value; loadLaporan(); });
      document.getElementById('lap-tahun')?.addEventListener('change', (e) => { lapState.id_tahun = e.target.value; lapState.id_periode = ''; lapState.id_iuran = ''; loadLaporan(); });
      document.getElementById('btn-apply-lap-filter')?.addEventListener('click', () => {
        lapState.kelas = document.getElementById('lap-kelas').value;
        lapState.jenis_kelamin = document.getElementById('lap-jk').value;
        lapState.bulan = document.getElementById('lap-bulan').value;
        lapState.start_date = document.getElementById('lap-start').value;
        lapState.end_date = document.getElementById('lap-end').value;
        if (document.getElementById('lap-periode')) lapState.id_periode = document.getElementById('lap-periode').value;
        if (document.getElementById('lap-iuran')) lapState.id_iuran = document.getElementById('lap-iuran').value;
        loadLaporan();
      });
      document.getElementById('btn-reset-lap-filter')?.addEventListener('click', () => {
        lapState.kelas = ''; lapState.jenis_kelamin = ''; lapState.bulan = ''; lapState.start_date = ''; lapState.end_date = '';
        loadLaporan();
      });
      document.getElementById('btn-export-laporan-xlsx')?.addEventListener('click', exportCurrentReportXlsx);
    } catch (err) {
      App.showToast(err.message, 'error');
    } finally {
      App.setLoading(false);
    }
  }

  function renderReportTable(lapRes) {
    const rows = lapRes.rows || [];
    const jenis = lapRes.jenis_laporan;
    if (rows.length === 0) return '<p class="text-muted">Tidak ada data pada filter laporan ini.</p>';

    if (jenis === 'KAS_MINGGUAN' || jenis === 'IURAN_INSIDENTAL') {
      return `
        <div class="table-wrap">
          <table>
            <thead><tr><th>No</th><th>Nama Anggota</th><th>L/P</th><th>Kelas</th><th>Status</th><th class="text-right">Nominal</th><th>Petugas</th></tr></thead>
            <tbody>
              ${rows.map((r, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td><strong>${App.escapeHtml(r.nama)}</strong></td>
                  <td>${App.escapeHtml(r.jenis_kelamin)}</td>
                  <td><span class="badge badge-brown">${App.escapeHtml(r.kelas)}</span></td>
                  <td><span class="badge ${r.status_bayar === 'LUNAS' ? 'badge-lunas' : 'badge-belum'}">${r.status_bayar}</span></td>
                  <td class="text-right fw-bold">${App.formatRupiah(r.nominal)}</td>
                  <td>${App.escapeHtml(r.petugas)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (jenis === 'REKAP_KELAS') {
      return `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kelas</th><th>Anggota Aktif</th><th class="text-right">Kas Mingguan</th><th class="text-right">Iuran Insidental</th><th class="text-right">Total</th></tr></thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td><span class="badge badge-brown">${App.escapeHtml(r.kelas)}</span></td>
                  <td>${r.jumlah_anggota}</td>
                  <td class="text-right">${App.formatRupiah(r.total_kas_mingguan)}</td>
                  <td class="text-right">${App.formatRupiah(r.total_insidental)}</td>
                  <td class="text-right fw-bold">${App.formatRupiah(r.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (jenis === 'PEMASUKAN') {
      return `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tanggal</th><th>Sumber</th><th>Keterangan</th><th class="text-right">Jumlah</th><th>Petugas</th></tr></thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td>${App.formatTanggalId(r.tanggal_ymd)}</td>
                  <td><span class="badge badge-info">${App.escapeHtml(r.sumber)}</span></td>
                  <td>${App.escapeHtml(r.nama_anggota ? r.nama_anggota + ' (' + r.kelas + ') - ' : '')}${App.escapeHtml(r.keterangan)}</td>
                  <td class="text-right fw-bold">${App.formatRupiah(r.nominal)}</td>
                  <td>${App.escapeHtml(r.petugas)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (jenis === 'PENGELUARAN') {
      return `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan & Penerima</th><th class="text-right">Jumlah</th><th>Admin</th></tr></thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td>${App.formatTanggalId(r.tanggal_pengeluaran)}</td>
                  <td><span class="badge badge-brown">${App.escapeHtml(r.kategori)}</span></td>
                  <td>${App.escapeHtml(r.keterangan)} (${App.escapeHtml(r.penerima)})</td>
                  <td class="text-right fw-bold">${App.formatRupiah(r.jumlah)}</td>
                  <td>${App.escapeHtml(r.petugas)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    // KEUANGAN KESELURUHAN
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Tanggal</th><th>Tipe</th><th>Kategori & Keterangan</th><th class="text-right">Pemasukan</th><th class="text-right">Pengeluaran</th><th>Petugas</th></tr></thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td>${App.formatTanggalId(r.tanggal)}</td>
                <td><span class="badge ${r.tipe === 'PEMASUKAN' ? 'badge-success' : 'badge-danger'}">${r.tipe}</span></td>
                <td><strong>${App.escapeHtml(r.kategori)}</strong><br><span class="text-muted">${App.escapeHtml(r.keterangan)}</span></td>
                <td class="text-right text-success fw-bold">${r.masuk ? App.formatRupiah(r.masuk) : '-'}</td>
                <td class="text-right text-danger fw-bold">${r.keluar ? App.formatRupiah(r.keluar) : '-'}</td>
                <td>${App.escapeHtml(r.petugas)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function exportCurrentReportXlsx() {
    if (!lastReportData || typeof XLSX === 'undefined') {
      App.showToast('Data laporan atau library Excel belum siap.', 'error');
      return;
    }
    const idn = lastReportData.identitas || {};
    const tpName = lastReportData.tahun_pelajaran ? lastReportData.tahun_pelajaran.nama_tahun : '-';
    const jenis = lastReportData.jenis_laporan;
    const rows = lastReportData.rows || [];
    const ring = lastReportData.ringkasan || {};

    const aoa = [
      [idn.nama_sekolah || 'KAS PRAMUKA'],
      [(idn.nama_gudep || 'Gugus Depan') + ' - Nomor Gudep: ' + (idn.nomor_gudep || '-')],
      ['LAPORAN ' + jenis.replace('_', ' ') + ' - TAHUN PELAJARAN ' + tpName],
      ['Dicetak pada: ' + App.formatTanggalId(App.state.serverToday)],
      []
    ];

    let currencyCols = [];
    if (jenis === 'KAS_MINGGUAN' || jenis === 'IURAN_INSIDENTAL') {
      aoa.push(['No', 'Nama Anggota', 'Jenis Kelamin', 'Kelas', 'Status', 'Nominal (Rp)', 'Petugas']);
      rows.forEach((r, i) => aoa.push([i + 1, r.nama, r.jenis_kelamin, r.kelas, r.status_bayar, Number(r.nominal || 0), r.petugas]));
      currencyCols = [5];
    } else if (jenis === 'REKAP_KELAS') {
      aoa.push(['Kelas', 'Anggota Aktif', 'Kas Mingguan (Rp)', 'Iuran Insidental (Rp)', 'Total (Rp)']);
      rows.forEach((r) => aoa.push([r.kelas, r.jumlah_anggota, Number(r.total_kas_mingguan || 0), Number(r.total_insidental || 0), Number(r.total || 0)]));
      currencyCols = [2, 3, 4];
    } else if (jenis === 'PEMASUKAN') {
      aoa.push(['Tanggal', 'Sumber', 'Anggota/Ref', 'Keterangan', 'Nominal (Rp)', 'Petugas']);
      rows.forEach((r) => aoa.push([r.tanggal_ymd, r.sumber, r.nama_anggota || r.label_referensi, r.keterangan, Number(r.nominal || 0), r.petugas]));
      currencyCols = [4];
    } else if (jenis === 'PENGELUARAN') {
      aoa.push(['Tanggal', 'Kategori', 'Keterangan', 'Penerima', 'Jumlah (Rp)', 'Admin']);
      rows.forEach((r) => aoa.push([r.tanggal_pengeluaran, r.kategori, r.keterangan, r.penerima, Number(r.jumlah || 0), r.petugas]));
      currencyCols = [4];
    } else {
      aoa.push(['Tanggal', 'Tipe', 'Kategori', 'Keterangan', 'Pemasukan (Rp)', 'Pengeluaran (Rp)', 'Petugas']);
      rows.forEach((r) => aoa.push([r.tanggal, r.tipe, r.kategori, r.keterangan, Number(r.masuk || 0), Number(r.keluar || 0), r.petugas]));
      currencyCols = [4, 5];
    }

    aoa.push([]);
    aoa.push(['RINGKASAN KEUANGAN']);
    aoa.push(['Total Pemasukan Kas Mingguan', Number(ring.total_kas_mingguan || 0)]);
    aoa.push(['Total Pemasukan Iuran Insidental', Number(ring.total_iuran_insidental || 0)]);
    aoa.push(['Total Pemasukan Lainnya', Number(ring.total_pemasukan_lain || 0)]);
    aoa.push(['Total Seluruh Pemasukan', Number(ring.total_pemasukan || 0)]);
    aoa.push(['Total Pengeluaran', Number(ring.total_pengeluaran || 0)]);
    aoa.push(['SALDO AKHIR', Number(ring.saldo_akhir || 0)]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 16 }, { wch: 24 }, { wch: 22 }, { wch: 32 }, { wch: 18 }, { wch: 18 }, { wch: 20 }];

    // Format angka Rupiah di sel numerik
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let R = 5; R <= range.e.r; R++) {
      for (let C = 0; C <= range.e.c; C++) {
        const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
        if (cell && cell.t === 'n' && (currencyCols.includes(C) || R >= range.e.r - 6)) {
          cell.z = '"Rp "#,##0';
        }
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, jenis.substring(0, 31));
    const fname = `Laporan_${jenis}_Kas_Pramuka_${tpName.replace('/', '-')}.xlsx`;
    XLSX.writeFile(wb, fname);
    App.showToast('File Excel berhasil diunduh: ' + fname, 'success');
  }

  App.registerView('admin-dashboard', loadAdminDashboard);
  App.registerView('laporan', loadLaporan);
})();
