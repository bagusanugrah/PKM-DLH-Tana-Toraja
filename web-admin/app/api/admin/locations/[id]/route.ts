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

  const allowedFields = ['nama', 'jenis', 'alamat', 'jam_buka', 'lat', 'lng', 'active'];
  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      if (field === 'lat' || field === 'lng') {
        updateData[field] = Number(body[field]);
      } else if (typeof body[field] === 'string') {
        updateData[field] = (body[field] as string).trim();
      } else {
        updateData[field] = body[field];
      }
    }
  }

  const { data, error } = await guard.supabase
    .from('locations')
    .update(updateData)
    .eq('id', params.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui lokasi.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { error } = await guard.supabase.from('locations').delete().eq('id', params.id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus lokasi.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
