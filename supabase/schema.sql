-- =============================================================================
-- SKEMA DATABASE SUPABASE - SISTEM INFORMASI & PENGADUAN DLH TANA TORAJA
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabel Admin Users (Login & Notifikasi Email)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nama TEXT NOT NULL DEFAULT 'Administrator DLH Tana Toraja',
  jabatan TEXT NOT NULL DEFAULT 'Admin Pengelola Website & Pengaduan',
  is_default_email BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel OTP Verifikasi Pergantian Email Admin
CREATE TABLE IF NOT EXISTS public.admin_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  new_email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel Token Reset Password Admin
CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admin_users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabel Pengaduan Warga (F18-F24)
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number TEXT UNIQUE NOT NULL,
  reporter_name TEXT NOT NULL,
  reporter_phone TEXT NOT NULL,
  problem_type TEXT NOT NULL,
  kecamatan TEXT NOT NULL DEFAULT '',
  location_detail TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  consent_accepted BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'Baru' CHECK (status IN ('Baru', 'Diproses', 'Selesai', 'Ditolak')),
  assigned_officer TEXT NOT NULL DEFAULT '',
  resolution_note TEXT NOT NULL DEFAULT '',
  resolved_at TIMESTAMPTZ,
  email_notified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Tabel Jadwal Angkut Sampah (F13, F14, F17)
CREATE TABLE IF NOT EXISTS public.schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kecamatan TEXT NOT NULL,
  wilayah TEXT NOT NULL,
  hari TEXT NOT NULL,
  jam TEXT NOT NULL,
  titik_kumpul TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Tabel Lokasi TPS, TPS3R & Bank Sampah (F15, F16)
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('TPS', 'TPS3R', 'Bank Sampah')),
  alamat TEXT NOT NULL,
  jam_buka TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Tabel Pengumuman Dinas (F09)
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  judul TEXT NOT NULL,
  isi TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Tabel Layanan Publik (F11, F12)
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  syarat JSONB NOT NULL DEFAULT '[]'::jsonb,
  alur JSONB NOT NULL DEFAULT '[]'::jsonb,
  biaya TEXT NOT NULL,
  lama_proses TEXT NOT NULL,
  tempat TEXT NOT NULL,
  formulir_url TEXT,
  formulir_nama TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Tabel Pengaturan & Profil Dinas (F03, F04, F10)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_dinas TEXT NOT NULL DEFAULT 'Dinas Lingkungan Hidup Kabupaten Tana Toraja',
  singkatan TEXT NOT NULL DEFAULT 'DLH Tana Toraja',
  pemerintah TEXT NOT NULL DEFAULT 'Pemerintah Kabupaten Tana Toraja',
  alamat TEXT NOT NULL,
  jam_layanan TEXT NOT NULL,
  telepon TEXT NOT NULL,
  email_publik TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  whatsapp_formatted TEXT NOT NULL,
  facebook_url TEXT DEFAULT '',
  instagram_url TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  tentang_kami TEXT NOT NULL,
  visi TEXT NOT NULL,
  misi JSONB NOT NULL DEFAULT '[]'::jsonb,
  tugas_pokok JSONB NOT NULL DEFAULT '[]'::jsonb,
  pejabat JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_reg_num ON public.complaints(registration_number);
CREATE INDEX IF NOT EXISTS idx_schedules_kecamatan ON public.schedules(kecamatan);
CREATE INDEX IF NOT EXISTS idx_locations_jenis ON public.locations(jenis);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements(active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_otps_admin ON public.admin_otps(admin_id, created_at DESC);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Kebijakan baca publik hanya untuk data non-pribadi yang aktif
DROP POLICY IF EXISTS "Public read active schedules" ON public.schedules;
CREATE POLICY "Public read active schedules" ON public.schedules
  FOR SELECT TO anon USING (active = true);

DROP POLICY IF EXISTS "Public read active locations" ON public.locations;
CREATE POLICY "Public read active locations" ON public.locations
  FOR SELECT TO anon USING (active = true);

DROP POLICY IF EXISTS "Public read active announcements" ON public.announcements;
CREATE POLICY "Public read active announcements" ON public.announcements
  FOR SELECT TO anon USING (active = true);

DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services" ON public.services
  FOR SELECT TO anon USING (active = true);

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings" ON public.site_settings
  FOR SELECT TO anon USING (true);

-- Catatan: Tabel admin_users, admin_otps, admin_password_resets, dan complaints
-- TIDAK memiliki policy anon sama sekali. Akses hanya lewat server-side Next.js (service_role).

-- =============================================================================
-- STORAGE BUCKET UNTUK FOTO BUKTI PENGADUAN
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'complaint-photos',
  'complaint-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read complaint photos" ON storage.objects;
CREATE POLICY "Public read complaint photos" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'complaint-photos');

