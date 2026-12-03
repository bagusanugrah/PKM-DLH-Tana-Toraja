# PRD — Sistem Informasi, Layanan Publik & Pengaduan DLH Kabupaten Tana Toraja

> **Dokumen ini mendokumentasikan Product Requirements Document (PRD) aktual dari sistem terpadu v3.3** yang terimplementasi penuh pada repositori ini. Seluruh arsitektur, struktur direktori, skema database, endpoint API, variabel environment, komponen UI, dan kode kebutuhan (**F01–F24**, **K01–K15**, dan **E01–E19**) disusun langsung berdasarkan kode sumber aktual di `web-masyarakat/`, `web-admin/`, dan `supabase/schema.sql`.
>
> **Konteks:** Proyek PKM untuk **Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja** sebagai mitra, diimplementasikan sebagai sistem produksi mandiri (**Dual-App Next.js + Supabase PostgreSQL & Storage + Gmail SMTP**) tanpa formulir/spreadsheet pihak ketiga.

---

## 1. Ringkasan Produk & Sasaran

| Item | Keterangan Aktual |
|---|---|
| **Nama Produk** | Sistem Informasi, Layanan Publik & Pengaduan DLH Kabupaten Tana Toraja |
| **Mitra** | Dinas Lingkungan Hidup (DLH) Kabupaten Tana Toraja |
| **Arsitektur** | 2 Aplikasi Next.js Terpisah (`web-masyarakat` & `web-admin`) berbagi 1 proyek **Supabase** + **Gmail SMTP** |
| **Pengguna Utama** | 1. **Warga Publik** (akses tanpa login lewat HP/komputer)<br/>2. **Warga Berakun OTP** (pantau aduan, chat 2 arah, ajukan layanan online)<br/>3. **Pegawai / Admin DLH** (kelola konten, tindak lanjut pengaduan & layanan, backup/reset) |
| **Tujuan Utama** | 1. Warga mudah melihat jadwal angkut, lokasi TPS/TPS3R/Bank Sampah, info layanan, profil & bagan organisasi, serta FAQ.<br/>2. Warga mudah melapor (cepat tanpa login maupun via akun OTP) dengan titik peta geofence & bukti foto.<br/>3. Warga dapat mengajukan layanan/surat online bertahap dan mengunduh dokumen hasil.<br/>4. Pegawai DLH mengelola seluruh data, konten, berkas, dan tindak lanjut mandiri dari Dashboard Admin tanpa menulis kode atau bergantung pihak ketiga (Google Form/Sheets/My Maps). |
| **Bahasa Antarmuka** | Bahasa Indonesia sederhana dan komunikatif |
| **Biaya Operasional** | Dapat berjalan pada tier gratis Vercel Hobby + Supabase Free + Gmail App Password (domain `.go.id`/`.id` bersifat opsional) |

---

## 2. Arsitektur Sistem Terpadu

```
┌────────────────────────────────────────┐        ┌────────────────────────────────────────┐
│     web-masyarakat (Vercel #1, :3000)  │        │       web-admin (Vercel #2, :3001)     │
│  • Portal Publik (SSR/Dynamic, No-Cache│        │  • Dashboard Admin Terautentikasi      │
│  • Pengaduan Cepat + Geofence Leaflet  │        │  • Kelola Aduan, Layanan, Warga, FAQ   │
│  • Akun Warga OTP + Chat + Layanan     │        │  • Backup .zip Bertanda Tangan / Reset │
└───────────────────┬────────────────────┘        └───────────────────┬────────────────────┘
                    │      service_role (Server Route Handlers)       │
                    └────────────────────────┬────────────────────────┘
                                             ▼
                    ┌─────────────────────────────────────────────────┐
                    │                    SUPABASE                     │
                    │  • PostgreSQL (16 Tabel + RLS aktif di semua)   │
                    │  • Storage (3 Bucket: complaint-photos,         │
                    │    service-attachments, service-results)        │
                    └────────────────────────┬────────────────────────┘
                                             │
                                             ▼
                    ┌─────────────────────────────────────────────────┐
                    │         Gmail SMTP (Nodemailer Port 465 SSL)    │
                    │  • OTP 6 digit daftar/ganti email warga & admin │
                    │  • Tautan Reset Password (origin dinamis)       │
                    │  • Notifikasi Pengaduan & Pengajuan Baru        │
                    └─────────────────────────────────────────────────┘
```

### Prinsip Teknis Utama
1. **Isolasi Rahasia Server-Only:** Seluruh operasi baca/tulis privat ke Supabase menggunakan `SUPABASE_SERVICE_ROLE_KEY` di dalam **Server Components** dan **Next.js Route Handlers**, bukan langsung dari browser klien.
2. **Row Level Security (RLS) Aktif Menyeluruh:** Keenam belas tabel mengaktifkan RLS; tabel sensitif tidak diberi policy `anon`.
3. **Zero Stale Cache (`force-dynamic` + `no-store` + `staleTimes: 0`):**
   - Kedua `next.config.mjs` mengatur `experimental.staleTimes: { dynamic: 0, static: 0 }` dan header `Cache-Control: no-store, no-cache, must-revalidate` untuk `/api/:path*`.
   - Client Supabase di `web-masyarakat/lib/supabase.ts` dan `web-admin/lib/supabase.ts` menyuntikkan `fetch(..., { cache: 'no-store' })`.
   - Daftar data pengaduan/pengajuan/akun memakai tombol penyegaran **in-place** (`RefreshButton.tsx` di admin, **Segarkan Data** di dashboard warga) tanpa polling latar belakang 10 detik, sedangkan panel chat aktif melakukan polling ringan setiap **6 detik** saat terbuka.
