'use client';

import { useState } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Loader2,
  FileSearch,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { getValidCoordinates } from '../lib/toraja-bounds';

interface TrackedComplaint {
  registrationNumber: string;
  status: 'Baru' | 'Diproses' | 'Selesai' | 'Ditolak';
  problemType: string;
  kecamatan: string;
  locationDetail: string;
  locationLat: number | null;
  locationLng: number | null;
  assignedOfficer: string;
  resolutionNote: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ComplaintTrackerProps {
  initialReg?: string;
}

export function ComplaintTracker({ initialReg = '' }: ComplaintTrackerProps) {
  const [regInput, setRegInput] = useState(initialReg);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedComplaint | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = regInput.trim().toUpperCase();
    if (!trimmed) {
      setError('Masukkan nomor registrasi laporan Anda.');
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/complaints/track?reg=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Nomor registrasi tidak ditemukan.');
      } else {
        setResult(data);
      }
    } catch {
      setError('Gagal menghubungi server. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: TrackedComplaint['status']) => {
    switch (status) {
      case 'Baru':
        return {
          cls: 'bg-amber-100 text-amber-900 border-amber-300',
          icon: AlertCircle,
          label: 'Menunggu Verifikasi (Baru)',
        };
      case 'Diproses':
        return {
          cls: 'bg-blue-100 text-blue-900 border-blue-300',
          icon: Clock,
          label: 'Sedang Ditindaklanjuti Petugas',
        };
      case 'Selesai':
        return {
          cls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
          icon: CheckCircle2,
          label: 'Selesai Ditangani',
        };
      case 'Ditolak':
        return {
          cls: 'bg-red-100 text-red-900 border-red-300',
          icon: XCircle,
          label: 'Tidak Dapat Diproses',
        };
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '-';
    try {
      return (
        new Intl.DateTimeFormat('id-ID', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'Asia/Makassar',
        }).format(new Date(iso)) + ' WITA'
      );
    } catch {
      return iso;
    }
  };

  return (
    <div id="lacak-status" className="p-6 sm:p-8 bg-white rounded-xl border border-gray-200 shadow-sm space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-brand/10 text-brand flex items-center justify-center flex-shrink-0">
          <FileSearch className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Lacak Status Pengaduan Anda
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Masukkan nomor registrasi yang Anda peroleh saat mengirim laporan (contoh: <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-xs">DLH-20261128-1234</code>). Data pribadi pelapor tidak ditampilkan demi privasi.
          </p>
        </div>
      </div>

      <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label htmlFor="track-reg-input" className="sr-only">
            Nomor Registrasi Laporan
          </label>
          <input
            id="track-reg-input"
            type="text"
            value={regInput}
            onChange={(e) => setRegInput(e.target.value)}
            placeholder="Contoh: DLH-20261128-1234"
            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 text-base focus:border-brand focus:ring-2 focus:ring-brand min-h-11 uppercase"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white font-semibold text-sm sm:text-base min-h-11 shadow-sm transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Mencari...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Cek Status</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <div role="alert" className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="p-5 rounded-xl bg-gray-50 border border-gray-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-200">
            <div>
              <span className="text-xs font-semibold text-gray-500 uppercase">Nomor Registrasi</span>
              <p className="text-lg font-extrabold text-gray-900 font-mono">
                {result.registrationNumber}
              </p>
            </div>
            {(() => {
              const badge = getStatusBadge(result.status);
              const Icon = badge.icon;
              return (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold border w-fit ${badge.cls}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{badge.label}</span>
                </span>
              );
            })()}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-xs font-semibold text-gray-500 block">Jenis Masalah</span>
              <span className="font-medium text-gray-900">{result.problemType}</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 block">Tanggal Masuk</span>
              <span className="font-medium text-gray-900">{formatDate(result.createdAt)}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-xs font-semibold text-gray-500 block">Lokasi Kejadian</span>
              <span className="font-medium text-gray-900">
                {result.kecamatan ? `Kec. ${result.kecamatan} — ` : ''}
                {result.locationDetail}
              </span>
              {(() => {
                const coords = getValidCoordinates(result.locationLat, result.locationLng);
                if (!coords) return null;
                return (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs bg-white px-2.5 py-1 rounded border border-gray-200 text-gray-700">
                      <MapPin className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                      {coords.lat}, {coords.lng}
                    </span>
                    <a
                      href={coords.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand/10 hover:bg-brand/20 text-brand text-xs font-bold transition-colors"
                    >
                      <span>Buka Titik di Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                );
              })()}
            </div>
            {result.assignedOfficer && (
              <div>
                <span className="text-xs font-semibold text-gray-500 block">Petugas Penanggung Jawab</span>
                <span className="font-medium text-gray-900">{result.assignedOfficer}</span>
              </div>
            )}
            {result.resolvedAt && (
              <div>
                <span className="text-xs font-semibold text-gray-500 block">Tanggal Selesai</span>
                <span className="font-medium text-gray-900">{formatDate(result.resolvedAt)}</span>
              </div>
            )}
          </div>

          {result.resolutionNote && (
            <div className="p-3.5 rounded-lg bg-white border border-emerald-200 text-sm">
              <span className="text-xs font-bold text-emerald-800 uppercase block mb-1">
                Catatan Tindak Lanjut DLH:
              </span>
              <p className="text-gray-800 leading-relaxed whitespace-pre-line">
                {result.resolutionNote}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
