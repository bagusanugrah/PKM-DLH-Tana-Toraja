export const DEFAULT_ADMIN_SEED = {
  email: 'admin@dlh-toraja.local',
  password_hash:
    'dlh_toraja_default_salt_2026:8dafa3ccd89fa300ee69b5f9c77f9f2408087459162c978ab57b619419be7baf15799f1901c3b8bcb4aa54770a369898ccc8ec04a97e08060b21e3c8fd2199dd',
  nama: 'Admin Default DLH',
  jabatan: 'Pengelola Sistem & Pengaduan DLH Tana Toraja',
  is_default_email: true,
};

export const DEFAULT_SITE_SETTINGS_SEED = {
  id: 1,
  nama_dinas: 'Dinas Lingkungan Hidup Kabupaten Tana Toraja',
  singkatan: 'DLH Tana Toraja',
  pemerintah: 'Pemerintah Kabupaten Tana Toraja',
  alamat: 'Jl. Pongtiku No. 120, Pantan, Kec. Makale, Kabupaten Tana Toraja, Sulawesi Selatan 91811',
  jam_layanan: 'Senin–Jumat, 08.00–16.00 WITA',
  telepon: '(0423) 22212',
  email_publik: 'dlh@tanatorajakab.go.id',
  whatsapp: '6281234567890',
  whatsapp_formatted: '0812-3456-7890',
  enable_whatsapp: true,
  facebook_url: 'https://facebook.com/dlh.tanatoraja',
  instagram_url: 'https://instagram.com/dlh_tanatoraja',
  youtube_url: 'https://youtube.com/@dlhtanatoraja',
  tentang_kami:
    'Dinas Lingkungan Hidup Kabupaten Tana Toraja merupakan unsur pelaksana urusan pemerintahan daerah di bidang lingkungan hidup. Kami bertugas mengelola persampahan, mengendalikan pencemaran dan kerusakan lingkungan, memelihara keanekaragaman hayati dan ruang terbuka hijau, serta melayani pengaduan lingkungan masyarakat demi menjaga kelestarian bumi Lakipadada.',
  visi: 'Terwujudnya Kabupaten Tana Toraja yang Bersih, Hijau, Lestari, dan Berwawasan Lingkungan Menuju Masyarakat yang Sejahtera dan Mandiri.',
  misi: [
    'Meningkatkan efektivitas pengelolaan sampah terpadu dari sumber hingga tempat pemrosesan akhir.',
    'Mendorong peran serta masyarakat, lembang, kelurahan, dan lembaga adat dalam pelestarian lingkungan hidup.',
    'Mengendalikan pencemaran air, udara, dan tanah secara terpadu dan berkelanjutan.',
    'Mengembangkan ruang terbuka hijau dan keanekaragaman hayati khas kearifan lokal Tana Toraja.',
    'Mewujudkan tata kelola pelayanan dinas yang ramah, cepat, transparan, dan akuntabel bagi seluruh warga.',
  ],
  tugas_pokok: [
    'Perumusan kebijakan teknis di bidang lingkungan hidup dan persampahan.',
    'Pelaksanaan pelayanan kebersihan, pengangkutan sampah, dan pengelolaan TPA.',
    'Pengawasan izin lingkungan, dokumen AMDAL, UKL-UPL, dan SPPL.',
    'Penanganan pengaduan pencemaran dan kerusakan lingkungan hidup.',
    'Pemberdayaan bank sampah, TPS3R, dan edukasi pemilahan sampah warga.',
  ],
  pejabat: [
    { nama: 'Ir. Yulius Sampe Rante, M.Si', jabatan: 'Kepala Dinas' },
    { nama: 'Dra. Maria Pongtiku', jabatan: 'Sekretaris Dinas' },
    { nama: 'Markus Tandi, S.T., M.Env', jabatan: 'Kepala Bidang Pengelolaan Sampah dan Limbah B3' },
    { nama: 'Elisabeth Rombe, S.Hut', jabatan: 'Kepala Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan' },
    { nama: 'Yohanis Salusu, S.Sos', jabatan: 'Kepala Bidang Penaatan dan Peningkatan Kapasitas Lingkungan Hidup' },
  ],
};

