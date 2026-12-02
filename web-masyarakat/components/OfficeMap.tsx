'use client';

import dynamic from 'next/dynamic';
import type { LokasiItem } from '../lib/api';

const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-72 md:h-full min-h-[260px] bg-gray-100 flex items-center justify-center text-sm text-gray-600">
      Memuat peta lokasi kantor...
    </div>
  ),
});

interface OfficeMapProps {
  nama: string;
  alamat: string;
  jamLayanan: string;
  lat: number;
  lng: number;
}

export function OfficeMap({ nama, alamat, jamLayanan, lat, lng }: OfficeMapProps) {
  const officeLocation: LokasiItem[] = [
    {
      nama,
      jenis: 'TPS3R',
      badgeLabel: 'Kantor DLH',
      alamat,
      jamBuka: jamLayanan,
      lat,
      lng,
    },
  ];

  return (
    <div className="h-72 md:h-full min-h-[260px] rounded-xl overflow-hidden border border-gray-300 relative bg-gray-100 [&>div]:!h-full [&>div]:!min-h-[260px]">
      <LeafletMap locations={officeLocation} />
    </div>
  );
}
