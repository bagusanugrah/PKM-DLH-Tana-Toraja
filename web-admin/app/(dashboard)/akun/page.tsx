'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mail,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  User,
  Lock,
} from 'lucide-react';

interface AdminInfo {
  id: string;
  email: string;
  nama: string;
  jabatan: string;
  isDefaultEmail: boolean;
}

export default function AkunAdminPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  // Profile form
  const [nama, setNama] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Email change + OTP states
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [otpId, setOtpId] = useState<string | null>(null);
  const [otpTargetEmail, setOtpTargetEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // SMTP Test
  const [testEmail, setTestEmail] = useState('');
  const [testingSmtp, setTestingSmtp] = useState(false);

  // Feedback alerts
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAccount = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/account');
      const json = await res.json();
      if (res.ok && json.admin) {
        setAdmin(json.admin);
        setNama(json.admin.nama);
        setJabatan(json.admin.jabatan);
        setSmtpConfigured(Boolean(json.smtpConfigured));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccount();
  }, []);

  const showFeedback = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setErrorMsg(null);
      setSuccessMsg(msg);
    } else {
      setSuccessMsg(null);
      setErrorMsg(msg);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/admin/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'profile', nama, jabatan }),
      });
      const json = await res.json();
      if (!res.ok) return showFeedback('error', json.error);
      showFeedback('success', json.message);
      await loadAccount();
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestingOtp(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/account/request-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newEmail, currentPassword: emailPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        showFeedback('error', json.error);
        return;
      }
      setOtpId(json.otpId);
      setOtpTargetEmail(json.targetEmail);
      setOtpCode('');
      showFeedback('success', json.message);
    } finally {
      setRequestingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpId) return;
    setVerifyingOtp(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/account/verify-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otpId, otpCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        showFeedback('error', json.error);
        return;
      }
      setOtpId(null);
      setOtpCode('');
      setNewEmail('');
      setEmailPassword('');
      showFeedback('success', json.message);
      await loadAccount();
      router.refresh();
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (admin?.isDefaultEmail) {
      return showFeedback(
        'error',
        'Ganti dan verifikasi email dummy default Anda dengan OTP terlebih dahulu sebelum mengubah password.'
      );
    }
    if (newPassword !== confirmPassword) {
      return showFeedback('error', 'Konfirmasi password baru tidak cocok.');
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/admin/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'password',
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) return showFeedback('error', json.error);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showFeedback('success', json.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleTestSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestingSmtp(true);
    try {
      const res = await fetch('/api/admin/account/test-smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testEmail: testEmail.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) return showFeedback('error', json.error);
      showFeedback('success', json.message);
    } finally {
      setTestingSmtp(false);
    }
  };

  if (loading || !admin) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
        <Loader2 className="w-5 h-5 animate-spin text-brand" />
        <span>Memuat pengaturan akun...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Pengaturan Akun Admin, Email OTP &amp; Gmail SMTP
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Email admin yang aktif di sini dipakai untuk <strong>Login Dashboard</strong>, <strong>Lupa Password</strong>, dan menerima <strong>Notifikasi Pengaduan Masuk</strong>.
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-300 text-sm text-red-900 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-sm text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Email Status Card */}
      <div className={`p-5 rounded-xl border ${admin.isDefaultEmail ? 'bg-amber-50 border-amber-300' : 'bg-emerald-50 border-emerald-200'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {admin.isDefaultEmail ? (
              <ShieldAlert className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-emerald-700 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gray-600 block">
                Email Admin Aktif Saat Ini
              </span>
              <p className="text-lg font-extrabold text-gray-900">{admin.email}</p>
              <p className="text-xs text-gray-700 mt-0.5">
                {admin.isDefaultEmail
                  ? 'Masih menggunakan email dummy default. Ganti dengan email Gmail/dinas asli melalui verifikasi OTP di bawah.'
                  : 'Email sudah terverifikasi OTP dan siap menerima notifikasi pengaduan serta tautan reset password.'}
              </p>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-full text-xs font-bold w-fit ${admin.isDefaultEmail ? 'bg-amber-200 text-amber-950' : 'bg-emerald-200 text-emerald-950'}`}>
            {admin.isDefaultEmail ? 'Dummy Default' : 'Terverifikasi'}
          </span>
        </div>
      </div>

      {/* Section: Ganti Email Admin + Wajib OTP */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
          <Mail className="w-5 h-5 text-brand" />
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Ganti Email Admin (Wajib Verifikasi OTP)
            </h2>
            <p className="text-xs text-gray-600">
              Email hanya akan berubah setelah kode OTP 6 digit yang dikirim ke email baru berhasil diverifikasi.
            </p>
          </div>
        </div>

        {!otpId ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Alamat Email Baru
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nama.petugas@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Konfirmasi Password Saat Ini
                </label>
                <input
                  type="password"
                  required
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Masukkan password admin saat ini"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={requestingOtp}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11"
            >
              {requestingOtp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Kirim Kode OTP ke Email Baru</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="p-5 rounded-xl bg-brand-surface border border-brand/30 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase text-brand block">Langkah 2 dari 2: Verifikasi OTP</span>
              <p className="text-sm text-gray-800 mt-1">
                Masukkan 6 digit kode OTP yang telah dikirim ke <strong>{otpTargetEmail}</strong> (berlaku 10 menit, maksimal 5x percobaan).
              </p>
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                Jika email kode OTP tidak masuk ke Kotak Masuk (Inbox), silakan periksa folder <strong>Spam</strong> atau <strong>Junk</strong>.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6 digit kode OTP"
                className="sm:w-56 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-center font-mono text-lg font-bold tracking-widest min-h-11"
              />
              <button
                type="submit"
                disabled={verifyingOtp || otpCode.length !== 6}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11"
              >
                {verifyingOtp && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Verifikasi &amp; Simpan Email</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpId(null);
                  setOtpCode('');
                }}
                className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 min-h-11"
              >
                Batalkan
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Two columns: Profile & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile */}
        <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <User className="w-5 h-5 text-brand" />
            <h2 className="text-base font-bold text-gray-900">Identitas Pengelola</h2>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Nama Admin</label>
            <input type="text" required value={nama} onChange={(e) => setNama(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Jabatan / Peran</label>
            <input type="text" value={jabatan} onChange={(e) => setJabatan(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-bold min-h-11"
          >
            {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Simpan Identitas</span>
          </button>
        </form>

        {/* Password */}
        <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-brand" />
              <h2 className="text-base font-bold text-gray-900">Ganti Password Login</h2>
            </div>
            {admin.isDefaultEmail && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                <Lock className="w-3 h-3" />
                Terkunci
              </span>
            )}
          </div>

          {admin.isDefaultEmail && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
              <span>
                Ganti password dinonaktifkan selama email masih menggunakan email dummy default (<strong>{admin.email}</strong>). Verifikasi email aktif Anda via OTP di atas terlebih dahulu agar akun bisa dipulihkan lewat fitur <strong>Lupa Password</strong>.
              </span>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Password Saat Ini</label>
            <input
              type="password"
              required
              disabled={admin.isDefaultEmail}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 disabled:bg-gray-100 disabled:text-gray-400 text-sm min-h-11"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Password Baru (Min. 8 karakter)</label>
            <input
              type="password"
              required
              minLength={8}
              disabled={admin.isDefaultEmail}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 disabled:bg-gray-100 disabled:text-gray-400 text-sm min-h-11"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Ulangi Password Baru</label>
            <input
              type="password"
              required
              minLength={8}
              disabled={admin.isDefaultEmail}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 disabled:bg-gray-100 disabled:text-gray-400 text-sm min-h-11"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword || admin.isDefaultEmail}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold min-h-11"
          >
            {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Perbarui Password</span>
          </button>
        </form>
      </div>

      {/* Gmail SMTP Test Card */}
      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">Status &amp; Uji Pengiriman Gmail SMTP (.env)</h2>
            <p className="text-xs text-gray-600">
              Pengaturan SMTP diambil dari variabel <code className="bg-gray-100 px-1 rounded">SMTP_HOST</code>, <code className="bg-gray-100 px-1 rounded">SMTP_USER</code>, dan <code className="bg-gray-100 px-1 rounded">SMTP_PASS</code> di server.
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold w-fit ${smtpConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
            {smtpConfigured ? 'SMTP Terkonfigurasi' : 'SMTP Belum Diisi'}
          </span>
        </div>

        <form onSubmit={handleTestSmtp} className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder={admin.isDefaultEmail ? 'Masukkan email tujuan uji (mis. email@gmail.com)' : `Default: ${admin.email}`}
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
          />
          <button
            type="submit"
            disabled={testingSmtp || !smtpConfigured}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 disabled:opacity-50 text-gray-800 text-sm font-bold min-h-11"
          >
            {testingSmtp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-brand" />}
            <span>Kirim Email Uji</span>
          </button>
        </form>
      </section>
    </div>
  );
}