export const DEFAULT_SCHEDULES_SEED = [
  { kecamatan: 'Makale', wilayah: 'Kelurahan Bombongan (Kawasan Pasar Sentral & Pertokoan)', hari: 'Setiap Hari (Senin–Minggu)', jam: '05.30–08.00 WITA', titik_kumpul: 'Depan Gerbang Barat Pasar Sentral Makale', active: true },
  { kecamatan: 'Makale', wilayah: 'Kelurahan Pantan (Jalan Pongtiku & Sekitarnya)', hari: 'Senin, Rabu, Jumat', jam: '06.00–08.30 WITA', titik_kumpul: 'Bak TPS Dekat Bundaran Kolam Makale', active: true },
  { kecamatan: 'Makale', wilayah: 'Kelurahan Tondon Mamullu', hari: 'Selasa, Kamis, Sabtu', jam: '06.30–09.00 WITA', titik_kumpul: 'Depan Gapura Lingkungan Tondon Mamullu', active: true },
  { kecamatan: 'Makale Utara', wilayah: 'Kelurahan Lion Tondok Iring', hari: 'Senin & Kamis', jam: '07.00–09.30 WITA', titik_kumpul: 'TPS Pinggir Jalan Poros Makale-Rantepao', active: true },
  { kecamatan: 'Makale Utara', wilayah: 'Kelurahan Sarira', hari: 'Selasa & Jumat', jam: '07.30–10.00 WITA', titik_kumpul: 'Depan Lapangan Sarira', active: true },
  { kecamatan: 'Makale Selatan', wilayah: 'Kelurahan Tiromanda', hari: 'Senin & Kamis', jam: '08.00–10.30 WITA', titik_kumpul: 'Bak Penampungan Poros Tiromanda', active: true },
  { kecamatan: 'Mengkendek', wilayah: "Kelurahan Rante Kalua' (Area Kampus UKI Toraja)", hari: 'Senin, Rabu, Jumat', jam: '06.00–08.30 WITA', titik_kumpul: 'Pintu Keluar Kampus UKI Toraja Kakondongan', active: true },
  { kecamatan: 'Mengkendek', wilayah: 'Lembang Buntu Datu', hari: 'Selasa & Sabtu', jam: '08.00–10.30 WITA', titik_kumpul: 'Pertigaan Poros Bandara Toraja Buntu Kunik', active: true },
  { kecamatan: 'Rantetayo', wilayah: 'Kelurahan Rantetayo (Area Pasar Padangiring)', hari: 'Rabu & Sabtu', jam: '07.00–09.30 WITA', titik_kumpul: 'Samping Kantor Lurah Rantetayo', active: true },
  { kecamatan: 'Sangalla', wilayah: 'Kelurahan Tongko Sarapung', hari: 'Senin & Kamis', jam: '07.30–10.00 WITA', titik_kumpul: 'Bak TPS Depan Kantor Camat Sangalla', active: true },
  { kecamatan: 'Gandangbatu Sillanan', wilayah: 'Lembang Gandangbatu (Jalan Poros Enrekang)', hari: 'Selasa & Jumat', jam: '08.00–10.30 WITA', titik_kumpul: 'Depan Balai Lembang Gandangbatu', active: true },
  { kecamatan: 'Rembon', wilayah: 'Kelurahan Talion', hari: 'Rabu & Sabtu', jam: '08.30–11.00 WITA', titik_kumpul: 'Depan Pasar Talion Rembon', active: true },
];

