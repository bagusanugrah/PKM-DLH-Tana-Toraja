# Sistem Informasi, Layanan Publik & Pengaduan DLH Kabupaten Tana Toraja

Sistem web terpadu untuk **Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja** tanpa ketergantungan formulir pihak ketiga (seperti Google Form, Google Sheets, maupun Google My Maps). Seluruh data, berkas, dan logika bisnis berjalan di **Next.js App Router + Supabase (PostgreSQL, RLS & Storage)** serta autentikasi & notifikasi email melalui **Gmail SMTP (Nodemailer)**.

---

## 1. Arsitektur 2 Web Terpisah (2 Project Vercel)

```
PKM-DLH-Tana-Toraja/
├── docs/
│   └── User-Manual-Pegawai-DLH-Tana-Toraja.pdf  # Panduan operasional pegawai DLH (PDF)
├── supabase/
│   └── schema.sql        # Skema 16 tabel PostgreSQL, index, RLS, 3 Storage bucket, & data seed awal
├── web-masyarakat/       # Project Vercel #1 — Portal Publik & Dashboard Warga (Port 3000)
└── web-admin/            # Project Vercel #2 — Dashboard Admin Dinas (Port 3001)
```

---

## 2. Fitur Utama Web Masyarakat (`web-masyarakat`)

### A. Portal Publik Warga (Tanpa Perlu Akun)
- **Beranda, Navigasi & Edukasi:** Banner responsif, header mobile/tablet yang ringkas & rapi tanpa tombol menu ganda (`NavMenu` breakpoint `lg`), ringkasan statistik cakupan wilayah, 4 kartu aksi cepat, pengumuman aktif dinas, panduan pemilahan sampah (Organik, Anorganik, B3), Cek Jenis Sampah interaktif, Tips 3R, 3 langkah melapor, dan **FAQ Dinamis** dari Supabase (dengan catatan cek kotak masuk/spam pada halaman OTP & reset password).
- **Profil Dinas, Struktur Organisasi Dinamis & Kebijakan Privasi (`/profil`, `/privasi`):**
  - Visi, misi, tugas pokok, daftar **Pimpinan & Pejabat Struktural**, serta **Bagan Struktur Organisasi SVG 100% Dinamis** (digambar otomatis dari hierarki custom Admin, dilengkapi modal **Lihat Ukuran Penuh** dan tombol **Unduh Bagan (.svg)**—tanpa gambar bagan statis).
  - Kontak resmi, toggle tombol WhatsApp mengambang yang dikontrol dinas, **peta lokasi kantor (`Kantor DLH`)** & tombol **Petunjuk Arah Google Maps** yang tersinkronisasi dari koordinat `kantor_lat` / `kantor_lng` di Supabase, serta Kebijakan Privasi UU PDP (`/privasi`).
- **Katalog Layanan Publik (`/layanan`):**
  - Menampilkan layanan mode **Info Statis** maupun **Layanan Online Full-Custom** (`Tersedia Online`).
  - Mendukung **multi-berkas formulir unduhan** (0 file untuk layanan murni online, atau 1 maupun lebih file formulir/dokumen pendukung).
- **Informasi Persampahan (`/informasi`):**
  - Tabel jadwal angkut sampah per kecamatan dengan penanda otomatis *"Hari Ini"* (WITA), filter kecamatan, pencarian wilayah, tombol Bagikan ke WhatsApp, dan mode Cetak jadwal.
  - Peta interaktif **Leaflet** titik TPS, TPS3R, dan Bank Sampah dari Supabase + daftar lokasi dengan tombol Petunjuk Arah.
- **Pengaduan Cepat & Lacak Status (`/pengaduan`):**
  - Formulir pengaduan langsung tanpa login, pemilih titik koordinat peta interaktif dengan pembatas geografis wilayah Kabupaten Tana Toraja (*geofencing*), serta upload foto bukti ke Supabase Storage (`complaint-photos`).
  - Nomor registrasi otomatis (`DLH-YYYYMMDD-XXXX`), notifikasi email masuk ke admin aktif via Gmail SMTP, serta fitur **Lacak Status Pengaduan** publik lengkap dengan tampilan koordinat & tombol **Buka Titik di Google Maps**.

