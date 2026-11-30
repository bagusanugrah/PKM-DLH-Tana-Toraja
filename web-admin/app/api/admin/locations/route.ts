import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

const VALID_JENIS = ['TPS', 'TPS3R', 'Bank Sampah'];

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('locations')
    .select('*')
    .order('jenis', { ascending: true })
    .order('nama', { ascending: true });

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat data lokasi.' }, { status: 500 });
  }
  return NextResponse.json({ data: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    nama?: string;
    jenis?: string;
    alamat?: string;
    jam_buka?: string;
    lat?: number;
    lng?: number;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const nama = (body.nama || '').trim();
  const jenis = (body.jenis || '').trim();
  const alamat = (body.alamat || '').trim();
  const jam_buka = (body.jam_buka || '').trim();
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (!nama || !VALID_JENIS.includes(jenis) || !alamat || !jam_buka) {
    return NextResponse.json({ error: 'Nama, jenis, alamat, dan jam buka wajib diisi.' }, { status: 400 });
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: 'Koordinat lintang dan bujur wajib berupa angka valid.' }, { status: 400 });
  }

  const { data, error } = await guard.supabase
    .from('locations')
    .insert({
      nama,
      jenis,
      alamat,
      jam_buka,
      lat,
      lng,
      active: body.active ?? true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal menambah lokasi.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data }, { status: 201 });
}
