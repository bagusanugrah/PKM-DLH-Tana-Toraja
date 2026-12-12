'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  CheckCircle2,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { AnalogTimeRangePicker } from '../../../components/AnalogTimeRangePicker';
import { HariSelectField } from '../../../components/HariSelectField';
import {
  CUSTOM_HARI_VALUE,
  DAYS_ORDER,
  EVERYDAY_VALUE,
  OPERATIONAL_HARI_OPTIONS,
  formatLocationJamBuka,
  isValidTimeRange,
  parseLocationJamBuka,
  resolveOperationalDaySelection,
  type DayName,
  type TimeRangeValue,
} from '../../../lib/schedule-format';

const LocationPickerMap = dynamic(() => import('../../../components/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-56 bg-gray-100 rounded-lg flex items-center justify-center text-xs text-gray-500">
      Memuat peta koordinat...
    </div>
  ),
});

interface LocationRow {
  id: string;
  nama: string;
  jenis: 'TPS' | 'TPS3R' | 'Bank Sampah';
  alamat: string;
  jam_buka: string;
  lat: number;
  lng: number;
  active: boolean;
}

export default function LokasiAdminPage() {
  const [items, setItems] = useState<LocationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LocationRow | null>(null);

  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<LocationRow['jenis']>('TPS');
  const [alamat, setAlamat] = useState('');
  const [hariSelect, setHariSelect] = useState<string>(EVERYDAY_VALUE);
  const [customDays, setCustomDays] = useState<DayName[]>([...DAYS_ORDER]);
  const [timeRange, setTimeRange] = useState<TimeRangeValue>({
    startHour: 6,
    startMinute: 0,
    endHour: 18,
    endMinute: 0,
  });
  const [lat, setLat] = useState(-3.1032);
  const [lng, setLng] = useState(119.8517);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/locations');
      const json = await res.json();
      if (res.ok) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resolvedHariLabel = resolveOperationalDaySelection(hariSelect, customDays);
  const resolvedJamBuka = formatLocationJamBuka(hariSelect, customDays, timeRange);

  const toggleCustomDay = (day: DayName) => {
    setCustomDays((prev) => {
      const exists = prev.includes(day);
      const next = exists ? prev.filter((d) => d !== day) : [...prev, day];
      return DAYS_ORDER.filter((d) => next.includes(d));
    });
  };

  const openNew = () => {
    setEditing(null);
    setNama('');
    setJenis('TPS');
    setAlamat('');
    setHariSelect(EVERYDAY_VALUE);
    setCustomDays([...DAYS_ORDER]);
    setTimeRange({ startHour: 6, startMinute: 0, endHour: 18, endMinute: 0 });
    setLat(-3.1032);
    setLng(119.8517);
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (row: LocationRow) => {
    setEditing(row);
    setNama(row.nama);
    setJenis(row.jenis);
    setAlamat(row.alamat);
    const parsed = parseLocationJamBuka(row.jam_buka);
    setHariSelect(parsed.hariSelect);
    setCustomDays(parsed.customDays);
    setTimeRange(parsed.timeRange);
    setLat(row.lat);
    setLng(row.lng);
    setActive(row.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (hariSelect === CUSTOM_HARI_VALUE && customDays.length === 0) {
      setFormError('Pilih minimal 1 hari operasional fasilitas.');
      return;
    }

    if (!isValidTimeRange(timeRange)) {
      setFormError('Jam selesai operasional harus lebih akhir daripada jam mulai.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nama,
        jenis,
        alamat,
        jam_buka: resolvedJamBuka,
        lat,
        lng,
        active,
      };
      const url = editing ? `/api/admin/locations/${editing.id}` : '/api/admin/locations';
      const method = editing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setModalOpen(false);
        setToast(editing ? 'Titik lokasi berhasil diperbarui.' : 'Titik lokasi baru ditambahkan.');
        setTimeout(() => setToast(null), 3000);
        await load();
      } else {
        setFormError(json.error || 'Gagal menyimpan titik lokasi.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: LocationRow) => {
    if (!confirm(`Hapus lokasi "${row.nama}"?`)) return;
    const res = await fetch(`/api/admin/locations/${row.id}`, { method: 'DELETE' });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== row.id));
  };

  const badgeCls = (j: LocationRow['jenis']) => {
    if (j === 'TPS') return 'bg-red-100 text-red-800';
    if (j === 'TPS3R') return 'bg-emerald-100 text-emerald-800';
    return 'bg-blue-100 text-blue-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Manajemen Lokasi TPS, TPS3R &amp; Bank Sampah
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Titik yang aktif akan tampil otomatis di peta interaktif Website Masyarakat.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11 shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Lokasi</span>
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
          <span>Memuat lokasi...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((row) => (
            <div key={row.id} className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${badgeCls(row.jenis)}`}>
                    {row.jenis}
                  </span>
                  <span className={`text-xs font-semibold ${row.active ? 'text-emerald-700' : 'text-gray-400'}`}>
                    {row.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <h2 className="font-bold text-gray-900 text-base">{row.nama}</h2>
                <p className="text-xs text-gray-600">{row.alamat}</p>
                <p className="text-xs text-gray-700">Jam: {row.jam_buka}</p>
                <p className="text-[11px] font-mono text-gray-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-brand" />
                  {row.lat}, {row.lng}
                </p>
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
                  aria-label="Hapus lokasi"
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
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between z-10">
              <h2 className="text-lg font-extrabold text-gray-900">
                {editing ? 'Edit Titik Lokasi' : 'Tambah Titik Lokasi Baru'}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Nama Lokasi</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="TPS Pasar Sentral Makale"
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Jenis Fasilitas</label>
                  <select
                    value={jenis}
                    onChange={(e) => setJenis(e.target.value as LocationRow['jenis'])}
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm bg-white min-h-11"
                  >
                    <option value="TPS">TPS</option>
                    <option value="TPS3R">TPS3R</option>
                    <option value="Bank Sampah">Bank Sampah</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-1">Alamat Lengkap</label>
                <input
                  type="text"
                  required
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Jl. Pasar Baru, Kelurahan Bombongan, Kec. Makale"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                />
              </div>

              <div className="p-4 rounded-xl bg-gray-50/70 border border-gray-200 space-y-3">
                <HariSelectField
                  id="lokasi-hari-select"
                  label="Hari Operasional"
                  options={OPERATIONAL_HARI_OPTIONS}
                  selectedValue={hariSelect}
                  onSelectValue={(next, nextCustom) => {
                    setHariSelect(next);
                    if (next === EVERYDAY_VALUE) {
                      setCustomDays([...DAYS_ORDER]);
                    } else if (nextCustom) {
                      setCustomDays(nextCustom);
                    }
                  }}
                  customDays={customDays}
                  onToggleCustomDay={toggleCustomDay}
                  previewText={
                    resolvedHariLabel === EVERYDAY_VALUE ? 'Setiap Hari' : resolvedHariLabel
                  }
                />

                <div className="space-y-1.5">
                  <label className="block text-sm font-bold text-gray-800">Jam Operasional</label>
                  <AnalogTimeRangePicker value={timeRange} onChange={setTimeRange} />
                </div>

                <p className="text-xs text-gray-600">
                  Hasil teks tampil:{' '}
                  <strong className="font-mono text-gray-900">{resolvedJamBuka}</strong>
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-800">
                  Pilih Koordinat (Ketuk Peta di Bawah)
                </label>
                <LocationPickerMap
                  lat={lat}
                  lng={lng}
                  onChange={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={lat}
                      onChange={(e) => setLat(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-mono min-h-11"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={lng}
                      onChange={(e) => setLng(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-mono min-h-11"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 rounded text-brand"
                />
                <span>Tampilkan di Peta Masyarakat (Aktif)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold min-h-11">
                  Batal
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Simpan Lokasi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