### B. Akun Warga & Dashboard Warga (`/daftar`, `/masuk`, `/dashboard`)
- **Pendaftaran Aman Berbasis OTP Email & Lupa Password Informasional:** Akun warga hanya terbuat di database setelah kode OTP 6 digit yang dikirim via Gmail SMTP berhasil diverifikasi (berlaku 10 menit, maks. 5 percobaan). Dilengkapi fitur **Lupa Password & Reset Password** dengan deteksi origin domain otomatis serta pemberitahuan langsung (`HTTP 404` + tautan `/daftar`) apabila email belum terdaftar sebagai akun warga.
- **Dashboard Akun Warga (`/dashboard`):**
  - Kirim & pantau seluruh riwayat pengaduan akun (ditandai sebagai sumber `Akun Warga`) lengkap dengan paginasi, filter status, pencarian, tampilan titik koordinat & tombol **Buka Titik di Google Maps** untuk mengecek kembali lokasi yang ditandai, serta tombol **Muat Ulang** in-place tanpa memuat ulang seluruh tab.
  - **Chat langsung 2 arah** dengan admin dinas pada setiap pengaduan maupun pengajuan layanan (polling otomatis ringan setiap 6 detik saat kotak chat terbuka).
  - **Pengajuan Layanan Online Custom (`LYN-YYYYMMDD-XXXX`):** Alur bertahap dinamis (Tahap Info, Formulir Custom dengan teks/angka/tanggal/pilihan/upload berkas ke `service-attachments`, dan Status Penerbitan), revisi pengajuan apabila berstatus *Perlu Perbaikan*, tombol **Muat Ulang** in-place, serta unduh surat/dokumen hasil resmi (`service-results`).
  - **Profil Akun Mandiri:** Ganti email warga dengan syarat verifikasi **OTP 6 digit ke email baru** + konfirmasi password saat ini (`citizen_email_otps`), ubah biodata, dan ubah password dengan field wajib **Konfirmasi Password Baru** untuk mencegah salah ketik.
  - **Auto-Logout & Data Real-Time Tanpa Cache Usang:** Konfigurasi `force-dynamic`, header `Cache-Control: no-store`, dan `staleTimes: 0` memastikan data selalu segar; sekaligus memantau validitas sesi (`/api/citizen/me` & respons `401`) agar jika akun dihapus admin atau sistem direset/direstore, cookie dibersihkan dan browser langsung keluar ke `/masuk`.

---

## 3. Fitur Utama Web Admin (`web-admin`)

### A. Autentikasi, Keamanan Akun & Sesi
- Login dengan cookie bertanda tangan `HMAC-SHA256` + hash password `scrypt`.
- **Ganti Email Admin Wajib OTP 6 Digit** via Gmail SMTP (jika OTP salah/kedaluwarsa/gagal terkirim, email tidak berubah).
- **Lupa & Reset Password Admin** via Gmail SMTP dengan deteksi domain origin otomatis (tanpa perlu konfigurasi manual URL Vercel).
- **Uji Koneksi Gmail SMTP** langsung dari halaman **Akun, Email OTP & SMTP** (`/akun`).
- **Auto-Logout Sesi Invalid:** Watcher `/api/auth/me` di `AdminShell` otomatis mengeluarkan admin ke `/login` apabila sesi diinvalidasi (misalnya saat Reset atau Restore).

