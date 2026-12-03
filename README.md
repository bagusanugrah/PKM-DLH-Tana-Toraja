# Sistem Informasi, Layanan Publik & Pengaduan DLH Kabupaten Tana Toraja

Sistem web terpadu untuk **Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja** tanpa ketergantungan formulir pihak ketiga (seperti Google Form, Google Sheets, maupun Google My Maps). Seluruh data, berkas, autentikasi, dan notifikasi berjalan di **2 Aplikasi Next.js App Router + Supabase (PostgreSQL, RLS & Storage)** serta **Gmail SMTP (Nodemailer)**.

Panduan operasional lengkap untuk pegawai tersedia pada [`docs/User-Manual-Pegawai-DLH-Tana-Toraja.pdf`](./docs/User-Manual-Pegawai-DLH-Tana-Toraja.pdf) dan spesifikasi lengkap sistem pada [`PRD.md`](./PRD.md).

---

## 1. Arsitektur Repositori Aktual

```
PKM-DLH-Tana-Toraja/
├── docs/
│   └── User-Manual-Pegawai-DLH-Tana-Toraja.pdf  # Panduan operasional pegawai DLH (PDF 9 halaman A4)
├── supabase/
│   └── schema.sql        # Skema 16 tabel PostgreSQL, index, RLS, 3 bucket Storage, & seed default
├── web-masyarakat/       # Project Vercel #1 — Portal Publik & Dashboard Warga (Port 3000)
└── web-admin/            # Project Vercel #2 — Portal Pegawai & Admin Dinas (Port 3001)
```

---

## 2. Fitur Web Masyarakat (`web-masyarakat`)

### A. Portal Publik Warga (Tanpa Perlu Akun)
- **Beranda, Navigasi & Edukasi (`/`):** Banner responsif, header mobile/tablet ringkas (`NavMenu` breakpoint `lg` tanpa tombol menu ganda), ringkasan statistik cakupan wilayah (`QuickStats`), 4 kartu aksi cepat, maks. 3 pengumuman aktif terbaru, panduan pemilahan sampah (Organik, Anorganik, B3), **Cek Jenis Sampah** interaktif, Tips 3R, 3 langkah melapor, kontrol ukuran teks (`A / A+`), dan **FAQ Dinamis** dari Supabase.
- **Profil Dinas, Struktur Organisasi Dinamis & Privasi (`/profil`, `/privasi`):**
  - Visi, misi, tugas pokok, daftar **Pimpinan & Pejabat Struktural**, serta **Bagan Struktur Organisasi SVG 100% Dinamis** (`DynamicOrgChart` & `ProfilOrgChartSection`) yang digambar langsung dari hierarki custom Admin, dilengkapi modal **Lihat Ukuran Penuh** dan tombol **Unduh Bagan (.svg)**.
  - Kontak resmi, toggle tombol WhatsApp mengambang yang dikontrol Admin (`enable_whatsapp`), **peta lokasi kantor (`Kantor DLH`)** & tombol **Petunjuk Arah ke Kantor DLH (Google Maps)** yang tersinkronisasi dari `kantor_lat` / `kantor_lng` di database, serta Kebijakan Privasi sesuai UU No. 27 Tahun 2022 (`/privasi`).
- **Katalog Layanan Publik (`/layanan`):**
  - Mendukung mode **Info Statis** maupun **Layanan Online Full-Custom** (`Tersedia Online`).
  - Mendukung **multi-berkas formulir unduhan** (0 file untuk layanan full online, atau 1 maupun banyak file formulir/dokumen pendukung).
- **Informasi Persampahan (`/informasi`):**
  - Tabel jadwal angkut sampah per kecamatan dengan penanda otomatis *"Hari Ini"* (zona waktu WITA), filter kecamatan, pencarian wilayah, tombol **Bagikan ke WhatsApp**, dan mode **Cetak jadwal**.
  - Peta interaktif **Leaflet** titik `TPS`, `TPS3R`, dan `Bank Sampah` dari Supabase + daftar lokasi dengan tombol Petunjuk Arah.
