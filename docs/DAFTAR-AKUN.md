# Daftar Akun dan Serah Terima Sistem Website DLH Kabupaten Tana Toraja

Dokumen ini mencatat inventaris komponen infrastruktur, akun pengelola, serta prosedur serah terima teknis sistem terpadu **Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja**.

> **PENTING (KEAMANAN):**
> Kredensial produksi (`SUPABASE_SERVICE_ROLE_KEY`, `CITIZEN_SESSION_SECRET`, `ADMIN_SESSION_SECRET`, Gmail App Password `SMTP_PASS`, maupun password akun admin setelah diganti) **JANGAN PERNAH** disimpan di repositori Git. Kredensial produksi diserahkan terpisah melalui jalur aman atau pengelola kata sandi resmi saat serah terima.

---

## 1. Inventaris Komponen & Akun Sistem

| Komponen / Layanan | Alamat / Lokasi | Identitas Awal / Keterangan | Pemegang Akses | Fungsi Utama |
|---|---|---|---|---|
| **Web Admin (`web-admin`)** | URL deploy Vercel Project #2 (`/login`) | Akun seed awal: `admin@dlh-toraja.local` *(wajib segera diganti email aktif via OTP 6 digit di `/akun`, diikuti penggantian password)* | Pegawai / Admin DLH | Mengelola pengaduan, layanan online, pengajuan surat, jadwal, peta TPS/kantor, pengumuman, FAQ, struktur organisasi, akun warga, & backup/reset |
| **Web Masyarakat (`web-masyarakat`)** | URL deploy Vercel Project #1 (`/`) | Portal publik + akun warga berbasis OTP email | Masyarakat Umum & Warga Berakun | Melihat jadwal, peta TPS, profil/bagan, layanan, melapor cepat (geofence + foto), dashboard pengaduan, chat 2 arah, & pengajuan surat online |
| **Supabase Project** | https://supabase.com | Proyek tunggal berbagi DB & Storage (`supabase/schema.sql`) | Admin Teknis / Diskominfo / Pengelola | Menyimpan 16 tabel PostgreSQL (RLS aktif) & 3 bucket Storage (`complaint-photos`, `service-attachments`, `service-results`) |
| **Akun Gmail SMTP** | Google Account -> App Passwords | Email Gmail pengirim notifikasi + App Password 16 digit (`SMTP_USER`, `SMTP_PASS`) | Admin DLH | Mengirim kode OTP 6 digit (warga & admin), tautan reset password, uji SMTP, dan notifikasi pengaduan masuk |
| **Hosting Vercel (2 Project)** | https://vercel.com | Project 1 Root: `web-masyarakat` • Project 2 Root: `web-admin` | Tim Pengembang / Diskominfo / DLH | Menjalankan antarmuka SSR/dynamic dan Route Handlers serverless kedua aplikasi |
| **Repositori Kode (GitHub)** | https://github.com/bagusanugrah/PKM-DLH-Tana-Toraja | Source code penuh `web-masyarakat/`, `web-admin/`, `supabase/`, & `docs/` | Tim Pengembang & Penerima Serah Terima | Penyimpanan source code resmi dan integrasi deploy otomatis ke Vercel |

---

## 2. Prosedur Serah Terima Teknis

1. **Aktivasi Email & Password Admin (`/akun`):**
   - Login ke Web Admin menggunakan kredensial awal bawaan seed.
   - Masuk ke menu **Akun, Email OTP & SMTP**, ganti email `.local` ke email Gmail/dinas aktif menggunakan verifikasi **OTP 6 digit**.
   - Jalankan **Kirim Email Uji** untuk memastikan konfirmasi Gmail SMTP server aktif.
   - Perbarui **Identitas Pengelola** dan ubah password admin melalui bagian **Ganti Password Login**.
2. **Pemeriksaan Infrastruktur & Environment:**
   - Pastikan seluruh Environment Variables di Project Vercel `web-masyarakat` (`web-masyarakat/.env.example`) dan `web-admin` (`web-admin/.env.example`) telah terisi lengkap (termasuk `CITIZEN_SESSION_SECRET` dan `ADMIN_SESSION_SECRET` acak minimal 32 karakter).
   - Pastikan akun Gmail pengirim SMTP serta akun Supabase & Vercel dilindungi **Verifikasi 2 Langkah (2FA)**.
3. **Pencabutan Akses Sementara & Backup Awal:**
   - Lakukan **Download Backup (.zip)** pertama dari menu **Backup & Reset** setelah data awal terisi.
   - Tim pengembang keluar (*sign out*) dari perangkat uji dan kedua belah pihak menandatangani Berita Acara Serah Terima.
