/**
 * config.js
 * Konfigurasi publik frontend (TIDAK PERNAH menyimpan kredensial, password, atau ID Spreadsheet rahasia).
 * URL Web App Google Apps Script dapat diisi di sini setelah deployment, atau diatur langsung
 * melalui halaman Pengaturan Koneksi Backend di UI login.
 */
window.KAS_PRAMUKA_CONFIG = {
  APP_NAME: 'APLIKASI KAS PRAMUKA',
  // Opsional: isi dengan URL Web App Google Apps Script (/exec) setelah deploy agar semua perangkat otomatis terhubung.
  DEFAULT_API_URL: 'https://script.google.com/macros/s/AKfycbztnqVWH3dEPJ5Y3t5N5Df9bVUNbpUjarxRAql9HmrmHnAsm_ykUiA8kvZhjxPB-eNV/exec',
  KELAS_LIST: ['7A', '7B', '7C', '7D', '7E', '7F', '7G', '7H', '7I', 'DP-8', 'DP-9'],
  JENIS_KELAMIN_LIST: ['Laki-laki', 'Perempuan']
};
