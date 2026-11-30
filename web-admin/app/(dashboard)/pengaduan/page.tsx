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
} from 'lucide-react';

interface ComplaintRow {
  id: string;
  registration_number: string;
  reporter_name: string;
  reporter_phone: string;
  problem_type: string;
  kecamatan: string;
  location_detail: string;
  description: string;
  photo_url: string | null;
  status: 'Baru' | 'Diproses' | 'Selesai' | 'Ditolak';
  assigned_officer: string;
  resolution_note: string;
  resolved_at: string | null;
  email_notified: boolean;
  created_at: string;
}

export default function PengaduanAdminPage() {
  const [items, setItems] = useState<ComplaintRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<ComplaintRow | null>(null);
  const [editStatus, setEditStatus] = useState<ComplaintRow['status']>('Baru');
  const [editOfficer, setEditOfficer] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'Semua') params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/admin/complaints?${params.toString()}`);
      const json = await res.json();
      if (res.ok) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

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
        setSelected(null);
        setToast(`Tindak lanjut laporan ${selected.registration_number} berhasil disimpan.`);
        setTimeout(() => setToast(null), 3500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ComplaintRow) => {
    if (!confirm(`Hapus permanen laporan ${item.registration_number}?`)) return;
    const res = await fetch(`/api/admin/complaints/${item.id}`, { method: 'DELETE' });
    if (res.ok) {
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      if (selected?.id === item.id) setSelected(null);
    }
  };

  const exportCsv = () => {
    const headers = [
      'No Registrasi',
      'Tanggal Masuk',
      'Nama Pelapor',
      'Nomor HP',
      'Jenis Masalah',
      'Kecamatan',
      'Lokasi',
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
        r.created_at,
        r.reporter_name,
        r.reporter_phone,
        r.problem_type,
        r.kecamatan,
        r.location_detail,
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
    a.download = `rekap-pengaduan-dlh-${new Date().toISOString().slice(0, 10)}.csv`;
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
            Kelola laporan yang masuk dari website masyarakat, lihat foto bukti, dan perbarui status tindak lanjut.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={items.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-800 text-sm font-semibold min-h-11 shadow-sm w-fit"
        >
          <Download className="w-4 h-4 text-brand" />
          <span>Export CSV Rekap</span>
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['Semua', 'Baru', 'Diproses', 'Selesai', 'Ditolak'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold min-h-11 transition-colors ${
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
            loadData();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. reg, nama pelapor, lokasi..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-11"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold min-h-11"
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
          {/* Mobile Card List (< md) */}
          <div className="md:hidden space-y-3">
            {items.map((item) => (
              <div key={item.id} className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand block">
                      {item.registration_number}
                    </span>
                    <span className="text-xs text-gray-500">{formatDate(item.created_at)}</span>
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
                    <span>Detail &amp; Tindak Lanjut</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 min-h-11 min-w-11 flex items-center justify-center"
                    aria-label="Hapus pengaduan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-sm divide-y divide-gray-200">
              <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-700">
                <tr>
                  <th className="px-4 py-3.5">No. Reg &amp; Waktu</th>
                  <th className="px-4 py-3.5">Pelapor</th>
                  <th className="px-4 py-3.5">Masalah &amp; Lokasi</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Petugas</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono font-bold text-brand block">
                        {item.registration_number}
                      </span>
                      <span className="text-xs text-gray-500">{formatDate(item.created_at)}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-gray-900 block">{item.reporter_name}</span>
                      <span className="text-xs text-gray-600">{item.reporter_phone}</span>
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
                          <Eye className="w-3.5 h-3.5" />
                          <span>Tindak Lanjut</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-2 rounded-lg border border-gray-200 text-red-700 hover:bg-red-50"
                          aria-label="Hapus laporan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Detail & Tindak Lanjut Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-brand block">
                  {selected.registration_number}
                </span>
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
                  <span className="text-xs font-bold text-gray-500 uppercase block">Jenis Masalah</span>
                  <span className="font-semibold text-gray-900">{selected.problem_type}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs font-bold text-gray-500 uppercase block">Lokasi</span>
                  <span className="text-gray-800">
                    {selected.kecamatan ? `Kec. ${selected.kecamatan} — ` : ''}
                    {selected.location_detail}
                  </span>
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
                    Catatan Tindak Lanjut (Terlihat di Lacak Status Warga)
                  </label>
                  <textarea
                    rows={3}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Contoh: Armada truk sampah sudah dikerahkan pada 28 Nov 2026 dan lokasi telah bersih."
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 min-h-11"
                  >
                    Batal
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
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