-- =============================================================================
-- SEED DATA DEFAULT
-- =============================================================================

-- 1. Default Admin (Email dummy: admin@dlh-toraja.local | Password: AdminDLH2026!)
-- Wajib ganti email dengan verifikasi OTP di Dashboard Admin setelah login pertama.
INSERT INTO public.admin_users (email, password_hash, nama, jabatan, is_default_email)
VALUES (
  'admin@dlh-toraja.local',
  'dlh_toraja_default_salt_2026:8dafa3ccd89fa300ee69b5f9c77f9f2408087459162c978ab57b619419be7baf15799f1901c3b8bcb4aa54770a369898ccc8ec04a97e08060b21e3c8fd2199dd',
  'Admin Default DLH',
  'Pengelola Sistem & Pengaduan DLH Tana Toraja',
  true
)
ON CONFLICT (email) DO NOTHING;

-- 2. Pengaturan Situs & Profil Default
INSERT INTO public.site_settings (
  id, alamat, jam_layanan, telepon, email_publik, whatsapp, whatsapp_formatted,
  facebook_url, instagram_url, youtube_url,
  tentang_kami, visi, misi, tugas_pokok, pejabat
)
VALUES (
  1,
  'Jl. Pongtiku No. 120, Pantan, Kec. Makale, Kabupaten Tana Toraja, Sulawesi Selatan 91811',
  'Senin–Jumat, 08.00–16.00 WITA',
  '(0423) 22212',
  'dlh@tanatorajakab.go.id',
  '6281234567890',
  '0812-3456-7890',
  'https://facebook.com/dlh.tanatoraja',
  'https://instagram.com/dlh_tanatoraja',
  'https://youtube.com/@dlhtanatoraja',
  'Dinas Lingkungan Hidup Kabupaten Tana Toraja merupakan unsur pelaksana urusan pemerintahan daerah di bidang lingkungan hidup. Kami bertugas mengelola persampahan, mengendalikan pencemaran dan kerusakan lingkungan, memelihara keanekaragaman hayati dan ruang terbuka hijau, serta melayani pengaduan lingkungan masyarakat demi menjaga kelestarian bumi Lakipadada.',
  'Terwujudnya Kabupaten Tana Toraja yang Bersih, Hijau, Lestari, dan Berwawasan Lingkungan Menuju Masyarakat yang Sejahtera dan Mandiri.',
  '["Meningkatkan efektivitas pengelolaan sampah terpadu dari sumber hingga tempat pemrosesan akhir.","Mendorong peran serta masyarakat, lembang, kelurahan, dan lembaga adat dalam pelestarian lingkungan hidup.","Mengendalikan pencemaran air, udara, dan tanah secara terpadu dan berkelanjutan.","Mengembangkan ruang terbuka hijau dan keanekaragaman hayati khas kearifan lokal Tana Toraja.","Mewujudkan tata kelola pelayanan dinas yang ramah, cepat, transparan, dan akuntabel bagi seluruh warga."]'::jsonb,
  '["Perumusan kebijakan teknis di bidang lingkungan hidup dan persampahan.","Pelaksanaan pelayanan kebersihan, pengangkutan sampah, dan pengelolaan TPA.","Pengawasan izin lingkungan, dokumen AMDAL, UKL-UPL, dan SPPL.","Penanganan pengaduan pencemaran dan kerusakan lingkungan hidup.","Pemberdayaan bank sampah, TPS3R, dan edukasi pemilahan sampah warga."]'::jsonb,
  '[{"nama":"Ir. Yulius Sampe Rante, M.Si","jabatan":"Kepala Dinas"},{"nama":"Dra. Maria Pongtiku","jabatan":"Sekretaris Dinas"},{"nama":"Markus Tandi, S.T., M.Env","jabatan":"Kepala Bidang Pengelolaan Sampah dan Limbah B3"},{"nama":"Elisabeth Rombe, S.Hut","jabatan":"Kepala Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan"},{"nama":"Yohanis Salusu, S.Sos","jabatan":"Kepala Bidang Penaatan dan Peningkatan Kapasitas Lingkungan Hidup"}]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Jadwal Angkut Sampah (hanya jika tabel masih kosong)
INSERT INTO public.schedules (kecamatan, wilayah, hari, jam, titik_kumpul)
SELECT v.kecamatan, v.wilayah, v.hari, v.jam, v.titik_kumpul
FROM (VALUES
  ('Makale', 'Kelurahan Bombongan (Kawasan Pasar Sentral & Pertokoan)', 'Setiap Hari (Senin–Minggu)', '05.30–08.00 WITA', 'Depan Gerbang Barat Pasar Sentral Makale'),
  ('Makale', 'Kelurahan Pantan (Jalan Pongtiku & Sekitarnya)', 'Senin, Rabu, Jumat', '06.00–08.30 WITA', 'Bak TPS Dekat Bundaran Kolam Makale'),
  ('Makale', 'Kelurahan Tondon Mamullu', 'Selasa, Kamis, Sabtu', '06.30–09.00 WITA', 'Depan Gapura Lingkungan Tondon Mamullu'),
  ('Makale Utara', 'Kelurahan Lion Tondok Iring', 'Senin & Kamis', '07.00–09.30 WITA', 'TPS Pinggir Jalan Poros Makale-Rantepao'),
  ('Makale Utara', 'Kelurahan Sarira', 'Selasa & Jumat', '07.30–10.00 WITA', 'Depan Lapangan Sarira'),
  ('Makale Selatan', 'Kelurahan Tiromanda', 'Senin & Kamis', '08.00–10.30 WITA', 'Bak Penampungan Poros Tiromanda'),
  ('Mengkendek', 'Kelurahan Rante Kalua'' (Area Kampus UKI Toraja)', 'Senin, Rabu, Jumat', '06.00–08.30 WITA', 'Pintu Keluar Kampus UKI Toraja Kakondongan'),
  ('Mengkendek', 'Lembang Buntu Datu', 'Selasa & Sabtu', '08.00–10.30 WITA', 'Pertigaan Poros Bandara Toraja Buntu Kunik'),
  ('Rantetayo', 'Kelurahan Rantetayo (Area Pasar Padangiring)', 'Rabu & Sabtu', '07.00–09.30 WITA', 'Samping Kantor Lurah Rantetayo'),
  ('Sangalla', 'Kelurahan Tongko Sarapung', 'Senin & Kamis', '07.30–10.00 WITA', 'Bak TPS Depan Kantor Camat Sangalla'),
  ('Gandangbatu Sillanan', 'Lembang Gandangbatu (Jalan Poros Enrekang)', 'Selasa & Jumat', '08.00–10.30 WITA', 'Depan Balai Lembang Gandangbatu'),
  ('Rembon', 'Kelurahan Talion', 'Rabu & Sabtu', '08.30–11.00 WITA', 'Depan Pasar Talion Rembon')
) AS v(kecamatan, wilayah, hari, jam, titik_kumpul)
WHERE NOT EXISTS (SELECT 1 FROM public.schedules LIMIT 1);

-- 4. Seed Lokasi TPS, TPS3R & Bank Sampah (hanya jika tabel masih kosong)
INSERT INTO public.locations (nama, jenis, alamat, jam_buka, lat, lng)
SELECT v.nama, v.jenis, v.alamat, v.jam_buka, v.lat, v.lng
FROM (VALUES
  ('TPS Pasar Sentral Makale', 'TPS', 'Jl. Pasar Baru, Kelurahan Bombongan, Kec. Makale', '05.00–19.00 WITA', -3.1015, 119.8512),
  ('TPS Pantan Kolam Makale', 'TPS', 'Jl. Pongtiku No. 45, Kelurahan Pantan, Kec. Makale', '06.00–18.00 WITA', -3.1042, 119.8526),
  ('TPS Terminal Makale', 'TPS', 'Jl. Tritura, Kelurahan Tondon Mamullu, Kec. Makale', '05.30–20.00 WITA', -3.1085, 119.8541),
  ('TPS3R Marendeng Makale', 'TPS3R', 'Jl. Tarongko, Kelurahan Tarongko, Kec. Makale', '08.00–16.00 WITA (Senin–Sabtu)', -3.1132, 119.8475),
  ('TPS3R Sinar Mengkendek', 'TPS3R', 'Jl. Poros Toraja-Enrekang, Kel. Rante Kalua'', Kec. Mengkendek', '08.00–15.30 WITA (Senin–Jumat)', -3.1425, 119.8391),
  ('TPS3R Toraja Hijau Sangalla', 'TPS3R', 'Kelurahan Buntu Masakke, Kec. Sangalla', '08.30–16.00 WITA (Senin–Jumat)', -3.0988, 119.8821),
  ('Bank Sampah Sejahtera Makale', 'Bank Sampah', 'Kompleks Kantor Camat Makale, Kel. Bombongan, Kec. Makale', '08.30–14.00 WITA (Selasa & Jumat)', -3.1028, 119.8505),
  ('Bank Sampah Lestari Rantetayo', 'Bank Sampah', 'Depan Lapangan Padangiring, Kel. Rantetayo, Kec. Rantetayo', '09.00–14.00 WITA (Rabu & Sabtu)', -3.0782, 119.8215),
  ('Bank Sampah Berkah Sillanan', 'Bank Sampah', 'Lembang Sillanan, Kec. Gandangbatu Sillanan', '09.00–15.00 WITA (Senin & Kamis)', -3.1785, 119.8652)
) AS v(nama, jenis, alamat, jam_buka, lat, lng)
WHERE NOT EXISTS (SELECT 1 FROM public.locations LIMIT 1);

-- 5. Seed Layanan Publik (hanya jika tabel masih kosong)
INSERT INTO public.services (slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama, sort_order)
SELECT v.slug, v.nama, v.deskripsi, v.syarat::jsonb, v.alur::jsonb, v.biaya, v.lama_proses, v.tempat, v.formulir_url, v.formulir_nama, v.sort_order
FROM (VALUES
  (
    'layanan-pengaduan',
    'Pengaduan Masalah Lingkungan & Sampah Liar',
    'Layanan penanganan laporan tumpukan sampah, pembakaran sampah liar, dan pencemaran air atau udara dari warga.',
    '["Identitas pelapor (Nama dan Nomor HP aktif).","Lokasi kejadian yang jelas (dilengkapi patokan atau nama jalan/kelurahan/lembang).","Uraian singkat masalah yang terjadi.","Foto bukti keadaan di lokasi (dapat diunggah langsung di formulir pengaduan)."]',
    '["Warga mengisi formulir pengaduan online langsung di website DLH Tana Toraja dan mendapatkan nomor registrasi.","Petugas menerima notifikasi email dan memverifikasi laporan di dashboard dinas.","Tim penanganan lapangan diterjunkan untuk survei atau pengangkutan sampah.","Warga dapat memantau status laporan melalui fitur Lacak Status menggunakan nomor registrasi."]',
    'Gratis (Tidak dipungut biaya)',
    '1–3 hari kerja (tergantung tingkat urgensi dan lokasi)',
    'Online via Halaman Pengaduan Website DLH / Kantor DLH Tana Toraja',
    NULL,
    NULL,
    1
  ),
  (
    'layanan-angkutan-khusus',
    'Pelayanan Pengangkutan Sampah Acara / Kegiatan Khusus',
    'Layanan permohonan penyediaan bak penampung dan pengangkutan sampah untuk upacara adat (Rambu Solo/Rambu Tuka), pasar musiman, atau perayaan umum.',
    '["Surat permohonan tertulis dari penyelenggara atau pemerintah lembang/kelurahan.","Rencana jadwal pelaksanaan dan perkiraan volume timbulan sampah.","Peta atau denah lokasi peletakan titik kumpul bak sampah sementara."]',
    '["Pemohon mengajukan surat permohonan ke loket pelayanan kantor DLH.","Seksi Pengelolaan Sampah memeriksa kesiapan armada truk dan jadwal.","Petugas menempatkan kontainer/bak sampah sebelum acara dimulai.","Armada mengangkut sampah menuju TPA setelah acara selesai."]',
    'Sesuai Peraturan Daerah tentang Retribusi Jasa Umum Pelayanan Persampahan',
    '3 hari kerja sebelum pelaksanaan kegiatan',
    'Loket Pelayanan Terpadu Kantor DLH Kabupaten Tana Toraja',
    '/formulir/permohonan-angkutan-sampah-acara.pdf',
    'Formulir Permohonan Pengangkutan Sampah (PDF, 95 KB)',
    2
  ),
  (
    'layanan-pembinaan-bank-sampah',
    'Pembinaan & Pendampingan Bank Sampah / TPS3R',
    'Fasilitasi pembentukan bank sampah unit baru, pelatihan pemilahan sampah, dan pendampingan operasional TPS3R di lembang dan kelurahan.',
    '["Surat permohonan dari kelompok warga, sekolah, atau pengurus Lembang/Kelurahan.","Daftar calon pengurus bank sampah minimal 5 orang.","Ketersediaan calon lokasi penyimpanan atau penimbangan sampah terpilah."]',
    '["Perwakilan kelompok mengajukan permohonan pembinaan ke DLH.","Penyuluh lingkungan DLH melakukan kunjungan survei lokasi.","Pelaksanaan workshop pemilahan sampah dan simulasi pembukuan bank sampah.","Penyerahan buku tabungan sampah contoh dan pendampingan berkala."]',
    'Gratis (Program Pemberdayaan Masyarakat DLH)',
    '5 hari kerja sejak permohonan diterima',
    'Bidang Pengelolaan Sampah dan Limbah B3, Kantor DLH Tana Toraja',
    NULL,
    NULL,
    3
  ),
  (
    'layanan-rekomendasi-lingkungan',
    'Penerbitan Surat Pernyataan Kesanggupan Pengelolaan Lingkungan (SPPL)',
    'Penerbitan dokumen legalitas lingkungan bagi usaha mikro, kecil, dan kegiatan yang tidak berdampak penting terhadap lingkungan.',
    '["Nomor Induk Berusaha (NIB) dari sistem OSS.","Fotokopi KTP penanggung jawab usaha.","Surat keterangan lokasi dari Lurah atau Kepala Lembang.","Formulir isian rencana pengelolaan dan pemantauan lingkungan hidup."]',
    '["Pemohon mendaftar dan menyerahkan berkas persyaratan di loket DLH.","Verifikator memeriksa kelengkapan administrasi dan lokasi usaha.","Penerbitan bukti registrasi atau persetujuan teknis SPPL.","Pemohon menerima dokumen SPPL yang telah disahkan."]',
    'Gratis (Tidak dipungut biaya retribusi)',
    '3–5 hari kerja',
    'Loket Pelayanan Perizinan Lingkungan Kantor DLH Tana Toraja',
    '/formulir/formulir-permohonan-sppl.pdf',
    'Formulir Isian SPPL (PDF, 140 KB)',
    4
  ),
  (
    'layanan-uji-kualitas-lingkungan',
    'Konsultasi Pemantauan Kualitas Air & Udara',
    'Layanan konsultasi dan pemantauan berkala baku mutu air sungai, sumber air minum, dan udara ambien di wilayah Tana Toraja.',
    '["Surat permohonan atau pengaduan tertulis.","Penyebutan titik koordinat atau lokasi sumber air/udara yang ingin dikonsultasikan."]',
    '["Pemohon menyampaikan surat permohonan di loket DLH.","Bidang Pengendalian Pencemaran mengagendakan pengambilan sampel lapangan.","Pengujian sampel melalui laboratorium lingkungan terakreditasi.","Penyampaian hasil telaah kualitas lingkungan kepada pemohon."]',
    'Sesuai tarif pengujian laboratorium yang berlaku',
    '7–14 hari kerja (mengikuti waktu uji laboratorium)',
    'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan Kantor DLH',
    NULL,
    NULL,
    5
  )
) AS v(slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.services LIMIT 1);

-- 6. Seed Pengumuman Contoh (hanya jika tabel masih kosong)
INSERT INTO public.announcements (judul, isi, tanggal, active)
SELECT
  'Layanan Pengaduan Lingkungan Kini Terintegrasi Langsung',
  'Warga Kabupaten Tana Toraja kini dapat menyampaikan pengaduan lengkap dengan foto bukti langsung melalui halaman Pengaduan tanpa perlu akun Google, serta memantau status tindak lanjut menggunakan nomor registrasi.',
  '28 November 2026',
  true
WHERE NOT EXISTS (SELECT 1 FROM public.announcements LIMIT 1);