4. **Deteksi Origin Domain Dinamis:** Fungsi `getRequestOrigin()` (`web-masyarakat/lib/site-url.ts` & `web-admin/app/api/auth/forgot-password/route.ts`) membaca header `x-forwarded-host` / `host` / `x-forwarded-proto` sehingga tautan reset password bekerja otomatis di localhost maupun domain Vercel tanpa perlu hardcode URL.
5. **Degradasi Anggun (Fallback Statis):** Jika koneksi Supabase belum dikonfigurasi saat pengembangan, `web-masyarakat/lib/` otomatis menyajikan data fallback dari `web-masyarakat/content/` (`jadwal.fallback.json`, `lokasi.fallback.json`, `layanan.ts`, `faq.ts`, `profil.ts`, `site.ts`).

---

## 3. Stack Teknologi Aktual

| Komponen | Paket & Versi Aktual (`package.json`) | Kegunaan |
|---|---|---|
| **Framework & Runtime** | `next` `^14.2.20`, `react` `^18.3.1`, `react-dom` `^18.3.1` | App Router, Server Components, Route Handlers serverless |
| **Bahasa & Kualitas Kode** | `typescript` `^5.7.2`, `eslint` `^8.57.1`, `eslint-config-next` `^14.2.20` | Type-safety & linting di kedua aplikasi |
| **Styling & Ikonografi** | `tailwindcss` `^3.4.16`, `postcss` `^8.4.49`, `autoprefixer` `^10.4.20`, `lucide-react` `^0.468.0` | Desain responsif mobile-first, kontras tinggi, token brand `#1F6B4A` |
| **Basis Data & Storage** | `@supabase/supabase-js` `^2.49.1` | PostgreSQL (16 tabel) + Storage (3 bucket publik-baca) |
| **Peta Interaktif & Geofence** | `leaflet` `^1.9.4`, `@types/leaflet` `^1.9.16` | Peta TPS/TPS3R/Bank Sampah, pemilih koordinat kantor, dan peta aduan berpoligon batas Tana Toraja |
| **Email Transaksional** | `nodemailer` `^6.10.0`, `@types/nodemailer` `^6.4.17` | Pengiriman OTP 6 digit, tautan reset password, uji SMTP, & notifikasi masuk |
| **Arsip ZIP & Kriptografi** | `jszip` `^3.10.2` (`web-admin`), `node:crypto` | Backup `.zip` bertanda tangan (`HMAC-SHA256` + `SHA-256`), hashing password `scrypt`, cookie sesi `HMAC-SHA256` |

---

## 4. Struktur Repositori Aktual

