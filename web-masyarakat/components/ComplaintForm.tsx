'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock,
  PhoneCall,
  ShieldCheck,
  CheckCircle2,
  UploadCloud,
  X,
  Copy,
  Check,
  Send,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { siteConfig } from '../content/site';
import { daftarJenisMasalah } from '../content/jenisMasalah';
import { WhatsAppIcon } from './WhatsAppButton';
import { ComplaintMapPicker } from './ComplaintMapPicker';

const KECAMATAN_TANA_TORAJA = [
  'Makale',
  'Makale Utara',
  'Makale Selatan',
  'Mengkendek',
  'Gandangbatu Sillanan',
  'Sangalla',
  'Sangalla Utara',
  'Sangalla Selatan',
  'Rantetayo',
  'Rembon',
  'Saluputti',
  'Bonggakaradeng',
  'Simbuang',
  'Mappak',
  'Rano',
  'Kurra',
  'Bittuang',
  'Masanda',
  'Malimbong Balepe',
  'Lainnya / Tidak Yakin',
];

interface ComplaintFormProps {
  whatsappNumber?: string;
  enableWhatsapp?: boolean;
  onSubmitted?: (registrationNumber: string) => void;
}

interface SubmissionSuccess {
  registrationNumber: string;
  createdAt: string;
  problemType: string;
}