### B. Manajemen Operasional, Layanan & Konten Publik
- **Ringkasan Dashboard (`/`) & Segarkan Data Tanpa Cache Usang:** Statistik jumlah pengaduan, kategori masalah, dan laporan terbaru dimuat dinamis tanpa cache router usang (`staleTimes: 0`, `force-dynamic`, `no-store`) serta dilengkapi tombol **Segarkan Data** in-place pada halaman utama, pengaduan, pengajuan layanan, dan akun warga agar admin cukup menyegarkan tabel tanpa *hard refresh* seluruh halaman atau membebani traffic dengan polling latar belakang.
- **Pengaduan Warga (`/pengaduan`):** Filter status & sumber (`Akun Warga` vs `Via Web`), lihat **Email Pelapor** (khusus pelapor via Akun Warga lengkap dengan tautan `mailto:` dan kolom CSV), foto bukti, koordinat & tombol **Buka Titik di Google Maps**, ubah status/petugas/catatan tindak lanjut, chat langsung 2 arah dengan pelapor berakun, export CSV per halaman, serta hapus satuan atau **ceklis hapus kolektif berkonfirmasi** (khusus status `Selesai` / `Ditolak`).
- **Pengajuan Layanan (`/pengajuan-layanan`):** Periksa isian & berkas pemohon, ubah status pengajuan maupun per tahap, chat langsung dengan pemohon, unggah surat/dokumen hasil resmi (`service-results`), serta hapus satuan atau **ceklis hapus kolektif berkonfirmasi** (khusus status `Ditolak`).
- **Manajemen Layanan Publik (`/layanan`):**
  - Pilih mode **Info Statis** atau **Layanan Online (Full Custom)** dengan perancang tahap & field custom (`OnlineServiceBuilder`).
  - **Upload Multi-Berkas Formulir Unduhan (Opsional):** Unggah 0, 1, atau banyak file sekaligus (PDF, Word `.doc/.docx`, Excel `.xls/.xlsx`, gambar, maks. 10 MB/file) ke Supabase Storage `service-attachments/templates/` beserta pengaturan label tombol unduh.
- **Akun Warga Terdaftar (`/akun-warga`):**
  - Lihat daftar terpaginasi, pencarian, dan detail profil lengkap tiap warga beserta riwayat pengaduan & pengajuan layanannya (tanpa pernah mengekspos password/hash).
  - Hapus satuan maupun **ceklis hapus kolektif berkonfirmasi** yang otomatis membersihkan seluruh data terkait (pengaduan, pengajuan layanan, chat, token OTP/reset, serta semua file di `complaint-photos`, `service-attachments`, dan `service-results`) sekaligus me-logout warga jika sedang aktif login.
- **Manajemen FAQ Warga (`/faq`):** CRUD FAQ lengkap, kategori bawaan (`Pengaduan`, `Sampah`, `Layanan`, `Umum`) atau custom, pengatur urutan tampil, toggle cepat tampil di Beranda & status aktif.
- **Manajemen Jadwal, Lokasi & Pengumuman (`/jadwal`, `/lokasi`, `/pengumuman`):** CRUD jadwal angkut, titik TPS/TPS3R/Bank Sampah dengan peta klik koordinat, serta pengumuman dinas.
- **Profil, Lokasi Peta Kantor & Struktur Organisasi Custom (`/profil-dinas`):**
  - Edit visi, misi, tugas pokok, kontak resmi, nomor WhatsApp, serta toggle aktif/nonaktif tombol WhatsApp mengambang.
  - **Pemilih Titik Peta Kantor Custom:** Klik titik di peta, seret pin, pakai tombol **Pakai GPS Saat Ini**, atau ketik Latitude/Longitude langsung (`kantor_lat`, `kantor_lng`) serta uji lewat **Cek di Google Maps**.
  - **Editor Struktur Organisasi & Hierarki 100% Custom (`OrgStructureEditor`):** Tambah/ubah jabatan, nama pejabat, sub-keterangan, atasan langsung tanpa batasan level, tipe garis (`Komando Solid` vs `Staf Putus-putus`), warna kartu, dan urutan, lengkap dengan **Pratinjau Langsung Bagan SVG**.

