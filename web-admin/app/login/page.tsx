'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Eye, EyeOff, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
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

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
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
                placeholder="admin@dlh-toraja.local"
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

          <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-600 space-y-1">
            <p className="font-bold text-gray-800">Login Awal (Seed Default Supabase):</p>
            <p>Email: <code className="bg-white px-1.5 py-0.5 rounded border">admin@dlh-toraja.local</code></p>
            <p>Password: <code className="bg-white px-1.5 py-0.5 rounded border">AdminDLH2026!</code></p>
            <p className="text-[11px] text-amber-800 pt-1">
              Setelah masuk pertama kali, segera ganti email dummy di atas dengan email aktif Anda melalui verifikasi OTP di menu Akun.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
