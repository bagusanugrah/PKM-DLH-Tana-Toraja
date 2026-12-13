'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, CheckCircle2, Globe, FileText } from 'lucide-react';
import { DynamicListInput } from '../../../components/DynamicListInput';
import { OnlineServiceBuilder } from '../../../components/OnlineServiceBuilder';
import { ServiceFormulirUploader } from '../../../components/ServiceFormulirUploader';
import {
  normalizeServiceFormulirFiles,
  type ServiceFormFile,
  type ServiceStepConfig,
} from '../../../lib/service-types';
import {
  BIAYA_MODE_OPTIONS,
  CUSTOM_LAMA_VALUE,
  LAMA_PROSES_PRESETS,
  LAMA_UNIT_OPTIONS,
  ONLINE_SERVICE_TEMPAT,
  formatBiayaValue,
  formatLamaProsesValue,
  formatRupiahDigits,
  parseBiayaValue,
  parseLamaProsesValue,
  type BiayaMode,
  type LamaUnit,
} from '../../../lib/service-format';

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
  formulir_files?: ServiceFormFile[];
  service_mode: 'static' | 'online';
  requires_result_document: boolean;
  online_steps: ServiceStepConfig[];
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
  const [biayaMode, setBiayaMode] = useState<BiayaMode>('gratis');
  const [biayaAmount, setBiayaAmount] = useState('');
  const [lamaPreset, setLamaPreset] = useState('3 hari kerja');
  const [lamaCustomCount, setLamaCustomCount] = useState('');
  const [lamaCustomUnit, setLamaCustomUnit] = useState<LamaUnit>('hari kerja');
  const [tempat, setTempat] = useState('');
  const [formulirFiles, setFormulirFiles] = useState<ServiceFormFile[]>([]);

  // Mode statis vs layanan online custom
  const [serviceMode, setServiceMode] = useState<'static' | 'online'>('static');
  const [requiresResultDoc, setRequiresResultDoc] = useState(true);
  const [onlineSteps, setOnlineSteps] = useState<ServiceStepConfig[]>([]);

  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const unsavedFormulirUrlsRef = useRef<Set<string>>(new Set());

  const deleteUnsavedFormulirUrls = (urls: string[]) => {
    const clean = urls.filter(Boolean);
    if (clean.length === 0) return;
    void fetch('/api/admin/services/upload-formulir', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: clean }),
    }).catch(() => null);
  };

  const handleTrackUploadedUrl = (url: string) => {
    unsavedFormulirUrlsRef.current.add(url);
  };

  const handleDiscardUploadedUrl = (url: string) => {
    if (unsavedFormulirUrlsRef.current.has(url)) {
      unsavedFormulirUrlsRef.current.delete(url);
      deleteUnsavedFormulirUrls([url]);
    }
  };

  const closeModalDiscardUnsaved = () => {
    const remaining = Array.from(unsavedFormulirUrlsRef.current);
    unsavedFormulirUrlsRef.current.clear();
    if (remaining.length > 0) {
      deleteUnsavedFormulirUrls(remaining);
    }
    setModalOpen(false);
  };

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

  const resolvedBiaya = formatBiayaValue(biayaMode, biayaAmount);
  const resolvedLamaProses = formatLamaProsesValue(
    lamaPreset,
    lamaCustomCount,
    lamaCustomUnit
  );

  const openNew = () => {
    unsavedFormulirUrlsRef.current.clear();
    setEditing(null);
    setNama('');
    setDeskripsi('');
    setSyaratList(['']);
    setAlurList(['']);
    setBiayaMode('gratis');
    setBiayaAmount('');
    setLamaPreset('3 hari kerja');
    setLamaCustomCount('');
    setLamaCustomUnit('hari kerja');
    setTempat('');
    setFormulirFiles([]);
    setServiceMode('static');
    setRequiresResultDoc(true);
    setOnlineSteps([]);
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: ServiceRow) => {
    unsavedFormulirUrlsRef.current.clear();
    setEditing(row);
    setNama(row.nama);
    setDeskripsi(row.deskripsi);
    setSyaratList(Array.isArray(row.syarat) && row.syarat.length > 0 ? row.syarat : ['']);
    setAlurList(Array.isArray(row.alur) && row.alur.length > 0 ? row.alur : ['']);

    const parsedBiaya = parseBiayaValue(row.biaya);
    setBiayaMode(parsedBiaya.mode);
    setBiayaAmount(parsedBiaya.amountDigits);

    const parsedLama = parseLamaProsesValue(row.lama_proses);
    setLamaPreset(parsedLama.preset);
    setLamaCustomCount(parsedLama.customCount);
    setLamaCustomUnit(parsedLama.customUnit);

    setTempat(
      row.service_mode === 'online' &&
        (!row.tempat || row.tempat.toLowerCase().startsWith('online'))
        ? ''
        : row.tempat
    );
    setFormulirFiles(
      normalizeServiceFormulirFiles(row.formulir_files, row.formulir_url, row.formulir_nama)
    );
    setServiceMode(row.service_mode === 'online' ? 'online' : 'static');
    setRequiresResultDoc(Boolean(row.requires_result_document));
    setOnlineSteps(Array.isArray(row.online_steps) ? row.online_steps : []);
    setActive(row.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (biayaMode === 'paid' && (!biayaAmount || Number(biayaAmount) <= 0)) {
      setFormError('Masukkan nominal tarif biaya dalam angka lebih dari Rp 0.');
      return;
    }

    if (!resolvedBiaya) {
      setFormError('Pilih atau lengkapi biaya layanan terlebih dahulu.');
      return;
    }

    if (!resolvedLamaProses) {
      setFormError('Lama proses wajib diisi minimal 1.');
      return;
    }

    const resolvedTempat =
      serviceMode === 'online' ? ONLINE_SERVICE_TEMPAT : tempat.trim();

    if (serviceMode === 'static' && !resolvedTempat) {
      setFormError('Tempat pengajuan wajib diisi untuk layanan info statis.');
      return;
    }

    setSaving(true);
    try {
      const cleanedFiles = formulirFiles
        .map((f) => ({
          ...f,
          url: f.url.trim(),
          label: f.label.trim() || f.fileName || 'Unduh Formulir Layanan',
        }))
        .filter((f) => Boolean(f.url));

      const payload = {
        nama,
        deskripsi,
        syarat: syaratList.map((s) => s.trim()).filter(Boolean),
        alur: alurList.map((s) => s.trim()).filter(Boolean),
        biaya: resolvedBiaya,
        lama_proses: resolvedLamaProses,
        tempat: resolvedTempat,
        formulir_files: cleanedFiles,
        formulir_url: cleanedFiles[0]?.url || null,
        formulir_nama: cleanedFiles[0]?.label || null,
        service_mode: serviceMode,
        requires_result_document: serviceMode === 'online' ? requiresResultDoc : false,
        online_steps: serviceMode === 'online' ? onlineSteps : [],
        active,
      };
      const url = editing ? `/api/admin/services/${editing.id}` : '/api/admin/services';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        unsavedFormulirUrlsRef.current.clear();
        setModalOpen(false);
        setToast(editing ? 'Layanan berhasil diperbarui.' : 'Layanan baru ditambahkan.');
        setTimeout(() => setToast(null), 3000);
        await load();
      } else {
        setFormError(json.error || 'Gagal menyimpan layanan.');
      }
    } catch {
      setFormError('Gagal terhubung ke server.');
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
            Pilih mode <strong>Info Statis</strong> (tampil di halaman Layanan web publik) atau <strong>Layanan Online Custom</strong> agar masyarakat dapat mendaftar langsung di Dashboard Warga.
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
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${row.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                    {row.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                  {row.service_mode === 'online' ? (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-100 text-blue-800">
                      <Globe className="w-3 h-3" />
                      Layanan Online ({(row.online_steps || []).length} Tahap)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold bg-gray-100 text-gray-700">
                      <FileText className="w-3 h-3" />
                      Info Statis
                    </span>
                  )}
                  {(row.formulir_files?.length || (row.formulir_url ? 1 : 0)) > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-900">
                      {row.formulir_files?.length || 1} Berkas Unduhan
                    </span>
                  )}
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
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between z-10">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editing ? 'Edit Layanan Publik' : 'Tambah Layanan Publik'}
              </h2>
              <button type="button" onClick={closeModalDiscardUnsaved} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Pilihan Mode Layanan */}
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                <span className="block text-sm font-extrabold text-gray-900">
                  Mode Penyelenggaraan Layanan
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setServiceMode('static')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                      serviceMode === 'static'
                        ? 'border-brand bg-white shadow-sm'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-sm font-bold text-gray-900 block">
                      Info Statis Saja
                    </span>
                    <span className="text-xs text-gray-600 mt-0.5 block">
                      Hanya tampil sebagai informasi syarat &amp; alur di halaman web masyarakat (pengajuan dilakukan langsung di loket).
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceMode('online')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                      serviceMode === 'online'
                        ? 'border-brand bg-white shadow-sm'
                        : 'border-gray-200 bg-white/60 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-sm font-bold text-brand block">
                      Layanan Online (Full Custom)
                    </span>
                    <span className="text-xs text-gray-600 mt-0.5 block">
                      Info tampil di web + warga bisa daftar online di Dashboard dengan alur &amp; formulir custom, chat admin, serta unduh surat hasil.
                    </span>
                  </button>
                </div>
              </div>

              {/* Informasi Dasar Layanan (muncul di web masyarakat untuk kedua mode) */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Nama Layanan</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Penerbitan Surat Pernyataan Pengelolaan Lingkungan (SPPL)"
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Contoh: Layanan pengajuan dan penerbitan dokumen lingkungan resmi bagi pelaku usaha atau kegiatan."
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                  />
                </div>

                <div className="space-y-5 pt-1">
                  <DynamicListInput
                    label="Syarat Berkas (Tampil di Web Informasi Layanan)"
                    helperText="Isi satu syarat per kotak, lalu klik Tambah Syarat untuk menambahkan poin berikutnya."
                    items={syaratList}
                    onChange={setSyaratList}
                    placeholder="Contoh: Fotokopi KTP pemohon"
                    addLabel="Tambah Syarat"
                  />
                  <DynamicListInput
                    label="Alur Ringkas (Tampil di Web Informasi Layanan)"
                    helperText="Urutan langkah ringkas dari awal hingga selesai."
                    items={alurList}
                    onChange={setAlurList}
                    placeholder="Contoh: Pemohon menyerahkan berkas"
                    addLabel="Tambah Langkah Alur"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  {/* Biaya Layanan Terstandar */}
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                    <label
                      htmlFor="layanan-biaya-select"
                      className="block text-sm font-bold text-gray-800"
                    >
                      Biaya Layanan
                    </label>
                    <select
                      id="layanan-biaya-select"
                      value={biayaMode}
                      onChange={(e) => setBiayaMode(e.target.value as BiayaMode)}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                    >
                      {BIAYA_MODE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {biayaMode === 'paid' && (
                      <div className="flex items-stretch rounded-lg border border-gray-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-brand/25 focus-within:border-brand min-h-11">
                        <span className="px-3 bg-gray-100 border-r border-gray-300 text-sm font-extrabold text-gray-800 flex items-center select-none">
                          Rp
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={formatRupiahDigits(biayaAmount)}
                          onChange={(e) =>
                            setBiayaAmount(
                              e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12)
                            )
                          }
                          placeholder="50.000"
                          aria-label="Nominal biaya dalam Rupiah"
                          className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono font-bold text-gray-900 focus:outline-none"
                        />
                      </div>
                    )}

                    <p className="text-[11px] text-gray-600">
                      Tampil: <strong className="text-gray-900">{resolvedBiaya || '-'}</strong>
                    </p>
                  </div>

                  {/* Lama Proses Terstandar */}
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                    <label
                      htmlFor="layanan-lama-select"
                      className="block text-sm font-bold text-gray-800"
                    >
                      Lama Proses
                    </label>
                    <select
                      id="layanan-lama-select"
                      value={lamaPreset}
                      onChange={(e) => setLamaPreset(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                    >
                      {LAMA_PROSES_PRESETS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                      <option value={CUSTOM_LAMA_VALUE}>
                        + Atur Angka &amp; Satuan Lainnya...
                      </option>
                    </select>

                    {lamaPreset === CUSTOM_LAMA_VALUE && (
                      <div className="grid grid-cols-[100px_1fr] gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={lamaCustomCount}
                          onChange={(e) =>
                            setLamaCustomCount(
                              e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 3)
                            )
                          }
                          placeholder="3"
                          aria-label="Jumlah angka lama proses"
                          className="px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-mono font-bold text-center min-h-11"
                        />
                        <select
                          value={lamaCustomUnit}
                          onChange={(e) => setLamaCustomUnit(e.target.value as LamaUnit)}
                          aria-label="Satuan lama proses"
                          className="px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                        >
                          {LAMA_UNIT_OPTIONS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <p className="text-[11px] text-gray-600">
                      Tampil: <strong className="text-gray-900">{resolvedLamaProses || '-'}</strong>
                    </p>
                  </div>
                </div>
                {serviceMode === 'static' ? (
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">
                      Tempat Pengajuan
                    </label>
                    <input
                      type="text"
                      required
                      value={tempat}
                      onChange={(e) => setTempat(e.target.value)}
                      placeholder="Contoh: Loket Pelayanan DLH Tana Toraja"
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-brand-surface border border-brand/20 flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-xs font-extrabold uppercase tracking-wider text-brand">
                        Tempat Pengajuan (Otomatis Online)
                      </span>
                      <span className="text-sm font-bold text-gray-900 mt-0.5 block">
                        {ONLINE_SERVICE_TEMPAT}
                      </span>
                    </div>
                    <Globe className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
                  </div>
                )}
                <ServiceFormulirUploader
                  files={formulirFiles}
                  onChange={setFormulirFiles}
                  onTrackUploadedUrl={handleTrackUploadedUrl}
                  onDiscardUploadedUrl={handleDiscardUploadedUrl}
                />
              </div>

              {formError && (
                <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  {formError}
                </div>
              )}

              {/* Online Service Custom Builder (Hanya jika mode === 'online') */}
              {serviceMode === 'online' && (
                <div className="space-y-4 pt-2 border-t border-gray-200">
                  <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-semibold text-emerald-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requiresResultDoc}
                      onChange={(e) => setRequiresResultDoc(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded text-brand"
                    />
                    <span>
                      Layanan ini menerbitkan surat / dokumen hasil (admin dapat mengunggah file surat resmi saat menyetujui pengajuan untuk diunduh warga).
                    </span>
                  </label>

                  <OnlineServiceBuilder steps={onlineSteps} onChange={setOnlineSteps} />
                </div>
              )}

              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 rounded text-brand" />
                <span>Tampilkan di Website Masyarakat (Aktif)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={closeModalDiscardUnsaved} className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold min-h-11">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Simpan Layanan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
