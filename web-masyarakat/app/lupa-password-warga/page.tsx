'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export default function LupaPasswordWargaPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notRegistered, setNotRegistered] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotRegistered(false);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch('/api/citizen/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal memproses permintaan.');
        setNotRegistered(Boolean(json.notRegistered || res.status === 404));
      } else {
        setSuccessMsg(json.message);
      }
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 px-4 bg-gray-50 min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-5">
        <div>
          <Link href="/masuk" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline min-h-11">
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Login Warga</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-gray-900 mt-1">Lupa Password Warga</h1>
          <p className="text-sm text-gray-600 mt-1">
            Masukkan email akun warga Anda untuk menerima tautan pengaturan ulang password.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <span className="block">{error}</span>
              {notRegistered && (
                <Link
                  href="/daftar"
                  className="inline-block text-xs font-bold text-brand hover:underline"
                >
                  Belum punya akun? Daftar Akun Baru (OTP) &rarr;
                </Link>
              )}
            </div>
          </div>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Email Akun Warga</label>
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
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-bold text-sm min-h-11"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Kirim Tautan Reset Password</span>
          </button>
        </form>
      </div>
    </div>
  );
}
