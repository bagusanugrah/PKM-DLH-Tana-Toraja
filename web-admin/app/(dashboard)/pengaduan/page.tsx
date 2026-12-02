'use client';

import { useEffect, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Globe,
  UserCheck,
} from 'lucide-react';
import { Pagination } from '../../../components/Pagination';
import { AdminChatPanel } from '../../../components/AdminChatPanel';
import { DeleteConfirmModal, type DeleteTargetItem } from '../../../components/DeleteConfirmModal';
import { BulkDeleteBar } from '../../../components/BulkDeleteBar';
import { RefreshButton } from '../../../components/RefreshButton';

interface ComplaintRow {
  id: string;
  registration_number: string;
  citizen_id: string | null;
  source: 'web' | 'dashboard';
  reporter_name: string;
  reporter_phone: string;
  problem_type: string;
  kecamatan: string;
  location_detail: string;
  location_lat: number | null;
  location_lng: number | null;
  description: string;
  photo_url: string | null;
  status: 'Baru' | 'Diproses' | 'Selesai' | 'Ditolak';
  assigned_officer: string;
  resolution_note: string;
  resolved_at: string | null;
  email_notified: boolean;
  created_at: string;
  citizen?: {
    id: string;
    nama: string;
    email: string;
    phone: string;
  } | null;
}

