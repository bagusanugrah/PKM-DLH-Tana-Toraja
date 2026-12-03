# Panduan Pengelolaan Website & Dashboard Admin DLH Kabupaten Tana Toraja

Panduan ini disusun untuk pegawai Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja agar dapat mengelola seluruh layanan informasi publik, pengaduan masyarakat, pengajuan layanan online, jadwal angkut, peta fasilitas, FAQ, hingga backup/reset sistem **langsung dari Dashboard Admin tanpa menulis kode dan tanpa Google Form / Google Sheets / Google My Maps**.

Untuk panduan cetak bergambar lengkap dengan langkah detail per tombol, silakan buka juga versi PDF pada [`User-Manual-Pegawai-DLH-Tana-Toraja.pdf`](./User-Manual-Pegawai-DLH-Tana-Toraja.pdf).

---

## 1. Mengenal Gambaran Sistem

Sistem DLH Tana Toraja terdiri atas dua aplikasi Next.js terpisah yang terhubung ke satu proyek **Supabase** (PostgreSQL + Storage) dan **Gmail SMTP**:

```
Warga (HP / Komputer) ──► web-masyarakat (Portal Publik & Dashboard Warga)
                              │
                              ▼  (service_role di server Next.js)
                     Supabase (PostgreSQL 16 Tabel + 3 Bucket Storage)
                              ▲
                              │  (Gmail SMTP: OTP, Reset Password, Notifikasi)
Pegawai DLH ────────────► web-admin (Dashboard Admin Terautentikasi)
```

- **Web Masyarakat (`web-masyarakat`):** Diakses warga untuk membaca jadwal, peta TPS/TPS3R/Bank Sampah, layanan, profil & bagan organisasi, FAQ, mengirim pengaduan cepat tanpa login (peta geofence Tana Toraja + upload foto), atau mendaftar akun OTP guna chat 2 arah & mengajukan layanan online.
- **Web Admin (`web-admin`):** Portal khusus pegawai DLH berisi **12 menu sidebar** untuk memproses seluruh data operasional dan keamanan sistem.

---

## 2. Persiapan Akun Pertama Kali (`/akun`)

1. Buka Web Admin (`/login`), masuk dengan akun seed bawaan (lihat dokumentasi serah terima).
2. Selama email masih menggunakan alamat simulasi `.local`, fitur **Ganti Password Login** dan **Lupa Password** dikunci dan notifikasi aduan masuk belum terkirim.
3. Buka menu **Akun, Email OTP & SMTP** (`/akun`):
   - Pada bagian **Ganti Email Admin (Wajib Verifikasi OTP)**, masukkan *Alamat Email Baru* (Gmail/email resmi aktif) dan *Konfirmasi Password Saat Ini*, lalu klik **Kirim Kode OTP ke Email Baru**.
   - Masukkan 6 digit OTP (cek Kotak Masuk maupun folder **Spam / Junk**) lalu klik **Verifikasi & Simpan Email**.
   - Pada bagian **Status & Uji Pengiriman Gmail SMTP (.env)**, klik **Kirim Email Uji** untuk memastikan SMTP server berjalan normal.
   - Pada **Identitas Pengelola** ubah *Nama Admin* & *Jabatan / Peran* -> **Simpan Identitas**, lalu perbarui password pada **Ganti Password Login** -> **Perbarui Password**.

---

## 3. Ringkasan Menu Operasional Harian

