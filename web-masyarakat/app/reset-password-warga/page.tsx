'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

function ResetForm() {
  const sp = useSearchParams();
  const token = sp.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) return setError('Password minimal 8 karakter.');
    if (newPassword !== confirmPassword) return setError('Konfirmasi password tidak cocok.');
    setLoading(true);
    try {
      const res = await fetch('/api/citizen/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || 'Gagal reset password.');
      else setSuccessMsg(json.message);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
        Token reset password tidak ditemukan.
      </div>
    );
  }

  return successMsg ? (
    <div className="space-y-4">
      <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
        <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
        <span>{successMsg}</span>
      </div>
      <Link href="/masuk" className="w-full inline-flex items-center justify-center px-5 py-3 rounded-lg bg-brand text-white font-bold text-sm min-h-11">
        Masuk Sekarang
      </Link>
    </div>
  ) : (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      <div>
        <label className="block text-sm font-bold text-gray-800 mb-1">Password Baru (Min. 8 karakter)</label>
        <div className="relative">
          <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
          <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-bold text-gray-800 mb-1">Ulangi Password Baru</label>
        <div className="relative">
          <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
          <input type="password" required minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
        </div>
      </div>
      <button type="submit" disabled={loading} className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-brand hover:bg-brand-light text-white font-bold text-sm min-h-11">
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>Simpan Password Baru</span>
      </button>
    </form>
  );
}

export default function ResetPasswordWargaPage() {
  return (
    <div className="py-12 px-4 bg-gray-50 min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-5">
        <div>
          <Link href="/masuk" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline min-h-11">
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Login</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-gray-900 mt-1">Atur Ulang Password</h1>
        </div>
        <Suspense fallback={<div className="text-sm text-gray-500">Memuat...</div>}>
          <ResetForm />
        </Suspense>
      </div>
    </div>
  );
}
