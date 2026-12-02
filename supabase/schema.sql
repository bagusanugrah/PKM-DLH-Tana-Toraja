-- =============================================================================
-- SKEMA DATABASE SUPABASE - SISTEM INFORMASI & PENGADUAN DLH TANA TORAJA (v3)
-- Idempotent: aman dijalankan ulang di Supabase Dashboard -> SQL Editor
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

-- 4. Tabel Akun Masyarakat (Dibuat HANYA setelah verifikasi OTP pendaftaran berhasil)
CREATE TABLE IF NOT EXISTS public.citizen_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nama TEXT NOT NULL,
  phone TEXT NOT NULL,
  kecamatan TEXT NOT NULL DEFAULT '',
  alamat TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Tabel OTP Pendaftaran Akun Masyarakat (Pending sebelum akun terbuat)
CREATE TABLE IF NOT EXISTS public.citizen_registration_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  nama TEXT NOT NULL,
  phone TEXT NOT NULL,
  kecamatan TEXT NOT NULL DEFAULT '',
  alamat TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5b. Tabel OTP Verifikasi Pergantian Email Akun Masyarakat
CREATE TABLE IF NOT EXISTS public.citizen_email_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES public.citizen_users(id) ON DELETE CASCADE,
  new_email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Tabel Token Reset Password Akun Masyarakat
CREATE TABLE IF NOT EXISTS public.citizen_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES public.citizen_users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Tabel Pengaduan Warga (F18-F24 + penanda Web vs Dashboard)
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number TEXT UNIQUE NOT NULL,
  citizen_id UUID REFERENCES public.citizen_users(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'dashboard')),
  reporter_name TEXT NOT NULL,
  reporter_phone TEXT NOT NULL,
  problem_type TEXT NOT NULL,
  kecamatan TEXT NOT NULL DEFAULT '',
  location_detail TEXT NOT NULL,
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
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

-- Migrasi aman untuk tabel complaints yang sudah ada sebelumnya
ALTER TABLE public.complaints
  ADD COLUMN IF NOT EXISTS citizen_id UUID REFERENCES public.citizen_users(id) ON DELETE SET NULL;
ALTER TABLE public.complaints
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'web';
ALTER TABLE public.complaints
  ADD COLUMN IF NOT EXISTS location_lat DOUBLE PRECISION;
ALTER TABLE public.complaints
  ADD COLUMN IF NOT EXISTS location_lng DOUBLE PRECISION;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'complaints_source_check'
  ) THEN
    ALTER TABLE public.complaints
      ADD CONSTRAINT complaints_source_check CHECK (source IN ('web', 'dashboard'));
  END IF;
END $$;

-- 8. Tabel Jadwal Angkut Sampah (F13, F14, F17)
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

-- 9. Tabel Lokasi TPS, TPS3R & Bank Sampah (F15, F16)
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

-- 10. Tabel Pengumuman Dinas (F09)
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  judul TEXT NOT NULL,
  isi TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Tabel Layanan Publik (Mendukung mode Statis maupun Layanan Online Full-Custom)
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
  formulir_files JSONB NOT NULL DEFAULT '[]'::jsonb,
  service_mode TEXT NOT NULL DEFAULT 'static' CHECK (service_mode IN ('static', 'online')),
  requires_result_document BOOLEAN NOT NULL DEFAULT false,
  online_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS formulir_files JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS service_mode TEXT NOT NULL DEFAULT 'static';
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS requires_result_document BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS online_steps JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'services_mode_check'
  ) THEN
    ALTER TABLE public.services
      ADD CONSTRAINT services_mode_check CHECK (service_mode IN ('static', 'online'));
  END IF;
END $$;

-- 12. Tabel Pengajuan Layanan Online Masyarakat
CREATE TABLE IF NOT EXISTS public.service_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number TEXT UNIQUE NOT NULL,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  citizen_id UUID NOT NULL REFERENCES public.citizen_users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Diproses', 'Perlu Perbaikan', 'Disetujui', 'Ditolak')),
  current_step_index INTEGER NOT NULL DEFAULT 0,
  step_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  step_statuses JSONB NOT NULL DEFAULT '{}'::jsonb,
  admin_note TEXT NOT NULL DEFAULT '',
  assigned_officer TEXT NOT NULL DEFAULT '',
  result_document_url TEXT,
  result_document_name TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Tabel Chat Masyarakat <-> Admin (Untuk Pengaduan Akun Dashboard & Pengajuan Layanan Online)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  context_type TEXT NOT NULL CHECK (context_type IN ('complaint', 'service_submission')),
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  submission_id UUID REFERENCES public.service_submissions(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('citizen', 'admin')),
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chat_context_ref_check CHECK (
    (context_type = 'complaint' AND complaint_id IS NOT NULL AND submission_id IS NULL) OR
    (context_type = 'service_submission' AND submission_id IS NOT NULL AND complaint_id IS NULL)
  )
);

