'use client';

import { useEffect, useState } from 'react';
import {
  Search,
  Eye,
  X,
  Loader2,
  CheckCircle2,
  Trash2,
  UploadCloud,
  ExternalLink,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { Pagination } from '../../../components/Pagination';
import { AdminChatPanel } from '../../../components/AdminChatPanel';
import { DeleteConfirmModal, type DeleteTargetItem } from '../../../components/DeleteConfirmModal';
import { BulkDeleteBar } from '../../../components/BulkDeleteBar';
import { RefreshButton } from '../../../components/RefreshButton';
import type { ServiceStepConfig } from '../../../lib/service-types';

interface SubmissionRow {
  id: string;
  registration_number: string;
  service_id: string;
  status: 'Menunggu' | 'Diproses' | 'Perlu Perbaikan' | 'Disetujui' | 'Ditolak';
  step_data: Record<string, Record<string, unknown>>;
  step_statuses: Record<string, string>;
  admin_note: string;
  assigned_officer: string;
  result_document_url: string | null;
  result_document_name: string | null;
  approved_at: string | null;
  created_at: string;
  service?: {
    id: string;
    slug: string;
    nama: string;
    requires_result_document: boolean;
    online_steps: ServiceStepConfig[];
  };
  citizen?: {
    id: string;
    nama: string;
    email: string;
    phone: string;
    kecamatan: string;
  };
}

export default function PengajuanLayananAdminPage() {
  const [items, setItems] = useState<SubmissionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<SubmissionRow | null>(null);
  const [editStatus, setEditStatus] = useState<SubmissionRow['status']>('Menunggu');
  const [editOfficer, setEditOfficer] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editStepStatuses, setEditStepStatuses] = useState<Record<string, string>>({});

  const [saving, setSaving] = useState(false);
  const [uploadingResult, setUploadingResult] = useState(false);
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
      if (statusFilter !== 'Semua') p.set('status', statusFilter);
      if (search.trim()) p.set('q', search.trim());
      const res = await fetch(`/api/admin/submissions?${p.toString()}`, {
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
  }, [page, limit, statusFilter]);

  const openModal = (row: SubmissionRow) => {
    setSelected(row);
    setEditStatus(row.status);
    setEditOfficer(row.assigned_officer || '');
    setEditNote(row.admin_note || '');
    setEditStepStatuses(row.step_statuses || {});
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/submissions/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          assigned_officer: editOfficer,
          admin_note: editNote,
          step_statuses: editStepStatuses,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) => prev.map((it) => (it.id === selected.id ? json.data : it)));
        setSelected(json.data);
        showToast('success', `Pengajuan ${selected.registration_number} berhasil diperbarui.`);
      } else {
        showToast('error', json.error || 'Gagal memperbarui pengajuan.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUploadResult = async (file: File) => {
    if (!selected) return;
    setUploadingResult(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`/api/admin/submissions/${selected.id}/upload-result`, {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) => prev.map((it) => (it.id === selected.id ? json.data : it)));
        setSelected(json.data);
        showToast('success', 'Dokumen / Surat hasil berhasil diunggah.');
      } else {
        showToast('error', json.error || 'Gagal mengunggah dokumen.');
      }
    } finally {
      setUploadingResult(false);
    }
  };

  const canDelete = (status: SubmissionRow['status']) => status === 'Ditolak';

  const deletableItems = items.filter((it) => canDelete(it.status));
  const allDeletableSelected =
    deletableItems.length > 0 && deletableItems.every((it) => selectedIds.includes(it.id));

  const toggleSelect = (row: SubmissionRow) => {
    if (!canDelete(row.status)) return;
    setSelectedIds((prev) =>
      prev.includes(row.id) ? prev.filter((id) => id !== row.id) : [...prev, row.id]
    );
  };

  const toggleSelectAll = () => {
    if (allDeletableSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deletableItems.map((it) => it.id));
    }
  };

  const handleDelete = (row: SubmissionRow) => {
    if (!canDelete(row.status)) {
      showToast('error', 'Hanya pengajuan layanan berstatus Ditolak yang boleh dihapus.');
      return;
    }
    setDeleteTargets([
      {
        id: row.id,
        label: row.registration_number,
        sublabel: `${row.status} — ${row.citizen?.nama || row.service?.nama || ''}`,
      },
    ]);
  };

  const handleRequestBulkDelete = () => {
    const targets = items
      .filter((it) => selectedIds.includes(it.id) && canDelete(it.status))
      .map((it) => ({
        id: it.id,
        label: it.registration_number,
        sublabel: `${it.status} — ${it.citizen?.nama || it.service?.nama || ''}`,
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
        isSingle ? `/api/admin/submissions/${ids[0]}` : '/api/admin/submissions',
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
        if (selected && ids.includes(selected.id)) setSelected(null);
        setDeleteTargets([]);
        setSelectedIds([]);
        showToast(
          'success',
          isSingle
            ? `Pengajuan ${deleteTargets[0].label} berhasil dihapus.`
            : `${json.deletedCount || ids.length} pengajuan layanan berhasil dihapus.`
        );
        await loadData();
      } else {
        showToast('error', json.error || 'Gagal menghapus pengajuan.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const badgeCls = (st: SubmissionRow['status']) => {
    switch (st) {
      case 'Menunggu':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Diproses':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'Perlu Perbaikan':
        return 'bg-orange-100 text-orange-900 border-orange-300';
      case 'Disetujui':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Ditolak':
        return 'bg-red-100 text-red-900 border-red-300';
    }
  };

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
            Pengajuan Layanan Online Masyarakat
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Periksa data &amp; berkas pendaftar, setujui pengajuan, unggah surat hasil, chat dengan warga, atau hapus pengajuan yang <strong>Ditolak</strong>.
          </p>
        </div>
        <RefreshButton refreshing={refreshing} onClick={() => void loadData(true)} />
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
      <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col lg:flex-row gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['Semua', 'Menunggu', 'Diproses', 'Perlu Perbaikan', 'Disetujui', 'Ditolak'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-bold min-h-11 sm:min-h-9 transition-colors ${
                statusFilter === st
                  ? 'bg-brand text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadData();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5 sm:top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. registrasi layanan (LYN-...)"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-11 sm:min-h-9"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-semibold min-h-11 sm:min-h-9"
          >
            Cari
          </button>
        </form>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
          <Loader2 className="w-5 h-5 animate-spin text-brand" />
          <span>Memuat pengajuan layanan...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
          Belum ada pengajuan layanan sesuai filter.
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
            entityLabel="pengajuan"
            allowedStatusHint="Centang pengajuan berstatus Ditolak untuk hapus kolektif."
          />

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {items.map((row) => {
              const allowed = canDelete(row.status);
              const isChecked = selectedIds.includes(row.id);
              return (
              <div
                key={row.id}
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
                      onChange={() => toggleSelect(row)}
                      title={
                        allowed
                          ? 'Pilih untuk hapus kolektif'
                          : 'Hanya status Ditolak yang boleh dihapus'
                      }
                      aria-label={`Pilih pengajuan ${row.registration_number}`}
                      className="w-4 h-4 mt-0.5 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    />
                    <div>
                      <span className="font-mono text-xs font-bold text-brand block">
                        {row.registration_number}
                      </span>
                      <span className="text-xs text-gray-500">{formatDate(row.created_at)}</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeCls(row.status)}`}>
                    {row.status}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{row.service?.nama || '-'}</p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Pemohon: {row.citizen?.nama} ({row.citizen?.phone})
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openModal(row)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand text-white text-xs font-bold min-h-11"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Periksa &amp; Chat</span>
                  </button>
                  {row.status === 'Ditolak' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className="p-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 min-h-11 min-w-11 flex items-center justify-center"
                      aria-label="Hapus pengajuan ditolak"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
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
                      checked={allDeletableSelected}
                      disabled={deletableItems.length === 0}
                      onChange={toggleSelectAll}
                      title="Pilih semua pengajuan yang bisa dihapus di halaman ini"
                      aria-label="Pilih semua pengajuan yang bisa dihapus"
                      className="w-4 h-4 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    />
                  </th>
                  <th className="px-4 py-3.5">No. Reg &amp; Waktu</th>
                  <th className="px-4 py-3.5">Layanan</th>
                  <th className="px-4 py-3.5">Pemohon</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Surat Hasil</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((row) => {
                  const allowed = canDelete(row.status);
                  const isChecked = selectedIds.includes(row.id);
                  return (
                  <tr key={row.id} className={isChecked ? 'bg-red-50/50' : 'hover:bg-gray-50'}>
                    <td className="pl-4 pr-2 py-3.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={!allowed}
                        onChange={() => toggleSelect(row)}
                        title={
                          allowed
                            ? 'Pilih untuk hapus kolektif'
                            : 'Hanya pengajuan berstatus Ditolak yang boleh dihapus'
                        }
                        aria-label={`Pilih pengajuan ${row.registration_number}`}
                        className="w-4 h-4 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-brand block">{row.registration_number}</span>
                      <span className="text-xs text-gray-500">{formatDate(row.created_at)}</span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-gray-900 max-w-xs">
                      {row.service?.nama || '-'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-gray-900 block">{row.citizen?.nama}</span>
                      <span className="text-xs text-gray-600">{row.citizen?.email}</span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${badgeCls(row.status)}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {row.result_document_url ? (
                        <a
                          href={row.result_document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Ada Surat</span>
                        </a>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModal(row)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold min-h-9"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Periksa &amp; Chat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          disabled={row.status !== 'Ditolak'}
                          title={
                            row.status === 'Ditolak'
                              ? 'Hapus pengajuan ditolak'
                              : 'Hanya pengajuan berstatus Ditolak yang boleh dihapus'
                          }
                          className="p-2 rounded-lg border border-gray-200 text-red-700 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label="Hapus pengajuan"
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

      {/* Detail & Approval Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <span className="font-mono text-xs font-bold text-brand block">
                  {selected.registration_number}
                </span>
                <h2 className="text-lg font-extrabold text-gray-900">
                  {selected.service?.nama || 'Detail Pengajuan Layanan'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg hover:bg-gray-100 min-h-11 min-w-11 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Applicant Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-gray-50 border border-gray-200 text-sm">
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase block">Pemohon</span>
                  <span className="font-semibold text-gray-900">{selected.citizen?.nama}</span>
                </div>
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase block">Email</span>
                  <span className="text-gray-800 break-all">{selected.citizen?.email}</span>
                </div>
                <div>
                  <span className="text-xs font-bold text-gray-500 uppercase block">No. HP / WA</span>
                  <span className="text-gray-800">{selected.citizen?.phone}</span>
                </div>
              </div>

              {/* Submitted Step Data & Step Statuses */}
              <div className="space-y-4">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Isian Formulir &amp; Progres Alur Layanan
                </h3>
                {(selected.service?.online_steps || []).map((step, idx) => {
                  const answers = selected.step_data?.[step.id] || {};
                  return (
                    <div key={step.id} className="p-4 rounded-xl border border-gray-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-100">
                        <span className="font-bold text-sm text-gray-900">
                          {idx + 1}. {step.title}
                        </span>
                        <select
                          value={editStepStatuses[step.id] || 'Menunggu'}
                          onChange={(e) =>
                            setEditStepStatuses((prev) => ({
                              ...prev,
                              [step.id]: e.target.value,
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg border border-gray-300 bg-white text-xs font-semibold"
                        >
                          <option value="Menunggu">Menunggu</option>
                          <option value="Selesai Diisi">Selesai Diisi</option>
                          <option value="Sedang Diverifikasi">Sedang Diverifikasi</option>
                          <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                          <option value="Disetujui">Disetujui</option>
                          <option value="Ditolak">Ditolak</option>
                        </select>
                      </div>

                      {step.type === 'form' && step.fields && (
                        <div className="space-y-2 text-sm">
                          {step.fields.map((f) => {
                            const val = answers[f.id];
                            return (
                              <div key={f.id} className="p-2.5 rounded-lg bg-gray-50">
                                <span className="text-xs font-bold text-gray-600 block">{f.label}</span>
                                {f.type === 'file' && val && typeof val === 'object' && 'url' in val ? (
                                  <a
                                    href={String((val as { url: string }).url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-brand font-bold hover:underline mt-0.5"
                                  >
                                    <FileText className="w-4 h-4" />
                                    <span>{(val as { name?: string }).name || 'Buka Berkas'}</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                ) : (
                                  <span className="text-gray-900 whitespace-pre-line">
                                    {typeof val === 'string' && val.trim() ? val : '-'}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Upload Result Document (Surat Resmi) */}
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div>
                  <h3 className="text-sm font-extrabold text-emerald-950">
                    Unggah Dokumen / Surat Hasil (Jika Disetujui)
                  </h3>
                  <p className="text-xs text-emerald-800">
                    File yang diunggah di sini dapat langsung diunduh oleh pemohon dari Dashboard Warga.
                  </p>
                </div>

                {selected.result_document_url && (
                  <div className="p-3 rounded-lg bg-white border border-emerald-300 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-gray-900 truncate">
                      Terunggah: {selected.result_document_name || 'Surat Hasil'}
                    </span>
                    <a
                      href={selected.result_document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand font-bold hover:underline flex-shrink-0"
                    >
                      Lihat File &rarr;
                    </a>
                  </div>
                )}

                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-emerald-400 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer min-h-11">
                  {uploadingResult ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengunggah surat...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-4 h-4" />
                      <span>{selected.result_document_url ? 'Ganti File Surat Hasil' : 'Upload Surat / Dokumen Resmi (PDF/Gambar)'}</span>
                    </>
                  )}
                  <input
                    type="file"
                    disabled={uploadingResult}
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadResult(f);
                    }}
                  />
                </label>
              </div>

              {/* Status Approval Form */}
              <form onSubmit={handleSave} className="space-y-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">Status Akhir Pengajuan</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as SubmissionRow['status'])}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                    >
                      <option value="Menunggu">Menunggu</option>
                      <option value="Diproses">Diproses</option>
                      <option value="Perlu Perbaikan">Perlu Perbaikan (Minta Revisi Warga)</option>
                      <option value="Disetujui">Disetujui</option>
                      <option value="Ditolak">Ditolak</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">Petugas Verifikator</label>
                    <input
                      type="text"
                      value={editOfficer}
                      onChange={(e) => setEditOfficer(e.target.value)}
                      placeholder="Nama pegawai DLH"
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Catatan Petugas untuk Pemohon</label>
                  <textarea
                    rows={3}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Contoh: Berkas lengkap, silakan unduh Surat SPPL pada pengajuan ini."
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {selected.status === 'Ditolak' ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(selected)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold min-h-11"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Hapus Pengajuan Ditolak</span>
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">
                      * Pengajuan dapat dihapus jika berstatus Ditolak
                    </span>
                  )}

                  <div className="flex gap-2">
                    <button type="button" onClick={() => setSelected(null)} className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold min-h-11">
                      Tutup
                    </button>
                    <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11">
                      {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Simpan Keputusan</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Chat with Citizen */}
              <div className="pt-4 border-t border-gray-200">
                <AdminChatPanel
                  contextType="service_submission"
                  refId={selected.id}
                  title={`Chat dengan ${selected.citizen?.nama || 'Pemohon'}`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        open={deleteTargets.length > 0}
        title={
          deleteTargets.length > 1
            ? `Konfirmasi Hapus Kolektif (${deleteTargets.length} Pengajuan)`
            : 'Konfirmasi Hapus Pengajuan Layanan'
        }
        description={
          deleteTargets.length > 1
            ? `Anda akan menghapus permanen ${deleteTargets.length} pengajuan layanan ditolak terpilih di bawah ini:`
            : 'Anda akan menghapus permanen pengajuan layanan berikut:'
        }
        items={deleteTargets}
        deleting={deleting}
        onCancel={() => setDeleteTargets([])}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
