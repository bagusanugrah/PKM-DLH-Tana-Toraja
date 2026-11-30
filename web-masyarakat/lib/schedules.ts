import jadwalFallback from '../content/jadwal.fallback.json';
import { getSupabaseServer } from './supabase';

export interface JadwalItem {
  id?: string;
  kecamatan: string;
  wilayah: string;
  hari: string;
  jam: string;
  titikKumpul: string;
}

export interface SchedulesResponse {
  data: JadwalItem[];
  source: 'supabase' | 'file';
  updatedAt: string;
  stale: boolean;
}

export async function fetchSchedules(kecamatanFilter?: string): Promise<SchedulesResponse> {
  const supabase = getSupabaseServer();

  if (supabase) {
    try {
      let query = supabase
        .from('schedules')
        .select('id, kecamatan, wilayah, hari, jam, titik_kumpul')
        .eq('active', true)
        .order('kecamatan', { ascending: true })
        .order('wilayah', { ascending: true });

      if (kecamatanFilter && kecamatanFilter !== 'Semua') {
        query = query.ilike('kecamatan', kecamatanFilter);
      }

      const { data, error } = await query;
      if (!error && data) {
        const items: JadwalItem[] = data.map((row) => ({
          id: row.id,
          kecamatan: row.kecamatan,
          wilayah: row.wilayah,
          hari: row.hari,
          jam: row.jam,
          titikKumpul: row.titik_kumpul,
        }));

        return {
          data: items,
          source: 'supabase',
          updatedAt: new Date().toISOString(),
          stale: false,
        };
      }
    } catch (err) {
      console.warn('Gagal memuat jadwal dari Supabase, menggunakan fallback.', err);
    }
  }

  let items = jadwalFallback as JadwalItem[];
  if (kecamatanFilter && kecamatanFilter !== 'Semua') {
    const q = kecamatanFilter.toLowerCase();
    items = items.filter((item) => item.kecamatan.toLowerCase() === q);
  }

  return {
    data: items,
    source: 'file',
    updatedAt: new Date().toISOString(),
    stale: false,
  };
}