```
PKM-DLH-Tana-Toraja/
├── supabase/
│   └── schema.sql                           # Skema idempoten 16 tabel, index, RLS, 3 bucket Storage, & seed awal
├── web-masyarakat/                          # Project Vercel #1 (Port 3000) — Portal Publik & Dashboard Warga
│   ├── app/
│   │   ├── api/
│   │   │   ├── announcements/route.ts
│   │   │   ├── complaints/
│   │   │   │   ├── route.ts                 # Submit pengaduan cepat + foto + rollback foto jika gagal + email notif
│   │   │   │   └── track/route.ts           # Lacak status publik + koordinat lokasi
│   │   │   ├── health/route.ts
│   │   │   ├── locations/route.ts
│   │   │   ├── schedules/route.ts
│   │   │   └── citizen/
│   │   │       ├── auth/                    # register-request-otp, register-verify-otp, login, logout, forgot-password, reset-password
│   │   │       ├── chat/route.ts            # Chat 2 arah warga <-> admin
│   │   │       ├── complaints/route.ts      # Riwayat aduan warga berakun
│   │   │       ├── me/                      # GET/PATCH profil & password, request-email-otp, verify-email-otp
│   │   │       ├── submissions/route.ts     # Buat, lihat, & revisi pengajuan layanan + hapus berkas lama
│   │   │       └── upload/route.ts          # Upload & hapus sementara lampiran service-attachments
│   │   ├── daftar/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── informasi/page.tsx
│   │   ├── layanan/page.tsx
│   │   ├── lupa-password-warga/page.tsx
│   │   ├── masuk/page.tsx
│   │   ├── not-found.tsx
│   │   ├── page.tsx                         # Beranda
│   │   ├── pengaduan/page.tsx               # Form pengaduan + Lacak status + FAQ Pengaduan
│   │   ├── privasi/page.tsx                 # Kebijakan Privasi (UU No. 27/2022)
│   │   ├── profil/page.tsx                  # Visi, misi, pejabat, bagan SVG dinamis, kontak, peta kantor
│   │   ├── reset-password-warga/page.tsx
│   │   ├── layout.tsx, globals.css, manifest.ts, robots.ts, sitemap.ts
│   ├── components/                          # Accordion, Announcements, Banner, ChatPanel, CitizenDashboardClient,
│   │                                        # ComplaintForm, ComplaintMapCanvas, ComplaintMapPicker, ComplaintTracker,
│   │                                        # DynamicOrgChart, Footer, Header, LeafletMap, LocationList, MapEmbed,
│   │                                        # NavMenu, OfficeMap, OnlineServiceWizard, Pagination, ProfilOrgChartSection,
│   │                                        # QuickCards, QuickStats, ScheduleTable, SortingGuide, Steps,
│   │                                        # TextSizeControl, Tips3R, TorajaOrnament, WasteChecker, WhatsAppButton
│   ├── content/                             # Data fallback & statis edukasi (site.ts, profil.ts, layanan.ts, faq.ts,
│   │                                        # sampah.ts, daftarSampah.ts, jenisMasalah.ts, tips3r.ts, *.fallback.json)
│   ├── lib/                                 # announcements, api, citizen-auth, citizen-session-client, faqs, locations,
│   │                                        # mailer, org-structure, schedules, service-types, services, site-settings,
│   │                                        # site-url, storage-cleanup, supabase, toraja-bounds
│   ├── public/formulir/ & public/images/    # PDF formulir contoh & ikon PWA SVG (tanpa bagan statis)
│   ├── scripts/check-placeholders.mjs
│   ├── .env.example, next.config.mjs, package.json, tailwind.config.ts
├── web-admin/                               # Project Vercel #2 (Port 3001) — Portal Pegawai & Admin DLH
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/                        # login, logout, me, forgot-password, reset-password
│   │   │   ├── health/route.ts
│   │   │   └── admin/
│   │   │       ├── account/                 # GET/PATCH akun, request-email-otp, verify-email-otp, test-smtp
│   │   │       ├── announcements/           # route.ts, [id]/route.ts
│   │   │       ├── backup/                  # export, restore, reset, prune-storage
│   │   │       ├── chat/route.ts
│   │   │       ├── citizens/                # route.ts, [id]/route.ts (hapus bersih + auto-logout)
│   │   │       ├── complaints/              # route.ts, [id]/route.ts (bulk & single delete + foto bucket cleanup)
│   │   │       ├── dashboard/route.ts
│   │   │       ├── faqs/                    # route.ts, [id]/route.ts
│   │   │       ├── locations/               # route.ts, [id]/route.ts
│   │   │       ├── schedules/               # route.ts, [id]/route.ts
│   │   │       ├── services/                # route.ts, [id]/route.ts, upload-formulir/route.ts
│   │   │       ├── settings/route.ts
│   │   │       └── submissions/             # route.ts, [id]/route.ts, [id]/upload-result/route.ts
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx, page.tsx         # Ringkasan Dashboard
│   │   │   ├── akun/page.tsx                # Akun Admin, Email OTP & Uji SMTP
│   │   │   ├── akun-warga/page.tsx          # Manajemen Akun Warga Terdaftar
│   │   │   ├── backup-reset/page.tsx        # Backup .zip, Restore Ketat, Reset Default, Audit Storage
│   │   │   ├── faq/page.tsx
│   │   │   ├── jadwal/page.tsx
│   │   │   ├── layanan/page.tsx
│   │   │   ├── lokasi/page.tsx
│   │   │   ├── pengaduan/page.tsx
│   │   │   ├── pengajuan-layanan/page.tsx
│   │   │   ├── pengumuman/page.tsx
│   │   │   └── profil-dinas/page.tsx
│   │   ├── login/page.tsx, lupa-password/page.tsx, reset-password/page.tsx
│   ├── components/                          # AdminChatPanel, AdminShell, BulkDeleteBar, DeleteConfirmModal,
│   │                                        # DynamicListInput, DynamicOrgChart, LocationPickerMap, OnlineServiceBuilder,
│   │                                        # OrgStructureEditor, Pagination, RefreshButton, ServiceFormulirUploader
│   ├── lib/                                 # auth, backup-crypto, bulk-delete, citizen-cleanup, default-seed, mailer,
│   │                                        # org-structure, service-types, storage-cleanup, supabase
│   ├── .env.example, next.config.mjs, package.json, tailwind.config.ts
├── docs/
│   ├── AGENDA-PELATIHAN.md                  # Agenda pelatihan operasional 90 menit untuk pegawai
│   ├── DAFTAR-AKUN.md                       # Inventaris akun, komponen infra & prosedur serah terima
│   ├── HASIL-UJI-PENGGUNA.md                # Skenario & lembar pencatatan UAT warga dan pegawai
│   ├── PANDUAN-PENGELOLAAN.md               # Panduan ringkas pengelolaan sistem (Markdown)
│   └── User-Manual-Pegawai-DLH-Tana-Toraja.pdf  # Panduan operasional pegawai DLH (PDF 9 halaman A4)
├── PRD.md
└── README.md
```

---

## 5. Skema Basis Data & Storage (`supabase/schema.sql`)

### 5.1 Tabel PostgreSQL (16 Tabel, RLS Aktif Seluruhnya)

