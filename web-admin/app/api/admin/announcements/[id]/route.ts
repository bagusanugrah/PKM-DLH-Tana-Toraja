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

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const field of ['judul', 'isi', 'tanggal', 'active']) {
    if (body[field] !== undefined) {
      updateData[field] = typeof body[field] === 'string' ? (body[field] as string).trim() : body[field];
    }
  }

  const { data, error } = await guard.supabase
    .from('announcements')
    .update(updateData)
    .eq('id', params.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui pengumuman.' }, { status: 500 });
  }
  return NextResponse.json({ success: true, data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { error } = await guard.supabase.from('announcements').delete().eq('id', params.id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus pengumuman.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
