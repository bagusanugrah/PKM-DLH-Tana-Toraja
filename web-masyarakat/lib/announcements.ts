import { getSupabaseServer } from './supabase';

export interface PengumumanItem {
  id?: string;
  tanggal: string;
  judul: string;
  isi: string;
}

export interface AnnouncementsResponse {
  data: PengumumanItem[];
  enabled: boolean;
}

export async function fetchAnnouncements(): Promise<AnnouncementsResponse> {
  const supabase = getSupabaseServer();

  if (!supabase) {
    return { data: [], enabled: false };
  }

  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('id, tanggal, judul, isi')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .limit(3);

    if (error || !data) {
      return { data: [], enabled: false };
    }

    return {
      data: data.map((row) => ({
        id: row.id,
        tanggal: row.tanggal,
        judul: row.judul,
        isi: row.isi,
      })),
      enabled: data.length > 0,
    };
  } catch (err) {
    console.warn('Gagal memuat pengumuman dari Supabase:', err);
    return { data: [], enabled: false };
  }
}
