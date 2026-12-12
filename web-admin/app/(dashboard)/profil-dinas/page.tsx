'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Loader2,
  CheckCircle2,
  Save,
  MapPin,
  Navigation,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { AnalogTimeRangePicker } from '../../../components/AnalogTimeRangePicker';
import { DynamicListInput } from '../../../components/DynamicListInput';
import { HariSelectField } from '../../../components/HariSelectField';
import { OrgStructureEditor } from '../../../components/OrgStructureEditor';
import { normalizeOrgNodes, type PejabatNode } from '../../../lib/org-structure';
import {
  CUSTOM_HARI_VALUE,
  DAYS_ORDER,
  EVERYDAY_VALUE,
  OPERATIONAL_HARI_OPTIONS,
  formatOfficeJamLayanan,
  isValidTimeRange,
  parseOfficeJamLayanan,
  resolveOperationalDaySelection,
  type DayName,
  type TimeRangeValue,
} from '../../../lib/schedule-format';

const LocationPickerMap = dynamic(
  () => import('../../../components/LocationPickerMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-56 sm:h-64 rounded-lg border border-gray-300 bg-gray-100 flex items-center justify-center text-xs text-gray-600">
        Memuat peta interaktif kantor...
      </div>
    ),
  }
);

export default function ProfilDinasAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [namaDinas, setNamaDinas] = useState('Dinas Lingkungan Hidup Kabupaten Tana Toraja');
  const [alamat, setAlamat] = useState('');
  const [kantorLat, setKantorLat] = useState(-3.1032);
  const [kantorLng, setKantorLng] = useState(119.8517);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [hariLayananSelect, setHariLayananSelect] = useState<string>('Senin–Jumat');
  const [hariLayananCustom, setHariLayananCustom] = useState<DayName[]>([
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
  ]);
  const [jamLayananRange, setJamLayananRange] = useState<TimeRangeValue>({
    startHour: 8,
    startMinute: 0,
    endHour: 16,
    endMinute: 0,
  });
  const [telepon, setTelepon] = useState('');
  const [emailPublik, setEmailPublik] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [enableWhatsapp, setEnableWhatsapp] = useState(true);
  const [facebookUrl, setFacebookUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [tentangKami, setTentangKami] = useState('');
  const [visi, setVisi] = useState('');
  const [misiList, setMisiList] = useState<string[]>(['']);
  const [tugasList, setTugasList] = useState<string[]>(['']);
  const [pejabatNodes, setPejabatNodes] = useState<PejabatNode[]>(() => normalizeOrgNodes([]));

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((json) => {
        const d = json.data;
        if (d) {
          setNamaDinas(d.nama_dinas || 'Dinas Lingkungan Hidup Kabupaten Tana Toraja');
          setAlamat(d.alamat || '');
          setKantorLat(Number.isFinite(Number(d.kantor_lat)) ? Number(d.kantor_lat) : -3.1032);
          setKantorLng(Number.isFinite(Number(d.kantor_lng)) ? Number(d.kantor_lng) : 119.8517);
          const parsedJam = parseOfficeJamLayanan(d.jam_layanan || '');
          setHariLayananSelect(parsedJam.hariSelect);
          setHariLayananCustom(parsedJam.customDays);
          setJamLayananRange(parsedJam.timeRange);
          setTelepon(d.telepon || '');
          setEmailPublik(d.email_publik || '');
          setWhatsapp(d.whatsapp || '');
          setEnableWhatsapp(d.enable_whatsapp !== undefined ? Boolean(d.enable_whatsapp) : true);
          setFacebookUrl(d.facebook_url || '');
          setInstagramUrl(d.instagram_url || '');
          setYoutubeUrl(d.youtube_url || '');
          setTentangKami(d.tentang_kami || '');
          setVisi(d.visi || '');
          setMisiList(Array.isArray(d.misi) && d.misi.length > 0 ? d.misi : ['']);
          setTugasList(
            Array.isArray(d.tugas_pokok) && d.tugas_pokok.length > 0 ? d.tugas_pokok : ['']
          );
          setPejabatNodes(normalizeOrgNodes(d.pejabat));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Browser Anda tidak mendukung fitur GPS.');
      return;
    }
    setErrorMsg(null);
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setKantorLat(Number(pos.coords.latitude.toFixed(6)));
        setKantorLng(Number(pos.coords.longitude.toFixed(6)));
        setGpsLoading(false);
      },
      () => {
        setErrorMsg('Gagal membaca lokasi GPS perangkat. Pastikan izin lokasi diaktifkan atau klik titik langsung di peta.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const resolvedHariLayananLabel = resolveOperationalDaySelection(
    hariLayananSelect,
    hariLayananCustom
  );
  const resolvedJamLayanan = formatOfficeJamLayanan(
    hariLayananSelect,
    hariLayananCustom,
    jamLayananRange
  );

  const toggleCustomHariLayanan = (day: DayName) => {
    setHariLayananCustom((prev) => {
      const exists = prev.includes(day);
      const next = exists ? prev.filter((d) => d !== day) : [...prev, day];
      return DAYS_ORDER.filter((d) => next.includes(d));
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setToast(null);
    setErrorMsg(null);

    if (hariLayananSelect === CUSTOM_HARI_VALUE && hariLayananCustom.length === 0) {
      setErrorMsg('Pilih minimal 1 hari layanan kantor.');
      return;
    }

    if (!isValidTimeRange(jamLayananRange)) {
      setErrorMsg('Jam selesai layanan kantor harus lebih akhir daripada jam mulai.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_dinas: namaDinas,
          alamat,
          kantor_lat: kantorLat,
          kantor_lng: kantorLng,
          jam_layanan: resolvedJamLayanan,
          telepon,
          email_publik: emailPublik,
          whatsapp,
          enable_whatsapp: enableWhatsapp,
          facebook_url: facebookUrl,
          instagram_url: instagramUrl,
          youtube_url: youtubeUrl,
          tentang_kami: tentangKami,
          visi,
          misi: misiList.map((s) => s.trim()).filter(Boolean),
          tugas_pokok: tugasList.map((s) => s.trim()).filter(Boolean),
          pejabat: pejabatNodes.map((p) => ({
            ...p,
            jabatan: p.jabatan.trim(),
            nama: p.nama.trim(),
            sublabel: (p.sublabel || '').trim(),
          })),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setToast('Pengaturan kontak, lokasi peta, & profil dinas berhasil disimpan.');
        setTimeout(() => setToast(null), 3500);
      } else {
        setErrorMsg(json.error || 'Gagal menyimpan pengaturan dinas.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
        <Loader2 className="w-5 h-5 animate-spin text-brand" />
        <span>Memuat pengaturan dinas...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Profil &amp; Kontak Resmi Dinas
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Informasi di sini tampil pada Header, Footer, Halaman Profil, dan Kebijakan Privasi Website Masyarakat.
        </p>
      </div>

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{toast}</span>
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-300 text-sm text-red-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
        <h2 className="text-base font-bold text-gray-900 border-b pb-2">Kontak &amp; Media Sosial</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1">Alamat Kantor</label>
            <input type="text" required value={alamat} onChange={(e) => setAlamat(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div className="sm:col-span-2 p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <HariSelectField
                id="profil-hari-layanan-select"
                label="Hari Layanan Kantor"
                options={OPERATIONAL_HARI_OPTIONS}
                selectedValue={hariLayananSelect}
                onSelectValue={(next, nextCustom) => {
                  setHariLayananSelect(next);
                  if (next === EVERYDAY_VALUE) {
                    setHariLayananCustom([...DAYS_ORDER]);
                  } else if (nextCustom) {
                    setHariLayananCustom(nextCustom);
                  }
                }}
                customDays={hariLayananCustom}
                onToggleCustomDay={toggleCustomHariLayanan}
                previewText={
                  resolvedHariLayananLabel === EVERYDAY_VALUE
                    ? 'Setiap Hari'
                    : resolvedHariLayananLabel
                }
              />

              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-gray-800">Jam Layanan Kantor</label>
                <AnalogTimeRangePicker value={jamLayananRange} onChange={setJamLayananRange} />
              </div>
            </div>

            <p className="text-xs text-gray-600">
              Format tampil di Web Masyarakat:{' '}
              <strong className="font-mono text-gray-900">{resolvedJamLayanan}</strong>
            </p>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Telepon Kantor</label>
            <input type="text" required value={telepon} onChange={(e) => setTelepon(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Email Publik Dinas (Footer &amp; Profil)</label>
            <input type="email" required value={emailPublik} onChange={(e) => setEmailPublik(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Nomor WhatsApp (awalan 62)</label>
            <input type="text" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
            <label className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={enableWhatsapp}
                onChange={(e) => setEnableWhatsapp(e.target.checked)}
                className="w-4 h-4 rounded text-brand"
              />
              <span>Tampilkan tombol WhatsApp di halaman Pengaduan Masyarakat</span>
            </label>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Facebook URL</label>
            <input type="url" value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Instagram URL</label>
            <input type="url" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1">YouTube URL</label>
            <input type="url" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>

          <div className="sm:col-span-2 p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-gray-900">
                  <MapPin className="w-4 h-4 text-brand" />
                  Titik Koordinat Lokasi Kantor di Peta (Custom)
                </span>
                <p className="text-xs text-gray-600 mt-0.5">
                  Klik titik pada peta, seret pin hijau, gunakan GPS perangkat, atau isi angka Latitude/Longitude langsung. Pin ini tampil di halaman Profil &amp; tombol Google Maps warga.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  disabled={gpsLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-xs font-bold text-gray-800 min-h-10"
                >
                  {gpsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5 text-brand" />
                  )}
                  <span>Pakai GPS Saat Ini</span>
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${kantorLat},${kantorLng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-brand/10 hover:bg-brand/20 text-brand text-xs font-bold min-h-10"
                >
                  <span>Cek di Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <LocationPickerMap
              lat={kantorLat}
              lng={kantorLng}
              onChange={(lat, lng) => {
                setKantorLat(lat);
                setKantorLng(lng);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Latitude Kantor</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={kantorLat}
                  onChange={(e) => setKantorLat(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-mono min-h-10"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Longitude Kantor</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={kantorLng}
                  onChange={(e) => setKantorLng(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm font-mono min-h-10"
                />
              </div>
            </div>
          </div>
        </div>

        <h2 className="text-base font-bold text-gray-900 border-b pb-2 pt-3">Profil, Visi &amp; Misi</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Tentang Dinas</label>
            <textarea rows={3} value={tentangKami} onChange={(e) => setTentangKami(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Visi</label>
            <textarea rows={2} value={visi} onChange={(e) => setVisi(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
          </div>
          <div className="space-y-6 pt-2">
            <DynamicListInput
              label="Misi Dinas"
              helperText="Tambahkan poin misi satu per satu."
              items={misiList}
              onChange={setMisiList}
              placeholder="Tulis poin misi dinas"
              addLabel="Tambah Poin Misi"
            />
            <DynamicListInput
              label="Tugas Pokok &amp; Fungsi"
              helperText="Tambahkan poin tugas pokok & fungsi satu per satu."
              items={tugasList}
              onChange={setTugasList}
              placeholder="Tulis poin tugas pokok & fungsi"
              addLabel="Tambah Tugas Pokok"
            />
          </div>
        </div>

        <h2 className="text-base font-bold text-gray-900 border-b pb-2 pt-3">
          Pimpinan, Pejabat Struktural &amp; Bagan Struktur Organisasi
        </h2>
        <OrgStructureEditor
          nodes={pejabatNodes}
          orgName={namaDinas}
          onChange={setPejabatNodes}
        />

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11 shadow-sm"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Pengaturan Dinas</span>
          </button>
        </div>
      </form>
    </div>
  );
}
