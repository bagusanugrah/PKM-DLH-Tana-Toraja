import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const allowed = [
    'nama',
    'deskripsi',
    'syarat',
    'alur',
    'biaya',
    'lama_proses',
    'tempat',
    'formulir_url',
    'formulir_nama',
    'service_mode',
    'requires_result_document',
    'online_steps',
    'sort_order',
    'active',
  ];
  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const field of allowed) {
    if (body[field] !== undefined) {
      updateData[field] =
        typeof body[field] === 'string' ? (body[field] as string).trim() : body[field];
    }
  }

  const { data, error } = await guard.supabase
    .from('services')
    .update(updateData)
    .eq('id', params.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui layanan.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { error } = await guard.supabase.from('services').delete().eq('id', params.id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus layanan.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