export const DEFAULT_LOCATIONS_SEED = [
  { nama: 'TPS Pasar Sentral Makale', jenis: 'TPS', alamat: 'Jl. Pasar Baru, Kelurahan Bombongan, Kec. Makale', jam_buka: '05.00–19.00 WITA', lat: -3.1015, lng: 119.8512, active: true },
  { nama: 'TPS Pantan Kolam Makale', jenis: 'TPS', alamat: 'Jl. Pongtiku No. 45, Kelurahan Pantan, Kec. Makale', jam_buka: '06.00–18.00 WITA', lat: -3.1042, lng: 119.8526, active: true },
  { nama: 'TPS Terminal Makale', jenis: 'TPS', alamat: 'Jl. Tritura, Kelurahan Tondon Mamullu, Kec. Makale', jam_buka: '05.30–20.00 WITA', lat: -3.1085, lng: 119.8541, active: true },
  { nama: 'TPS3R Marendeng Makale', jenis: 'TPS3R', alamat: 'Jl. Tarongko, Kelurahan Tarongko, Kec. Makale', jam_buka: '08.00–16.00 WITA (Senin–Sabtu)', lat: -3.1132, lng: 119.8475, active: true },
  { nama: 'TPS3R Sinar Mengkendek', jenis: 'TPS3R', alamat: "Jl. Poros Toraja-Enrekang, Kel. Rante Kalua', Kec. Mengkendek", jam_buka: '08.00–15.30 WITA (Senin–Jumat)', lat: -3.1425, lng: 119.8391, active: true },
  { nama: 'TPS3R Toraja Hijau Sangalla', jenis: 'TPS3R', alamat: 'Kelurahan Buntu Masakke, Kec. Sangalla', jam_buka: '08.30–16.00 WITA (Senin–Jumat)', lat: -3.0988, lng: 119.8821, active: true },
  { nama: 'Bank Sampah Sejahtera Makale', jenis: 'Bank Sampah', alamat: 'Kompleks Kantor Camat Makale, Kel. Bombongan, Kec. Makale', jam_buka: '08.30–14.00 WITA (Selasa & Jumat)', lat: -3.1028, lng: 119.8505, active: true },
  { nama: 'Bank Sampah Lestari Rantetayo', jenis: 'Bank Sampah', alamat: 'Depan Lapangan Padangiring, Kel. Rantetayo, Kec. Rantetayo', jam_buka: '09.00–14.00 WITA (Rabu & Sabtu)', lat: -3.0782, lng: 119.8215, active: true },
  { nama: 'Bank Sampah Berkah Sillanan', jenis: 'Bank Sampah', alamat: 'Lembang Sillanan, Kec. Gandangbatu Sillanan', jam_buka: '09.00–15.00 WITA (Senin & Kamis)', lat: -3.1785, lng: 119.8652, active: true },
];

