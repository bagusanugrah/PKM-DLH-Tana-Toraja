import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('schedules')
    .select('*')
    .order('kecamatan', { ascending: true })
    .order('wilayah', { ascending: true });

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat data jadwal.' }, { status: 500 });
  }
  return NextResponse.json({ data: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    kecamatan?: string;
    wilayah?: string;
    hari?: string;
    jam?: string;
    titik_kumpul?: string;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const kecamatan = (body.kecamatan || '').trim();
  const wilayah = (body.wilayah || '').trim();
  const hari = (body.hari || '').trim();
  const jam = (body.jam || '').trim();
  const titik_kumpul = (body.titik_kumpul || '').trim();

  if (!kecamatan || !wilayah || !hari || !jam || !titik_kumpul) {
    return NextResponse.json({ error: 'Semua kolom jadwal wajib diisi.' }, { status: 400 });
  }

  const { data, error } = await guard.supabase
    .from('schedules')
    .insert({
      kecamatan,
      wilayah,
      hari,
      jam,
      titik_kumpul,
      active: body.active ?? true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal menambah jadwal.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data }, { status: 201 });
}
