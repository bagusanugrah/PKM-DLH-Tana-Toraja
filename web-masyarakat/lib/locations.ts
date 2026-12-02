import lokasiFallback from '../content/lokasi.fallback.json';
import { getSupabaseServer } from './supabase';

export type JenisLokasi = 'TPS' | 'TPS3R' | 'Bank Sampah';

export interface LokasiItem {
  id?: string;
  nama: string;
  jenis: JenisLokasi;
  badgeLabel?: string;
  alamat: string;
  jamBuka: string;
  lat: number;
  lng: number;
}

export interface LocationsResponse {
  data: LokasiItem[];
  source: 'supabase' | 'file';
  updatedAt: string;
  stale: boolean;
}

export async function fetchLocations(jenisFilter?: string): Promise<LocationsResponse> {
  const supabase = getSupabaseServer();

  if (supabase) {
    try {
      let query = supabase
        .from('locations')
        .select('id, nama, jenis, alamat, jam_buka, lat, lng')
        .eq('active', true)
        .order('jenis', { ascending: true })
        .order('nama', { ascending: true });

      if (jenisFilter && jenisFilter !== 'Semua') {
        query = query.eq('jenis', jenisFilter);
      }

      const { data, error } = await query;
      if (!error && data) {
        const items: LokasiItem[] = data.map((row) => ({
          id: row.id,
          nama: row.nama,
          jenis: row.jenis as JenisLokasi,
          alamat: row.alamat,
          jamBuka: row.jam_buka,
          lat: Number(row.lat),
          lng: Number(row.lng),
        }));

        return {
          data: items,
          source: 'supabase',
          updatedAt: new Date().toISOString(),
          stale: false,
        };
      }
    } catch (err) {
      console.warn('Gagal memuat lokasi dari Supabase, menggunakan fallback.', err);
    }
  }

  let items = lokasiFallback as LokasiItem[];
  if (jenisFilter && jenisFilter !== 'Semua') {
    const q = jenisFilter.toLowerCase();
    items = items.filter((item) => item.jenis.toLowerCase() === q);
  }

  return {
    data: items,
    source: 'file',
    updatedAt: new Date().toISOString(),
    stale: false,
  };
}
