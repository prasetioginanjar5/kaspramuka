# APLIKASI KAS PRAMUKA

Aplikasi web dinamis, responsif, dan terpusat untuk mengelola pembayaran **Kas Mingguan**, **Iuran Insidental**, **Pemasukan**, **Pengeluaran**, serta **Laporan Keuangan & Export Excel (.xlsx)** kegiatan Pramuka pada tingkat Sekolah/Pangkalan dan Gugus Depan.

- **Frontend:** HTML5, CSS3 (Mobile-First, tema Pramuka), JavaScript Modular + SheetJS + Chart.js (di-host di **GitHub Pages**).
- **Backend:** **Google Apps Script Web App** (dengan `LockService`, *idempotency key*, hash password SHA-256 + salt, validasi sesi, dan pembatasan hak akses ketat di sisi server).
- **Database:** **Google Spreadsheet** bernama `DB Kas Pramuka` (10 sheet terstruktur).

---

## Struktur Proyek

```
kaspramuka/
├── index.html
├── login.html
├── dashboard.html
├── .gitignore
├── README.md
├── assets/
│   ├── css/style.css
│   ├── images/logo-pramuka.svg
│   └── js/
│       ├── config.js
│       ├── api.js
│       ├── auth.js
│       ├── app.js
│       ├── anggota.js
│       ├── kas-mingguan.js
│       ├── insidental.js
│       ├── keuangan.js
│       ├── laporan.js
│       ├── tahun-pelajaran.js
│       └── pengaturan.js
└── apps-script/
    ├── Code.gs
    ├── Database.gs
    ├── Utilities.gs
    ├── Auth.gs
    ├── Pengaturan.gs
    ├── TahunPelajaran.gs
    ├── Anggota.gs
    ├── Pembayaran.gs
    ├── Insidental.gs
    ├── Keuangan.gs
    └── Laporan.gs
```

---

## Panduan Instalasi & Deployment Lengkap (Langkah demi Langkah)

