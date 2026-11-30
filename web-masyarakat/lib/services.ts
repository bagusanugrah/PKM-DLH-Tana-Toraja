import { daftarLayanan, Layanan } from '../content/layanan';
import { getSupabaseServer } from './supabase';

export async function fetchServices(): Promise<Layanan[]> {
  const supabase = getSupabaseServer();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('id, slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama')
        .eq('active', true)
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: row.slug || row.id,
          nama: row.nama,
          deskripsi: row.deskripsi,
          syarat: Array.isArray(row.syarat) ? row.syarat : [],
          alur: Array.isArray(row.alur) ? row.alur : [],
          biaya: row.biaya,
          lamaProses: row.lama_proses,
          tempat: row.tempat,
          formulirUrl: row.formulir_url || undefined,
          formulirNama: row.formulir_nama || undefined,
        }));
      }
    } catch (err) {
      console.warn('Gagal memuat layanan dari Supabase, menggunakan fallback.', err);
    }
  }

  return daftarLayanan;
}
