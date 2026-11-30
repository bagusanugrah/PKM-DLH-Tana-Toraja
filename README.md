# Sistem Informasi & Pengaduan DLH Kabupaten Tana Toraja

Sistem web terpadu untuk **Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja** tanpa ketergantungan formulir pihak ketiga (seperti Google Form/Google Sheets). Seluruh data tersimpan di **Supabase** dan notifikasi/keamanan email menggunakan **Gmail SMTP**.

---

## 1. Arsitektur 2 Web Terpisah (2 Project Vercel)

```
PKM-DLH-Tana-Toraja/
├── supabase/
│   └── schema.sql        # Skema tabel, RLS, Storage bucket foto, dan data seed awal
├── web-masyarakat/       # Project Vercel #1 — Portal Publik Warga (Port 3000)
└── web-admin/            # Project Vercel #2 — Dashboard Admin Dinas (Port 3001)
```

### Fitur Utama Web Masyarakat (`web-masyarakat`)
- **Beranda & Edukasi:** Banner responsif, statistik cakupan wilayah, 4 kartu cepat, pengumuman terkini dari Supabase, panduan pemilahan sampah (Organik, Anorganik, B3), cek jenis sampah interaktif, tips 3R, 3 langkah melapor, dan FAQ.
- **Profil & Layanan:** Visi, misi, tugas pokok, pejabat struktural, bagan struktur, peta kantor (OpenStreetMap/Leaflet), katalog layanan publik + unduh formulir PDF, dan halaman Kebijakan Privasi (UU No. 27 Tahun 2022 PDP).
- **Informasi Persampahan:** Tabel jadwal angkut sampah per kecamatan dengan penanda otomatis *"Hari Ini"* (WITA), filter kecamatan, pencarian, bagikan ke WhatsApp, mode cetak rapi, peta interaktif **Leaflet** titik TPS/TPS3R/Bank Sampah langsung dari Supabase, serta daftar lokasi dengan tombol Petunjuk Arah.
- **Pengaduan Native & Lacak Status:** Formulir pengaduan langsung (tanpa login Google) lengkap dengan **upload foto bukti** ke Supabase Storage, nomor registrasi otomatis (`DLH-YYYYMMDD-XXXX`), notifikasi email otomatis ke email admin aktif via Gmail SMTP, serta fitur **Lacak Status Pengaduan** tanpa membocorkan identitas pelapor.

### Fitur Utama Web Admin (`web-admin`)
- **Autentikasi Supabase + Keamanan Email:**
  - Login dengan akun default hasil seed (`admin@dlh-toraja.local` / `AdminDLH2026!`).
  - **Ganti Email Admin di Dashboard wajib verifikasi OTP 6 digit** via Gmail SMTP (jika OTP salah, kadaluarsa, atau gagal terkirim, email admin tidak berubah).
  - **Lupa Password & Reset Password** via tautan email Gmail SMTP (berlaku 30 menit).
  - **Uji Koneksi Gmail SMTP** langsung dari halaman Pengaturan Akun.
- **Dashboard & Manajemen Data:**
  - Ringkasan statistik pengaduan & kategori masalah.
  - Manajemen pengaduan (filter status, lihat foto bukti, perbarui status/petugas/catatan tindak lanjut, export CSV).
  - CRUD Jadwal Angkut, CRUD Lokasi TPS/TPS3R/Bank Sampah (dengan peta klik pilih koordinat), CRUD Pengumuman, CRUD Layanan Publik, dan Pengaturan Profil/Kontak Dinas.

---

## 2. Langkah Setup Supabase

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di Supabase Dashboard, lalu jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql).
3. Ambil kredensial di **Project Settings -> API**:
   - `Project URL` -> `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key -> `SUPABASE_SERVICE_ROLE_KEY`

---

## 3. Langkah Setup Gmail SMTP (Untuk Notifikasi, OTP & Lupa Password)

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

## 4. Menjalankan Secara Lokal

### Web Masyarakat (Port 3000)
```bash
cd web-masyarakat
cp .env.example .env   # isi kredensial Supabase & Gmail SMTP
npm install
npm run dev
```

### Web Admin (Port 3001)
```bash
cd web-admin
cp .env.example .env   # isi kredensial Supabase, ADMIN_SESSION_SECRET & Gmail SMTP
npm install
npm run dev
```

---

## 5. Cara Deploy ke 2 Project Vercel Berbeda

1. **Project Vercel 1 (Web Masyarakat):**
   - Hubungkan repo GitHub ini ke Vercel.
   - Atur **Root Directory** = `web-masyarakat`.
   - Isi semua Environment Variables sesuai `web-masyarakat/.env.example`.
2. **Project Vercel 2 (Web Admin):**
   - Buat project baru di Vercel dari repo GitHub yang sama.
   - Atur **Root Directory** = `web-admin`.
   - Isi semua Environment Variables sesuai `web-admin/.env.example` (pastikan `NEXT_PUBLIC_ADMIN_URL` diisi URL Vercel admin Anda agar link reset password mengarah ke domain yang benar).

---

## 6. Login Awal Admin & Pergantian Email Pertama

1. Buka Web Admin -> login dengan kredensial seed default:
   - **Email:** `admin@dlh-toraja.local`
   - **Password:** `AdminDLH2026!`
2. Buka menu **Akun, Email OTP & SMTP**.
3. Masukkan alamat email Gmail/dinas asli Anda dan password saat ini -> klik **Kirim Kode OTP ke Email Baru**.
4. Cek kotak masuk email baru Anda, masukkan 6 digit OTP -> klik **Verifikasi & Simpan Email**.
5. Setelah terverifikasi, seluruh login berikutnya, reset password, dan notifikasi laporan masuk dari web masyarakat otomatis menggunakan email baru tersebut.
