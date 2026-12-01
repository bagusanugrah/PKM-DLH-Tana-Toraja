import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';

const VALID_STATUSES = ['Menunggu', 'Diproses', 'Perlu Perbaikan', 'Disetujui', 'Ditolak'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    status?: string;
    step_statuses?: Record<string, string>;
    assigned_officer?: string;
    admin_note?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (body.status) {
    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Status pengajuan tidak valid.' }, { status: 400 });
    }
    updateData.status = body.status;
    if (body.status === 'Disetujui') {
      updateData.approved_at = new Date().toISOString();
    } else {
      updateData.approved_at = null;
    }
  }

  if (body.step_statuses !== undefined) {
    updateData.step_statuses = body.step_statuses;
  }
  if (body.assigned_officer !== undefined) {
    updateData.assigned_officer = body.assigned_officer.trim();
  }
  if (body.admin_note !== undefined) {
    updateData.admin_note = body.admin_note.trim();
  }

  const { data, error } = await guard.supabase
    .from('service_submissions')
    .update(updateData)
    .eq('id', params.id)
    .select(
      `
      *,
      service:services(id, slug, nama, requires_result_document, online_steps),
      citizen:citizen_users(id, nama, email, phone, kecamatan)
    `
    )
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui pengajuan layanan.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data: existing, error: findErr } = await guard.supabase
    .from('service_submissions')
    .select('id, status')
    .eq('id', params.id)
    .maybeSingle();

  if (findErr || !existing) {
    return NextResponse.json({ error: 'Pengajuan layanan tidak ditemukan.' }, { status: 404 });
  }

  if (existing.status !== 'Ditolak') {
    return NextResponse.json(
      {
        error: 'Hanya pengajuan layanan berstatus "Ditolak" yang boleh dihapus oleh admin.',
      },
      { status: 400 }
    );
  }

  const { error } = await guard.supabase
    .from('service_submissions')
    .delete()
    .eq('id', params.id);

  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus pengajuan layanan.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