| Kelompok | Nama Tabel | Fungsi Utama |
|---|---|---|
| **Publik (`SELECT` aktif)** | `schedules` | Jadwal angkut sampah per kecamatan, wilayah, hari, jam, titik kumpul |
| | `locations` | Lokasi `TPS`, `TPS3R`, dan `Bank Sampah` dengan koordinat `lat`/`lng` & jam buka |
| | `announcements` | Pengumuman resmi dinas (aktif/nonaktif) |
| | `services` | Layanan publik (`service_mode`: `static` / `online`, `online_steps` JSONB, `requires_result_document`, `formulir_files` JSONB multi-berkas, kolom kompatibilitas `formulir_url` / `formulir_nama`) |
| | `site_settings` | Pengaturan instansi (`id = 1`): alamat, kontak, WA & `enable_whatsapp`, koordinat kantor custom (`kantor_lat`, `kantor_lng`), medsos, visi, misi, tugas pokok, dan `pejabat` (JSONB struktur hierarkis custom) |
| | `faqs` | Tanya jawab warga dinamis (`kategori`, `pertanyaan`, `jawaban`, `show_on_home`, `sort_order`, `active`) |
| **Privat Admin** | `admin_users` | Kredensial admin (`email`, `password_hash` scrypt, `nama`, `jabatan`, `is_default_email`) |
| | `admin_otps` | Kode OTP 6 digit SHA-256 pergantian email admin (TTL 10 menit, maks. 5 percobaan) |
| | `admin_password_resets` | Token SHA-256 reset password admin (TTL 30 menit, sekali pakai) |
| **Privat Warga** | `citizen_users` | Akun masyarakat (dibuat hanya setelah OTP pendaftaran terverifikasi) |
| | `citizen_registration_otps` | Data calon akun & OTP tertunda sebelum verifikasi pendaftaran berhasil |
| | `citizen_email_otps` | OTP 6 digit SHA-256 pergantian email akun warga terverifikasi |
| | `citizen_password_resets` | Token SHA-256 reset password akun warga |
| **Transaksional** | `complaints` | Pengaduan warga (`registration_number`: `DLH-YYYYMMDD-XXXX`, `source`: `'web'`/`'dashboard'`, `citizen_id`, `location_lat`, `location_lng`, `photo_url`, status `Baru`/`Diproses`/`Selesai`/`Ditolak`) |
| | `service_submissions` | Pengajuan layanan online (`registration_number`: `LYN-YYYYMMDD-XXXX`, `service_id` cascade, `citizen_id` cascade, `step_data`, `step_statuses`, `result_document_url`, status `Menunggu`/`Diproses`/`Perlu Perbaikan`/`Disetujui`/`Ditolak`) |
| | `chat_messages` | Pesan percakapan 2 arah warga <-> admin (`context_type`: `'complaint'`/`'service_submission'`, `ON DELETE CASCADE`) |

### 5.2 Bucket Supabase Storage (3 Bucket Publik-Baca)
- `complaint-photos`: `image/jpeg`, `image/png`, `image/webp` (maks. **5 MB**).
- `service-attachments`: `application/pdf`, `application/msword`, `.docx`, `.xls`, `.xlsx`, `image/jpeg`, `image/png`, `image/webp` (maks. **10 MB**) — menyimpan unggahan syarat warga (`citizen-<id>/`) dan berkas unduhan layanan admin (`templates/`).
- `service-results`: `application/pdf`, `image/jpeg`, `image/png`, `image/webp` (maks. **10 MB**) — menyimpan dokumen surat hasil resmi terbitan admin (`results/`).

---

## 6. Peta Halaman & Navigasi

### 6.1 Web Masyarakat (`web-masyarakat`)
| Rute | Keterangan | Akses |
|---|---|---|
| `/` | Beranda: Banner, QuickStats, QuickCards, Pengumuman aktif (maks. 3), Panduan Pemilahan, Cek Jenis Sampah, Tips 3R, 3 Langkah Melapor, FAQ Beranda | Publik |
| `/profil` | Profil dinas, Visi & Misi, Tugas Pokok, **Pimpinan & Pejabat Struktural**, **Bagan Struktur Organisasi SVG 100% Dinamis** (modal penuh + unduh SVG), kontak, peta kantor (`Kantor DLH`), & tombol Google Maps | Publik |
| `/layanan` | Katalog layanan (`Info Statis` & `Tersedia Online`), akordeon detail, multi-berkas unduhan, tombol langsung ajukan via Dashboard Warga | Publik |
| `/informasi` | Tabel jadwal angkut sampah per kecamatan (penanda *Hari Ini*, filter, cari, Bagikan WA, Cetak) + Peta Leaflet TPS/TPS3R/Bank Sampah & daftar lokasi | Publik |
| `/pengaduan` | Form pengaduan langsung (tanpa login) dengan peta geofence Tana Toraja & upload foto, kotak persetujuan privasi, tombol WA opsional, FAQ Pengaduan, dan **Lacak Status Pengaduan** | Publik |
| `/privasi` | Kebijakan Privasi pengolahan data warga sesuai UU No. 27 Tahun 2022 | Publik |
| `/daftar`, `/masuk` | Registrasi akun warga (OTP 6 digit email) & login akun warga | Publik |
| `/lupa-password-warga`, `/reset-password-warga` | Lupa password (pemberitahuan `404` bila email belum terdaftar + tautan `/daftar`) & reset password via email | Publik |
| `/dashboard` | Dashboard Warga: Riwayat Pengaduan + Chat + Google Maps, Layanan Online Custom Wizard + Revisi + Unduh Surat Hasil, dan Tab Profil Akun (ganti email OTP + ubah password konfirmasi) | Login Warga |

### 6.2 Web Admin (`web-admin`)
| Rute | Fungsi Modul | Akses |
|---|---|---|
| `/login`, `/lupa-password`, `/reset-password` | Autentikasi pengelola DLH & pemulihan akun | Publik |
| `/` | Ringkasan statistik aduan, pengajuan layanan, kategori terbanyak, & 5 laporan terbaru | Login Admin |
| `/pengaduan` | Kelola pengaduan warga: filter status & sumber, lihat Email Pelapor/WA/foto/Google Maps, tindak lanjut, chat 2 arah, export CSV, hapus satuan/kolektif berkonfirmasi | Login Admin |
| `/pengajuan-layanan` | Tinjau pengajuan layanan online (`LYN-...`), periksa berkas syarat, ubah status & status per tahap, chat, unggah surat hasil, hapus satuan/kolektif (`Ditolak`) | Login Admin |
| `/layanan` | Kelola layanan mode Statis atau Online Full-Custom (`OnlineServiceBuilder`), serta multi-berkas formulir unduhan (`ServiceFormulirUploader`) | Login Admin |
| `/akun-warga` | Daftar terpaginasi, pencarian, detail aktivitas akun warga, dan hapus akun satuan/kolektif bersih total (DB + Storage + auto-logout) | Login Admin |
| `/jadwal` | CRUD jadwal angkut sampah per kecamatan | Login Admin |
| `/lokasi` | CRUD titik `TPS`, `TPS3R`, `Bank Sampah` dengan pemilih koordinat peta interaktif | Login Admin |
| `/pengumuman` | CRUD pengumuman warga & status tampil | Login Admin |
| `/faq` | CRUD FAQ warga, kategori bawaan/custom, pengatur urutan, & toggle tampil di Beranda/aktif | Login Admin |
| `/profil-dinas` | Edit kontak, WA & toggle tombol WA, **peta titik koordinat kantor custom**, visi/misi/tugas pokok, serta **editor struktur organisasi hierarkis 100% custom + pratinjau bagan SVG** | Login Admin |
| `/backup-reset` | Download Backup `.zip` bertanda tangan, Restore ketat 2 tahap, Reset ke default (wajib backup otomatis + rotasi UUID logout semua akun), & **Audit / Bersihkan File Yatim Storage** | Login Admin |
| `/akun` | Ganti email admin wajib OTP 6 digit, ubah nama/jabatan/password konfirmasi, & Uji Kirim Gmail SMTP | Login Admin |