### C. Backup `.zip` Bertanda Tangan, Restore Ketat, Reset & Audit Storage (`/backup-reset`)
- **Backup `.zip` Penuh:** Mengekspor seluruh 10 tabel operasional (`site_settings`, `schedules`, `locations`, `services`, `announcements`, `faqs`, `citizen_users`, `complaints`, `service_submissions`, `chat_messages`) dan seluruh file di 3 bucket Storage ke dalam satu arsip `.zip` berisi `data.json`, `manifest.json` (checksum SHA-256 tiap komponen & `projectRef`), dan `SIGNATURE.sig` (`HMAC-SHA256`).
- **Restore Ketat 2 Tahap:** Memeriksa magic bytes ZIP, struktur entri, kecocokan `projectRef` Supabase, tanda tangan digital `SIGNATURE.sig`, checksum SHA-256 semua data & lampiran, serta validasi skema baris sebelum menampilkan pratinjau terverifikasi. File non-ZIP, ZIP sembarangan, backup proyek lain, atau file yang dimodifikasi/direkayasa manual langsung ditolak. Eksekusi wajib ketik `RESTORE BACKUP`.
- **Reset ke Data Default:**
  - Wajib melalui modal konfirmasi, centang pernyataan, dan ketik `RESET DATA DEFAULT`.
  - **Backup Otomatis Pra-Reset:** Sistem wajib membuat dan mengunduh file backup `.zip` terlebih dahulu serta memvalidasi `X-Backup-Token` bertanda tangan di server sebelum menghapus data baru apa pun.
  - Memulihkan data seed bawaan dan merotasi seluruh UUID akun sehingga **semua akun (warga & admin) yang sedang login otomatis ter-logout**.
- **Pembersihan Storage Terpusat & Audit File Yatim:**
  - Setiap aksi hapus (satuan maupun kolektif), penggantian berkas (formulir layanan, surat hasil, revisi pengajuan), pembatalan unggahan sebelum submit, hingga kegagalan insert database secara otomatis membersihkan objek di `complaint-photos`, `service-attachments`, dan `service-results` yang sudah tidak terhubung di database (`storage-cleanup.ts`).
  - Tersedia fitur **Scan File Yatim** dan **Bersihkan File Yatim** (`/api/admin/backup/prune-storage`) di halaman Backup & Reset untuk mengaudit dan menghapus berkas lama yang tidak tercatat di mana pun di PostgreSQL.

---

## 4. Langkah Setup Supabase

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di Supabase Dashboard, lalu jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) *(skrip bersifat idempoten, aman dijalankan ulang setelah pembaruan skema seperti tabel `citizen_email_otps`, `faqs`, `formulir_files`, maupun kolom `kantor_lat` / `kantor_lng`)*.
3. Ambil kredensial di **Project Settings -> API**:
   - `Project URL` -> `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY`

---

## 5. Langkah Setup Gmail SMTP (OTP, Notifikasi & Reset Password)

1. Gunakan akun Gmail khusus dinas/pengelola yang sudah mengaktifkan **2-Step Verification**.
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

## 6. Menjalankan Secara Lokal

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

---

## 7. Cara Deploy ke 2 Project Vercel Berbeda

1. **Project Vercel 1 (Web Masyarakat):**
   - Hubungkan repo GitHub ini ke Vercel.
   - Atur **Root Directory** = `web-masyarakat`.
   - Isi semua Environment Variables sesuai [`web-masyarakat/.env.example`](./web-masyarakat/.env.example) (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CITIZEN_SESSION_SECRET`, dan variabel `SMTP_*`).
2. **Project Vercel 2 (Web Admin):**
   - Buat project baru di Vercel dari repo GitHub yang sama.
   - Atur **Root Directory** = `web-admin`.
   - Isi semua Environment Variables sesuai [`web-admin/.env.example`](./web-admin/.env.example) (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`, dan variabel `SMTP_*`).
   - *Catatan:* Anda tidak perlu mengisi URL Vercel secara manual pada `.env` karena tautan reset password di kedua aplikasi otomatis mendeteksi origin domain request.

---

## 8. Login Awal Admin & Pergantian Email Pertama

1. Buka Web Admin (`/login`) -> login dengan kredensial seed default:
   - **Email:** `admin@dlh-toraja.local`
   - **Password:** `AdminDLH2026!`
2. Buka menu **Akun, Email OTP & SMTP** (`/akun`).
3. Masukkan alamat email Gmail/dinas aktif Anda dan password saat ini -> klik **Kirim Kode OTP ke Email Baru**.
4. Cek kotak masuk (atau folder **Spam**) email baru Anda, masukkan 6 digit OTP -> klik **Verifikasi & Simpan Email**.
5. Setelah terverifikasi, seluruh login berikutnya, reset password, dan notifikasi laporan masuk dari web masyarakat otomatis menggunakan email aktif tersebut.
