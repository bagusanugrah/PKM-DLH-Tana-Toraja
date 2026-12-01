'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import {
  MapPin,
  LocateFixed,
  Search,
  ExternalLink,
  X,
  Loader2,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import {
  TANA_TORAJA_BOUNDS,
  OUTSIDE_TANA_TORAJA_ERROR,
  isWithinTanaToraja,
} from '../lib/toraja-bounds';

const ComplaintMapCanvas = dynamic(() => import('./ComplaintMapCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 sm:h-72 rounded-xl border border-gray-300 bg-gray-100 flex items-center justify-center text-xs text-gray-500">
      Memuat peta pemilih titik lokasi...
    </div>
  ),
});

interface ComplaintMapPickerProps {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number, suggestedAddress?: string) => void;
  onClear: () => void;
}

export function ComplaintMapPicker({
  lat,
  lng,
  onChange,
  onClear,
}: ComplaintMapPickerProps) {
  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [outsideWarning, setOutsideWarning] = useState<string | null>(null);

  const handleRejectOutside = (badLat: number, badLng: number) => {
    setStatusMsg(null);
    setOutsideWarning(
      `${OUTSIDE_TANA_TORAJA_ERROR} (Titik yang dicoba: ${badLat}, ${badLng})`
    );
  };

  const handleUseMyLocation = () => {
    setStatusMsg(null);
    setOutsideWarning(null);
    if (!navigator.geolocation) {
      setStatusMsg('Browser Anda tidak mendukung fitur GPS.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pLat = Number(pos.coords.latitude.toFixed(6));
        const pLng = Number(pos.coords.longitude.toFixed(6));
        if (!isWithinTanaToraja(pLat, pLng)) {
          setOutsideWarning(
            `Lokasi GPS Anda saat ini (${pLat}, ${pLng}) terdeteksi berada di luar wilayah Kabupaten Tana Toraja. Pengaduan hanya melayani area dalam Kabupaten Tana Toraja.`
          );
          setGpsLoading(false);
          return;
        }
        onChange(pLat, pLng);
        setStatusMsg('Lokasi GPS saat ini berhasil ditandai pada peta.');
        setGpsLoading(false);
      },
      () => {
        setStatusMsg('Gagal mengakses GPS. Pastikan izin lokasi diaktifkan atau ketuk peta langsung.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchPlace = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setStatusMsg(null);
    setOutsideWarning(null);
    try {
      const fullQuery = q.toLowerCase().includes('toraja') ? q : `${q}, Tana Toraja`;
      const viewbox = `${TANA_TORAJA_BOUNDS.west},${TANA_TORAJA_BOUNDS.north},${TANA_TORAJA_BOUNDS.east},${TANA_TORAJA_BOUNDS.south}`;
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&viewbox=${viewbox}&bounded=1&q=${encodeURIComponent(fullQuery)}`
      );
      const list = await res.json();
      const matched = Array.isArray(list)
        ? list.find((item) => isWithinTanaToraja(Number(item.lat), Number(item.lon)))
        : null;

      if (matched) {
        const fLat = Number(Number(matched.lat).toFixed(6));
        const fLng = Number(Number(matched.lon).toFixed(6));
        onChange(fLat, fLng, matched.display_name);
        setStatusMsg(`Titik ditemukan: ${matched.display_name}`);
      } else {
        setOutsideWarning(
          'Lokasi tersebut tidak ditemukan di dalam wilayah Kabupaten Tana Toraja. Ketuk langsung area di dalam garis hijau peta.'
        );
      }
    } catch {
      setStatusMsg('Gagal mencari lokasi. Anda tetap bisa mengetuk langsung di dalam garis batas peta.');
    } finally {
      setSearching(false);
    }
  };

  const hasCoords = lat !== null && lng !== null;
  const gmapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    : null;

  return (
    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-red-600" aria-hidden="true" />
            <span>Tandai Titik Lokasi di Peta Wilayah Kabupaten Tana Toraja</span>
          </span>
          <p className="text-xs text-gray-600 mt-0.5">
            Ketuk area <strong>di dalam garis batas hijau (Kabupaten Tana Toraja)</strong> atau geser pin merah. Titik di luar wilayah Tana Toraja otomatis ditolak.
          </p>
        </div>

        {/* Toggle Jalan / Satelit */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-gray-300 w-fit flex-shrink-0">
          <Layers className="w-3.5 h-3.5 text-gray-500 ml-1.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setMapType('roadmap')}
            className={`px-2.5 py-1 rounded text-xs font-bold ${
              mapType === 'roadmap' ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Peta
          </button>
          <button
            type="button"
            onClick={() => setMapType('satellite')}
            className={`px-2.5 py-1 rounded text-xs font-bold ${
              mapType === 'satellite' ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Satelit
          </button>
        </div>
      </div>

      {/* Search + GPS Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex gap-1.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5 sm:top-3" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearchPlace();
                }
              }}
              placeholder="Cari tempat di Tana Toraja (mis. Pasar Makale)..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 bg-white text-sm min-h-11 sm:min-h-10"
            />
          </div>
          <button
            type="button"
            onClick={handleSearchPlace}
            disabled={searching}
            className="px-3.5 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:opacity-60 text-white text-xs font-bold min-h-11 sm:min-h-10 flex items-center gap-1"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Cari</span>}
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={gpsLoading}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-brand bg-white hover:bg-brand/5 text-brand text-xs font-bold min-h-11 sm:min-h-10 flex-shrink-0"
        >
          {gpsLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Lokasi GPS Saya</span>
        </button>
      </div>

      {outsideWarning && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-red-50 border border-red-300 text-xs sm:text-sm text-red-900 font-medium flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{outsideWarning}</span>
        </div>
      )}

      {statusMsg && !outsideWarning && (
        <p className="text-xs text-gray-700 bg-white px-3 py-2 rounded-lg border border-gray-200">
          {statusMsg}
        </p>
      )}

      {/* Interactive Map */}
      <ComplaintMapCanvas
        lat={lat}
        lng={lng}
        mapType={mapType}
        onPick={(newLat, newLng) => {
          setOutsideWarning(null);
          setStatusMsg(null);
          onChange(newLat, newLng);
        }}
        onRejectOutside={handleRejectOutside}
      />

      {/* Selected Coordinates Bar */}
      {hasCoords ? (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
          <div className="text-emerald-950">
            <span className="font-bold">Titik Dipilih (Wilayah Tana Toraja): </span>
            <span className="font-mono font-semibold">
              {lat}, {lng}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {gmapsUrl && (
              <a
                href={gmapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-emerald-300 text-emerald-900 font-bold hover:bg-emerald-100"
              >
                <span>Buka di Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setOutsideWarning(null);
                setStatusMsg(null);
                onClear();
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 font-semibold"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          Garis putus-putus hijau menandai batas wilayah Kabupaten Tana Toraja. Ketuk area di dalam garis tersebut untuk menandai titik.
        </p>
      )}
    </div>
  );
}