---

## 7. Matriks Kebutuhan Fungsional & Keterlacakan Implementasi

### 7.1 Kebutuhan Baseline (F01–F24) — Terimplementasi Tanpa Pihak Ketiga Google
| Kode | Fitur | Implementasi Aktual di Repositori |
|---|---|---|
| **F01** | Menu navigasi konsisten & responsif | `Header.tsx` + `NavMenu.tsx` (breakpoint `lg:`: horizontal di desktop, panel Menu terpusat di mobile/tablet) |
| **F02** | Akses cepat Pengaduan di navigasi | Menu `Pengaduan` di `NavMenu.tsx` + tombol CTAs di `Banner.tsx` & `QuickCards.tsx` |
| **F03–F04** | Footer resmi & tautan media sosial | `Footer.tsx` + data dinamis `site_settings` (`fetchSiteBundle`) |
| **F05–F09** | Banner, Kartu Cepat, Panduan 3R/Sampah, 3 Langkah, Pengumuman | `Banner.tsx`, `QuickCards.tsx`, `SortingGuide.tsx`, `Steps.tsx`, `Announcements.tsx` (maks. 3 aktif dari Supabase) |
| **F10** | Halaman Profil lengkap | `/profil` (`ProfilOrgChartSection.tsx` + `DynamicOrgChart.tsx` + `OfficeMap.tsx` + `site_settings`) |
| **F11–F12** | Layanan publik + akordeon + unduh formulir | `/layanan` + `Accordion.tsx` + `normalizeServiceFormulirFiles` (mendukung multi-berkas) |
| **F13–F17** | Jadwal angkut, filter kecamatan, peta lokasi & petunjuk arah Google Maps | `/informasi` (`ScheduleTable.tsx`, `LeafletMap.tsx`, `LocationList.tsx`) dikelola penuh lewat `/jadwal` & `/lokasi` Admin |
| **F18–F24** | Form pengaduan, persetujuan privasi, konfirmasi nomor registrasi, WA opsional, rekap internal, notif email, & kolom tindak lanjut | Native `ComplaintForm.tsx` + `POST /api/complaints` -> tabel Supabase `complaints` + notifikasi Gmail SMTP + modul Admin `/pengaduan` & export CSV |

### 7.2 Fitur Nilai Tambah (K01–K15)
- **K01:** Halaman `/privasi` sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
- **K02:** FAQ dinamis (`faqs` Supabase) di Beranda & halaman Pengaduan (`kategori = Pengaduan`).
- **K03:** Penanda otomatis *"Hari ini"* berbasis zona waktu `Asia/Makassar` (WITA) di `ScheduleTable.tsx`.
- **K04:** Pencarian pintar **"Cek Jenis Sampah"** (`WasteChecker.tsx`, `daftarSampah.ts`).
- **K05:** Kartu edukasi **Tips 3R** (`Tips3R.tsx`, `tips3r.ts`).
- **K06:** Statistik ringkas Beranda (**QuickStats**) yang dihitung nyata dari jumlah kecamatan terlayani, lokasi TPS/Bank Sampah, dan jenis layanan aktif.
- **K07–K08:** Tombol **Bagikan ke WhatsApp** & gaya **Cetak Jadwal** (`print:`).
- **K09:** Kotak panduan melapor yang baik & kontak darurat sebelum form pengaduan.
- **K10:** Kontrol ukuran teks aksesibel (`TextSizeControl.tsx`: Normal / Besar 125%).
- **K11:** PWA manifest dasar (`app/manifest.ts`) & ikon SVG (`icon-192.svg`, `icon-512.svg`).
- **K12:** Ornamen & ikon khas Tongkonan Toraja (`TorajaOrnament.tsx`).
- **K13–K14:** Rekap & statistik ringkasan di Dashboard Admin (`/`), nomor registrasi otomatis (`DLH-YYYYMMDD-XXXX` dan `LYN-YYYYMMDD-XXXX`), serta Export CSV pengaduan.
- **K15:** Marker berkode warna per kategori (`TPS` merah, `TPS3R` / `Kantor DLH` hijau, `Bank Sampah` biru) di `LeafletMap.tsx`.

