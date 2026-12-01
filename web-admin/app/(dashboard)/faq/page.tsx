'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  CheckCircle2,
  HelpCircle,
  ArrowUp,
  ArrowDown,
  Home,
  Search,
  AlertTriangle,
} from 'lucide-react';

interface FaqRow {
  id: string;
  kategori: string;
  pertanyaan: string;
  jawaban: string;
  show_on_home: boolean;
  sort_order: number;
  active: boolean;
}

const DEFAULT_CATEGORIES = ['Pengaduan', 'Sampah', 'Layanan', 'Umum'];

export default function FaqAdminPage() {
  const [items, setItems] = useState<FaqRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);

  const [filterCat, setFilterCat] = useState('Semua');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FaqRow | null>(null);

  const [kategori, setKategori] = useState('Pengaduan');
  const [customKategori, setCustomKategori] = useState('');
  const [pertanyaan, setPertanyaan] = useState('');
  const [jawaban, setJawaban] = useState('');
  const [showOnHome, setShowOnHome] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);
  const [active, setActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/faqs');
      const json = await res.json();
      if (res.ok) {
        setItems(json.data || []);
        setTableMissing(false);
      } else {
        if (json.tableMissing) setTableMissing(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const item of items) {
      if (item.kategori?.trim()) set.add(item.kategori.trim());
    }
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterCat !== 'Semua' && item.kategori !== filterCat) return false;
      if (q) {
        return (
          item.pertanyaan.toLowerCase().includes(q) ||
          item.jawaban.toLowerCase().includes(q) ||
          item.kategori.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, filterCat, search]);

  const openNew = () => {
    setEditing(null);
    const maxOrder = items.reduce((m, it) => Math.max(m, it.sort_order || 0), 0);
    setKategori('Pengaduan');
    setCustomKategori('');
    setPertanyaan('');
    setJawaban('');
    setShowOnHome(true);
    setSortOrder(maxOrder + 1);
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: FaqRow) => {
    setEditing(row);
    if (DEFAULT_CATEGORIES.includes(row.kategori)) {
      setKategori(row.kategori);
      setCustomKategori('');
    } else {
      setKategori('__custom__');
      setCustomKategori(row.kategori);
    }
    setPertanyaan(row.pertanyaan);
    setJawaban(row.jawaban);
    setShowOnHome(Boolean(row.show_on_home));
    setSortOrder(row.sort_order ?? 10);
    setActive(Boolean(row.active));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedKategori =
      kategori === '__custom__' ? customKategori.trim() || 'Umum' : kategori;
    setSaving(true);
    setFormError(null);
    try {
      const url = editing ? `/api/admin/faqs/${editing.id}` : '/api/admin/faqs';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kategori: resolvedKategori,
          pertanyaan,
          jawaban,
          show_on_home: showOnHome,
          sort_order: sortOrder,
          active,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setModalOpen(false);
        showToast(editing ? 'FAQ berhasil diperbarui.' : 'FAQ baru berhasil ditambahkan.');
        await load();
      } else {
        setFormError(json.error || 'Gagal menyimpan FAQ.');
      }
    } catch {
      setFormError('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (row: FaqRow, patch: Partial<FaqRow>, successMsg?: string) => {
    const res = await fetch(`/api/admin/faqs/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (res.ok && json.data) {
      setItems((prev) =>
        prev
          .map((it) => (it.id === row.id ? json.data : it))
          .sort((a, b) => a.sort_order - b.sort_order)
      );
      if (successMsg) showToast(successMsg);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const current = filteredItems[index];
    const target = filteredItems[index + dir];
    if (!current || !target) return;

    const currentOrder = current.sort_order;
    const targetOrder =
      target.sort_order === current.sort_order
        ? current.sort_order + dir
        : target.sort_order;

    await Promise.all([
      fetch(`/api/admin/faqs/${current.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sort_order: targetOrder }),
      }),
      fetch(`/api/admin/faqs/${target.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sort_order: currentOrder }),
      }),
    ]);
    await load();
  };

  const handleDelete = async (row: FaqRow) => {
    if (!confirm(`Hapus FAQ "${row.pertanyaan}"?`)) return;
    const res = await fetch(`/api/admin/faqs/${row.id}`, { method: 'DELETE' });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== row.id));
      showToast('FAQ berhasil dihapus.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Manajemen FAQ Warga</h1>
          <p className="text-sm text-gray-600 mt-1">
            Atur daftar Pertanyaan yang Sering Diajukan (FAQ) di <strong>Beranda</strong> dan halaman{' '}
            <strong>Pengaduan</strong> secara dinamis.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          disabled={tableMissing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-50 text-white text-sm font-bold min-h-11 shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah FAQ</span>
        </button>
      </div>

      {tableMissing && (
        <div role="alert" className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Tabel FAQ Belum Dibuat di Supabase</p>
            <p className="mt-1">
              Jalankan ulang file <code className="bg-white px-1.5 py-0.5 rounded border">supabase/schema.sql</code> di Supabase SQL Editor untuk membuat tabel <code className="bg-white px-1.5 py-0.5 rounded border">public.faqs</code> beserta data awal FAQ.
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['Semua', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-2 rounded-lg text-xs font-bold min-h-10 transition-colors ${
                filterCat === cat
                  ? 'bg-brand text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pertanyaan atau jawaban FAQ..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
          <Loader2 className="w-5 h-5 animate-spin text-brand" />
          <span>Memuat daftar FAQ...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
          <HelpCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm">Belum ada item FAQ pada filter ini.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((row, idx) => (
            <div
              key={row.id}
              className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col lg:flex-row lg:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                    #{row.sort_order}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand/10 text-brand">
                    {row.kategori}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPatch(
                        row,
                        { show_on_home: !row.show_on_home },
                        row.show_on_home
                          ? 'FAQ disembunyikan dari Beranda.'
                          : 'FAQ ditampilkan di Beranda.'
                      )
                    }
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border transition-colors ${
                      row.show_on_home
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}
                    title="Klik untuk aktif/nonaktifkan di Beranda"
                  >
                    <Home className="w-3 h-3" />
                    <span>{row.show_on_home ? 'Tampil di Beranda' : 'Tidak di Beranda'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleQuickPatch(
                        row,
                        { active: !row.active },
                        row.active ? 'FAQ dinonaktifkan.' : 'FAQ diaktifkan.'
                      )
                    }
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border transition-colors ${
                      row.active
                        ? 'bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100'
                        : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                    }`}
                    title="Klik untuk aktif/nonaktifkan FAQ"
                  >
                    {row.active ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>

                <h2 className="text-base font-bold text-gray-900">{row.pertanyaan}</h2>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {row.jawaban}
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  className="p-2.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-30 min-h-11"
                  title="Naikkan urutan"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === filteredItems.length - 1}
                  className="p-2.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-30 min-h-11"
                  title="Turunkan urutan"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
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
                  aria-label="Hapus FAQ"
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
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editing ? 'Edit FAQ Warga' : 'Tambah FAQ Baru'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Kategori</label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                  >
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">+ Kategori Lainnya (Custom)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Urutan Tampil</label>
                  <input
                    type="number"
                    min={1}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
              </div>

              {kategori === '__custom__' && (
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">
                    Nama Kategori Custom
                  </label>
                  <input
                    type="text"
                    required
                    value={customKategori}
                    onChange={(e) => setCustomKategori(e.target.value)}
                    placeholder="Contoh: Bank Sampah"
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Pertanyaan</label>
                <input
                  type="text"
                  required
                  value={pertanyaan}
                  onChange={(e) => setPertanyaan(e.target.value)}
                  placeholder="Contoh: Apakah saya harus membuat akun untuk melapor?"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Jawaban</label>
                <textarea
                  rows={4}
                  required
                  value={jawaban}
                  onChange={(e) => setJawaban(e.target.value)}
                  placeholder="Tulis jawaban yang jelas dan ringkas untuk warga..."
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showOnHome}
                    onChange={(e) => setShowOnHome(e.target.checked)}
                    className="w-4 h-4 rounded text-brand"
                  />
                  <span>Tampilkan di Beranda (Halaman Utama Website Masyarakat)</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 rounded text-brand"
                  />
                  <span>Aktif (Ditampilkan ke Publik)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold min-h-11"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Simpan FAQ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
