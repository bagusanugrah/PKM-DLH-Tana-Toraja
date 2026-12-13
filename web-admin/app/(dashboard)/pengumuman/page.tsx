'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  IndonesianDatePicker,
  formatIndonesianDate,
  getTodayWitaDateParts,
  parseIndonesianDate,
} from '../../../components/IndonesianDatePicker';

interface AnnouncementRow {
  id: string;
  judul: string;
  isi: string;
  tanggal: string;
  active: boolean;
}

export default function PengumumanAdminPage() {
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementRow | null>(null);

  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/announcements');
      const json = await res.json();
      if (res.ok) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setJudul('');
    setIsi('');
    setTanggal(formatIndonesianDate(getTodayWitaDateParts()));
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: AnnouncementRow) => {
    setEditing(row);
    setJudul(row.judul);
    setIsi(row.isi);
    setTanggal(formatIndonesianDate(parseIndonesianDate(row.tanggal)));
    setActive(row.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const url = editing ? `/api/admin/announcements/${editing.id}` : '/api/admin/announcements';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ judul, isi, tanggal, active }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setModalOpen(false);
        setToast(editing ? 'Pengumuman diperbarui.' : 'Pengumuman baru dipublikasikan.');
        setTimeout(() => setToast(null), 3000);
        await load();
      } else {
        setFormError(json.error || 'Gagal menyimpan pengumuman.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: AnnouncementRow) => {
    if (!confirm(`Hapus pengumuman "${row.judul}"?`)) return;
    const res = await fetch(`/api/admin/announcements/${row.id}`, { method: 'DELETE' });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== row.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Manajemen Pengumuman Dinas</h1>
          <p className="text-sm text-gray-600 mt-1">
            Maksimal 3 pengumuman aktif terbaru akan tampil di Beranda Website Masyarakat.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11 shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Pengumuman</span>
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{toast}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
          <Loader2 className="w-5 h-5 animate-spin text-brand" />
          <span>Memuat pengumuman...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
          Belum ada pengumuman. Klik &quot;Buat Pengumuman&quot; untuk menambahkan.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((row) => (
            <div key={row.id} className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                    {row.tanggal}
                  </span>
                  <span className={`text-xs font-bold ${row.active ? 'text-emerald-700' : 'text-gray-400'}`}>
                    {row.active ? 'Ditampilkan' : 'Disembunyikan'}
                  </span>
                </div>
                <h2 className="font-bold text-gray-900 text-base">{row.judul}</h2>
                <p className="text-sm text-gray-600 leading-relaxed">{row.isi}</p>
              </div>
              <div className="pt-3 border-t border-gray-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-xs font-semibold min-h-11"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(row)}
                  className="px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 min-h-11"
                  aria-label="Hapus pengumuman"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between z-10">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editing ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Tanggal Tampil</label>
                <IndonesianDatePicker value={tanggal} onChange={setTanggal} />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Judul Pengumuman</label>
                <input
                  type="text"
                  required
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Penyesuaian Jadwal Angkut Sampah Libur Nasional"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Isi Pengumuman</label>
                <textarea
                  rows={4}
                  required
                  value={isi}
                  onChange={(e) => setIsi(e.target.value)}
                  placeholder="Contoh: Pengangkutan sampah wilayah Makale pada hari libur nasional digeser ke pukul 09.00 WITA."
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 rounded text-brand"
                />
                <span>Tampilkan di Beranda Website Masyarakat</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold min-h-11">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