-- 14. Tabel Pengaturan & Profil Dinas (F03, F04, F10)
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
  enable_whatsapp BOOLEAN NOT NULL DEFAULT true,
  facebook_url TEXT DEFAULT '',
  instagram_url TEXT DEFAULT '',
  youtube_url TEXT DEFAULT '',
  tentang_kami TEXT NOT NULL,
  visi TEXT NOT NULL,
  misi JSONB NOT NULL DEFAULT '[]'::jsonb,
  tugas_pokok JSONB NOT NULL DEFAULT '[]'::jsonb,
  pejabat JSONB NOT NULL DEFAULT '[]'::jsonb,
  kantor_lat DOUBLE PRECISION NOT NULL DEFAULT -3.1032,
  kantor_lng DOUBLE PRECISION NOT NULL DEFAULT 119.8517,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS enable_whatsapp BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS kantor_lat DOUBLE PRECISION NOT NULL DEFAULT -3.1032;
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS kantor_lng DOUBLE PRECISION NOT NULL DEFAULT 119.8517;

-- 15. Tabel FAQ Dinamis (Bantuan & Jawaban Warga)
CREATE TABLE IF NOT EXISTS public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kategori TEXT NOT NULL DEFAULT 'Pengaduan',
  pertanyaan TEXT NOT NULL,
  jawaban TEXT NOT NULL,
  show_on_home BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 10,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_source ON public.complaints(source);
