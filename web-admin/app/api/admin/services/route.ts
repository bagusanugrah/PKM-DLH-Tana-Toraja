import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat daftar layanan.' }, { status: 500 });
  }
  return NextResponse.json({ data: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    nama?: string;
    deskripsi?: string;
    syarat?: string[];
    alur?: string[];
    biaya?: string;
    lama_proses?: string;
    tempat?: string;
    formulir_url?: string | null;
    formulir_nama?: string | null;
    sort_order?: number;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const nama = (body.nama || '').trim();
  const deskripsi = (body.deskripsi || '').trim();
  const biaya = (body.biaya || '').trim();
  const lama_proses = (body.lama_proses || '').trim();
  const tempat = (body.tempat || '').trim();

  if (!nama || !deskripsi || !biaya || !lama_proses || !tempat) {
    return NextResponse.json(
      { error: 'Nama layanan, deskripsi, biaya, lama proses, dan tempat wajib diisi.' },
      { status: 400 }
    );
  }

  const slug =
    nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString().slice(-4);

  const { data, error } = await guard.supabase
    .from('services')
    .insert({
      slug,
      nama,
      deskripsi,
      syarat: Array.isArray(body.syarat) ? body.syarat : [],
      alur: Array.isArray(body.alur) ? body.alur : [],
      biaya,
      lama_proses,
      tempat,
      formulir_url: body.formulir_url?.trim() || null,
      formulir_nama: body.formulir_nama?.trim() || null,
      sort_order: Number(body.sort_order ?? 10),
      active: body.active ?? true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal menambah layanan.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, data }, { status: 201 });
}