export const DEFAULT_SERVICES_SEED = [
  {
    slug: 'layanan-pengaduan',
    nama: 'Pengaduan Masalah Lingkungan & Sampah Liar',
    deskripsi:
      'Layanan penanganan laporan tumpukan sampah, pembakaran sampah liar, dan pencemaran air atau udara dari warga.',
    syarat: [
      'Identitas pelapor (Nama dan Nomor HP aktif).',
      'Lokasi kejadian yang jelas (dilengkapi patokan atau nama jalan/kelurahan/lembang).',
      'Uraian singkat masalah yang terjadi.',
      'Foto bukti keadaan di lokasi (dapat diunggah langsung di formulir pengaduan).',
    ],
    alur: [
      'Warga mengisi formulir pengaduan online langsung di website DLH Tana Toraja dan mendapatkan nomor registrasi.',
      'Petugas menerima notifikasi email dan memverifikasi laporan di dashboard dinas.',
      'Tim penanganan lapangan diterjunkan untuk survei atau pengangkutan sampah.',
      'Warga dapat memantau status laporan melalui fitur Lacak Status atau Dashboard Warga.',
    ],
    biaya: 'Gratis (Tidak dipungut biaya)',
    lama_proses: '1–3 hari kerja (tergantung tingkat urgensi dan lokasi)',
    tempat: 'Online via Halaman Pengaduan / Dashboard Warga DLH Tana Toraja',
    formulir_url: null,
    formulir_nama: null,
    formulir_files: [],
    service_mode: 'static',
    requires_result_document: false,
    online_steps: [],
    sort_order: 1,
    active: true,
  },
  {
    slug: 'layanan-angkutan-khusus',
    nama: 'Pelayanan Pengangkutan Sampah Acara / Kegiatan Khusus',
    deskripsi:
      'Layanan permohonan penyediaan bak penampung dan pengangkutan sampah untuk upacara adat (Rambu Solo/Rambu Tuka), pasar musiman, atau perayaan umum.',
    syarat: [
      'Surat permohonan tertulis dari penyelenggara atau pemerintah lembang/kelurahan.',
      'Rencana jadwal pelaksanaan dan perkiraan volume timbulan sampah.',
      'Peta atau denah lokasi peletakan titik kumpul bak sampah sementara.',
    ],
    alur: [
      'Pemohon mengajukan surat permohonan ke loket pelayanan kantor DLH.',
      'Seksi Pengelolaan Sampah memeriksa kesiapan armada truk dan jadwal.',
      'Petugas menempatkan kontainer/bak sampah sebelum acara dimulai.',
      'Armada mengangkut sampah menuju TPA setelah acara selesai.',
    ],
    biaya: 'Sesuai Peraturan Daerah tentang Retribusi Jasa Umum Pelayanan Persampahan',
    lama_proses: '3 hari kerja sebelum pelaksanaan kegiatan',
    tempat: 'Loket Pelayanan Terpadu Kantor DLH Kabupaten Tana Toraja',
    formulir_url: '/formulir/permohonan-angkutan-sampah-acara.pdf',
    formulir_nama: 'Formulir Permohonan Pengangkutan Sampah (PDF, 95 KB)',
    formulir_files: [
      {
        id: 'formulir-1',
        label: 'Formulir Permohonan Pengangkutan Sampah (PDF, 95 KB)',
        url: '/formulir/permohonan-angkutan-sampah-acara.pdf',
      },
    ],
    service_mode: 'static',
    requires_result_document: false,
    online_steps: [],
    sort_order: 2,
    active: true,
  },
  {
    slug: 'layanan-pembinaan-bank-sampah',
    nama: 'Pembinaan & Pendampingan Bank Sampah / TPS3R',
    deskripsi:
      'Fasilitasi pembentukan bank sampah unit baru, pelatihan pemilahan sampah, dan pendampingan operasional TPS3R di lembang dan kelurahan.',
    syarat: [
      'Surat permohonan dari kelompok warga, sekolah, atau pengurus Lembang/Kelurahan.',
      'Daftar calon pengurus bank sampah minimal 5 orang.',
      'Ketersediaan calon lokasi penyimpanan atau penimbangan sampah terpilah.',
    ],
    alur: [
      'Perwakilan kelompok mengajukan permohonan pembinaan ke DLH.',
      'Penyuluh lingkungan DLH melakukan kunjungan survei lokasi.',
      'Pelaksanaan workshop pemilahan sampah dan simulasi pembukuan bank sampah.',
      'Penyerahan buku tabungan sampah contoh dan pendampingan berkala.',
    ],
    biaya: 'Gratis (Program Pemberdayaan Masyarakat DLH)',
    lama_proses: '5 hari kerja sejak permohonan diterima',
    tempat: 'Bidang Pengelolaan Sampah dan Limbah B3, Kantor DLH Tana Toraja',
    formulir_url: null,
    formulir_nama: null,
    formulir_files: [],
    service_mode: 'static',
    requires_result_document: false,
    online_steps: [],
    sort_order: 3,
    active: true,
  },
  {
    slug: 'layanan-rekomendasi-lingkungan',
    nama: 'Penerbitan Surat Pernyataan Kesanggupan Pengelolaan Lingkungan (SPPL)',
    deskripsi:
      'Penerbitan dokumen legalitas lingkungan bagi usaha mikro, kecil, dan kegiatan yang tidak berdampak penting terhadap lingkungan.',
    syarat: [
      'Nomor Induk Berusaha (NIB) dari sistem OSS.',
      'Fotokopi KTP penanggung jawab usaha.',
      'Surat keterangan lokasi dari Lurah atau Kepala Lembang.',
      'Formulir isian rencana pengelolaan dan pemantauan lingkungan hidup.',
    ],
    alur: [
      'Pemohon mendaftar melalui Dashboard Warga atau menyerahkan berkas di loket DLH.',
      'Verifikator memeriksa kelengkapan administrasi dan lokasi usaha.',
      'Penerbitan surat persetujuan SPPL resmi.',
      'Pemohon mengunduh dokumen SPPL yang telah disahkan langsung dari Dashboard Warga.',
    ],
    biaya: 'Gratis (Tidak dipungut biaya retribusi)',
    lama_proses: '3–5 hari kerja',
    tempat: 'Online via Dashboard Warga / Loket Perizinan DLH Tana Toraja',
    formulir_url: '/formulir/formulir-permohonan-sppl.pdf',
    formulir_nama: 'Formulir Isian SPPL (PDF, 140 KB)',
    formulir_files: [
      {
        id: 'formulir-1',
        label: 'Formulir Isian SPPL (PDF, 140 KB)',
        url: '/formulir/formulir-permohonan-sppl.pdf',
      },
    ],
    service_mode: 'online',
    requires_result_document: true,
    online_steps: [
      {
        id: 'step-info-1',
        title: 'Persiapan & Ketentuan SPPL',
        type: 'info',
        content:
          'Layanan ini diperuntukkan bagi usaha mikro/kecil di Kabupaten Tana Toraja yang tidak wajib AMDAL atau UKL-UPL. Pastikan Anda telah memiliki NIB dari OSS dan KTP penanggung jawab usaha.',
      },
      {
        id: 'step-form-2',
        title: 'Formulir Data Usaha & Upload Berkas',
        type: 'form',
        content: 'Lengkapi data usaha Anda dan unggah dokumen pendukung dalam format PDF/JPG/PNG.',
        fields: [
          {
            id: 'nama_usaha',
            label: 'Nama Usaha / Kegiatan',
            type: 'text',
            required: true,
            placeholder: 'Contoh: Bengkel Motor Makale Jaya',
          },
          {
            id: 'nib',
            label: 'Nomor Induk Berusaha (NIB)',
            type: 'text',
            required: true,
            placeholder: '13 digit angka NIB dari OSS',
          },
          {
            id: 'alamat_usaha',
            label: 'Alamat & Deskripsi Singkat Kegiatan Usaha',
            type: 'textarea',
            required: true,
            placeholder: 'Jelaskan alamat lokasi usaha, luas lahan, serta jenis limbah yang dihasilkan',
          },
          {
            id: 'berkas_ktp',
            label: 'Unggah Foto/Scan KTP Penanggung Jawab',
            type: 'file',
            required: true,
          },
          {
            id: 'berkas_nib',
            label: 'Unggah Dokumen NIB / Surat Keterangan Lembang',
            type: 'file',
            required: true,
          },
        ],
      },
      {
        id: 'step-status-3',
        title: 'Verifikasi Petugas & Penerbitan Surat SPPL',
        type: 'status',
        content:
          'Petugas DLH memverifikasi kelengkapan data dan berkas Anda. Jika disetujui, dokumen Surat SPPL resmi dapat langsung Anda unduh pada pengajuan ini.',
      },
    ],
    sort_order: 4,
    active: true,
  },
  {
    slug: 'layanan-uji-kualitas-lingkungan',
    nama: 'Konsultasi Pemantauan Kualitas Air & Udara',
    deskripsi:
      'Layanan konsultasi dan pemantauan berkala baku mutu air sungai, sumber air minum, dan udara ambien di wilayah Tana Toraja.',
    syarat: [
      'Surat permohonan atau pengaduan tertulis.',
      'Penyebutan titik koordinat atau lokasi sumber air/udara yang ingin dikonsultasikan.',
    ],
    alur: [
      'Pemohon menyampaikan surat permohonan di loket DLH.',
      'Bidang Pengendalian Pencemaran mengagendakan pengambilan sampel lapangan.',
      'Pengujian sampel melalui laboratorium lingkungan terakreditasi.',
      'Penyampaian hasil telaah kualitas lingkungan kepada pemohon.',
    ],
    biaya: 'Sesuai tarif pengujian laboratorium yang berlaku',
    lama_proses: '7–14 hari kerja (mengikuti waktu uji laboratorium)',
    tempat: 'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan Kantor DLH',
    formulir_url: null,
    formulir_nama: null,
    formulir_files: [],
    service_mode: 'static',
    requires_result_document: false,
    online_steps: [],
    sort_order: 5,
    active: true,
  },
];

