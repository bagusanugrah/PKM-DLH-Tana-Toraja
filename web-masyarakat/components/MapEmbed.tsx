'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { LokasiItem } from '../lib/api';

const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[360px] sm:h-[440px] bg-gray-100 flex items-center justify-center text-sm text-gray-600">
      Memuat peta interaktif lokasi persampahan...
    </div>
  ),
});

interface MapEmbedProps {
  locations: LokasiItem[];
}

export function MapEmbed({ locations }: MapEmbedProps) {
  const [filterJenis, setFilterJenis] = useState<string>('Semua');

  const visibleLocations = useMemo(() => {
    if (filterJenis === 'Semua') return locations;
    return locations.filter((l) => l.jenis === filterJenis);
  }, [locations, filterJenis]);

  return (
    <div id="peta-tps" className="space-y-4">
      {/* Map Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-brand flex-shrink-0" aria-hidden="true" />
            <span>Peta Lokasi TPS, TPS3R, dan Bank Sampah</span>
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Ketuk titik berwarna pada peta untuk melihat alamat lengkap, jam operasional, dan petunjuk arah.
          </p>
        </div>

        {/* Filter Map Markers */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-gray-100 rounded-lg w-fit">
          {['Semua', 'TPS', 'TPS3R', 'Bank Sampah'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterJenis(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md min-h-11 transition-colors ${
                filterJenis === tab
                  ? 'bg-white text-brand shadow-sm font-bold'
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Legend (K15) */}
      <div className="flex flex-wrap items-center gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs sm:text-sm text-gray-700">
        <span className="font-bold text-gray-900">Legenda Titik:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-red-600 inline-block border border-white shadow-sm" aria-hidden="true" />
          <span>TPS (Bak Penampung Sementara)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 inline-block border border-white shadow-sm" aria-hidden="true" />
          <span>TPS3R (Pengolahan Terpadu)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-blue-600 inline-block border border-white shadow-sm" aria-hidden="true" />
          <span>Bank Sampah</span>
        </div>
      </div>

      {/* Interactive Map */}
      <div className="w-full rounded-xl overflow-hidden border border-gray-300 shadow-sm bg-gray-100 relative">
        <LeafletMap locations={visibleLocations} />
      </div>
    </div>
  );
}
