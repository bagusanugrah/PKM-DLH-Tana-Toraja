import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';
import { normalizeOrgNodes } from '../../../../lib/org-structure';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat pengaturan dinas.' }, { status: 500 });
  }
  return NextResponse.json({ data });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const allowed = [
    'nama_dinas',
    'singkatan',
    'pemerintah',
    'alamat',
    'jam_layanan',
    'telepon',
    'email_publik',
    'whatsapp',
    'whatsapp_formatted',
    'enable_whatsapp',
    'facebook_url',
    'instagram_url',
    'youtube_url',
    'tentang_kami',
    'visi',
    'misi',
    'tugas_pokok',
    'pejabat',
    'kantor_lat',
    'kantor_lng',
  ];

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const field of allowed) {
    if (body[field] !== undefined) {
      if (field === 'pejabat') {
        updateData.pejabat = normalizeOrgNodes(body.pejabat);
      } else if (field === 'kantor_lat' || field === 'kantor_lng') {
        const num = Number(body[field]);
        const validRange =
          field === 'kantor_lat' ? num >= -90 && num <= 90 : num >= -180 && num <= 180;
        if (!Number.isFinite(num) || !validRange) {
          return NextResponse.json(
            { error: 'Koordinat lokasi kantor tidak valid.' },
            { status: 400 }
          );
        }
        updateData[field] = num;
      } else {
        updateData[field] =
          typeof body[field] === 'string' ? (body[field] as string).trim() : body[field];
      }
    }
  }

  const { data, error } = await guard.supabase
    .from('site_settings')
    .update(updateData)
    .eq('id', 1)
    .select('*')
    .single();

  if (error) {
    const missingCols =
      error.message?.includes('kantor_lat') || error.message?.includes('kantor_lng');
    return NextResponse.json(
      {
        error: missingCols
          ? 'Kolom koordinat kantor (kantor_lat / kantor_lng) belum tersedia di Supabase. Jalankan ulang supabase/schema.sql di SQL Editor.'
          : 'Gagal menyimpan pengaturan dinas.',
      },
      { status: 500 }
    );
  }
  return NextResponse.json({ success: true, data });
}
