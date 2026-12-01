import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('faqs')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    if (error.message?.includes('faqs')) {
      return NextResponse.json(
        {
          error:
            'Tabel public.faqs belum ada di database Supabase. Jalankan ulang supabase/schema.sql di SQL Editor.',
          tableMissing: true,
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ error: 'Gagal memuat daftar FAQ.' }, { status: 500 });
  }

  return NextResponse.json({ data: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    kategori?: string;
    pertanyaan?: string;
    jawaban?: string;
    show_on_home?: boolean;
    sort_order?: number;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const kategori = (body.kategori || 'Pengaduan').trim() || 'Pengaduan';
  const pertanyaan = (body.pertanyaan || '').trim();
  const jawaban = (body.jawaban || '').trim();

  if (!pertanyaan || !jawaban) {
    return NextResponse.json(
      { error: 'Pertanyaan dan jawaban FAQ wajib diisi.' },
      { status: 400 }
    );
  }

  const sortOrderNum = Number(body.sort_order);
  const sort_order = Number.isFinite(sortOrderNum) ? sortOrderNum : 10;

  const { data, error } = await guard.supabase
    .from('faqs')
    .insert({
      kategori,
      pertanyaan,
      jawaban,
      show_on_home: body.show_on_home ?? true,
      sort_order,
      active: body.active ?? true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal menambahkan FAQ baru.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data }, { status: 201 });
}
