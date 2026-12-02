'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MessageSquareWarning,
  Clock,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  MapPin,
  Megaphone,
  Briefcase,
  FileCheck2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { RefreshButton } from '../../components/RefreshButton';

interface DashboardData {
  stats: {
    complaints: {
      total: number;
      baru: number;
      diproses: number;
      selesai: number;
      ditolak: number;
    };
    submissions: {
      total: number;
      menunggu: number;
      diproses: number;
      disetujui: number;
      ditolak: number;
    };
    schedulesActive: number;
    locationsActive: number;
    announcementsActive: number;
    servicesActive: number;
  };
  byCategory: { name: string; count: number }[];
  recentComplaints: {
    id: string;
    registration_number: string;
    reporter_name: string;
    problem_type: string;
    kecamatan: string;
    status: string;
    source: 'web' | 'dashboard';
    created_at: string;
  }[];
}

export default function DashboardHomePage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const res = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat dashboard');
      setData(json);
      setError(null);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : 'Gagal memuat dashboard');
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadDashboard(false);
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-gray-600">
        <Loader2 className="w-6 h-6 animate-spin text-brand" />
        <span>Memuat ringkasan sistem...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-800">
        {error || 'Gagal memuat data.'}
      </div>
    );
  }

  const { complaints, submissions } = data.stats;
  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            Ringkasan Operasional DLH
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Pantau pengaduan warga, pengajuan layanan online, jadwal angkut, peta TPS, pengumuman, dan layanan publik secara terpusat.
          </p>
        </div>
        <RefreshButton refreshing={refreshing} onClick={() => void loadDashboard(true)} />
      </div>

      {/* KPI Cards Pengaduan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-gray-500">Total Pengaduan</span>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{complaints.total}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center">
            <MessageSquareWarning className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-amber-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-amber-700">Laporan Baru</span>
            <p className="text-3xl font-extrabold text-amber-900 mt-1">{complaints.baru}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-blue-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-blue-700">Sedang Diproses</span>
            <p className="text-3xl font-extrabold text-blue-900 mt-1">{complaints.diproses}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-emerald-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-emerald-700">Selesai Ditangani</span>
            <p className="text-3xl font-extrabold text-emerald-900 mt-1">{complaints.selesai}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Pengajuan Layanan Online Summary */}
      <Link
        href="/pengajuan-layanan"
        className="block p-5 bg-white rounded-xl border border-brand/25 hover:border-brand shadow-sm transition-colors"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-brand/10 text-brand flex items-center justify-center flex-shrink-0">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">
                Pengajuan Layanan Online Masyarakat
              </h2>
              <p className="text-xs text-gray-600">
                Total {submissions.total} pengajuan &bull; {submissions.menunggu} Menunggu &bull;{' '}
                {submissions.diproses} Diproses/Revisi &bull; {submissions.disetujui} Disetujui
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-bold text-brand">
            <span>Tinjau Pengajuan</span>
            <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </Link>

      {/* Quick Module Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/jadwal" className="p-4 bg-white rounded-xl border border-gray-200 hover:border-brand transition-colors flex items-center gap-3">
          <CalendarClock className="w-5 h-5 text-brand flex-shrink-0" />
          <div>
            <p className="text-lg font-extrabold text-gray-900">{data.stats.schedulesActive}</p>
            <p className="text-xs text-gray-600">Jadwal Angkut Aktif</p>
          </div>
        </Link>
        <Link href="/lokasi" className="p-4 bg-white rounded-xl border border-gray-200 hover:border-brand transition-colors flex items-center gap-3">
          <MapPin className="w-5 h-5 text-brand flex-shrink-0" />
          <div>
            <p className="text-lg font-extrabold text-gray-900">{data.stats.locationsActive}</p>
            <p className="text-xs text-gray-600">Titik TPS &amp; Bank Sampah</p>
          </div>
        </Link>
        <Link href="/pengumuman" className="p-4 bg-white rounded-xl border border-gray-200 hover:border-brand transition-colors flex items-center gap-3">
          <Megaphone className="w-5 h-5 text-brand flex-shrink-0" />
          <div>
            <p className="text-lg font-extrabold text-gray-900">{data.stats.announcementsActive}</p>
            <p className="text-xs text-gray-600">Pengumuman Aktif</p>
          </div>
        </Link>
        <Link href="/layanan" className="p-4 bg-white rounded-xl border border-gray-200 hover:border-brand transition-colors flex items-center gap-3">
          <Briefcase className="w-5 h-5 text-brand flex-shrink-0" />
          <div>
            <p className="text-lg font-extrabold text-gray-900">{data.stats.servicesActive}</p>
            <p className="text-xs text-gray-600">Layanan Publik Aktif</p>
          </div>
        </Link>
      </div>

      {/* Two columns: Recent Complaints & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-gray-900">Pengaduan Terbaru</h2>
            <Link
              href="/pengaduan"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-brand hover:underline"
            >
              <span>Kelola Semua</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {data.recentComplaints.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              Belum ada pengaduan warga yang masuk.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recentComplaints.map((item) => (
                <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-brand">
                        {item.registration_number}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-semibold">
                        {item.status}
                      </span>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${item.source === 'dashboard' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                        {item.source === 'dashboard' ? 'Akun Warga' : 'Via Web'}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-gray-900 truncate mt-0.5">
                      {item.problem_type}
                    </p>
                    <p className="text-xs text-gray-600">
                      Pelapor: {item.reporter_name} {item.kecamatan ? `• Kec. ${item.kecamatan}` : ''}
                    </p>
                  </div>
                  <Link
                    href="/pengaduan"
                    className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-800 min-h-11 sm:min-h-9 w-fit"
                  >
                    Tindak Lanjuti
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Sebaran Jenis Masalah</h2>
          {data.byCategory.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">Belum ada data kategori.</p>
          ) : (
            <div className="space-y-3">
              {data.byCategory.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-gray-800 truncate">{cat.name}</span>
                    <span className="font-bold text-gray-900 flex-shrink-0">{cat.count}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand rounded-full"
                      style={{ width: `${Math.round((cat.count / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
