# Panduan & Lembar Pencatatan Uji Pengguna (User Acceptance Testing) Website DLH Kabupaten Tana Toraja

Dokumen ini memuat skenario pengujian kegunaan (*usability testing*) dan uji penerimaan pengguna untuk perwakilan warga masyarakat serta pegawai Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja pada sistem terpadu (`web-masyarakat` dan `web-admin`).

---

## 1. Skenario Pengujian Sisi Masyarakat (`web-masyarakat`)

Setiap peserta masyarakat diminta menyelesaikan skenario mandiri berikut:
1. **Tugas M1 — Informasi Persampahan (`/informasi`):**
   - Temukan jadwal angkut sampah untuk kecamatan tempat tinggal Anda, identifikasi penanda *Hari Ini* (jika aktif), dan cek 1 titik lokasi TPS/TPS3R/Bank Sampah terdekat pada peta Leaflet.
2. **Tugas M2 — Pengaduan Cepat Tanpa Akun (`/pengaduan`):**
   - Pilih jenis masalah dan kecamatan, tentukan titik koordinat di dalam batas wilayah Kabupaten Tana Toraja pada peta interaktif (*geofence*), unggah foto bukti (atau uji tanpa foto), centang persetujuan privasi, kirim laporan, catat nomor registrasi (`DLH-...`), lalu cek status & tombol **Buka Titik di Google Maps** di bagian **Lacak Status Pengaduan**.
3. **Tugas M3 — Akun Warga OTP, Chat & Layanan Online (`/daftar`, `/masuk`, `/dashboard`):**
   - Daftar akun baru melalui verifikasi OTP 6 digit email, masuk ke Dashboard Warga, ajukan 1 layanan online custom (atau kirim pengaduan dari akun), buka **Chat Admin**, dan uji penyegaran daftar lewat tombol **Segarkan Data**.

## 2. Skenario Pengujian Sisi Pegawai (`web-admin`)

Setiap peserta pegawai DLH diminta menyelesaikan skenario berikut:
1. **Tugas A1 — Verifikasi Akun & Pengaduan (`/akun`, `/pengaduan`):**
   - Cek status SMTP via **Kirim Email Uji**, buka salah satu pengaduan di **Pengaduan Warga**, tinjau foto bukti & klik **Buka Titik di Google Maps**, ubah status/petugas/catatan lalu **Simpan Tindak Lanjut**, serta balas pesan chat warga (untuk aduan bersumber `Akun Warga`).
2. **Tugas A2 — Layanan Online & Pengajuan Surat (`/layanan`, `/pengajuan-layanan`):**
   - Periksa pengajuan `LYN-...`, ubah status atau minta perbaikan (`Perlu Perbaikan`), lalu uji unggah surat hasil di **Unggah Dokumen / Surat Hasil (Jika Disetujui)**.
3. **Tugas A3 — Pembaruan Konten, Peta Kantor, Struktur Organisasi & Backup (`/jadwal`, `/lokasi`, `/profil-dinas`, `/backup-reset`):**
   - Tambah/ubah 1 jadwal angkut atau titik TPS, geser titik koordinat kantor atau ubah 1 simpul struktur organisasi di `/profil-dinas` (cek hasil bagan SVG di `/profil`), dan unduh arsip `.zip` lewat **Download Backup (.zip)**.

---

## 3. Tabel Pencatatan Hasil Uji Pengguna

Isi tabel di bawah saat pelaksanaan uji coba langsung bersama perwakilan warga dan pegawai DLH:

| No. | Nama / Inisial Peserta | Peran (Warga / Pegawai DLH) | Perangkat & Browser | Kode Tugas yang Diuji | Berhasil? (Ya/Tidak) | Durasi | Kendala / Masukan Lapangan | Tindak Lanjut Perbaikan |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |
| 2 | | | | | | | | |
| 3 | | | | | | | | |
| 4 | | | | | | | | |
| 5 | | | | | | | | |

---

## 4. Kriteria Penerimaan Uji

- **Aksesibilitas & Keterbacaan:** Seluruh menu navigasi responsif (mobile/tablet/desktop), tombol kontrol nyaman disentuh (tinggi minimal `44 px`), dan pesan validasi berbahasa Indonesia jelas dipahami.
- **Alur Data End-to-End:** Perubahan dari `web-admin` (jadwal, lokasi TPS, pengumuman, layanan, FAQ, koordinat kantor, struktur organisasi & bagan SVG, status pengaduan/pengajuan, serta surat hasil) langsung terlihat pada `web-masyarakat` setelah penyegaran tanpa cache usang.
- **Keamanan & Privasi:** Nomor kontak/nama pelapor tidak diekspos di endpoint publik `/api/complaints/track`, password akun warga tidak tampil di Admin, OTP email berfungsi, dan arsip backup `.zip` lolos verifikasi tanda tangan saat diuji pada pratinjau Restore.