- **Pengaduan Cepat & Lacak Status (`/pengaduan`):**
  - Formulir pengaduan langsung tanpa login, pemilih titik koordinat peta interaktif dengan pembatas poligon geografis Kabupaten Tana Toraja (*geofencing*), upload foto bukti ke Supabase Storage (`complaint-photos`) dengan rollback otomatis bila simpan gagal, kotak persetujuan privasi, serta FAQ Pengaduan.
  - Nomor registrasi otomatis (`DLH-YYYYMMDD-XXXX`), notifikasi email masuk ke admin aktif via Gmail SMTP, serta fitur **Lacak Status Pengaduan** publik lengkap dengan tampilan koordinat & tombol **Buka Titik di Google Maps**.

### B. Akun Warga & Dashboard Warga (`/daftar`, `/masuk`, `/dashboard`)
- **Pendaftaran Aman Berbasis OTP Email & Lupa Password Informasional:**
  - Akun warga (`citizen_users`) hanya terbuat di database setelah kode OTP 6 digit yang dikirim via Gmail SMTP berhasil diverifikasi (berlaku 10 menit, maks. 5 percobaan).
  - Halaman **Lupa Password Warga** (`/lupa-password-warga`) mengecek keberadaan email (`HTTP 404` bila belum terdaftar + tautan langsung ke `/daftar`) dan mengirimkan tautan reset (`/reset-password-warga`) dengan deteksi origin domain dinamis.
- **Dashboard Akun Warga (`/dashboard`):**
  - Kirim & pantau riwayat pengaduan akun (ditandai sebagai sumber `Akun Warga`) dengan paginasi, filter status, pencarian, koordinat & tombol **Buka Titik di Google Maps**, serta tombol **Segarkan Data** in-place tanpa refresh penuh.
  - **Chat langsung 2 arah** dengan admin dinas pada setiap pengaduan akun maupun pengajuan layanan (polling otomatis setiap **6 detik** saat panel chat terbuka).
  - **Pengajuan Layanan Online Custom (`LYN-YYYYMMDD-XXXX`):** Alur bertahap dinamis (`OnlineServiceWizard`), upload berkas ke `service-attachments` (dengan pembersihan otomatis bila diganti/dibatalkan), revisi pengajuan apabila berstatus *Perlu Perbaikan* (`Perbaiki Data / Berkas`), tombol **Segarkan Data** in-place, serta unduh surat/dokumen hasil resmi (`service-results`).
  - **Profil Akun Mandiri:** Ganti email wajib verifikasi **OTP 6 digit ke email baru** + konfirmasi password saat ini (`citizen_email_otps`), ubah data diri, dan ubah password wajib field **Konfirmasi Password Baru**.
  - **Auto-Logout & Data Segar Bebas Cache Usang:** Konfigurasi `force-dynamic`, header `Cache-Control: no-store`, dan `staleTimes: 0`; sekaligus memantau validitas sesi (`/api/citizen/me` & respons `401`) agar jika akun dihapus admin atau sistem direset/direstore, cookie dibersihkan dan browser langsung keluar ke `/masuk`.

---

## 3. Fitur Web Admin (`web-admin`)

### A. Autentikasi, Keamanan Akun & Sesi
- Login dengan password `scrypt` & cookie bertanda tangan `HMAC-SHA256` (`dlh_admin_session`).
- **Ganti Email Admin Wajib OTP 6 Digit** via Gmail SMTP (`/akun`) — selama email masih default `.local`, ganti/reset password dikunci.
- **Lupa & Reset Password Admin** (`/lupa-password`, `/reset-password`) dengan deteksi domain origin otomatis.
- **Uji Koneksi Gmail SMTP** langsung dari halaman `/akun`.
- **Auto-Logout Sesi Invalid:** Watcher `/api/auth/me` di `AdminShell` otomatis mengeluarkan admin ke `/login` apabila sesi diinvalidasi saat Reset atau Restore.