### 7.3 Pengembangan Sistem Terpadu Lanjutan (E01–E19)
| Kode | Modul | Spesifikasi Implementasi |
|---|---|---|
| **E01** | Peta Geofence Tana Toraja | Pemilihan titik pengaduan dibatasi poligon batas Kabupaten Tana Toraja (`toraja-bounds.ts`, `ComplaintMapPicker.tsx`) dan divalidasi ulang di server (`POST /api/complaints`). |
| **E02** | Akun Warga OTP, Ganti Email OTP & Lupa Password | Daftar wajib OTP 6 digit (`register-request-otp` / `register-verify-otp`), Lupa Password Warga memberi tahu (`404` + tautan `/daftar`) bila email belum terdaftar, ganti email wajib OTP 6 digit ke email baru (`citizen_email_otps`, `/api/citizen/me/request-email-otp`, `/api/citizen/me/verify-email-otp`) + konfirmasi password saat ini, serta form ubah password wajib field **Konfirmasi Password Baru**. |
| **E03** | Dashboard Warga & Lacak Google Maps | Warga memantau riwayat pengaduan & lacak status publik (`/api/complaints/track`) dilengkapi tampilan koordinat & tombol **Buka Titik di Google Maps**, mengajukan layanan online (`OnlineServiceWizard.tsx`), merevisi saat *Perlu Perbaikan*, serta mengunduh surat hasil. |
| **E04** | Chat 2 Arah Warga <-> Admin | `ChatPanel.tsx` & `AdminChatPanel.tsx` pada pengaduan bersumber `dashboard` dan pengajuan layanan online (polling 6 detik saat kotak chat terbuka). |
| **E05** | Builder Layanan Online Custom & Multi-Berkas | `OnlineServiceBuilder.tsx` (tipe `text`, `textarea`, `file`, `number`, `date`, `select`) & `ServiceFormulirUploader.tsx` (0, 1, atau banyak berkas PDF/Word/Excel/gambar maks. 10 MB ke `service-attachments/templates/`). |
| **E06** | Manajemen Pengajuan Layanan Admin | Tinjau form & lampiran, lihat nama/email/no. HP pemohon, ubah status keseluruhan & per tahap, chat, unggah surat hasil (`upload-result/route.ts`). |
| **E07** | Manajemen FAQ Dinamis | Kelola kategori bawaan maupun custom, pengurutan tampil, serta toggle instan aktif & tampil di Beranda. |
| **E08** | Profil, Peta Kantor Custom & Bagan Organisasi Dinamis | Editor `OrgStructureEditor.tsx` (custom jabatan, nama, sublabel, induk/parent bebas level, garis solid/putus-putus, warna kartu, pratinjau langsung), `ProfilOrgChartSection.tsx` (SVG dinamis + modal penuh + unduh `.svg`), `LocationPickerMap.tsx` (klik/seret pin/GPS/ketik koordinat `kantor_lat` & `kantor_lng`), serta toggle WhatsApp (`enable_whatsapp`). |
| **E09** | Keamanan Email Admin OTP + Uji SMTP | Admin awal (`admin@dlh-toraja.local`) diarahkan verifikasi OTP email aktif sebelum mengganti password/memakai reset password; tersedia tombol Uji Kirim Email SMTP di `/akun`. |
| **E10** | Hapus Kolektif & Modal Konfirmasi Wajib | `BulkDeleteBar.tsx` + `DeleteConfirmModal.tsx` di `/pengaduan`, `/pengajuan-layanan`, dan `/akun-warga`; server memvalidasi ulang status yang boleh dihapus (`Selesai`/`Ditolak` untuk pengaduan, `Ditolak` untuk pengajuan). |
| **E11–E12** | Manajemen & Hapus Bersih Akun Warga | Admin melihat daftar, cari, detail profil & riwayat tanpa mengekspos `password_hash`. Hapus akun (`citizen-cleanup.ts`) membersihkan pesan chat, pengaduan, pengajuan, token OTP/reset, dan semua berkas milik warga di 3 bucket Storage. |
| **E13** | Auto-Logout Sesi Invalid | Watcher `/api/citizen/me` (`Header.tsx`) & `/api/auth/me` (`AdminShell.tsx`) beserta respons `401` otomatis membersihkan cookie dan mengarahkan pengguna keluar saat akun dihapus, direset, atau direstore. |
| **E14** | Backup `.zip` Bertanda Tangan, Restore Ketat & Reset | `backup-crypto.ts`: arsip `.zip` (`data.json`, `manifest.json` dengan `SHA-256` & `projectRef`, `SIGNATURE.sig` `HMAC-SHA256`), restore 2 tahap ketat (`RESTORE BACKUP`), reset (`RESET DATA DEFAULT`) wajib unduh backup pra-reset bertoken `X-Backup-Token` & rotasi UUID logout massal semua akun. |
| **E15** | Anti-Cache & Penyegaran In-Place | `staleTimes: 0`, `force-dynamic`, `no-store`, plus tombol in-place **Segarkan Data** di admin (`RefreshButton.tsx`) dan dashboard warga (`CitizenDashboardClient.tsx`). |
| **E16** | Email Pelapor di Pengaduan Admin | Join `citizen:citizen_users(id, nama, email, phone)` tampil di modal detail (`mailto:`), tabel, kartu mobile, dan CSV pengaduan. |
| **E17** | User Manual Pegawai PDF | `docs/User-Manual-Pegawai-DLH-Tana-Toraja.pdf` (9 halaman A4) panduan langkah demi langkah untuk operator/admin dinas. |
| **E18** | Pembersihan Storage Terpusat & Audit File Yatim | `storage-cleanup.ts` membersihkan berkas di 3 bucket saat hapus satuan/kolektif, ganti berkas, batal form sebelum submit, rollback gagal insert, plus tool **Scan File Yatim** & **Bersihkan File Yatim** (`/api/admin/backup/prune-storage`) di `/backup-reset`. |
| **E19** | Header Mobile & Tablet Responsif | Penyelarasan breakpoint `NavMenu` ke `lg` (`lg:hidden` / `hidden lg:flex`), padding `TextSizeControl` rapat di layar kecil, dan penghapusan tombol Pengaduan ganda di header mobile. |

