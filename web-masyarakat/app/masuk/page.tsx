'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LogIn, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';

function MasukForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';
  const sessionEndedReason = searchParams.get('reason') === 'akun-dihapus';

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
      const res = await fetch('/api/citizen/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal masuk.');
        return;
      }
      router.push(nextPath.startsWith('/') ? nextPath : '/dashboard');
      router.refresh();
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
      {sessionEndedReason && !error && (
        <div role="alert" className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>Sesi Anda telah berakhir secara otomatis karena akun sudah tidak terdaftar atau telah dihapus oleh administrator.</span>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="citizen-email" className="block text-sm font-bold text-gray-800 mb-1.5">
          Email Terdaftar
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
          <input
            id="citizen-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@gmail.com"
            className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-base min-h-11"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="citizen-pass" className="block text-sm font-bold text-gray-800">
            Password
          </label>
          <Link href="/lupa-password-warga" className="text-xs font-semibold text-brand hover:underline">
            Lupa password?
          </Link>
        </div>
        <div className="relative">
          <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
          <input
            id="citizen-pass"
            type={showPass ? 'text' : 'password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
            className="w-full pl-10 pr-12 py-2.5 rounded-lg border border-gray-300 text-base min-h-11"
          />
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="absolute right-2 top-1.5 p-2 text-gray-500 hover:text-gray-800"
            aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
          >
            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-bold text-base min-h-11"
      >
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
        <span>Masuk ke Dashboard Warga</span>
      </button>

      <div className="pt-4 border-t border-gray-100 text-center text-sm text-gray-600 space-y-2">
        <p>
          Belum punya akun warga?{' '}
          <Link href="/daftar" className="text-brand font-bold hover:underline">
            Daftar Akun Baru (OTP)
          </Link>
        </p>
        <p className="text-xs text-gray-500">
          Ingin melapor tanpa akun?{' '}
          <Link href="/pengaduan" className="text-gray-700 font-semibold underline">
            Kirim pengaduan cepat di sini
          </Link>
        </p>
      </div>
    </form>
  );
}

export default function MasukWargaPage() {
  return (
    <div className="py-10 px-4 bg-gray-50 min-h-[75vh] flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 bg-brand-surface border-b border-brand/15 text-center">
          <h1 className="text-2xl font-extrabold text-gray-900">
            Masuk Akun Warga
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Akses dashboard pengaduan, chat langsung dengan admin DLH, dan pengajuan layanan online.
          </p>
        </div>

        <Suspense fallback={<div className="p-6 text-sm text-gray-500">Memuat...</div>}>
          <MasukForm />
        </Suspense>
      </div>
    </div>
  );
}
