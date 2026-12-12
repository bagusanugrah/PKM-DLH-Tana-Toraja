'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AnalogTimeRangePicker } from '../../../components/AnalogTimeRangePicker';
import {
  CUSTOM_HARI_VALUE,
  DAYS_ORDER,
  DEFAULT_TIME_RANGE,
  HARI_PRESET_OPTIONS,
  formatCanonicalDays,
  formatJamRange,
  isPresetHariValue,
  isValidTimeRange,
  parseDaysFromHariString,
  parseJamRange,
  type DayName,
  type TimeRangeValue,
} from '../../../lib/schedule-format';

interface ScheduleRow {
  id: string;
  kecamatan: string;
  wilayah: string;
  hari: string;
  jam: string;
  titik_kumpul: string;
  active: boolean;
}

export default function JadwalAdminPage() {
  const [items, setItems] = useState<ScheduleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleRow | null>(null);

  const [kecamatan, setKecamatan] = useState('');
  const [wilayah, setWilayah] = useState('');
  const [hariSelect, setHariSelect] = useState<string>(HARI_PRESET_OPTIONS[0].value);
  const [customDays, setCustomDays] = useState<DayName[]>(['Senin', 'Kamis']);
  const [timeRange, setTimeRange] = useState<TimeRangeValue>({ ...DEFAULT_TIME_RANGE });
  const [titikKumpul, setTitikKumpul] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/schedules');
      const json = await res.json();
      if (res.ok) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resolvedHari =
    hariSelect === CUSTOM_HARI_VALUE ? formatCanonicalDays(customDays) : hariSelect;
  const resolvedJam = formatJamRange(timeRange);

  const openNew = () => {
    setEditing(null);
    setKecamatan('');
    setWilayah('');
    setHariSelect('Senin, Rabu, Jumat');
    setCustomDays(['Senin', 'Rabu', 'Jumat']);
    setTimeRange({ ...DEFAULT_TIME_RANGE });
    setTitikKumpul('');
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: ScheduleRow) => {
    setEditing(row);
    setKecamatan(row.kecamatan);
    setWilayah(row.wilayah);

    const parsedDays = parseDaysFromHariString(row.hari);
    const canonical = formatCanonicalDays(parsedDays);
    if (canonical && isPresetHariValue(canonical)) {
      setHariSelect(canonical);
      setCustomDays(parsedDays);
    } else if (parsedDays.length > 0) {
      setHariSelect(CUSTOM_HARI_VALUE);
      setCustomDays(parsedDays);
    } else {
      setHariSelect(HARI_PRESET_OPTIONS[0].value);
      setCustomDays(['Senin', 'Rabu', 'Jumat']);
    }

    setTimeRange(parseJamRange(row.jam));
    setTitikKumpul(row.titik_kumpul);
    setActive(row.active);
    setFormError(null);
    setModalOpen(true);
  };

  const toggleCustomDay = (day: DayName) => {
    setCustomDays((prev) => {
      const exists = prev.includes(day);
      const next = exists ? prev.filter((d) => d !== day) : [...prev, day];
      return DAYS_ORDER.filter((d) => next.includes(d));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!resolvedHari) {
      setFormError('Pilih minimal 1 hari pengangkutan sampah.');
      return;
    }

    if (!isValidTimeRange(timeRange)) {
      setFormError('Jam selesai pengangkutan harus lebih akhir daripada jam mulai.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kecamatan,
        wilayah,
        hari: resolvedHari,
        jam: resolvedJam,
        titik_kumpul: titikKumpul,
        active,
      };
      const url = editing ? `/api/admin/schedules/${editing.id}` : '/api/admin/schedules';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setModalOpen(false);
        setToast(editing ? 'Jadwal berhasil diperbarui.' : 'Jadwal baru ditambahkan.');
        setTimeout(() => setToast(null), 3000);
        await load();
      } else {
        setFormError(json.error || 'Gagal menyimpan jadwal.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: ScheduleRow) => {
    if (!confirm(`Hapus jadwal ${row.wilayah}?`)) return;
    const res = await fetch(`/api/admin/schedules/${row.id}`, { method: 'DELETE' });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== row.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Manajemen Jadwal Angkut Sampah
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Perubahan di sini langsung sinkron ke halaman Informasi di Website Masyarakat.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11 shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Jadwal</span>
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
          <span>Memuat jadwal...</span>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {items.map((row) => (
              <div
                key={row.id}
                className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-brand uppercase">
                    Kec. {row.kecamatan}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      row.active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {row.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="font-bold text-gray-900 text-sm">{row.wilayah}</p>
                <p className="text-xs text-gray-600">
                  {row.hari} &bull; {row.jam}
                </p>
                <p className="text-xs text-gray-600">Titik: {row.titik_kumpul}</p>
                <div className="pt-2 border-t border-gray-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-gray-300 text-xs font-semibold min-h-11"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    className="px-3 py-2 rounded-lg border border-red-200 text-red-700 min-h-11"
                    aria-label="Hapus"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-sm divide-y divide-gray-200">
              <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-700">
                <tr>
                  <th className="px-4 py-3.5">Kecamatan</th>
                  <th className="px-4 py-3.5">Wilayah</th>
                  <th className="px-4 py-3.5">Hari &amp; Jam</th>
                  <th className="px-4 py-3.5">Titik Kumpul</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3.5 font-semibold text-gray-900 whitespace-nowrap">
                      {row.kecamatan}
                    </td>
                    <td className="px-4 py-3.5 text-gray-800">{row.wilayah}</td>
                    <td className="px-4 py-3.5 text-gray-700">
                      <span className="block font-medium">{row.hari}</span>
                      <span className="text-xs text-gray-500">{row.jam}</span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-700">{row.titik_kumpul}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          row.active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {row.active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="p-2 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700"
                          aria-label="Edit jadwal"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          className="p-2 rounded-lg border border-red-200 hover:bg-red-50 text-red-700"
                          aria-label="Hapus jadwal"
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

      {/* Modal Add / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between z-10">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editing ? 'Edit Jadwal Angkut' : 'Tambah Jadwal Angkut Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
                aria-label="Tutup modal"
              >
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
                <label className="block text-sm font-bold text-gray-800 mb-1">Kecamatan</label>
                <input
                  type="text"
                  required
                  value={kecamatan}
                  onChange={(e) => setKecamatan(e.target.value)}
                  placeholder="Contoh: Makale"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Wilayah / Kelurahan / Lembang
                </label>
                <input
                  type="text"
                  required
                  value={wilayah}
                  onChange={(e) => setWilayah(e.target.value)}
                  placeholder="Contoh: Kelurahan Pantan (Jl. Pongtiku)"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>

              {/* Hari Angkut Dropdown + Multi-day Custom Selector */}
              <div className="space-y-2">
                <label
                  htmlFor="hari-angkut-select"
                  className="block text-sm font-bold text-gray-800"
                >
                  Hari Angkut
                </label>
                <select
                  id="hari-angkut-select"
                  value={hariSelect}
                  onChange={(e) => {
                    const next = e.target.value;
                    setHariSelect(next);
                    if (next !== CUSTOM_HARI_VALUE) {
                      setCustomDays(parseDaysFromHariString(next));
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                >
                  {HARI_PRESET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value={CUSTOM_HARI_VALUE}>
                    + Pilih Kombinasi Hari Lainnya...
                  </option>
                </select>

                {hariSelect === CUSTOM_HARI_VALUE && (
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {DAYS_ORDER.map((day) => {
                        const picked = customDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleCustomDay(day)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                              picked
                                ? 'bg-brand border-brand text-white shadow-sm'
                                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-gray-600">
                      Format tersimpan:{' '}
                      <strong className="text-gray-900">
                        {resolvedHari || 'Belum ada hari dipilih'}
                      </strong>
                    </p>
                  </div>
                )}
              </div>

              {/* Jam Pengangkutan Analog Clock Range Selector */}
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-gray-800">
                  Jam Pengangkutan
                </label>
                <AnalogTimeRangePicker value={timeRange} onChange={setTimeRange} />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">
                  Titik Kumpul Sampah
                </label>
                <input
                  type="text"
                  required
                  value={titikKumpul}
                  onChange={(e) => setTitikKumpul(e.target.value)}
                  placeholder="Contoh: Bak TPS Dekat Bundaran Kolam Makale"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 rounded text-brand"
                />
                <span>Tampilkan di Web Masyarakat (Aktif)</span>
              </label>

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