### B. Manajemen Operasional, Layanan & Konten Publik
- **Ringkasan Dashboard (`/`) & Segarkan Data Tanpa Cache Usang:** Statistik pengaduan, pengajuan layanan, master data, dan 5 laporan terbaru dengan tombol in-place **Segarkan Data** (`RefreshButton`) pada `/`, `/pengaduan`, `/pengajuan-layanan`, dan `/akun-warga`.
- **Pengaduan Warga (`/pengaduan`):** Filter status & sumber (`Akun Warga` vs `Via Web`), lihat **Email Pelapor** (`mailto:` & kolom CSV untuk laporan dari Akun Warga), foto bukti, koordinat & tombol **Buka Titik di Google Maps**, ubah status/petugas/catatan tindak lanjut, chat langsung 2 arah, export CSV per halaman, serta hapus satuan atau **ceklis hapus kolektif berkonfirmasi** (khusus status `Selesai` / `Ditolak`).
- **Pengajuan Layanan (`/pengajuan-layanan`):** Tinjau jawaban form & lampiran pemohon (nama, email, no. HP), ubah status keseluruhan & per tahap, chat langsung 2 arah, unggah/ganti surat hasil resmi (`service-results`), serta hapus satuan atau **ceklis hapus kolektif berkonfirmasi** (khusus status `Ditolak`).
- **Manajemen Layanan Publik (`/layanan`):**
  - Pilih mode **Info Statis** atau **Layanan Online (Full Custom)** dengan perancang tahap & field custom (`OnlineServiceBuilder`).
  - **Upload Multi-Berkas Formulir Unduhan (Opsional):** Unggah 0, 1, atau banyak file sekaligus (PDF, Word `.doc/.docx`, Excel `.xls/.xlsx`, JPG/PNG/WEBP, maks. 10 MB/file) ke `service-attachments/templates/`.
- **Akun Warga Terdaftar (`/akun-warga`):** Daftar terpaginasi, pencarian, detail profil & riwayat aktivitas warga (tanpa mengekspos password/hash), serta hapus satuan/kolektif yang otomatis membersihkan seluruh data relasi & berkas di 3 bucket Storage sekaligus me-logout warga aktif.
- **Manajemen FAQ Warga (`/faq`):** CRUD FAQ lengkap, kategori bawaan (`Pengaduan`, `Sampah`, `Layanan`, `Umum`) maupun kategori custom, pengatur urutan, serta toggle cepat tampil di Beranda & status aktif.
- **Manajemen Jadwal, Lokasi & Pengumuman (`/jadwal`, `/lokasi`, `/pengumuman`):** CRUD jadwal angkut, titik `TPS`/`TPS3R`/`Bank Sampah` dengan peta klik/seret koordinat (`LocationPickerMap`), serta pengumuman dinas.
- **Profil, Lokasi Peta Kantor & Struktur Organisasi Custom (`/profil-dinas`):**
  - Edit visi, misi, tugas pokok, kontak resmi, nomor WhatsApp, serta toggle aktif/nonaktif tombol WhatsApp mengambang.
  - **Pemilih Titik Peta Kantor Custom:** Klik titik di peta, seret pin hijau, pakai tombol **Pakai GPS Saat Ini**, atau isi angka `Latitude`/`Longitude` langsung (`kantor_lat`, `kantor_lng`) serta tombol **Cek di Google Maps**.
  - **Editor Struktur Organisasi & Hierarki 100% Custom (`OrgStructureEditor`):** Tambah/ubah jabatan, nama pejabat, keterangan tambahan, atasan langsung tanpa batasan level, tipe garis (`Komando Solid` vs `Staf Putus-putus`), warna kartu, dan urutan, lengkap dengan **Pratinjau Langsung Bagan SVG**.

### C. Backup `.zip` Bertanda Tangan, Restore Ketat, Reset & Audit Storage (`/backup-reset`)
- **Backup `.zip` Penuh:** Mengekspor seluruh 10 tabel operasional (`site_settings`, `schedules`, `locations`, `services`, `announcements`, `faqs`, `citizen_users`, `complaints`, `service_submissions`, `chat_messages`) dan seluruh berkas di 3 bucket Storage ke dalam satu arsip `.zip` berisi `data.json`, `manifest.json` (checksum `SHA-256` & `projectRef`), dan `SIGNATURE.sig` (`HMAC-SHA256`).
- **Restore Ketat 2 Tahap:** Memeriksa magic bytes ZIP, struktur entri, kecocokan `projectRef`, tanda tangan digital `SIGNATURE.sig`, checksum `SHA-256` seluruh data & lampiran, serta validasi skema sebelum pratinjau terverifikasi. Eksekusi wajib mengetik `RESTORE BACKUP` dan otomatis mengeluarkan seluruh sesi aktif.
- **Reset ke Data Default:** Wajib konfirmasi ganda + mengetik `RESET DATA DEFAULT`, otomatis mengunduh backup pra-reset bertoken `X-Backup-Token` sebelum menghapus data, memulihkan data seed bawaan, serta merotasi seluruh UUID akun agar semua sesi warga & admin otomatis ter-logout.
- **Pembersihan Storage Terpusat & Audit File Yatim:**
  - Penghapusan pengaduan, penghapusan/revisi pengajuan, penggantian surat hasil, edit/hapus layanan & formulir, pembatalan unggahan sebelum submit, serta rollback gagal simpan otomatis menghapus file terkait di `complaint-photos`, `service-attachments`, dan `service-results` (`storage-cleanup.ts`).
  - Tersedia tombol **Scan File Yatim** dan **Bersihkan File Yatim** (`/api/admin/backup/prune-storage`) di `/backup-reset` untuk memeriksa dan menghapus berkas yang sudah tidak terhubung di mana pun di PostgreSQL.

