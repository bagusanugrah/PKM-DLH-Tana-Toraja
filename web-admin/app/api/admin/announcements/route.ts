import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat pengumuman.' }, { status: 500 });
  }
  return NextResponse.json({ data: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { judul?: string; isi?: string; tanggal?: string; active?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const judul = (body.judul || '').trim();
  const isi = (body.isi || '').trim();
  const tanggal =
    (body.tanggal || '').trim() ||
    new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Makassar' }).format(
      new Date()
    );

  if (!judul || !isi) {
    return NextResponse.json({ error: 'Judul dan isi pengumuman wajib diisi.' }, { status: 400 });
  }

  const { data, error } = await guard.supabase
    .from('announcements')
    .insert({ judul, isi, tanggal, active: body.active ?? true })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal menambah pengumuman.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data }, { status: 201 });
}