---

## 8. Daftar Lengkap Endpoint Route Handlers

### 8.1 Web Masyarakat (`/api/*`)
| Endpoint | Method | Akses | Kegunaan |
|---|---|---|---|
| `/api/health` | `GET` | Publik | Status layanan, `supabaseConfigured`, `smtpConfigured` |
| `/api/schedules` | `GET` | Publik | Jadwal angkut aktif (query opsional `kecamatan`) |
| `/api/locations` | `GET` | Publik | Lokasi TPS/TPS3R/Bank Sampah aktif (query opsional `jenis`) |
| `/api/announcements` | `GET` | Publik | Pengumuman aktif terbaru |
| `/api/complaints` | `POST` | Publik / Warga | Simpan pengaduan (geofence, foto ke `complaint-photos`, rollback jika gagal, email notif admin) |
| `/api/complaints/track` | `GET` | Publik | Lacak status pengaduan via `reg` (tanpa identitas pribadi, menyertakan koordinat) |
| `/api/citizen/auth/register-request-otp` | `POST` | Publik | Cek keunikan email, simpan sementara + kirim OTP 6 digit daftar warga |
| `/api/citizen/auth/register-verify-otp` | `POST` | Publik | Verifikasi OTP daftar -> buat `citizen_users` + set cookie sesi |
| `/api/citizen/auth/login` | `POST` | Publik | Login akun warga + set cookie sesi |
| `/api/citizen/auth/logout` | `POST` | Publik | Hapus cookie sesi warga |
| `/api/citizen/auth/forgot-password` | `POST` | Publik | Cek email (`404` bila belum terdaftar) -> kirim link reset domain dinamis |
| `/api/citizen/auth/reset-password` | `POST` | Publik | Terapkan password baru dari token |
| `/api/citizen/me` | `GET`, `PATCH` | Warga | Cek sesi / ubah biodata / ubah password (wajib konfirmasi password) |
| `/api/citizen/me/request-email-otp` | `POST` | Warga | Validasi password saat ini & email baru -> kirim OTP ke email baru |
| `/api/citizen/me/verify-email-otp` | `POST` | Warga | Verifikasi OTP -> ubah email `citizen_users` + perbarui cookie sesi |
| `/api/citizen/complaints` | `GET` | Warga | Daftar pengaduan milik akun (paginasi, filter status, cari) |
| `/api/citizen/submissions` | `GET`, `POST`, `PATCH` | Warga | Lihat, kirim pengajuan baru, & revisi pengajuan `Perlu Perbaikan` + bersihkan lampiran lama |
| `/api/citizen/upload` | `POST`, `DELETE` | Warga | Upload lampiran ke `service-attachments/citizen-<id>/` & hapus upload batal belum tersimpan |
| `/api/citizen/chat` | `GET`, `POST` | Warga | Baca & kirim pesan chat pengaduan/pengajuan milik warga |

### 8.2 Web Admin (`/api/*`)
| Endpoint | Method | Akses | Kegunaan |
|---|---|---|---|
| `/api/health` | `GET` | Publik | Status layanan admin, Supabase, & SMTP |
| `/api/auth/login`, `/logout`, `/me` | `POST`, `POST`, `GET` | Publik / Admin | Autentikasi admin & validasi sesi |
| `/api/auth/forgot-password`, `/reset-password` | `POST` | Publik | Kirim link reset password admin & proses reset token |
| `/api/admin/dashboard` | `GET` | Admin | Statistik pengaduan, layanan, master data, 5 aduan terbaru, kategori |
| `/api/admin/account` | `GET`, `PATCH` | Admin | Lihat akun admin, ubah identitas, ubah password |
| `/api/admin/account/request-email-otp`, `/verify-email-otp`, `/test-smtp` | `POST` | Admin | Pergantian email admin via OTP 6 digit & uji pengiriman SMTP |
| `/api/admin/complaints`, `/complaints/[id]` | `GET`, `PATCH`, `DELETE` | Admin | Kelola, tindak lanjut, hapus satuan/kolektif (+ cleanup `complaint-photos`) |
| `/api/admin/submissions`, `/submissions/[id]` | `GET`, `PATCH`, `DELETE` | Admin | Kelola pengajuan, hapus satuan/kolektif (+ cleanup `service-attachments` & `service-results`) |
| `/api/admin/submissions/[id]/upload-result` | `POST` | Admin | Upload/ganti dokumen surat hasil (`service-results`) + hapus file lama/rollback |
| `/api/admin/citizens`, `/citizens/[id]` | `GET`, `DELETE` | Admin | Lihat daftar/detail akun warga & hapus bersih cascade (`citizen-cleanup.ts`) |
| `/api/admin/services`, `/services/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Admin | Kelola layanan & tahap custom online (+ cleanup berkas formulir & pengajuan cascade) |
| `/api/admin/services/upload-formulir` | `POST`, `DELETE` | Admin | Upload multi-berkas formulir template & hapus file belum tersimpan |
| `/api/admin/schedules`, `/schedules/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Admin | CRUD jadwal angkut sampah |
| `/api/admin/locations`, `/locations/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Admin | CRUD titik lokasi TPS/TPS3R/Bank Sampah |
| `/api/admin/announcements`, `/announcements/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Admin | CRUD pengumuman dinas |
| `/api/admin/faqs`, `/faqs/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Admin | CRUD FAQ warga dinamis |
| `/api/admin/settings` | `GET`, `PATCH` | Admin | Kelola profil dinas, kontak, WA, koordinat kantor (`kantor_lat`/`kantor_lng`), & struktur `pejabat` custom |
| `/api/admin/chat` | `GET`, `POST` | Admin | Baca & balas chat warga |
| `/api/admin/backup/export` | `GET` | Admin | Unduh arsip `.zip` bertanda tangan (`HMAC-SHA256` + `SHA-256`) |
| `/api/admin/backup/restore` | `POST` | Admin | Pratinjau verifikasi ketat (`preview`) & eksekusi restore (`RESTORE BACKUP`) |
| `/api/admin/backup/reset` | `POST` | Admin | Reset default tervalidasi `X-Backup-Token` & logout massal semua akun |
| `/api/admin/backup/prune-storage` | `POST` | Admin | Audit & bersihkan file yatim tidak tercatat di database (`dryRun` / eksekusi) |

---

## 9. Konfigurasi Environment (`.env.example`) & Deployment

Kedua aplikasi dirancang terpisah sebagai **2 Project Vercel berbeda** dari repositori GitHub yang sama. Tautan reset password otomatis mendeteksi domain dari request, sehingga **tidak membutuhkan variabel URL domain statis** saat deploy.

### 9.1 `web-masyarakat/.env.example` (Project Vercel #1)
```env
# Koneksi Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Secret cookie sesi akun warga (isi string acak minimal 32 karakter)
CITIZEN_SESSION_SECRET=ganti-dengan-random-secret-warga-minimal-32-karakter