| Menu Sidebar (`web-admin`) | Tugas Utama Pegawai |
|---|---|
| **Ringkasan** (`/`) | Pantau KPI pengaduan (*Total Pengaduan*, *Laporan Baru*, *Sedang Diproses*, *Selesai Ditangani*), ringkasan *Pengajuan Layanan Online Masyarakat*, penghitung modul aktif, *Pengaduan Terbaru*, dan *Sebaran Jenis Masalah*. Klik **Segarkan Data** untuk menarik data terkini. |
| **Pengaduan Warga** (`/pengaduan`) | Filter status/sumber (*Akun Warga* vs *Via Web Tanpa Akun*), klik **Detail & Chat** atau **Tindak Lanjut**, lihat koordinat (**Buka Titik di Google Maps**), foto bukti, **Email Pelapor**, ubah *Status Penanganan*, *Nama Petugas Penanggung Jawab*, *Catatan Tindak Lanjut*, lalu **Simpan Tindak Lanjut**. Gunakan **Export CSV (Halaman Ini)** untuk unduh rekap, atau hapus satuan/kolektif khusus status `Selesai` / `Ditolak`. |
| **Pengajuan Layanan** (`/pengajuan-layanan`) | Filter status (`Menunggu`, `Diproses`, `Perlu Perbaikan`, `Disetujui`, `Ditolak`) atau cari `LYN-...`. Klik **Periksa & Chat**, atur status per tahap maupun *Status Akhir Pengajuan*, isi *Catatan Petugas untuk Pemohon* (bila `Perlu Perbaikan`, warga merevisi lewat tombol *Perbaiki Data / Berkas*), klik **Simpan Keputusan**, dan unggah surat resmi di **Unggah Dokumen / Surat Hasil (Jika Disetujui)** via **Upload Surat / Dokumen Resmi (PDF/Gambar)**. Hapus kolektif berlaku khusus status `Ditolak`. |
| **Layanan Publik** (`/layanan`) | Atur mode **Info Statis Saja** atau **Layanan Online (Full Custom)** menggunakan **Perancang Alur & Formulir Layanan Online (Custom)** (`+ Tahap Info`, `+ Tahap Formulir Custom`, `+ Tahap Status / Penerbitan`) dan opsional **Berkas / Formulir Unduhan untuk Pemohon** via **Upload Berkas** atau **Link URL**. |
| **Jadwal Angkut** (`/jadwal`) | CRUD jadwal pengangkutan per kecamatan/wilayah. Gunakan nama hari bahasa Indonesia standar (`Senin, Rabu, Jumat` atau `Setiap Hari`) agar penanda otomatis *"Hari Ini"* (WITA) bekerja akurat. |
| **Lokasi TPS & Bank Sampah** (`/lokasi`) | CRUD titik `TPS`, `TPS3R`, dan `Bank Sampah`. Ketuk peta **Pilih Koordinat** atau seret pin hijau (maupun ketik `Latitude`/`Longitude`), lalu **Simpan Lokasi**. |
| **Pengumuman** (`/pengumuman`) | Buat pengumuman singkat dan centang **Tampilkan di Beranda Website Masyarakat** (maksimal 3 pengumuman aktif terbaru tampil di Beranda). |
| **FAQ Warga** (`/faq`) | Kelola tanya-jawab dengan kategori bawaan (`Pengaduan`, `Sampah`, `Layanan`, `Umum`) atau **+ Kategori Lainnya (Custom)**, urutkan dengan panah, dan toggle lencana **Tampil di Beranda** / **Aktif**. |
| **Profil & Kontak Dinas** (`/profil-dinas`) | Ubah alamat, jam layanan, kontak, WA + toggle tombol WhatsApp di halaman Pengaduan, **Titik Koordinat Lokasi Kantor di Peta (Custom)** (klik peta, seret pin hijau, **Pakai GPS Saat Ini**, atau **Cek di Google Maps**), visi/misi/tugas pokok, serta editor **Pimpinan, Pejabat Struktural & Bagan Struktur Organisasi** (`+ Puncak Struktur`, `Contoh DLH`, `+ Bawahan`, hierarki bebas level, garis komando/staf, warna kartu, dan pratinjau bagan SVG langsung), lalu klik **Simpan Pengaturan Dinas**. |
| **Akun Warga Terdaftar** (`/akun-warga`) | Cari akun warga, klik **Detail** / **Detail Akun** untuk memeriksa profil & riwayat aktivitas (password tidak pernah ditampilkan), serta hapus bersih satuan/kolektif (otomatis membersihkan DB, Storage, dan me-logout warga aktif). |
| **Backup & Reset** (`/backup-reset`) | **Download Backup (.zip)** bertanda tangan (`HMAC-SHA256` + `SHA-256`), **Pilih & Verifikasi File (.zip)** untuk Restore 2 tahap (`RESTORE BACKUP`), **Reset ke Default** (`RESET DATA DEFAULT`, wajib unduh backup pra-reset otomatis terlebih dahulu), serta **Scan File Yatim** & **Bersihkan File Yatim** untuk menjaga kebersihan 3 bucket Storage. |

---

## 4. Pemecahan Masalah Cepat

| Kendala | Solusi |
|---|---|
| Kode OTP atau reset password belum terlihat | Periksa folder **Spam / Junk / Promosi**. Admin dapat menguji pengiriman di `/akun` via **Kirim Email Uji**. |
| Data terbaru belum muncul | Klik tombol **Segarkan Data** (tersedia di Admin maupun tab Dashboard Warga). Panel chat aktif otomatis menyinkronkan pesan tiap **6 detik** saat terbuka. |
| Tiba-tiba keluar ke halaman Login | Perilaku keamanan normal setelah **Restore Backup**, **Reset ke Default**, atau akun warga baru dihapus admin. |
| File `.zip` backup ditolak saat Restore | Pastikan memakai file `.zip` asli hasil **Download Backup (.zip)** dari proyek Supabase yang sama tanpa mengekstrak atau mengubah isi arsip (`manifest.json`, `data.json`, `SIGNATURE.sig`, `storage/`). |