export default function PengaduanAdminPage() {
  const [items, setItems] = useState<ComplaintRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [sourceFilter, setSourceFilter] = useState('Semua');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<ComplaintRow | null>(null);
  const [editStatus, setEditStatus] = useState<ComplaintRow['status']>('Baru');
  const [editOfficer, setEditOfficer] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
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
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (statusFilter !== 'Semua') params.set('status', statusFilter);
      if (sourceFilter !== 'Semua') params.set('source', sourceFilter);
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/admin/complaints?${params.toString()}`, {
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
  }, [page, limit, statusFilter, sourceFilter]);

  const openModal = (item: ComplaintRow) => {
    setSelected(item);
    setEditStatus(item.status);
    setEditOfficer(item.assigned_officer || '');
    setEditNote(item.resolution_note || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/complaints/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          assigned_officer: editOfficer,
          resolution_note: editNote,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) => prev.map((it) => (it.id === selected.id ? json.data : it)));
        setSelected(json.data);
        showToast('success', `Tindak lanjut laporan ${selected.registration_number} berhasil disimpan.`);
      } else {
        showToast('error', json.error || 'Gagal menyimpan perubahan.');
      }
    } finally {
      setSaving(false);
    }
  };

  const canDelete = (status: ComplaintRow['status']) =>
    status === 'Selesai' || status === 'Ditolak';

  const deletableItems = items.filter((it) => canDelete(it.status));
  const allDeletableSelected =
    deletableItems.length > 0 && deletableItems.every((it) => selectedIds.includes(it.id));

  const toggleSelect = (item: ComplaintRow) => {
    if (!canDelete(item.status)) return;
    setSelectedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  };

  const toggleSelectAll = () => {
    if (allDeletableSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deletableItems.map((it) => it.id));
    }
  };

  const handleDelete = (item: ComplaintRow) => {
    if (!canDelete(item.status)) {
      showToast('error', 'Hanya pengaduan berstatus Selesai atau Ditolak yang boleh dihapus.');
      return;
    }
    setDeleteTargets([
      {
        id: item.id,
        label: item.registration_number,
        sublabel: `${item.status} — ${item.reporter_name}`,
      },
    ]);
  };

  const handleRequestBulkDelete = () => {
    const targets = items
      .filter((it) => selectedIds.includes(it.id) && canDelete(it.status))
      .map((it) => ({
        id: it.id,
        label: it.registration_number,
        sublabel: `${it.status} — ${it.reporter_name}`,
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
      const res = await fetch(isSingle ? `/api/admin/complaints/${ids[0]}` : '/api/admin/complaints', {
        method: 'DELETE',
        ...(isSingle
          ? {}
          : {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids }),
            }),
      });
      const json = await res.json();
      if (res.ok) {
        if (selected && ids.includes(selected.id)) setSelected(null);
        setDeleteTargets([]);
        setSelectedIds([]);
        showToast(
          'success',
          isSingle
            ? `Laporan ${deleteTargets[0].label} berhasil dihapus.`
            : `${json.deletedCount || ids.length} laporan pengaduan berhasil dihapus.`
        );
        await loadData();
      } else {
        showToast('error', json.error || 'Gagal menghapus laporan.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      'No Registrasi',
      'Sumber',
      'Tanggal Masuk',
      'Nama Pelapor',
      'Email Pelapor',
      'Nomor HP',
      'Jenis Masalah',
      'Kecamatan',
      'Lokasi',
      'Latitude',
      'Longitude',
      'Uraian',
      'Status',
      'Petugas',
      'Tanggal Selesai',
      'Catatan',
    ];
    const escapeCsv = (val: string | null | undefined) =>
      `"${String(val || '').replace(/"/g, '""')}"`;

    const rows = items.map((r) =>
      [
        r.registration_number,
        r.source === 'dashboard' ? 'Akun Warga (Dashboard)' : 'Via Web (Tanpa Akun)',
        r.created_at,
        r.reporter_name,
        r.citizen?.email || '',
        r.reporter_phone,
        r.problem_type,
        r.kecamatan,
        r.location_detail,
        r.location_lat !== null && r.location_lat !== undefined ? String(r.location_lat) : '',
        r.location_lng !== null && r.location_lng !== undefined ? String(r.location_lng) : '',
        r.description,
        r.status,
        r.assigned_officer,
        r.resolved_at,
        r.resolution_note,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-pengaduan-dlh-hal-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const badgeCls = (status: ComplaintRow['status']) => {
    switch (status) {
      case 'Baru':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Diproses':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'Selesai':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Ditolak':
        return 'bg-red-100 text-red-900 border-red-300';
    }
  };

  const sourceBadge = (source: ComplaintRow['source']) =>
    source === 'dashboard' ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
        <UserCheck className="w-3 h-3" />
        <span>Akun Warga (Dashboard)</span>
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200 text-[11px] font-semibold">
        <Globe className="w-3 h-3" />
        <span>Via Web (Tanpa Akun)</span>
      </span>
    );

  const formatDate = (iso: string | null) => {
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
          <h1 className="text-2xl font-extrabold text-gray-900">
            Rekap &amp; Tindak Lanjut Pengaduan Warga
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Pengaduan dari <strong>Akun Warga</strong> mendukung chat langsung. Laporan berstatus <strong>Selesai</strong> atau <strong>Ditolak</strong> dapat dihapus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton refreshing={refreshing} onClick={() => void loadData(true)} />
          <button
            type="button"
            onClick={exportCsv}
            disabled={items.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-800 text-sm font-semibold min-h-11 shadow-sm w-fit"
          >
            <Download className="w-4 h-4 text-brand" />
            <span>Export CSV (Halaman Ini)</span>
          </button>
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

      {/* Filter Toolbar */}
      <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['Semua', 'Baru', 'Diproses', 'Selesai', 'Ditolak'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold min-h-11 sm:min-h-9 transition-colors ${
                  statusFilter === st
                    ? 'bg-brand text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm font-semibold min-h-11 sm:min-h-9"
              aria-label="Filter sumber pengaduan"
            >
              <option value="Semua">Semua Sumber</option>
              <option value="dashboard">Akun Warga (Dashboard)</option>
              <option value="web">Via Web (Tanpa Akun)</option>
            </select>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadData();
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5 sm:top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. reg, nama pelapor, kecamatan, lokasi..."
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
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
          <Loader2 className="w-5 h-5 animate-spin text-brand" />
          <span>Memuat daftar pengaduan...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
          Tidak ada data pengaduan sesuai filter.
        </div>
      ) : (
        <>
          <BulkDeleteBar
            deletableCount={deletableItems.length}
            selectedCount={selectedIds.length}
            allSelected={allDeletableSelected}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds([])}
            onRequestDeleteSelected={handleRequestBulkDelete}
            entityLabel="laporan"
            allowedStatusHint="Centang laporan berstatus Selesai / Ditolak untuk hapus kolektif."
          />

          {/* Mobile Card List (< md) */}
          <div className="md:hidden space-y-3">
            {items.map((item) => {
              const allowed = canDelete(item.status);
              const isChecked = selectedIds.includes(item.id);
              return (
              <div
                key={item.id}
                className={`p-4 bg-white rounded-xl border shadow-sm space-y-3 ${
                  isChecked ? 'border-red-400 ring-1 ring-red-200' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={!allowed}
                      onChange={() => toggleSelect(item)}
                      title={
                        allowed
                          ? 'Pilih untuk hapus kolektif'
                          : 'Hanya status Selesai/Ditolak yang dapat dihapus'
                      }
                      aria-label={`Pilih laporan ${item.registration_number}`}
                      className="w-4 h-4 mt-0.5 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    />
                    <div className="space-y-1">
                      <span className="font-mono text-xs font-bold text-brand block">
                        {item.registration_number}
                      </span>
                      {sourceBadge(item.source)}
                      <span className="text-xs text-gray-500 block">{formatDate(item.created_at)}</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeCls(item.status)}`}>
                    {item.status}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-bold text-gray-900">{item.problem_type}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    <strong>Pelapor:</strong> {item.reporter_name} ({item.reporter_phone})
                  </p>
                  {item.citizen?.email && (
                    <p className="text-xs text-gray-600">
                      <strong>Email:</strong> {item.citizen.email}
                    </p>
                  )}
                  <p className="text-xs text-gray-600">
                    <strong>Lokasi:</strong> {item.kecamatan ? `Kec. ${item.kecamatan}, ` : ''}{item.location_detail}
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openModal(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand text-white text-xs font-bold min-h-11"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Detail{item.source === 'dashboard' ? ' & Chat' : ''}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    disabled={!canDelete(item.status)}
                    title={canDelete(item.status) ? 'Hapus laporan' : 'Hanya status Selesai/Ditolak yang bisa dihapus'}
                    className="p-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed min-h-11 min-w-11 flex items-center justify-center"
                    aria-label="Hapus pengaduan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-sm divide-y divide-gray-200">
              <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-700">
                <tr>
                  <th className="pl-4 pr-2 py-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={allDeletableSelected}
                      disabled={deletableItems.length === 0}
                      onChange={toggleSelectAll}
                      title="Pilih semua laporan yang bisa dihapus di halaman ini"
                      aria-label="Pilih semua laporan yang bisa dihapus"
                      className="w-4 h-4 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    />
                  </th>
                  <th className="px-4 py-3.5">No. Reg &amp; Sumber</th>
                  <th className="px-4 py-3.5">Pelapor</th>
                  <th className="px-4 py-3.5">Masalah &amp; Lokasi</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Petugas</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => {
                  const allowed = canDelete(item.status);
                  const isChecked = selectedIds.includes(item.id);
                  return (
                  <tr key={item.id} className={isChecked ? 'bg-red-50/50' : 'hover:bg-gray-50'}>
                    <td className="pl-4 pr-2 py-3.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={!allowed}
                        onChange={() => toggleSelect(item)}
                        title={
                          allowed
                            ? 'Pilih untuk hapus kolektif'
                            : 'Hanya status Selesai/Ditolak yang dapat dihapus'
                        }
                        aria-label={`Pilih laporan ${item.registration_number}`}
                        className="w-4 h-4 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap space-y-1">
                      <span className="font-mono font-bold text-brand block">
                        {item.registration_number}
                      </span>
                      {sourceBadge(item.source)}
                      <span className="text-xs text-gray-500 block">{formatDate(item.created_at)}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-gray-900 block">{item.reporter_name}</span>
                      <span className="text-xs text-gray-600 block">{item.reporter_phone}</span>
                      {item.citizen?.email && (
                        <span className="text-xs text-gray-500 block">{item.citizen.email}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <span className="font-semibold text-gray-900 block truncate">{item.problem_type}</span>
                      <span className="text-xs text-gray-600 line-clamp-1">
                        {item.kecamatan ? `Kec. ${item.kecamatan} — ` : ''}
                        {item.location_detail}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${badgeCls(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-700">
                      {item.assigned_officer || '-'}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModal(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold min-h-9"
                        >
                          {item.source === 'dashboard' ? (
                            <MessageCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          <span>{item.source === 'dashboard' ? 'Detail & Chat' : 'Tindak Lanjut'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={!canDelete(item.status)}
                          title={
                            canDelete(item.status)
                              ? 'Hapus laporan'
                              : 'Hanya status Selesai atau Ditolak yang boleh dihapus'
                          }
                          className="p-2 rounded-lg border border-gray-200 text-red-700 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label="Hapus laporan"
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
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </>
      )}

      {/* Detail & Tindak Lanjut Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-brand">
                    {selected.registration_number}
                  </span>
                  {sourceBadge(selected.source)}
                </div>
                <h2 className="text-lg font-extrabold text-gray-900">
                  Detail &amp; Tindak Lanjut Pengaduan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg hover:bg-gray-100 min-h-11 min-w-11 flex items-center justify-center"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 text-sm">
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase block">Pelapor</span>
                  <span className="font-semibold text-gray-900">{selected.reporter_name}</span>
                </div>
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase block">Nomor HP / WA</span>
                  <a
                    href={`https://wa.me/${selected.reporter_phone.replace(/[^0-9]/g, '').replace(/^0/, '62')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
                  >
                    <span>{selected.reporter_phone}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs font-bold text-gray-500 uppercase block">Email Pelapor</span>
                  {selected.citizen?.email ? (
                    <a
                      href={`mailto:${selected.citizen.email}`}
                      className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
                    >
                      <span>{selected.citizen.email}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-gray-500">
                      Tidak tersedia (laporan web publik tanpa akun atau akun warga telah dihapus)
                    </span>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs font-bold text-gray-500 uppercase block">Jenis Masalah</span>
                  <span className="font-semibold text-gray-900">{selected.problem_type}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs font-bold text-gray-500 uppercase block">Lokasi</span>
                  <span className="text-gray-800 block">
                    {selected.kecamatan ? `Kec. ${selected.kecamatan} — ` : ''}
                    {selected.location_detail}
                  </span>
                  {selected.location_lat !== null &&
                    selected.location_lng !== null &&
                    Number.isFinite(Number(selected.location_lat)) &&
                    Number.isFinite(Number(selected.location_lng)) && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs bg-white px-2.5 py-1 rounded border border-gray-200 text-gray-700">
                          {selected.location_lat}, {selected.location_lng}
                        </span>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${selected.location_lat},${selected.location_lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold"
                        >
                          <span>Buka Titik di Google Maps</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs font-bold text-gray-500 uppercase block">Uraian Laporan</span>
                  <p className="text-gray-800 whitespace-pre-line mt-1">{selected.description}</p>
                </div>
              </div>

              {selected.photo_url ? (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <ImageIcon className="w-4 h-4" /> Foto Bukti Lapangan
                  </span>
                  <a href={selected.photo_url} target="_blank" rel="noopener noreferrer" className="block">
                    <img
                      src={selected.photo_url}
                      alt="Foto bukti laporan warga"
                      className="max-h-64 w-full object-contain rounded-xl border border-gray-200 bg-gray-100"
                    />
                  </a>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">Pelapor tidak melampirkan foto pada formulir.</p>
              )}

              {/* F24: Form Status, Petugas, Catatan */}
              <form onSubmit={handleSave} className="space-y-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">
                      Status Penanganan
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ComplaintRow['status'])}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-11"
                    >
                      <option value="Baru">Baru</option>
                      <option value="Diproses">Diproses</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Ditolak">Ditolak</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">
                      Nama Petugas Penanggung Jawab
                    </label>
                    <input
                      type="text"
                      value={editOfficer}
                      onChange={(e) => setEditOfficer(e.target.value)}
                      placeholder="Mis. Tim Kebersihan Makale / Markus"
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">
                    Catatan Tindak Lanjut (Terlihat di Lacak Status &amp; Dashboard Warga)
                  </label>
                  <textarea
                    rows={3}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Contoh: Armada truk sampah sudah dikerahkan pada 1 Des 2026 dan lokasi telah bersih."
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {canDelete(selected.status) ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(selected)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold min-h-11"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus Pengaduan Ini</span>
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">
                      * Dapat dihapus setelah status Selesai atau Ditolak
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 min-h-11"
                    >
                      Tutup
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11"
                    >
                      {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Simpan Tindak Lanjut</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Chat Section: ONLY for dashboard-account complaints */}
              <div className="pt-4 border-t border-gray-200">
                {selected.source === 'dashboard' ? (
                  <AdminChatPanel
                    contextType="complaint"
                    refId={selected.id}
                    title={`Chat Langsung dengan ${selected.reporter_name}`}
                  />
                ) : (
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-600">
                    <strong>Fitur Chat Tidak Tersedia:</strong> Pengaduan ini dikirim melalui web publik tanpa akun warga. Gunakan tombol WhatsApp atau telepon pada nomor pelapor jika membutuhkan konfirmasi.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        open={deleteTargets.length > 0}
        title={
          deleteTargets.length > 1
            ? `Konfirmasi Hapus Kolektif (${deleteTargets.length} Laporan)`
            : 'Konfirmasi Hapus Laporan Pengaduan'
        }
        description={
          deleteTargets.length > 1
            ? `Anda akan menghapus permanen ${deleteTargets.length} laporan pengaduan terpilih di bawah ini:`
            : 'Anda akan menghapus permanen laporan pengaduan berikut:'
        }
        items={deleteTargets}
        deleting={deleting}
        onCancel={() => setDeleteTargets([])}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