---

## 4. Langkah Setup Supabase

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di Supabase Dashboard, lalu jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) *(skrip bersifat idempoten, aman dijalankan ulang untuk memperbarui tabel/kolom baru seperti `citizen_email_otps`, `faqs`, `formulir_files`, maupun `kantor_lat` / `kantor_lng`)*.
3. Ambil kredensial di **Project Settings -> API**:
   - `Project URL` -> `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY`

---

## 5. Langkah Setup Gmail SMTP (OTP, Notifikasi & Reset Password)

1. Gunakan akun Gmail pengelola yang sudah mengaktifkan **2-Step Verification**.
2. Buka **Google Account -> Security -> App Passwords**, buat App Password baru (16 karakter).
3. Masukkan ke variabel environment `.env` pada **kedua** aplikasi (`web-masyarakat` dan `web-admin`):
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=emailanda@gmail.com
   SMTP_PASS=16-digit-app-password
   SMTP_FROM="DLH Tana Toraja <emailanda@gmail.com>"
   ```

---

## 6. Menjalankan & Memverifikasi Secara Lokal

### Web Masyarakat (Port 3000)
```bash
cd web-masyarakat
cp .env.example .env   # isi kredensial Supabase, CITIZEN_SESSION_SECRET, & Gmail SMTP
npm install
npm run dev
```

### Web Admin (Port 3001)
```bash
cd web-admin
cp .env.example .env   # isi kredensial Supabase, ADMIN_SESSION_SECRET, & Gmail SMTP
npm install
npm run dev
```

### Pemeriksaan TypeScript, Lint & Placeholder
```bash
(cd web-masyarakat && npx tsc --noEmit && npm run lint && npm run check-placeholders)
(cd web-admin && npx tsc --noEmit && npm run lint)
```

---

## 7. Cara Deploy ke 2 Project Vercel Berbeda

1. **Project Vercel 1 (`web-masyarakat`):**
   - Hubungkan repo GitHub ini ke Vercel dan atur **Root Directory** = `web-masyarakat`.
   - Isi semua Environment Variables sesuai [`web-masyarakat/.env.example`](./web-masyarakat/.env.example) (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CITIZEN_SESSION_SECRET`, dan `SMTP_*`).
2. **Project Vercel 2 (`web-admin`):**
   - Buat project baru di Vercel dari repo GitHub yang sama dan atur **Root Directory** = `web-admin`.
   - Isi semua Environment Variables sesuai [`web-admin/.env.example`](./web-admin/.env.example) (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`, dan `SMTP_*`).
   - *Catatan:* Tautan reset password di kedua aplikasi otomatis mendeteksi origin domain dari request sehingga tidak perlu konfigurasi URL manual di `.env`.

---

## 8. Login Awal Admin & Pergantian Email Pertama

1. Buka Web Admin (`/login`) -> login dengan kredensial seed default:
   - **Email:** `admin@dlh-toraja.local`
   - **Password:** `AdminDLH2026!`
2. Buka menu **Akun, Email OTP & SMTP** (`/akun`).
3. Masukkan alamat email Gmail/dinas aktif Anda dan password saat ini -> klik **Kirim Kode OTP ke Email Baru**.
4. Cek kotak masuk (atau folder **Spam**) email baru Anda, masukkan 6 digit OTP -> klik **Verifikasi & Simpan Email**.
5. Uji koneksi SMTP lewat tombol **Kirim Email Uji**, lalu perbarui password login admin.