export function ComplaintForm({
  whatsappNumber = siteConfig.whatsapp,
  enableWhatsapp = true,
  onSubmitted,
}: ComplaintFormProps) {
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [problemType, setProblemType] = useState(daftarJenisMasalah[0]?.label || '');
  const [kecamatan, setKecamatan] = useState('Makale');
  const [locationDetail, setLocationDetail] = useState('');
  const [locationLat, setLocationLat] = useState<number | null>(null);
  const [locationLng, setLocationLng] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<SubmissionSuccess | null>(null);
  const [copiedReg, setCopiedReg] = useState(false);

  const waPreFilled = encodeURIComponent(
    successData
      ? `Halo DLH Tana Toraja, saya melampirkan info tambahan untuk nomor registrasi ${successData.registrationNumber}.`
      : 'Halo DLH Tana Toraja, saya mengirim foto bukti untuk laporan masalah lingkungan hidup.'
  );
  const waUrl = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${waPreFilled}`;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Format foto harus JPG, PNG, atau WEBP.',
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Ukuran foto maksimal 5 MB.',
      }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (reporterName.trim().length < 2) {
      nextErrors.reporterName = 'Masukkan nama lengkap Anda (minimal 2 huruf).';
    }
    const cleanDigits = reporterPhone.replace(/[^0-9]/g, '');
    if (cleanDigits.length < 9) {
      nextErrors.reporterPhone = 'Masukkan nomor HP / WhatsApp aktif (minimal 9 digit, mis. 081234567890).';
    }
    if (!problemType) {
      nextErrors.problemType = 'Pilih jenis masalah lingkungan yang dilaporkan.';
    }
    if (locationDetail.trim().length < 5) {
      nextErrors.locationDetail = 'Jelaskan lokasi kejadian atau patokan jalan terdekat (minimal 5 karakter).';
    }
    if (description.trim().length < 10) {
      nextErrors.description = 'Ceritakan kondisi masalah secara singkat (minimal 10 karakter).';
    }
    if (!consentAccepted) {
      nextErrors.consentAccepted = 'Centang kotak persetujuan penggunaan data pribadi terlebih dahulu.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('reporterName', reporterName.trim());
      formData.append('reporterPhone', reporterPhone.trim());
      formData.append('problemType', problemType);
      formData.append('kecamatan', kecamatan);
      formData.append('locationDetail', locationDetail.trim());
      if (locationLat !== null && locationLng !== null) {
        formData.append('locationLat', String(locationLat));
        formData.append('locationLng', String(locationLng));
      }
      formData.append('description', description.trim());
      formData.append('consentAccepted', String(consentAccepted));
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const res = await fetch('/api/complaints', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Gagal mengirim laporan. Silakan periksa isian Anda.');
        return;
      }

      setSuccessData({
        registrationNumber: data.registrationNumber,
        createdAt: data.createdAt,
        problemType,
      });
      onSubmitted?.(data.registrationNumber);

      // Reset form inputs
      setReporterName('');
      setReporterPhone('');
      setLocationDetail('');
      setLocationLat(null);
      setLocationLng(null);
      setDescription('');
      setConsentAccepted(false);
      clearPhoto();
    } catch {
      setSubmitError('Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyReg = async () => {
    if (!successData) return;
    try {
      await navigator.clipboard.writeText(successData.registrationNumber);
      setCopiedReg(true);
      setTimeout(() => setCopiedReg(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8">
      {/* Intro & Duration Guidance */}
      <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
              Formulir Pengaduan Lingkungan Warga
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Sampaikan keluhan tumpukan sampah liar, pembakaran, atau pencemaran langsung melalui website ini. Tanpa login Google dan hanya butuh sekitar <strong>3 menit</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold w-fit flex-shrink-0">
            <Clock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>Estimasi: ~3 Menit</span>
          </div>
        </div>
      </div>

      {/* K09: Emergency Warning Box */}
      <div className="p-4 sm:p-5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-red-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-red-950 space-y-1">
          <h3 className="font-bold text-red-900 text-base">
            Peringatan Kondisi Darurat!
          </h3>
          <p className="leading-relaxed">
            Jika Anda menyaksikan <strong>kebakaran hutan atau lahan yang mengancam nyawa, tumpahan bahan kimia berbahaya skala besar, atau banjir bandang</strong>, JANGAN menunggu antrean formulir. Segera hubungi Layanan Darurat Nasional <strong>112</strong> atau telepon kantor DLH di{' '}
            <a href={`tel:${siteConfig.telepon.replace(/[^0-9]/g, '')}`} className="font-bold underline text-red-800">
              {siteConfig.telepon}
            </a>.
          </p>
        </div>
      </div>

      {/* Success Confirmation View (F20) */}
      {successData ? (
        <div className="p-6 sm:p-8 bg-white rounded-xl border-2 border-emerald-500 shadow-md space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Laporan Berhasil Diterima
              </span>
              <h3 className="text-2xl font-extrabold text-gray-900 mt-1">
                Terima Kasih! Pengaduan Anda Sudah Tercatat
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Laporan Anda telah tersimpan di sistem resmi DLH Kabupaten Tana Toraja dan notifikasi telah diteruskan ke petugas.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-emerald-800 uppercase block">
                Simpan Nomor Registrasi Laporan Anda:
              </span>
              <span className="text-2xl font-extrabold font-mono text-gray-900 tracking-wide">
                {successData.registrationNumber}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyReg}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 font-semibold text-sm min-h-11 transition-colors"
            >
              {copiedReg ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Salin Nomor</span>
                </>
              )}
            </button>
          </div>

          <div className="p-5 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
            <h4 className="font-bold text-gray-900 text-sm">
              Apa yang terjadi selanjutnya?
            </h4>
            <ol className="text-sm text-gray-700 space-y-1.5 list-decimal list-inside">
              <li>Petugas DLH memverifikasi lokasi dan kategori laporan Anda.</li>
              <li>Tim kebersihan/lapangan dijadwalkan untuk peninjauan atau penanganan (estimasi 1–3 hari kerja).</li>
              <li>Petugas dapat menghubungi nomor HP Anda jika memerlukan patokan tambahan.</li>
              <li>Anda dapat memantau perkembangan laporan kapan saja di kolom <strong>Lacak Status Pengaduan</strong> di bawah halaman ini.</li>
            </ol>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => setSuccessData(null)}
              className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-brand hover:bg-brand-light text-white font-bold text-sm min-h-11 transition-colors"
            >
              Kirim Laporan Lainnya
            </button>
            <a
              href="#lacak-status"
              className="inline-flex items-center justify-center px-5 py-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 font-semibold text-sm min-h-11 transition-colors"
            >
              Lacak Status Laporan
            </a>
          </div>
        </div>
      ) : (
        /* F18 + F19 Native Complaint Form */
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6"
        >
          {submitError && (
            <div role="alert" className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Nama Pelapor */}
            <div>
              <label htmlFor="reporterName" className="block text-sm font-bold text-gray-900 mb-1.5">
                Nama Lengkap Pelapor <span className="text-red-600">*</span>
              </label>
              <input
                id="reporterName"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Contoh: Yohanes Pongtiku"
                className={`w-full px-4 py-2.5 rounded-lg border text-base text-gray-900 min-h-11 focus:ring-2 focus:ring-brand ${
                  errors.reporterName ? 'border-red-500 bg-red-50/40' : 'border-gray-300'
                }`}
              />
              {errors.reporterName && (
                <p className="text-xs text-red-700 font-medium mt-1">{errors.reporterName}</p>
              )}
            </div>

            {/* Nomor HP / WhatsApp */}
            <div>
              <label htmlFor="reporterPhone" className="block text-sm font-bold text-gray-900 mb-1.5">
                Nomor HP / WhatsApp Aktif <span className="text-red-600">*</span>
              </label>
              <input
                id="reporterPhone"
                type="tel"
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder="Contoh: 081234567890"
                className={`w-full px-4 py-2.5 rounded-lg border text-base text-gray-900 min-h-11 focus:ring-2 focus:ring-brand ${
                  errors.reporterPhone ? 'border-red-500 bg-red-50/40' : 'border-gray-300'
                }`}
              />
              {errors.reporterPhone && (
                <p className="text-xs text-red-700 font-medium mt-1">{errors.reporterPhone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Jenis Masalah */}
            <div>
              <label htmlFor="problemType" className="block text-sm font-bold text-gray-900 mb-1.5">
                Jenis Masalah Lingkungan <span className="text-red-600">*</span>
              </label>
              <select
                id="problemType"
                value={problemType}
                onChange={(e) => setProblemType(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-lg border text-base text-gray-900 bg-white min-h-11 focus:ring-2 focus:ring-brand ${
                  errors.problemType ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                {daftarJenisMasalah.map((jm) => (
                  <option key={jm.id} value={jm.label}>
                    {jm.label}
                  </option>
                ))}
              </select>
              {errors.problemType && (
                <p className="text-xs text-red-700 font-medium mt-1">{errors.problemType}</p>
              )}
            </div>

            {/* Kecamatan */}
            <div>
              <label htmlFor="kecamatan" className="block text-sm font-bold text-gray-900 mb-1.5">
                Kecamatan
              </label>
              <select
                id="kecamatan"
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-base text-gray-900 bg-white min-h-11 focus:ring-2 focus:ring-brand"
              >
                {KECAMATAN_TANA_TORAJA.map((kec) => (
                  <option key={kec} value={kec}>
                    {kec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lokasi Detail */}
          <div>
            <label htmlFor="locationDetail" className="block text-sm font-bold text-gray-900 mb-1.5">
              Lokasi Kejadian / Patokan Jelas <span className="text-red-600">*</span>
            </label>
            <input
              id="locationDetail"
              type="text"
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              placeholder="Contoh: Pinggir Jl. Pongtiku, depan SD Negeri 1 Makale, Kelurahan Pantan"
              className={`w-full px-4 py-2.5 rounded-lg border text-base text-gray-900 min-h-11 focus:ring-2 focus:ring-brand ${
                errors.locationDetail ? 'border-red-500 bg-red-50/40' : 'border-gray-300'
              }`}
            />
            {errors.locationDetail && (
              <p className="text-xs text-red-700 font-medium mt-1">{errors.locationDetail}</p>
            )}
          </div>

          {/* Peta Pilih Titik Lokasi Kejadian */}
          <ComplaintMapPicker
            lat={locationLat}
            lng={locationLng}
            onChange={(lat, lng, suggestedAddress) => {
              setLocationLat(lat);
              setLocationLng(lng);
              if (suggestedAddress && !locationDetail.trim()) {
                setLocationDetail(suggestedAddress);
              }
            }}
            onClear={() => {
              setLocationLat(null);
              setLocationLng(null);
            }}
          />

          {/* Uraian Masalah */}
          <div>
            <label htmlFor="description" className="block text-sm font-bold text-gray-900 mb-1.5">
              Uraian Kondisi Masalah <span className="text-red-600">*</span>
            </label>
            <textarea
              id="description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Tumpukan sampah rumah tangga sudah 4 hari belum diangkut dan mulai berbau menyengat ke jalan."
              className={`w-full px-4 py-2.5 rounded-lg border text-base text-gray-900 focus:ring-2 focus:ring-brand ${
                errors.description ? 'border-red-500 bg-red-50/40' : 'border-gray-300'
              }`}
            />
            {errors.description && (
              <p className="text-xs text-red-700 font-medium mt-1">{errors.description}</p>
            )}
          </div>

          {/* Upload Foto Bukti Langsung */}
          <div>
            <label htmlFor="photo-upload" className="block text-sm font-bold text-gray-900 mb-1.5">
              Foto Bukti Lapangan (Opsional, Maks. 5 MB)
            </label>
            <p className="text-xs text-gray-600 mb-2">
              Unggah foto langsung dari galeri atau kamera HP Anda (format JPG, PNG, atau WEBP).
            </p>

            {!photoPreview ? (
              <label
                htmlFor="photo-upload"
                className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-gray-300 hover:border-brand bg-gray-50 hover:bg-brand-surface cursor-pointer transition-colors"
              >
                <UploadCloud className="w-8 h-8 text-brand" aria-hidden="true" />
                <span className="text-sm font-semibold text-gray-800">
                  Ketuk untuk memilih atau mengambil foto
                </span>
                <span className="text-xs text-gray-500">JPG, PNG, WEBP hingga 5 MB</span>
                <input
                  ref={fileInputRef}
                  id="photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="relative rounded-xl border border-gray-200 bg-gray-50 p-3 flex items-center gap-4">
                <img
                  src={photoPreview}
                  alt="Pratinjau foto bukti pengaduan"
                  className="w-24 h-24 object-cover rounded-lg border border-gray-300 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {photoFile?.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {photoFile ? `${(photoFile.size / 1024).toFixed(0)} KB` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold min-h-11"
                  aria-label="Hapus foto pilihan"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              </div>
            )}

            {errors.photo && (
              <p className="text-xs text-red-700 font-medium mt-1">{errors.photo}</p>
            )}
          </div>

          {/* F19: Consent Checkbox (UU PDP) */}
          <div className={`p-4 rounded-xl border ${errors.consentAccepted ? 'bg-red-50 border-red-300' : 'bg-brand-surface border-brand/20'}`}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="w-5 h-5 mt-0.5 rounded border-gray-300 text-brand focus:ring-brand flex-shrink-0"
              />
              <span className="text-sm text-gray-800 leading-relaxed">
                Saya menyetujui bahwa data pribadi yang saya isikan (nama, nomor HP, lokasi, dan foto) disimpan serta digunakan oleh{' '}
                <strong>DLH Kabupaten Tana Toraja</strong> hanya untuk keperluan verifikasi dan penanganan laporan sesuai{' '}
                <Link href="/privasi" className="text-brand font-bold underline">
                  Kebijakan Privasi (UU No. 27/2022)
                </Link>. <span className="text-red-600">*</span>
              </span>
            </label>
            {errors.consentAccepted && (
              <p className="text-xs text-red-700 font-semibold mt-2 pl-8">
                {errors.consentAccepted}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-bold text-base min-h-11 shadow-md transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>Mengirim Laporan...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" aria-hidden="true" />
                  <span>Kirim Laporan Pengaduan</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* F21: Optional WhatsApp Contact */}
      {enableWhatsapp && (
        <div className="p-6 bg-emerald-50 rounded-xl border border-emerald-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                Kanal Alternatif (Opsional)
              </span>
              <h3 className="text-lg font-bold text-gray-900">
                Butuh Mengirim Video atau Foto Tambahan via WhatsApp?
              </h3>
              <p className="text-sm text-gray-700 leading-relaxed max-w-2xl">
                Selain mengunggah foto langsung di formulir atas, Anda juga dapat mengirim foto atau koordinat tambahan melalui WhatsApp resmi DLH Tana Toraja.
              </p>
            </div>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm min-h-11 shadow-md transition-colors whitespace-nowrap"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>Hubungi WhatsApp DLH</span>
            </a>
          </div>
        </div>
      )}

      {/* Privacy & Office Contact Reminder */}
      <div className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-brand flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-gray-700">
            <strong className="text-gray-900 block">Kepatuhan Privasi Data (UU No. 27/2022)</strong>
            <span>
              Identitas pelapor dijaga kerahasiaannya dan hanya diakses petugas resmi DLH.{' '}
              <Link href="/privasi" className="text-brand font-bold underline">
                Baca Kebijakan Privasi lengkap
              </Link>.
            </span>
          </div>
        </div>
        <a
          href={`tel:${siteConfig.telepon.replace(/[^0-9]/g, '')}`}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-800 font-semibold text-sm min-h-11 whitespace-nowrap"
        >
          <PhoneCall className="w-4 h-4 text-brand" aria-hidden="true" />
          <span>{siteConfig.telepon}</span>
        </a>
      </div>
    </div>
  );
}