### 1. Membuat Repository GitHub `kaspramuka`
1. Login ke akun GitHub Anda di [github.com](https://github.com).
2. Klik tombol **New** (atau ikon `+` → **New repository**).
3. Isi **Repository name** dengan `kaspramuka`.
4. Pilih **Public** (agar dapat menggunakan GitHub Pages gratis), lalu klik **Create repository**.

### 2. Mengunggah Seluruh Source Code ke GitHub
Anda dapat mengunggah melalui Git CLI atau langsung lewat browser:
- **Via Git CLI:**
  ```bash
  cd kaspramuka
  git init
  git add .
  git commit -m "Inisialisasi Aplikasi Kas Pramuka"
  git branch -M main
  git remote add origin https://github.com/USERNAME_ANDA/kaspramuka.git
  git push -u origin main
  ```
- **Catatan Keamanan:** Jangan pernah menaruh Spreadsheet ID rahasia, password, atau token admin ke dalam repository publik ini.

### 3. Membuat Google Spreadsheet `DB Kas Pramuka`
1. Buka [Google Drive](https://drive.google.com).
2. Klik **Baru (+)** → **Google Spreadsheet** → **Spreadsheet kosong**.
3. Ubah nama file di pojok kiri atas menjadi: **`DB Kas Pramuka`**.
4. **Penting:** Biarkan pengaturan berbagi spreadsheet tetap **Pribadi (Restricted)**—jangan dibagikan ke publik!

### 4. Menghubungkan Google Apps Script dengan Spreadsheet
1. Di dalam spreadsheet **`DB Kas Pramuka`**, klik menu **Ekstensi (Extensions)** → **Apps Script**.
2. Di editor Apps Script, ubah nama proyek menjadi `Backend Kas Pramuka`.
3. Hapus isi file `Code.gs` bawaan, lalu salin-tempel isi seluruh file dari folder `apps-script/` satu per satu dengan nama file yang persis sama (tanpa ekstensi `.gs`, karena Apps Script menambahkannya otomatis):
   - `Code` (dari `Code.gs`)
   - `Database` (dari `Database.gs`)
   - `Utilities` (dari `Utilities.gs`)
   - `Auth` (dari `Auth.gs`)
   - `Pengaturan` (dari `Pengaturan.gs`)
   - `TahunPelajaran` (dari `TahunPelajaran.gs`)
   - `Anggota` (dari `Anggota.gs`)
   - `Pembayaran` (dari `Pembayaran.gs`)
   - `Insidental` (dari `Insidental.gs`)
   - `Keuangan` (dari `Keuangan.gs`)
   - `Laporan` (dari `Laporan.gs`)
4. Klik ikon **Simpan (Save)** atau tekan `Ctrl+S`.

### 5. Melakukan Inisialisasi Database Otomatis
1. Di editor Apps Script, buka file `Database.gs`.
2. Pada dropdown fungsi di toolbar atas, pilih **`initDatabase`**.
3. Klik **Jalankan (Run)**.
4. Saat pertama kali dijalankan, Google akan meminta izin akses (**Review permissions** → pilih akun Google Anda → **Lanjutan / Advanced** → **Buka Backend Kas Pramuka (tidak aman)** → **Izinkan / Allow**).
5. Setelah selesai, buka kembali tab spreadsheet `DB Kas Pramuka`—seluruh **10 sheet** (`Identitas_Pengaturan`, `Tahun_Pelajaran`, `Anggota`, `Pengguna`, `Periode_Mingguan`, `Iuran_Insidental`, `Transaksi`, `Pengeluaran`, `Log_Aktivitas`, `Sesi_Login`) beserta header dan tahun pelajaran awal sudah terbentuk otomatis!

### 6. Melakukan Deployment Google Apps Script sebagai Web App
1. Di editor Apps Script, klik **Terapkan (Deploy)** → **Deployment baru (New deployment)**.
2. Klik ikon roda gigi di samping *Pilih jenis* → pilih **Aplikasi web (Web app)**.
3. Isi konfigurasi:
   - **Deskripsi:** `Kas Pramuka API v1`
   - **Jalankan sebagai (Execute as):** `Saya (Me)`
   - **Yang memiliki akses (Who has access):** `Siapa saja (Anyone)` *(catatan: ini hanya membuka endpoint API; seluruh data tetap dilindungi login & validasi token sesi di backend)*.
4. Klik **Terapkan (Deploy)**.
5. Salin **URL Aplikasi Web** yang berakhiran `/exec` (contoh: `https://script.google.com/macros/s/AKfycb.../exec`).

### 7. Mengatur URL Backend pada Aplikasi
Anda memiliki dua cara mudah:
- **Cara A (Otomatis untuk semua perangkat):** Buka `assets/js/config.js`, isi `DEFAULT_API_URL: 'URL_EXEC_ANDA'`, lalu commit & push ke GitHub.
- **Cara B (Langsung dari Browser):** Buka `login.html`, klik **Pengaturan Koneksi Backend (Apps Script)**, tempel URL `/exec` Anda, lalu klik **Simpan & Uji Koneksi**. Anda juga dapat menekan **Salin Link Perangkat** untuk membagikan tautan siap pakai ke HP petugas lain.

### 8. Mengaktifkan GitHub Pages
1. Buka repository `kaspramuka` di GitHub → klik tab **Settings**.
2. Di menu kiri, klik **Pages**.
3. Pada bagian **Build and deployment** → **Source**, pilih **Deploy from a branch**.
4. Pilih branch **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
5. Tunggu 1–2 menit hingga muncul tautan publik Anda, misalnya: `https://USERNAME_ANDA.github.io/kaspramuka/`.

### 9. Login Pertama sebagai Admin (Pembina)
1. Buka URL GitHub Pages Anda.
2. Karena belum ada akun di tabel `Pengguna`, halaman login akan otomatis menampilkan formulir **Buat Akun Admin (Pembina) Awal**.
3. Isi Nama Lengkap Pembina, Username, dan Password yang kuat (minimal 6 karakter), lalu klik **Buat Akun Admin & Mulai**.
4. Login menggunakan username dan password Admin yang baru saja dibuat.

### 10. Membuat Akun User (Penarik Kas)
1. Masuk ke menu **Pengaturan & Akun** (hanya tersedia untuk Admin).
2. Pada bagian **Manajemen Akun Pengguna**, klik **+ Tambah Akun**.
3. Pilih Role **`USER (Penarik Kas)`**, isi nama petugas, username, dan password.
4. Anda dapat menonaktifkan/mengaktifkan akun penarik kas kapan saja dari tabel ini.

### 11. Mengimpor Data Anggota dari Excel (.xlsx)
1. Masuk ke menu **Data Anggota**.
2. Klik **📥 Template Excel** untuk mengunduh file `Template_Import_Anggota_Kas_Pramuka.xlsx`.
3. Isi data anggota pada kolom `No`, `Nama`, `Jenis Kelamin` (`Laki-laki` / `Perempuan`), dan `Kelas` (`7A`–`7I`, `DP-8`, `DP-9`).
4. Klik **📤 Import Excel**, pilih file `.xlsx` Anda, periksa tabel **Preview & Validasi** (sistem otomatis mendeteksi baris kosong, kesalahan format, dan duplikat), lalu klik **Lanjutkan Import**.

### 12. Mengatur Tahun Pelajaran & Nominal Kas Mingguan
- **Tahun Pelajaran:** Buka menu **Tahun Pelajaran** untuk menambah tahun baru (misal `2027/2028`), mengaktifkannya, atau menyalin daftar anggota dari tahun sebelumnya. Data transaksi lama tetap tersimpan utuh sebagai arsip.
- **Nominal Kas Mingguan:** Buka **Pengaturan & Akun** → **Pengaturan Kas Mingguan**. Ubah nominal (default `Rp2.000`), tentukan **Tanggal Mulai Pemberlakuan Nominal Baru**, hari penarikan, dan awal periode minggu. Periode sebelumnya tidak akan berubah.

### 13. Melakukan Backup Database
1. Buka menu **Pengaturan & Akun**.
2. Klik **💾 Download Backup JSON** untuk mengunduh salinan lengkap seluruh sheet database secara berkala.
3. Anda juga dapat menyalin file `DB Kas Pramuka` langsung di Google Drive sebagai cadangan.

---

## Panduan Pengujian Multi-Perangkat & Konkurensi
1. **Pengujian Hak Akses (RBAC):** Login sebagai Admin di laptop dan sebagai User (Penarik Kas) di HP Android. Pastikan User hanya melihat Beranda Hari Ini, Kas Mingguan, dan Iuran Insidental—serta tidak melihat saldo total, pengeluaran, atau laporan bulanan/tahunan.
2. **Pengujian Penarikan Bersamaan (Anti-Bentrok):** Buka kelas yang sama pada 2 HP petugas berbeda. Tekan **SIMPAN PEMBAYARAN** pada anggota yang sama secara bersamaan. `LockService` di backend memastikan hanya 1 transaksi tersimpan dan perangkat kedua menerima notifikasi bahwa anggota tersebut sudah `LUNAS`.
3. **Pengujian Sinkronisasi & Persistensi:** Tutup browser di HP, buka kembali dari perangkat lain, dan periksa bahwa status `LUNAS` dan nominal terkumpul tetap sesuai data terbaru di `DB Kas Pramuka`.