# Pengaturan Gmail SMTP (untuk OTP daftar akun warga, reset password, dan notifikasi laporan ke admin)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-16-char-gmail-app-password
SMTP_FROM="DLH Tana Toraja <your-gmail@gmail.com>"
```

### 9.2 `web-admin/.env.example` (Project Vercel #2)
```env
# Koneksi Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Secret penandatangan cookie sesi login admin (isi string acak panjang minimal 32 karakter)
ADMIN_SESSION_SECRET=ganti-dengan-random-secret-minimal-32-karakter

# Pengaturan Gmail SMTP (untuk OTP ganti email & link lupa password admin)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-16-char-gmail-app-password
SMTP_FROM="Admin DLH Tana Toraja <your-gmail@gmail.com>"
```

---

## 10. Kebutuhan Non-Fungsional, Keamanan & Panduan UI/UX

- **Keamanan Autentikasi & Sesi:** Password di-hash dengan `crypto.scryptSync` + salt acak 16-byte (`salt:hash`) dan dibandingkan memakai `crypto.timingSafeEqual`. Token sesi ditandatangani `HMAC-SHA256` dalam cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi (`dlh_citizen_session` berlaku 14 hari, `dlh_admin_session` berlaku 7 hari). Kode OTP & token reset hanya disimpan dalam bentuk hash `SHA-256`.
- **Integritas Penyimpanan Bucket:** Setiap penghapusan entitas, revisi berkas, penggantian dokumen, pembatalan form, hingga reset/restore menjamin tidak ada berkas yatim di bucket Storage yang terputus dari database.
- **Privasi Pelapor (UU No. 27 Tahun 2022):** Endpoint publik `/api/complaints/track` sengaja mengecualikan `reporter_name` dan `reporter_phone`. Admin hanya menampilkan akun warga tanpa pernah mengekspos `password_hash`.
- **Desain & Aksesibilitas:** Mobile-first, warna brand hijau `#1F6B4A`, skip-link `#main-content`, area sentuh tombol/kontrol minimal `44 px` (`min-h-11`), pesan validasi dan 404 berbahasa Indonesia yang jelas.

---

## 11. Verifikasi, Pengujian & Dokumen Pendukung

### 11.1 Pemeriksaan Kualitas Kode
```bash
# Web Masyarakat
cd web-masyarakat
npx tsc --noEmit
npm run lint
npm run check-placeholders

# Web Admin
cd web-admin
npx tsc --noEmit
npm run lint
```

### 11.2 Dokumen Serah Terima (`docs/`)
- [`docs/User-Manual-Pegawai-DLH-Tana-Toraja.pdf`](./docs/User-Manual-Pegawai-DLH-Tana-Toraja.pdf) — User manual lengkap berbahasa Indonesia (9 halaman A4) untuk pegawai & pengelola DLH.
- [`docs/PANDUAN-PENGELOLAAN.md`](./docs/PANDUAN-PENGELOLAAN.md) — Panduan operasional ringkas pengelolaan seluruh menu Web Admin (Markdown).
- [`docs/HASIL-UJI-PENGGUNA.md`](./docs/HASIL-UJI-PENGGUNA.md) — Skenario & lembar pencatatan pengujian pengguna nyata (UAT warga & pegawai DLH).
- [`docs/AGENDA-PELATIHAN.md`](./docs/AGENDA-PELATIHAN.md) & [`docs/DAFTAR-AKUN.md`](./docs/DAFTAR-AKUN.md) — Agenda pelatihan 90 menit, inventaris komponen, & prosedur serah terima (tanpa menyimpan rahasia/password produksi di repositori).

---

## 12. Kredensial Awal & Prosedur Aktivasi Admin Pertama

1. Jalankan skrip idempoten [`supabase/schema.sql`](./supabase/schema.sql) pada **SQL Editor** Supabase.
2. Login ke Web Admin (`/login`) menggunakan akun seed bawaan: `admin@dlh-toraja.local` / `AdminDLH2026!`.
3. Masuk ke menu **Akun, Email OTP & SMTP** (`/akun`), ganti alamat email `.local` ke email Gmail/dinas aktif melalui verifikasi **OTP 6 digit**, uji pengiriman Gmail SMTP, lalu perbarui password login admin.
