'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, CheckCircle2 } from 'lucide-react';
import { DynamicListInput } from '../../../components/DynamicListInput';

interface ServiceRow {
  id: string;
  nama: string;
  deskripsi: string;
  syarat: string[];
  alur: string[];
  biaya: string;
  lama_proses: string;
  tempat: string;
  formulir_url: string | null;
  formulir_nama: string | null;
  sort_order: number;
  active: boolean;
}

export default function LayananAdminPage() {
  const [items, setItems] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceRow | null>(null);

  const [nama, setNama] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [syaratList, setSyaratList] = useState<string[]>(['']);
  const [alurList, setAlurList] = useState<string[]>(['']);
  const [biaya, setBiaya] = useState('');
  const [lamaProses, setLamaProses] = useState('');
  const [tempat, setTempat] = useState('');
  const [formulirUrl, setFormulirUrl] = useState('');
  const [formulirNama, setFormulirNama] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/services');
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
    setNama('');
    setDeskripsi('');
    setSyaratList(['']);
    setAlurList(['']);
    setBiaya('Gratis');
    setLamaProses('3 hari kerja');
    setTempat('Loket Pelayanan DLH Tana Toraja');
    setFormulirUrl('');
    setFormulirNama('');
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (row: ServiceRow) => {
    setEditing(row);
    setNama(row.nama);
    setDeskripsi(row.deskripsi);
    setSyaratList(Array.isArray(row.syarat) && row.syarat.length > 0 ? row.syarat : ['']);
    setAlurList(Array.isArray(row.alur) && row.alur.length > 0 ? row.alur : ['']);
    setBiaya(row.biaya);
    setLamaProses(row.lama_proses);
    setTempat(row.tempat);
    setFormulirUrl(row.formulir_url || '');
    setFormulirNama(row.formulir_nama || '');
    setActive(row.active);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        nama,
        deskripsi,
        syarat: syaratList.map((s) => s.trim()).filter(Boolean),
        alur: alurList.map((s) => s.trim()).filter(Boolean),
        biaya,
        lama_proses: lamaProses,
        tempat,
        formulir_url: formulirUrl.trim() || null,
        formulir_nama: formulirNama.trim() || null,
        active,
      };
      const url = editing ? `/api/admin/services/${editing.id}` : '/api/admin/services';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setModalOpen(false);
        setToast(editing ? 'Layanan berhasil diperbarui.' : 'Layanan baru ditambahkan.');
        setTimeout(() => setToast(null), 3000);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: ServiceRow) => {
    if (!confirm(`Hapus layanan "${row.nama}"?`)) return;
    const res = await fetch(`/api/admin/services/${row.id}`, { method: 'DELETE' });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== row.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Manajemen Layanan Publik</h1>
          <p className="text-sm text-gray-600 mt-1">
            Kelola daftar layanan, syarat berkas, alur, biaya, dan tautan unduhan formulir.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11 shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Layanan</span>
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
          <span>Memuat layanan...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((row) => (
            <div key={row.id} className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${row.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                    {row.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                  <span className="text-xs text-gray-500">Biaya: {row.biaya}</span>
                </div>
                <h2 className="text-base font-bold text-gray-900">{row.nama}</h2>
                <p className="text-sm text-gray-600">{row.deskripsi}</p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-xs font-semibold min-h-11"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(row)}
                  className="p-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 min-h-11"
                  aria-label="Hapus layanan"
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
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editing ? 'Edit Layanan Publik' : 'Tambah Layanan Publik'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Nama Layanan</label>
                <input type="text" required value={nama} onChange={(e) => setNama(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Deskripsi Singkat</label>
                <textarea rows={2} required value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
              </div>
              <div className="space-y-5 pt-1">
                <DynamicListInput
                  label="Syarat Berkas"
                  helperText="Isi satu syarat per kotak, lalu klik Tambah Syarat untuk menambahkan poin berikutnya."
                  items={syaratList}
                  onChange={setSyaratList}
                  placeholder="Contoh: Fotokopi KTP pemohon"
                  addLabel="Tambah Syarat"
                />
                <DynamicListInput
                  label="Alur Pengajuan"
                  helperText="Urutan langkah dari awal hingga layanan selesai."
                  items={alurList}
                  onChange={setAlurList}
                  placeholder="Contoh: Pemohon menyerahkan berkas ke loket DLH"
                  addLabel="Tambah Langkah Alur"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Biaya</label>
                  <input type="text" required value={biaya} onChange={(e) => setBiaya(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Lama Proses</label>
                  <input type="text" required value={lamaProses} onChange={(e) => setLamaProses(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Tempat Pengajuan</label>
                <input type="text" required value={tempat} onChange={(e) => setTempat(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">URL Formulir PDF (Opsional)</label>
                  <input type="text" value={formulirUrl} onChange={(e) => setFormulirUrl(e.target.value)} placeholder="/formulir/contoh.pdf" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Label Tombol Unduh</label>
                  <input type="text" value={formulirNama} onChange={(e) => setFormulirNama(e.target.value)} placeholder="Formulir Permohonan (PDF)" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 rounded text-brand" />
                <span>Tampilkan di Website Masyarakat (Aktif)</span>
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
