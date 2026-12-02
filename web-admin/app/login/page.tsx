'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, Eye, EyeOff, Loader2, AlertCircle, ShieldCheck, CheckCircle2 } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal masuk ke dashboard.');
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setError('Gagal menghubungi server. Periksa koneksi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
      {reason === 'reset' && !error && (
        <div role="status" className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
          <span>Sistem berhasil direset ke data default dan seluruh akun telah dikeluarkan. Silakan masuk kembali.</span>
        </div>
      )}

      {reason === 'restore' && !error && (
        <div role="status" className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
          <span>Data berhasil dipulihkan dari file backup dan seluruh akun telah dikeluarkan. Silakan masuk kembali.</span>
        </div>
      )}

      {reason === 'session-ended' && !error && (
        <div role="alert" className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>Sesi login Anda berakhir karena sistem baru saja direset atau akun berubah. Silakan masuk kembali.</span>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

          <div>
            <label htmlFor="email" className="block text-sm font-bold text-gray-800 mb-1.5">
              Email Admin
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" aria-hidden="true" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan email admin"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 text-base text-gray-900 min-h-11 focus:ring-2 focus:ring-brand"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-sm font-bold text-gray-800">
                Password
              </label>
              <Link
                href="/lupa-password"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Lupa password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" aria-hidden="true" />
              <input
                id="password"
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password admin"
                className="w-full pl-10 pr-12 py-2.5 rounded-lg border border-gray-300 text-base text-gray-900 min-h-11 focus:ring-2 focus:ring-brand"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2 top-1.5 p-2 text-gray-500 hover:text-gray-800 rounded"
                aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-bold text-base min-h-11 shadow-sm transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Memverifikasi...</span>
              </>
            ) : (
              <span>Masuk ke Dashboard</span>
            )}
          </button>
        </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-darker via-brand-dark to-brand p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
        <div className="bg-brand-surface border-b border-brand/15 px-6 py-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-brand text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
            Portal Admin DLH Tana Toraja
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Masuk untuk mengelola pengaduan warga, jadwal angkut, peta TPS, dan layanan publik.
          </p>
        </div>

        <Suspense fallback={<div className="p-6 text-sm text-gray-500">Memuat halaman login...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
