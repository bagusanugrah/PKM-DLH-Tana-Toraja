import { siteConfig, SiteConfig } from '../content/site';
import { profilData, ProfilData } from '../content/profil';
import { getSupabaseServer } from './supabase';
import { normalizeOrgNodes } from './org-structure';

export interface DynamicSiteBundle {
  site: SiteConfig;
  profil: ProfilData;
}

export async function fetchSiteBundle(): Promise<DynamicSiteBundle> {
  const supabase = getSupabaseServer();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data) {
        const pejabatList = normalizeOrgNodes(data.pejabat);

        return {
          site: {
            ...siteConfig,
            namaDinas: data.nama_dinas || siteConfig.namaDinas,
            singkatan: data.singkatan || siteConfig.singkatan,
            pemerintah: data.pemerintah || siteConfig.pemerintah,
            alamat: data.alamat || siteConfig.alamat,
            jamLayanan: data.jam_layanan || siteConfig.jamLayanan,
            telepon: data.telepon || siteConfig.telepon,
            email: data.email_publik || siteConfig.email,
            whatsapp: data.whatsapp || siteConfig.whatsapp,
            whatsappFormatted: data.whatsapp_formatted || siteConfig.whatsappFormatted,
            enableWhatsapp: data.enable_whatsapp !== undefined ? Boolean(data.enable_whatsapp) : true,
            social: {
              facebook: data.facebook_url ?? siteConfig.social.facebook,
              instagram: data.instagram_url ?? siteConfig.social.instagram,
              youtube: data.youtube_url ?? siteConfig.social.youtube,
            },
            koordinatKantor: {
              lat: Number.isFinite(Number(data.kantor_lat))
                ? Number(data.kantor_lat)
                : siteConfig.koordinatKantor.lat,
              lng: Number.isFinite(Number(data.kantor_lng))
                ? Number(data.kantor_lng)
                : siteConfig.koordinatKantor.lng,
            },
          },
          profil: {
            ...profilData,
            tentangKami: data.tentang_kami || profilData.tentangKami,
            visi: data.visi || profilData.visi,
            misi: Array.isArray(data.misi) && data.misi.length > 0 ? data.misi : profilData.misi,
            tugasPokok:
              Array.isArray(data.tugas_pokok) && data.tugas_pokok.length > 0
                ? data.tugas_pokok
                : profilData.tugasPokok,
            pejabat: pejabatList.length > 0 ? pejabatList : profilData.pejabat,
          },
        };
      }
    } catch (err) {
      console.warn('Gagal memuat pengaturan situs dari Supabase, menggunakan fallback.', err);
    }
  }

  return {
    site: siteConfig,
    profil: profilData,
  };
}
