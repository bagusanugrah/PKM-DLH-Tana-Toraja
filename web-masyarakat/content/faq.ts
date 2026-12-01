export interface FAQItem {
  id: string;
  kategori: string;
  pertanyaan: string;
  jawaban: string;
  showOnHome?: boolean;
  sortOrder?: number;
}

export const daftarFAQ: FAQItem[] = [
  {
    id: 'faq-1',
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah saya harus membuat akun untuk melapor masalah lingkungan?',
    jawaban:
      'Tidak perlu. Anda cukup membuka halaman Pengaduan di website ini dan mengisi formulir yang tersedia secara langsung. Warga tidak perlu login ataupun mendaftar akun.',
  },
  {
    id: 'faq-2',
    kategori: 'Pengaduan',
    pertanyaan: 'Bagaimana cara mengirim foto bukti tumpukan sampah atau pencemaran?',
    jawaban:
      'Anda dapat langsung mengunggah foto bukti dari galeri atau kamera HP melalui kolom upload foto di formulir pengaduan (maksimal 5 MB). Sebagai alternatif, Anda juga dapat mengirimkannya lewat WhatsApp resmi DLH Tana Toraja.',
  },
  {
    id: 'faq-3',
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah data pribadi saya aman saat mengirim laporan pengaduan?',
    jawaban:
      'Sangat aman. Data nama, nomor HP, dan lokasi Anda tersimpan di sistem internal DLH Tana Toraja dan hanya dapat diakses oleh petugas resmi dinas untuk menindaklanjuti laporan sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
  },
  {
    id: 'faq-4',
    kategori: 'Pengaduan',
    pertanyaan: 'Setelah saya mengirimkan laporan, apa langkah selanjutnya yang dilakukan dinas?',
    jawaban:
      'Laporan Anda langsung tercatat di dashboard petugas DLH dan sistem mengirimkan notifikasi email ke admin dinas. Tim lapangan memeriksa lokasi laporan dan menindaklanjutinya. Jika membutuhkan patokan tambahan, petugas akan menghubungi nomor HP Anda.',
  },
  {
    id: 'faq-5',
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah saya bisa melihat status penanganan laporan saya di website?',
    jawaban:
      'Ya! Setelah mengirim pengaduan, Anda akan menerima Nomor Registrasi (misalnya DLH-20261128-1234). Masukkan nomor tersebut di bagian Lacak Status Pengaduan pada halaman Pengaduan untuk memantau perkembangan tanpa menampilkan data pribadi Anda.',
  },
  {
    id: 'faq-6',
    kategori: 'Pengaduan',
    pertanyaan: 'Apakah ada pungutan biaya untuk melapor tumpukan sampah?',
    jawaban:
      'Tidak ada. Pelayanan pengaduan masalah lingkungan hidup tidak dipungut biaya apa pun (100% Gratis).',
  },
  {
    id: 'faq-7',
    kategori: 'Sampah',
    pertanyaan: 'Bagaimana cara mengetahui jadwal pengangkutan sampah di wilayah saya?',
    jawaban:
      'Buka halaman Informasi pada website ini, lalu ketik nama kecamatan atau kelurahan/lembang Anda pada kolom pencarian jadwal untuk melihat hari, jam, dan titik kumpul sampah.',
  },
  {
    id: 'faq-8',
    kategori: 'Sampah',
    pertanyaan: 'Di mana saya bisa menyetor sampah anorganik yang sudah dipilah?',
    jawaban:
      'Anda dapat melihat titik Bank Sampah dan TPS3R terdekat pada peta interaktif dan daftar lokasi di halaman Informasi. Di sana terdapat tombol Petunjuk Arah menuju lokasi.',
  },
  {
    id: 'faq-9',
    kategori: 'Sampah',
    pertanyaan: 'Apa itu sampah B3 dan bagaimana cara membuangnya?',
    jawaban:
      'Sampah B3 adalah limbah bahan berbahaya dan beracun seperti baterai bekas, lampu neon pecah, wadah pestisida, dan obat kedaluwarsa. Jangan campur ke sampah biasa; simpan terpisah di wadah tertutup dan hubungi DLH untuk arahan penyerahan aman.',
  },
  {
    id: 'faq-10',
    kategori: 'Layanan',
    pertanyaan: 'Di mana loket pengajuan dokumen lingkungan dan rekomendasi DLH?',
    jawaban:
      'Pengajuan berkas dilayani di Loket Pelayanan Terpadu Kantor DLH Kabupaten Tana Toraja, Jl. Pongtiku No. 120, Pantan, Makale pada jam kerja Senin–Jumat pukul 08.00–16.00 WITA.',
  },
  {
    id: 'faq-11',
    kategori: 'Layanan',
    pertanyaan: 'Bagaimana jika persyaratan permohonan layanan saya belum lengkap?',
    jawaban:
      'Anda disarankan mengonsultasikan persyaratan terlebih dahulu melalui telepon dinas di (0423) 22212 atau datang langsung ke ruang konsultasi bidang terkait sebelum mengajukan berkas resmi.',
  },
];
