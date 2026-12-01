import { daftarFAQ, FAQItem } from '../content/faq';
import { getSupabaseServer } from './supabase';

export interface FetchFaqsOptions {
  homeOnly?: boolean;
  kategori?: string;
}

export async function fetchFaqs(options: FetchFaqsOptions = {}): Promise<FAQItem[]> {
  const supabase = getSupabaseServer();

  if (supabase) {
    try {
      let query = supabase
        .from('faqs')
        .select('id, kategori, pertanyaan, jawaban, show_on_home, sort_order')
        .eq('active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (options.homeOnly) {
        query = query.eq('show_on_home', true);
      }
      if (options.kategori) {
        query = query.ilike('kategori', options.kategori);
      }

      const { data, error } = await query;
      if (!error && data) {
        return data.map((row) => ({
          id: row.id,
          kategori: row.kategori || 'Umum',
          pertanyaan: row.pertanyaan,
          jawaban: row.jawaban,
          showOnHome: Boolean(row.show_on_home),
          sortOrder: row.sort_order ?? 10,
        }));
      }
    } catch (err) {
      console.warn('Gagal memuat FAQ dari Supabase, menggunakan fallback.', err);
    }
  }

  let items = daftarFAQ;
  if (options.homeOnly) {
    items = items.slice(0, 5);
  }
  if (options.kategori) {
    const target = options.kategori.toLowerCase();
    items = items.filter((f) => f.kategori.toLowerCase() === target);
  }
  return items;
}
