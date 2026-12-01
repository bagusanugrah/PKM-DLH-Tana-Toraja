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
  for (const field of ['kategori', 'pertanyaan', 'jawaban', 'show_on_home', 'sort_order', 'active']) {
    if (body[field] !== undefined) {
      if (field === 'sort_order') {
        const parsed = Number(body[field]);
        if (Number.isFinite(parsed)) updateData.sort_order = parsed;
      } else {
        updateData[field] =
          typeof body[field] === 'string' ? (body[field] as string).trim() : body[field];
      }
    }
  }

  const { data, error } = await guard.supabase
    .from('faqs')
    .update(updateData)
    .eq('id', params.id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui FAQ.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { error } = await guard.supabase.from('faqs').delete().eq('id', params.id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus FAQ.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
