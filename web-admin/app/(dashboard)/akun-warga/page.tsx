'use client';

import { useEffect, useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  Loader2,
  CheckCircle2,
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Users,
  MessageSquareWarning,
  Briefcase,
} from 'lucide-react';
import { Pagination } from '../../../components/Pagination';
import { BulkDeleteBar } from '../../../components/BulkDeleteBar';
import { DeleteConfirmModal, type DeleteTargetItem } from '../../../components/DeleteConfirmModal';
import { RefreshButton } from '../../../components/RefreshButton';

interface CitizenRow {
  id: string;
  email: string;
  nama: string;
  phone: string;
  kecamatan: string;
  alamat: string;
  created_at: string;
  updated_at: string;
  complaints_count?: number;
  submissions_count?: number;
}

interface CitizenDetail {
  citizen: CitizenRow;
  complaints: {
    id: string;
    registration_number: string;
    problem_type: string;
    status: string;
    created_at: string;
  }[];
  submissions: {
    id: string;
    registration_number: string;
    status: string;
    created_at: string;
    service?: { nama: string } | null;
  }[];
}

export default function AkunWargaAdminPage() {
  const [items, setItems] = useState<CitizenRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  // Detail modal
  const [detail, setDetail] = useState<CitizenDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Collective selection & delete confirmation
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTargets, setDeleteTargets] = useState<DeleteTargetItem[]>([]);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const p = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) p.set('q', search.trim());
      const res = await fetch(`/api/admin/citizens?${p.toString()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (res.ok) {
        setItems(json.data || []);
        setTotal(json.total || 0);
        if (!silent) setSelectedIds([]);
      }
    } finally {
      if (silent) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  const openDetail = async (row: CitizenRow) => {
    setDetail({ citizen: row, complaints: [], submissions: [] });
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/citizens/${row.id}`);
      const json = await res.json();
      if (res.ok && json.citizen) {
        setDetail({
          citizen: json.citizen,
          complaints: json.complaints || [],
          submissions: json.submissions || [],
        });
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const allSelected = items.length > 0 && items.every((it) => selectedIds.includes(it.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((it) => it.id));
    }
  };

  const requestDeleteSingle = (row: CitizenRow) => {
    setDeleteTargets([
      {
        id: row.id,
        label: row.nama,
        sublabel: row.email,
      },
    ]);
  };

  const requestDeleteBulk = () => {
    const targets = items
      .filter((it) => selectedIds.includes(it.id))
      .map((it) => ({
        id: it.id,
        label: it.nama,
        sublabel: it.email,
      }));
    if (targets.length === 0) return;
    setDeleteTargets(targets);
  };

  const confirmDelete = async () => {
    if (deleteTargets.length === 0) return;
    setDeleting(true);
    try {
      const ids = deleteTargets.map((t) => t.id);
      const isSingle = ids.length === 1;
      const res = await fetch(
        isSingle ? `/api/admin/citizens/${ids[0]}` : '/api/admin/citizens',
        {
          method: 'DELETE',
          ...(isSingle
            ? {}
            : {
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids }),
              }),
        }
      );
      const json = await res.json();
      if (res.ok) {
        if (detail && ids.includes(detail.citizen.id)) setDetail(null);
        setDeleteTargets([]);
        setSelectedIds([]);
        showToast(
          'success',
          isSingle
            ? `Akun warga "${deleteTargets[0].label}" berhasil dihapus.`
            : `${json.deletedCount || ids.length} akun warga berhasil dihapus.`
        );
        await loadData();
      } else {
        showToast('error', json.error || 'Gagal menghapus akun warga.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (iso: string | null | undefined) => {
    if (!iso) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Makassar',
    }).format(new Date(iso));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Akun Warga Terdaftar</h1>
          <p className="text-sm text-gray-600 mt-1">
            Lihat profil lengkap dan aktivitas warga yang telah terverifikasi OTP (password pengguna tetap dirahasiakan sistem).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-gray-200 text-xs font-bold text-gray-800 shadow-sm min-h-11">
            <Users className="w-4 h-4 text-brand" />
            <span>Total Terdaftar: {total} Akun</span>
          </div>
          <RefreshButton refreshing={refreshing} onClick={() => void loadData(true)} />
        </div>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-lg border text-sm flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Search Toolbar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          loadData();
        }}
        className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5 sm:top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama warga, email, nomor HP, atau kecamatan..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-11 sm:min-h-9"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold min-h-11 sm:min-h-9"
        >
          Cari
        </button>
      </form>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
          <Loader2 className="w-5 h-5 animate-spin text-brand" />
          <span>Memuat akun warga...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
          Belum ada akun warga terdaftar sesuai pencarian.
        </div>
      ) : (
        <>
          <BulkDeleteBar
            deletableCount={items.length}
            selectedCount={selectedIds.length}
            allSelected={allSelected}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds([])}
            onRequestDeleteSelected={requestDeleteBulk}
            entityLabel="akun warga"
            allowedStatusHint="Centang akun yang ingin dihapus secara kolektif."
          />

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {items.map((row) => {
              const isChecked = selectedIds.includes(row.id);
              return (
                <div
                  key={row.id}
                  className={`p-4 bg-white rounded-xl border shadow-sm space-y-3 ${
                    isChecked ? 'border-red-400 ring-1 ring-red-200' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelect(row.id)}
                        aria-label={`Pilih akun ${row.nama}`}
                        className="w-4 h-4 mt-1 rounded text-red-600"
                      />
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-gray-900 truncate">{row.nama}</h2>
                        <p className="text-xs text-gray-600 truncate">{row.email}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{row.phone}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-semibold">
                      {row.kecamatan ? `Kec. ${row.kecamatan}` : 'Kecamatan -'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-semibold">
                      {row.complaints_count || 0} Pengaduan
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold">
                      {row.submissions_count || 0} Layanan
                    </span>
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(row)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand text-white text-xs font-bold min-h-11"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Detail Akun</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteSingle(row)}
                      className="p-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 min-h-11 min-w-11 flex items-center justify-center"
                      aria-label={`Hapus akun ${row.nama}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-sm divide-y divide-gray-200">
              <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-700">
                <tr>
                  <th className="pl-4 pr-2 py-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      disabled={items.length === 0}
                      onChange={toggleSelectAll}
                      title="Pilih semua akun di halaman ini"
                      aria-label="Pilih semua akun warga"
                      className="w-4 h-4 rounded text-red-600"
                    />
                  </th>
                  <th className="px-4 py-3.5">Nama &amp; Email</th>
                  <th className="px-4 py-3.5">Kontak &amp; Wilayah</th>
                  <th className="px-4 py-3.5">Aktivitas</th>
                  <th className="px-4 py-3.5">Terdaftar</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((row) => {
                  const isChecked = selectedIds.includes(row.id);
                  return (
                    <tr key={row.id} className={isChecked ? 'bg-red-50/50' : 'hover:bg-gray-50'}>
                      <td className="pl-4 pr-2 py-3.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(row.id)}
                          aria-label={`Pilih akun ${row.nama}`}
                          className="w-4 h-4 rounded text-red-600"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-bold text-gray-900 block">{row.nama}</span>
                        <span className="text-xs text-gray-600">{row.email}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-semibold text-gray-800 block">{row.phone}</span>
                        <span className="text-xs text-gray-500">
                          {row.kecamatan ? `Kec. ${row.kecamatan}` : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1.5 text-xs">
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-semibold">
                            {row.complaints_count || 0} Pengaduan
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold">
                            {row.submissions_count || 0} Layanan
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                        {formatDate(row.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDetail(row)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold min-h-9"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteSingle(row)}
                            className="p-2 rounded-lg border border-gray-200 text-red-700 hover:bg-red-50"
                            title="Hapus akun warga"
                            aria-label={`Hapus akun ${row.nama}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            limit={limit}
            total={total}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        </>
      )}

      {/* Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between z-10">
              <div>
                <span className="text-xs font-bold uppercase text-brand">Detail Akun Warga</span>
                <h2 className="text-lg font-extrabold text-gray-900">{detail.citizen.nama}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="p-2 rounded-lg hover:bg-gray-100"
                aria-label="Tutup detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Info Akun (Tanpa Password) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 text-sm">
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gray-500 block">Email Terverifikasi</span>
                    <span className="font-semibold text-gray-900 break-all">{detail.citizen.email}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-gray-500 block">Nomor HP / WhatsApp</span>
                    <span className="font-semibold text-gray-900">{detail.citizen.phone}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-gray-500 block">Kecamatan &amp; Alamat</span>
                    <span className="font-semibold text-gray-900 block">
                      {detail.citizen.kecamatan || '-'}
                    </span>
                    <span className="text-xs text-gray-600">{detail.citizen.alamat || '-'}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-gray-500 block">Waktu Pendaftaran</span>
                    <span className="text-xs font-semibold text-gray-900 block">
                      Daftar: {formatDate(detail.citizen.created_at)}
                    </span>
                    <span className="text-xs text-gray-500 block">
                      Update: {formatDate(detail.citizen.updated_at)}
                    </span>
                  </div>
                </div>
              </div>

              {loadingDetail ? (
                <div className="py-8 flex items-center justify-center gap-2 text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin text-brand" />
                  <span>Memuat riwayat aktivitas akun...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Riwayat Pengaduan */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase text-gray-700 flex items-center gap-1.5">
                      <MessageSquareWarning className="w-4 h-4 text-blue-600" />
                      <span>Riwayat Pengaduan ({detail.complaints.length})</span>
                    </h3>
                    {detail.complaints.length === 0 ? (
                      <p className="text-xs text-gray-500 p-3 rounded-lg bg-gray-50 border border-gray-200">
                        Belum pernah mengirim pengaduan melalui akun ini.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {detail.complaints.map((c) => (
                          <div
                            key={c.id}
                            className="p-2.5 rounded-lg bg-white border border-gray-200 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-brand block">
                                {c.registration_number}
                              </span>
                              <span className="text-gray-700 truncate block">{c.problem_type}</span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-bold flex-shrink-0">
                              {c.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Riwayat Pengajuan Layanan */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase text-gray-700 flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-emerald-600" />
                      <span>Riwayat Pengajuan Layanan ({detail.submissions.length})</span>
                    </h3>
                    {detail.submissions.length === 0 ? (
                      <p className="text-xs text-gray-500 p-3 rounded-lg bg-gray-50 border border-gray-200">
                        Belum pernah mengajukan layanan online.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {detail.submissions.map((s) => (
                          <div
                            key={s.id}
                            className="p-2.5 rounded-lg bg-white border border-gray-200 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-brand block">
                                {s.registration_number}
                              </span>
                              <span className="text-gray-700 truncate block">
                                {s.service?.nama || '-'}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-800 font-bold flex-shrink-0">
                              {s.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => requestDeleteSingle(detail.citizen)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold min-h-11"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus Akun Warga Ini</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 min-h-11"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        open={deleteTargets.length > 0}
        title={
          deleteTargets.length > 1
            ? `Konfirmasi Hapus ${deleteTargets.length} Akun Warga`
            : 'Konfirmasi Hapus Akun Warga'
        }
        description={
          deleteTargets.length > 1
            ? `Anda akan menghapus permanen ${deleteTargets.length} akun warga berikut beserta SELURUH pengaduan dari akun tersebut, pengajuan layanan online, riwayat chat, dan semua berkas/foto yang diunggah:`
            : 'Anda akan menghapus permanen akun warga berikut beserta SELURUH pengaduan dari akun ini, pengajuan layanan online, riwayat chat, dan semua berkas/foto yang diunggah:'
        }
        items={deleteTargets}
        deleting={deleting}
        onCancel={() => setDeleteTargets([])}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
