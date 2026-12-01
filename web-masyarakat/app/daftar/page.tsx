'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  UserPlus,
  Mail,
  Phone,
  Lock,
  User,
  MapPin,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

const KECAMATAN_LIST = [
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
];

export default function DaftarWargaPage() {
  const router = useRouter();
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [kecamatan, setKecamatan] = useState('Makale');
  const [alamat, setAlamat] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [otpId, setOtpId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/citizen/auth/register-request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama,
          email,
          phone,
          kecamatan,
          alamat,
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal mengirim kode OTP.');
        return;
      }
      setOtpId(json.otpId);
      setOtpCode('');
      setInfoMsg(json.message);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpId) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/citizen/auth/register-verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otpId, otpCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Verifikasi OTP gagal. Akun belum dibuat.');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-10 px-4 bg-gray-50 min-h-[75vh] flex items-center justify-center">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 bg-brand-surface border-b border-brand/15">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-bold mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Pendaftaran Akun Warga (Verifikasi OTP)</span>
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Buat Akun Masyarakat DLH
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Dengan akun warga, Anda dapat memantau seluruh pengaduan di dashboard, chat langsung dengan admin, serta mengajukan layanan surat secara online.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {!otpId ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Nama Lengkap *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Yohanes Pongtiku"
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Email Aktif *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@gmail.com"
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Nomor HP / WA *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="081234567890"
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Kecamatan</label>
                  <select
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                  >
                    {KECAMATAN_LIST.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Alamat Singkat</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      placeholder="Kelurahan / Lembang"
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Password (Min. 8) *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Ulangi Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-200">
                Kode OTP 6 digit akan dikirim ke email Anda. Akun hanya terbuat setelah verifikasi OTP berhasil.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-bold text-base min-h-11"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
                <span>Kirim Kode OTP Pendaftaran</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-4 rounded-xl bg-brand-surface border border-brand/25 space-y-2">
                <span className="text-xs font-bold uppercase text-brand block">
                  Langkah Terakhir: Verifikasi OTP
                </span>
                <p className="text-sm text-gray-800">
                  Masukkan 6 digit kode OTP yang dikirim ke <strong>{email}</strong> (berlaku 10 menit, maks 5 percobaan). Jika gagal atau dibatalkan, akun tidak akan terbuat.
                </p>
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Jika email kode OTP belum terlihat di Kotak Masuk (Inbox), silakan periksa folder <strong>Spam</strong> atau <strong>Junk</strong> pada email Anda.
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Kode OTP (6 Digit)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 text-center font-mono text-2xl font-extrabold tracking-widest min-h-11"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-bold text-base min-h-11"
                >
                  {loading && <Loader2 className="w-5 h-5 animate-spin" />}
                  <span>Verifikasi &amp; Buat Akun</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpId(null);
                    setOtpCode('');
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="px-4 py-3 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 min-h-11"
                >
                  Ubah Data
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-gray-100 text-center text-sm text-gray-600">
            Sudah punya akun warga?{' '}
            <Link href="/masuk" className="text-brand font-bold hover:underline">
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
