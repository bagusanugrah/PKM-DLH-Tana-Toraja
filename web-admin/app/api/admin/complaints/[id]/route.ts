import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import {
  collectBucketPathsFromValue,
  pruneOrphanedStorageFiles,
  removeCandidatePathsIfUnreferenced,
} from '../../../../../lib/storage-cleanup';

const VALID_STATUSES = ['Baru', 'Diproses', 'Selesai', 'Ditolak'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    status?: string;
    assigned_officer?: string;
    resolution_note?: string;
    resolved_at?: string | null;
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
      return NextResponse.json({ error: 'Status tindak lanjut tidak valid.' }, { status: 400 });
    }
    updateData.status = body.status;
    if (body.status === 'Selesai' && !body.resolved_at) {
      updateData.resolved_at = new Date().toISOString();
    } else if (body.status !== 'Selesai' && body.resolved_at === undefined) {
      updateData.resolved_at = null;
    }
  }

  if (body.assigned_officer !== undefined) {
    updateData.assigned_officer = body.assigned_officer.trim();
  }
  if (body.resolution_note !== undefined) {
    updateData.resolution_note = body.resolution_note.trim();
  }
  if (body.resolved_at !== undefined) {
    updateData.resolved_at = body.resolved_at;
  }

  const { data, error } = await guard.supabase
    .from('complaints')
    .update(updateData)
    .eq('id', params.id)
    .select('*, citizen:citizen_users(id, nama, email, phone)')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui tindak lanjut pengaduan.' }, { status: 500 });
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
    .from('complaints')
    .select('id, status, photo_url')
    .eq('id', params.id)
    .maybeSingle();

  if (findErr || !existing) {
    return NextResponse.json({ error: 'Laporan pengaduan tidak ditemukan.' }, { status: 404 });
  }

  if (existing.status !== 'Selesai' && existing.status !== 'Ditolak') {
    return NextResponse.json(
      {
        error:
          'Hanya pengaduan dengan status "Selesai" atau "Ditolak" yang boleh dihapus.',
      },
      { status: 400 }
    );
  }

  const photoPaths = new Set<string>();
  collectBucketPathsFromValue(existing.photo_url, 'complaint-photos', photoPaths);

  const { error } = await guard.supabase
    .from('complaints')
    .delete()
    .eq('id', params.id);

  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus data pengaduan.' }, { status: 500 });
  }

  await removeCandidatePathsIfUnreferenced(guard.supabase, {
    'complaint-photos': photoPaths,
  });
  await pruneOrphanedStorageFiles(guard.supabase, {
    buckets: ['complaint-photos'],
    minAgeMs: 2 * 60 * 1000,
  });

  return NextResponse.json({ success: true });
}
