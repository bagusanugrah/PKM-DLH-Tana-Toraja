import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { requireAdminApi } from '../../../../../../lib/auth';
import {
  collectBucketPathsFromValue,
  removeCandidatePathsIfUnreferenced,
  removeStoragePathsInChunks,
} from '../../../../../../lib/storage-cleanup';

const ALLOWED_TYPES = new Map<string, string>([
  ['application/pdf', 'pdf'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Format upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!file || typeof file !== 'object' || !('arrayBuffer' in file) || file.size === 0) {
    return NextResponse.json({ error: 'Pilih file surat / dokumen hasil.' }, { status: 400 });
  }

  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json(
      { error: 'Format dokumen hasil harus PDF, JPG, PNG, atau WEBP.' },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Ukuran dokumen maksimal 10 MB.' }, { status: 400 });
  }

  const { data: existingSub, error: findErr } = await guard.supabase
    .from('service_submissions')
    .select('id, result_document_url')
    .eq('id', params.id)
    .maybeSingle();

  if (findErr || !existingSub) {
    return NextResponse.json({ error: 'Pengajuan layanan tidak ditemukan.' }, { status: 404 });
  }

  const oldResultPaths = new Set<string>();
  collectBucketPathsFromValue(existingSub.result_document_url, 'service-results', oldResultPaths);

  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = `results/${params.id}-${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error: uploadErr } = await guard.supabase.storage
    .from('service-results')
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json({ error: 'Gagal mengunggah dokumen surat hasil.' }, { status: 500 });
  }

  const { data: pub } = guard.supabase.storage
    .from('service-results')
    .getPublicUrl(storagePath);

  const { data: updated, error: updErr } = await guard.supabase
    .from('service_submissions')
    .update({
      result_document_url: pub.publicUrl,
      result_document_name: file.name,
      updated_at: new Date().toISOString(),
    })
    .eq('id', params.id)
    .select(
      `
      *,
      service:services(id, slug, nama, requires_result_document, online_steps),
      citizen:citizen_users(id, nama, email, phone, kecamatan)
    `
    )
    .single();

  if (updErr || !updated) {
    await removeStoragePathsInChunks(guard.supabase, 'service-results', [storagePath]);
    return NextResponse.json({ error: 'Gagal menautkan surat hasil ke pengajuan.' }, { status: 500 });
  }

  if (oldResultPaths.size > 0) {
    await removeCandidatePathsIfUnreferenced(guard.supabase, {
      'service-results': oldResultPaths,
    });
  }

  return NextResponse.json({ success: true, data: updated });
}
