'use client';

import { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, Save } from 'lucide-react';
import { DynamicListInput } from '../../../components/DynamicListInput';
import { OrgStructureEditor } from '../../../components/OrgStructureEditor';
import { normalizeOrgNodes, type PejabatNode } from '../../../lib/org-structure';

export default function ProfilDinasAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [namaDinas, setNamaDinas] = useState('Dinas Lingkungan Hidup Kabupaten Tana Toraja');
  const [alamat, setAlamat] = useState('');
  const [jamLayanan, setJamLayanan] = useState('');
  const [telepon, setTelepon] = useState('');
  const [emailPublik, setEmailPublik] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [enableWhatsapp, setEnableWhatsapp] = useState(true);
  const [facebookUrl, setFacebookUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [tentangKami, setTentangKami] = useState('');
  const [visi, setVisi] = useState('');
  const [misiList, setMisiList] = useState<string[]>(['']);
  const [tugasList, setTugasList] = useState<string[]>(['']);
  const [pejabatNodes, setPejabatNodes] = useState<PejabatNode[]>(() => normalizeOrgNodes([]));

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((res) => res.json())
      .then((json) => {
        const d = json.data;
        if (d) {
          setNamaDinas(d.nama_dinas || 'Dinas Lingkungan Hidup Kabupaten Tana Toraja');
          setAlamat(d.alamat || '');
          setJamLayanan(d.jam_layanan || '');
          setTelepon(d.telepon || '');
          setEmailPublik(d.email_publik || '');
          setWhatsapp(d.whatsapp || '');
          setEnableWhatsapp(d.enable_whatsapp !== undefined ? Boolean(d.enable_whatsapp) : true);
          setFacebookUrl(d.facebook_url || '');
          setInstagramUrl(d.instagram_url || '');
          setYoutubeUrl(d.youtube_url || '');
          setTentangKami(d.tentang_kami || '');
          setVisi(d.visi || '');
          setMisiList(Array.isArray(d.misi) && d.misi.length > 0 ? d.misi : ['']);
          setTugasList(
            Array.isArray(d.tugas_pokok) && d.tugas_pokok.length > 0 ? d.tugas_pokok : ['']
          );
          setPejabatNodes(normalizeOrgNodes(d.pejabat));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_dinas: namaDinas,
          alamat,
          jam_layanan: jamLayanan,
          telepon,
          email_publik: emailPublik,
          whatsapp,
          enable_whatsapp: enableWhatsapp,
          facebook_url: facebookUrl,
          instagram_url: instagramUrl,
          youtube_url: youtubeUrl,
          tentang_kami: tentangKami,
          visi,
          misi: misiList.map((s) => s.trim()).filter(Boolean),
          tugas_pokok: tugasList.map((s) => s.trim()).filter(Boolean),
          pejabat: pejabatNodes.map((p) => ({
            ...p,
            jabatan: p.jabatan.trim(),
            nama: p.nama.trim(),
            sublabel: (p.sublabel || '').trim(),
          })),
        }),
      });
      if (res.ok) {
        setToast('Pengaturan kontak & profil dinas berhasil disimpan.');
        setTimeout(() => setToast(null), 3500);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-gray-600">
        <Loader2 className="w-5 h-5 animate-spin text-brand" />
        <span>Memuat pengaturan dinas...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Profil &amp; Kontak Resmi Dinas
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Informasi di sini tampil pada Header, Footer, Halaman Profil, dan Kebijakan Privasi Website Masyarakat.
        </p>
      </div>

      {toast && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{toast}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-5">
        <h2 className="text-base font-bold text-gray-900 border-b pb-2">Kontak &amp; Media Sosial</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1">Alamat Kantor</label>
            <input type="text" required value={alamat} onChange={(e) => setAlamat(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Jam Layanan</label>
            <input type="text" required value={jamLayanan} onChange={(e) => setJamLayanan(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Telepon Kantor</label>
            <input type="text" required value={telepon} onChange={(e) => setTelepon(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Email Publik Dinas (Footer &amp; Profil)</label>
            <input type="email" required value={emailPublik} onChange={(e) => setEmailPublik(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Nomor WhatsApp (awalan 62)</label>
            <input type="text" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
            <label className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={enableWhatsapp}
                onChange={(e) => setEnableWhatsapp(e.target.checked)}
                className="w-4 h-4 rounded text-brand"
              />
              <span>Tampilkan tombol WhatsApp di halaman Pengaduan Masyarakat</span>
            </label>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Facebook URL</label>
            <input type="url" value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Instagram URL</label>
            <input type="url" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1">YouTube URL</label>
            <input type="url" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
          </div>
        </div>

        <h2 className="text-base font-bold text-gray-900 border-b pb-2 pt-3">Profil, Visi &amp; Misi</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Tentang Dinas</label>
            <textarea rows={3} value={tentangKami} onChange={(e) => setTentangKami(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Visi</label>
            <textarea rows={2} value={visi} onChange={(e) => setVisi(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm" />
          </div>
          <div className="space-y-6 pt-2">
            <DynamicListInput
              label="Misi Dinas"
              helperText="Tambahkan poin misi satu per satu."
              items={misiList}
              onChange={setMisiList}
              placeholder="Tulis poin misi dinas"
              addLabel="Tambah Poin Misi"
            />
            <DynamicListInput
              label="Tugas Pokok &amp; Fungsi"
              helperText="Tambahkan poin tugas pokok & fungsi satu per satu."
              items={tugasList}
              onChange={setTugasList}
              placeholder="Tulis poin tugas pokok & fungsi"
              addLabel="Tambah Tugas Pokok"
            />
          </div>
        </div>

        <h2 className="text-base font-bold text-gray-900 border-b pb-2 pt-3">
          Pimpinan, Pejabat Struktural &amp; Bagan Struktur Organisasi
        </h2>
        <OrgStructureEditor
          nodes={pejabatNodes}
          orgName={namaDinas}
          onChange={setPejabatNodes}
        />

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11 shadow-sm"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Pengaturan Dinas</span>
          </button>
        </div>
      </form>
    </div>
  );
}
