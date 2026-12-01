import { daftarLayanan, Layanan } from '../content/layanan';
import { getSupabaseServer } from './supabase';
import {
  normalizeServiceFormulirFiles,
  type ServiceFormFile,
  type ServiceStepConfig,
} from './service-types';

export interface ExtendedLayanan extends Layanan {
  dbId?: string;
  serviceMode?: 'static' | 'online';
  requiresResultDocument?: boolean;
  onlineSteps?: ServiceStepConfig[];
  formulirFiles?: ServiceFormFile[];
}

export async function fetchServices(): Promise<ExtendedLayanan[]> {
  const supabase = getSupabaseServer();

  if (supabase) {
    try {
      let res = await supabase
        .from('services')
        .select(
          'id, slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama, formulir_files, service_mode, requires_result_document, online_steps'
        )
        .eq('active', true)
        .order('sort_order', { ascending: true });

      if (res.error && res.error.message?.includes('formulir_files')) {
        res = await supabase
          .from('services')
          .select(
            'id, slug, nama, deskripsi, syarat, alur, biaya, lama_proses, tempat, formulir_url, formulir_nama, service_mode, requires_result_document, online_steps'
          )
          .eq('active', true)
          .order('sort_order', { ascending: true }) as typeof res;
      }

      const { data, error } = res;

      if (!error && data && data.length > 0) {
        return data.map((row) => {
          const files = normalizeServiceFormulirFiles(
            (row as { formulir_files?: unknown }).formulir_files,
            row.formulir_url,
            row.formulir_nama
          );
          return {
            id: row.slug || row.id,
            dbId: row.id,
            nama: row.nama,
            deskripsi: row.deskripsi,
            syarat: Array.isArray(row.syarat) ? row.syarat : [],
            alur: Array.isArray(row.alur) ? row.alur : [],
            biaya: row.biaya,
            lamaProses: row.lama_proses,
            tempat: row.tempat,
            formulirUrl: files[0]?.url || undefined,
            formulirNama: files[0]?.label || undefined,
            formulirFiles: files,
            serviceMode: row.service_mode === 'online' ? 'online' : 'static',
            requiresResultDocument: Boolean(row.requires_result_document),
            onlineSteps: Array.isArray(row.online_steps) ? row.online_steps : [],
          };
        });
      }
    } catch (err) {
      console.warn('Gagal memuat layanan dari Supabase, menggunakan fallback.', err);
    }
  }

  return daftarLayanan.map((item) => ({
    ...item,
    formulirFiles: normalizeServiceFormulirFiles(
      item.formulirFiles,
      item.formulirUrl,
      item.formulirNama
    ),
    serviceMode: 'static',
    requiresResultDocument: false,
    onlineSteps: [],
  }));
}