CREATE INDEX IF NOT EXISTS idx_complaints_citizen ON public.complaints(citizen_id);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_reg_num ON public.complaints(registration_number);
CREATE INDEX IF NOT EXISTS idx_schedules_kecamatan ON public.schedules(kecamatan);
CREATE INDEX IF NOT EXISTS idx_locations_jenis ON public.locations(jenis);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements(active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_otps_admin ON public.admin_otps(admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_citizen_otps_email ON public.citizen_registration_otps(email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_citizen_email_otps_citizen ON public.citizen_email_otps(citizen_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_citizen ON public.service_submissions(citizen_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_service ON public.service_submissions(service_id, status);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.service_submissions(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_complaint ON public.chat_messages(complaint_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_chat_submission ON public.chat_messages(submission_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_faqs_active_order ON public.faqs(active, sort_order ASC, created_at ASC);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_registration_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_email_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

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

DROP POLICY IF EXISTS "Public read active faqs" ON public.faqs;
CREATE POLICY "Public read active faqs" ON public.faqs
  FOR SELECT TO anon USING (active = true);

-- Catatan: Semua tabel privat (admin_*, citizen_*, complaints, service_submissions, chat_messages)
-- TIDAK memiliki policy anon sama sekali. Seluruh akses dilakukan lewat server Next.js (service_role).

-- =============================================================================
-- STORAGE BUCKETS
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

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'service-attachments',
  'service-attachments',
  true,
  10485760,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'service-results',
  'service-results',
  true,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read complaint photos" ON storage.objects;
CREATE POLICY "Public read complaint photos" ON storage.objects
  FOR SELECT TO public USING (bucket_id IN ('complaint-photos', 'service-attachments', 'service-results'));

-- =============================================================================
-- SEED DATA DEFAULT
-- =============================================================================

-- 1. Default Admin (Email dummy: admin@dlh-toraja.local | Password: AdminDLH2026!)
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
  '[{"id":"jab_kadis","jabatan":"Kepala Dinas","nama":"Ir. Yulius Sampe Rante, M.Si","sublabel":"","parentId":null,"relationType":"line","accent":"emerald"},{"id":"jab_sekdis","jabatan":"Sekretaris Dinas","nama":"Dra. Maria Pongtiku","sublabel":"","parentId":"jab_kadis","relationType":"line","accent":"teal"},{"id":"jab_subbag_umum","jabatan":"Subbagian Umum & Kepegawaian","nama":"","sublabel":"Kesekretariatan","parentId":"jab_sekdis","relationType":"staff","accent":"slate"},{"id":"jab_bidang_sampah","jabatan":"Bidang Pengelolaan Sampah & Limbah B3","nama":"Markus Tandi, S.T., M.Env","sublabel":"Kepala Bidang","parentId":"jab_sekdis","relationType":"line","accent":"blue"},{"id":"jab_seksi_sampah","jabatan":"Seksi Pengurangan & Pemanfaatan Sampah","nama":"","sublabel":"","parentId":"jab_bidang_sampah","relationType":"line","accent":"blue"},{"id":"jab_bidang_pencemaran","jabatan":"Bidang Pengendalian Pencemaran & Kerusakan Lingkungan","nama":"Elisabeth Rombe, S.Hut","sublabel":"Kepala Bidang","parentId":"jab_sekdis","relationType":"line","accent":"emerald"},{"id":"jab_seksi_pencemaran","jabatan":"Seksi Pemantauan Kualitas Air, Udara & Tanah","nama":"","sublabel":"","parentId":"jab_bidang_pencemaran","relationType":"line","accent":"emerald"},{"id":"jab_bidang_penaatan","jabatan":"Bidang Penaatan & Peningkatan Kapasitas Lingkungan Hidup","nama":"Yohanis Salusu, S.Sos","sublabel":"Kepala Bidang","parentId":"jab_sekdis","relationType":"line","accent":"amber"},{"id":"jab_seksi_penaatan","jabatan":"Seksi Pengaduan & Penyelesaian Sengketa","nama":"","sublabel":"","parentId":"jab_bidang_penaatan","relationType":"line","accent":"amber"}]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Jadwal Angkut Sampah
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

-- 4. Seed Lokasi TPS, TPS3R & Bank Sampah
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

-- 5. Seed Layanan Publik
INSERT INTO public.services (slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama, service_mode, sort_order)
SELECT v.slug, v.nama, v.deskripsi, v.syarat::jsonb, v.alur::jsonb, v.biaya, v.lama_proses, v.tempat, v.formulir_url, v.formulir_nama, v.service_mode, v.sort_order
FROM (VALUES
  (
    'layanan-pengaduan',
    'Pengaduan Masalah Lingkungan & Sampah Liar',
    'Layanan penanganan laporan tumpukan sampah, pembakaran sampah liar, dan pencemaran air atau udara dari warga.',
    '["Identitas pelapor (Nama dan Nomor HP aktif).","Lokasi kejadian yang jelas (dilengkapi patokan atau nama jalan/kelurahan/lembang).","Uraian singkat masalah yang terjadi.","Foto bukti keadaan di lokasi (dapat diunggah langsung di formulir pengaduan)."]',
    '["Warga mengisi formulir pengaduan online langsung di website DLH Tana Toraja dan mendapatkan nomor registrasi.","Petugas menerima notifikasi email dan memverifikasi laporan di dashboard dinas.","Tim penanganan lapangan diterjunkan untuk survei atau pengangkutan sampah.","Warga dapat memantau status laporan melalui fitur Lacak Status atau Dashboard Warga."]',
    'Gratis (Tidak dipungut biaya)',
    '1–3 hari kerja (tergantung tingkat urgensi dan lokasi)',
    'Online via Halaman Pengaduan / Dashboard Warga DLH Tana Toraja',
    NULL,
    NULL,
    'static',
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
    'static',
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
    'static',
    3
  ),
  (
    'layanan-rekomendasi-lingkungan',
    'Penerbitan Surat Pernyataan Kesanggupan Pengelolaan Lingkungan (SPPL)',
    'Penerbitan dokumen legalitas lingkungan bagi usaha mikro, kecil, dan kegiatan yang tidak berdampak penting terhadap lingkungan.',
    '["Nomor Induk Berusaha (NIB) dari sistem OSS.","Fotokopi KTP penanggung jawab usaha.","Surat keterangan lokasi dari Lurah atau Kepala Lembang.","Formulir isian rencana pengelolaan dan pemantauan lingkungan hidup."]',
    '["Pemohon mendaftar melalui Dashboard Warga atau menyerahkan berkas di loket DLH.","Verifikator memeriksa kelengkapan administrasi dan lokasi usaha.","Penerbitan surat persetujuan SPPL resmi.","Pemohon mengunduh dokumen SPPL yang telah disahkan langsung dari Dashboard Warga."]',
    'Gratis (Tidak dipungut biaya retribusi)',
    '3–5 hari kerja',
    'Online via Dashboard Warga / Loket Perizinan DLH Tana Toraja',
    '/formulir/formulir-permohonan-sppl.pdf',
    'Formulir Isian SPPL (PDF, 140 KB)',
    'static',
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
    'static',
    5
  )
) AS v(slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama, service_mode, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.services LIMIT 1);

-- Contoh alur online bawaan untuk SPPL agar admin langsung punya referensi (hanya jika belum pernah diubah)
UPDATE public.services
SET
  service_mode = 'online',
  requires_result_document = true,
  online_steps = '[
    {
      "id": "step-info-1",
      "title": "Persiapan & Ketentuan SPPL",
      "type": "info",
      "content": "Layanan ini diperuntukkan bagi usaha mikro/kecil di Kabupaten Tana Toraja yang tidak wajib AMDAL atau UKL-UPL. Pastikan Anda telah memiliki NIB dari OSS dan KTP penanggung jawab usaha."
    },
    {
      "id": "step-form-2",
      "title": "Formulir Data Usaha & Upload Berkas",
      "type": "form",
      "content": "Lengkapi data usaha Anda dan unggah dokumen pendukung dalam format PDF/JPG/PNG.",
      "fields": [
        {"id": "nama_usaha", "label": "Nama Usaha / Kegiatan", "type": "text", "required": true, "placeholder": "Contoh: Bengkel Motor Makale Jaya"},
        {"id": "nib", "label": "Nomor Induk Berusaha (NIB)", "type": "text", "required": true, "placeholder": "13 digit angka NIB dari OSS"},
        {"id": "alamat_usaha", "label": "Alamat & Deskripsi Singkat Kegiatan Usaha", "type": "textarea", "required": true, "placeholder": "Jelaskan alamat lokasi usaha, luas lahan, serta jenis limbah yang dihasilkan"},
        {"id": "berkas_ktp", "label": "Unggah Foto/Scan KTP Penanggung Jawab", "type": "file", "required": true},
        {"id": "berkas_nib", "label": "Unggah Dokumen NIB / Surat Keterangan Lembang", "type": "file", "required": true}
      ]
    },
    {
      "id": "step-status-3",
      "title": "Verifikasi Petugas & Penerbitan Surat SPPL",
      "type": "status",
      "content": "Petugas DLH memverifikasi kelengkapan data dan berkas Anda. Jika disetujui, dokumen Surat SPPL resmi dapat langsung Anda unduh pada pengajuan ini."
    }
  ]'::jsonb
WHERE slug = 'layanan-rekomendasi-lingkungan'
  AND service_mode = 'static'
  AND jsonb_array_length(online_steps) = 0;

-- Migrasi aman: salin formulir_url tunggal lama ke array formulir_files bila belum terisi
UPDATE public.services
SET formulir_files = jsonb_build_array(
  jsonb_build_object(
    'id', 'formulir-1',
    'label', COALESCE(NULLIF(formulir_nama, ''), 'Unduh Formulir Layanan'),
    'url', formulir_url
  )
)
WHERE formulir_url IS NOT NULL
  AND formulir_url <> ''
  AND jsonb_array_length(formulir_files) = 0;

-- 6. Seed Pengumuman Contoh
INSERT INTO public.announcements (judul, isi, tanggal, active)
SELECT
  'Layanan Pengaduan & Layanan Publik Online Kini Tersedia',
  'Warga Kabupaten Tana Toraja kini dapat membuat akun (verifikasi OTP email) untuk melacak pengaduan, berkomunikasi langsung lewat chat dengan admin DLH, serta mengajukan penerbitan surat layanan secara online.',
  '1 Desember 2026',
  true
WHERE NOT EXISTS (SELECT 1 FROM public.announcements LIMIT 1);

-- 7. Seed FAQ Bawaan (Dapat dikelola penuh oleh Admin di Dashboard)
INSERT INTO public.faqs (kategori, pertanyaan, jawaban, show_on_home, sort_order, active)
SELECT v.kategori, v.pertanyaan, v.jawaban, v.show_on_home, v.sort_order, true
FROM (VALUES
  ('Pengaduan', 'Apakah saya harus membuat akun untuk melapor masalah lingkungan?', 'Tidak perlu. Anda cukup membuka halaman Pengaduan di website ini dan mengisi formulir yang tersedia secara langsung. Warga tidak perlu login ataupun mendaftar akun.', true, 1),
  ('Pengaduan', 'Bagaimana cara mengirim foto bukti tumpukan sampah atau pencemaran?', 'Anda dapat langsung mengunggah foto bukti dari galeri atau kamera HP melalui kolom upload foto di formulir pengaduan (maksimal 5 MB). Sebagai alternatif, Anda juga dapat mengirimkannya lewat WhatsApp resmi DLH Tana Toraja.', true, 2),
  ('Pengaduan', 'Apakah data pribadi saya aman saat mengirim laporan pengaduan?', 'Sangat aman. Data nama, nomor HP, dan lokasi Anda tersimpan di sistem internal DLH Tana Toraja dan hanya dapat diakses oleh petugas resmi dinas untuk menindaklanjuti laporan sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.', true, 3),
  ('Pengaduan', 'Setelah saya mengirimkan laporan, apa langkah selanjutnya yang dilakukan dinas?', 'Laporan Anda langsung tercatat di dashboard petugas DLH dan sistem mengirimkan notifikasi email ke admin dinas. Tim lapangan memeriksa lokasi laporan dan menindaklanjutinya. Jika membutuhkan patokan tambahan, petugas akan menghubungi nomor HP Anda.', true, 4),
  ('Pengaduan', 'Apakah saya bisa melihat status penanganan laporan saya di website?', 'Ya! Setelah mengirim pengaduan, Anda akan menerima Nomor Registrasi (misalnya DLH-20261128-1234). Masukkan nomor tersebut di bagian Lacak Status Pengaduan pada halaman Pengaduan untuk memantau perkembangan tanpa menampilkan data pribadi Anda.', true, 5),
  ('Pengaduan', 'Apakah ada pungutan biaya untuk melapor tumpukan sampah?', 'Tidak ada. Pelayanan pengaduan masalah lingkungan hidup tidak dipungut biaya apa pun (100% Gratis).', false, 6),
  ('Sampah', 'Bagaimana cara mengetahui jadwal pengangkutan sampah di wilayah saya?', 'Buka halaman Informasi pada website ini, lalu ketik nama kecamatan atau kelurahan/lembang Anda pada kolom pencarian jadwal untuk melihat hari, jam, dan titik kumpul sampah.', false, 7),
  ('Sampah', 'Di mana saya bisa menyetor sampah anorganik yang sudah dipilah?', 'Anda dapat melihat titik Bank Sampah dan TPS3R terdekat pada peta interaktif dan daftar lokasi di halaman Informasi. Di sana terdapat tombol Petunjuk Arah menuju lokasi.', false, 8),
  ('Sampah', 'Apa itu sampah B3 dan bagaimana cara membuangnya?', 'Sampah B3 adalah limbah bahan berbahaya dan beracun seperti baterai bekas, lampu neon pecah, wadah pestisida, dan obat kedaluwarsa. Jangan campur ke sampah biasa; simpan terpisah di wadah tertutup dan hubungi DLH untuk arahan penyerahan aman.', false, 9),
  ('Layanan', 'Di mana loket pengajuan dokumen lingkungan dan rekomendasi DLH?', 'Pengajuan berkas dilayani di Loket Pelayanan Terpadu Kantor DLH Kabupaten Tana Toraja, Jl. Pongtiku No. 120, Pantan, Makale pada jam kerja Senin–Jumat pukul 08.00–16.00 WITA.', false, 10),
  ('Layanan', 'Bagaimana jika persyaratan permohonan layanan saya belum lengkap?', 'Anda disarankan mengonsultasikan persyaratan terlebih dahulu melalui telepon dinas di (0423) 22212 atau datang langsung ke ruang konsultasi bidang terkait sebelum mengajukan berkas resmi.', false, 11)
) AS v(kategori, pertanyaan, jawaban, show_on_home, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.faqs LIMIT 1);