export const DEFAULT_ANNOUNCEMENTS_SEED = [
  {
    judul: 'Layanan Pengaduan & Layanan Publik Online Kini Tersedia',
    isi: 'Warga Kabupaten Tana Toraja kini dapat membuat akun (verifikasi OTP email) untuk melacak pengaduan, berkomunikasi langsung lewat chat dengan admin DLH, serta mengajukan penerbitan surat layanan secara online.',
    tanggal: '1 Desember 2026',
    active: true,
  },
];

export const DEFAULT_FAQS_SEED = [
  {
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah saya harus membuat akun untuk melapor masalah lingkungan?',
    jawaban:
      'Tidak perlu. Anda cukup membuka halaman Pengaduan di website ini dan mengisi formulir yang tersedia secara langsung. Warga tidak perlu login ataupun mendaftar akun.',
    show_on_home: true,
    sort_order: 1,
    active: true,
  },
  {
    kategori: 'Pengaduan',
    pertanyaan: 'Bagaimana cara mengirim foto bukti tumpukan sampah atau pencemaran?',
    jawaban:
      'Anda dapat langsung mengunggah foto bukti dari galeri atau kamera HP melalui kolom upload foto di formulir pengaduan (maksimal 5 MB). Sebagai alternatif, Anda juga dapat mengirimkannya lewat WhatsApp resmi DLH Tana Toraja.',
    show_on_home: true,
    sort_order: 2,
    active: true,
  },
  {
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah data pribadi saya aman saat mengirim laporan pengaduan?',
    jawaban:
      'Sangat aman. Data nama, nomor HP, dan lokasi Anda tersimpan di sistem internal DLH Tana Toraja dan hanya dapat diakses oleh petugas resmi dinas untuk menindaklanjuti laporan sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
    show_on_home: true,
    sort_order: 3,
    active: true,
  },
  {
    kategori: 'Pengaduan',
    pertanyaan: 'Setelah saya mengirimkan laporan, apa langkah selanjutnya yang dilakukan dinas?',
    jawaban:
      'Laporan Anda langsung tercatat di dashboard petugas DLH dan sistem mengirimkan notifikasi email ke admin dinas. Tim lapangan memeriksa lokasi laporan dan menindaklanjutinya. Jika membutuhkan patokan tambahan, petugas akan menghubungi nomor HP Anda.',
    show_on_home: true,
    sort_order: 4,
    active: true,
  },
  {
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah saya bisa melihat status penanganan laporan saya di website?',
    jawaban:
      'Ya! Setelah mengirim pengaduan, Anda akan menerima Nomor Registrasi (misalnya DLH-20261128-1234). Masukkan nomor tersebut di bagian Lacak Status Pengaduan pada halaman Pengaduan untuk memantau perkembangan tanpa menampilkan data pribadi Anda.',
    show_on_home: true,
    sort_order: 5,
    active: true,
  },
  {
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah ada pungutan biaya untuk melapor tumpukan sampah?',
    jawaban:
      'Tidak ada. Pelayanan pengaduan masalah lingkungan hidup tidak dipungut biaya apa pun (100% Gratis).',
    show_on_home: false,
    sort_order: 6,
    active: true,
  },
  {
    kategori: 'Sampah',
    pertanyaan: 'Bagaimana cara mengetahui jadwal pengangkutan sampah di wilayah saya?',
    jawaban:
      'Buka halaman Informasi pada website ini, lalu ketik nama kecamatan atau kelurahan/lembang Anda pada kolom pencarian jadwal untuk melihat hari, jam, dan titik kumpul sampah.',
    show_on_home: false,
    sort_order: 7,
    active: true,
  },
  {
    kategori: 'Sampah',
    pertanyaan: 'Di mana saya bisa menyetor sampah anorganik yang sudah dipilah?',
    jawaban:
      'Anda dapat melihat titik Bank Sampah dan TPS3R terdekat pada peta interaktif dan daftar lokasi di halaman Informasi. Di sana terdapat tombol Petunjuk Arah menuju lokasi.',
    show_on_home: false,
    sort_order: 8,
    active: true,
  },
  {
    kategori: 'Sampah',
    pertanyaan: 'Apa itu sampah B3 dan bagaimana cara membuangnya?',
    jawaban:
      'Sampah B3 adalah limbah bahan berbahaya dan beracun seperti baterai bekas, lampu neon pecah, wadah pestisida, dan obat kedaluwarsa. Jangan campur ke sampah biasa; simpan terpisah di wadah tertutup dan hubungi DLH untuk arahan penyerahan aman.',
    show_on_home: false,
    sort_order: 9,
    active: true,
  },
  {
    kategori: 'Layanan',
    pertanyaan: 'Di mana loket pengajuan dokumen lingkungan dan rekomendasi DLH?',
    jawaban:
      'Pengajuan berkas dilayani di Loket Pelayanan Terpadu Kantor DLH Kabupaten Tana Toraja, Jl. Pongtiku No. 120, Pantan, Makale pada jam kerja Senin–Jumat pukul 08.00–16.00 WITA.',
    show_on_home: false,
    sort_order: 10,
    active: true,
  },
  {
    kategori: 'Layanan',
    pertanyaan: 'Bagaimana jika persyaratan permohonan layanan saya belum lengkap?',
    jawaban:
      'Anda disarankan mengonsultasikan persyaratan terlebih dahulu melalui telepon dinas di (0423) 22212 atau datang langsung ke ruang konsultasi bidang terkait sebelum mengajukan berkas resmi.',
    show_on_home: false,
    sort_order: 11,
    active: true,
  },
];
