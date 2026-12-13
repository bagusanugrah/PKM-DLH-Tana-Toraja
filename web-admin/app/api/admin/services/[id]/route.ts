import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import {
  normalizeServiceFormulirFiles,
  sanitizeFormulirFiles,
} from '../../../../../lib/service-types';
import { ONLINE_SERVICE_TEMPAT } from '../../../../../lib/service-format';
import {
  collectBucketPathsFromValue,
  pruneOrphanedStorageFiles,
  removeCandidatePathsIfUnreferenced,
} from '../../../../../lib/storage-cleanup';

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

  const { data: beforeService } = await guard.supabase
    .from('services')
    .select('formulir_url, formulir_files')
    .eq('id', params.id)
    .maybeSingle();

  const oldAttachmentPaths = new Set<string>();
  if (beforeService) {
    collectBucketPathsFromValue(
      beforeService.formulir_url,
      'service-attachments',
      oldAttachmentPaths
    );
    collectBucketPathsFromValue(
      beforeService.formulir_files,
      'service-attachments',
      oldAttachmentPaths
    );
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
    'formulir_files',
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

  if (body.service_mode === 'online') {
    updateData.tempat = ONLINE_SERVICE_TEMPAT;
  }

  let cleanFilesCount = 0;
  if (body.formulir_files !== undefined) {
    const cleanFiles = sanitizeFormulirFiles(body.formulir_files);
    cleanFilesCount = cleanFiles.length;
    updateData.formulir_files = cleanFiles;
    updateData.formulir_url = cleanFiles[0]?.url || null;
    updateData.formulir_nama = cleanFiles[0]?.label || null;
  }

  let { data, error } = await guard.supabase
    .from('services')
    .update(updateData)
    .eq('id', params.id)
    .select('*')
    .single();

  if (error && error.message?.includes('formulir_files')) {
    if (cleanFilesCount > 1) {
      return NextResponse.json(
        {
          error:
            'Kolom formulir_files belum ada di Supabase. Jalankan ulang bagian ALTER TABLE pada supabase/schema.sql untuk menyimpan lebih dari 1 berkas formulir.',
        },
        { status: 500 }
      );
    }
    const { formulir_files: _omitted, ...legacyUpdate } = updateData;
    void _omitted;
    const retry = await guard.supabase
      .from('services')
      .update(legacyUpdate)
      .eq('id', params.id)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return NextResponse.json({ error: 'Gagal memperbarui layanan.' }, { status: 500 });
  }

  if (oldAttachmentPaths.size > 0) {
    await removeCandidatePathsIfUnreferenced(guard.supabase, {
      'service-attachments': oldAttachmentPaths,
    });
  }

  return NextResponse.json({
    success: true,
    data: {
      ...data,
      formulir_files: normalizeServiceFormulirFiles(
        data.formulir_files,
        data.formulir_url,
        data.formulir_nama
      ),
    },
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const [{ data: existingService }, { data: cascadedSubs }] = await Promise.all([
    guard.supabase
      .from('services')
      .select('id, formulir_url, formulir_files')
      .eq('id', params.id)
      .maybeSingle(),
    guard.supabase
      .from('service_submissions')
      .select('step_data, result_document_url')
      .eq('service_id', params.id),
  ]);

  if (!existingService) {
    return NextResponse.json({ error: 'Layanan tidak ditemukan.' }, { status: 404 });
  }

  const attachmentPaths = new Set<string>();
  const resultPaths = new Set<string>();
  collectBucketPathsFromValue(
    existingService.formulir_url,
    'service-attachments',
    attachmentPaths
  );
  collectBucketPathsFromValue(
    existingService.formulir_files,
    'service-attachments',
    attachmentPaths
  );
  for (const sub of cascadedSubs || []) {
    collectBucketPathsFromValue(sub.step_data, 'service-attachments', attachmentPaths);
    collectBucketPathsFromValue(sub.result_document_url, 'service-results', resultPaths);
  }

  const { error } = await guard.supabase.from('services').delete().eq('id', params.id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus layanan.' }, { status: 500 });
  }

  await removeCandidatePathsIfUnreferenced(guard.supabase, {
    'service-attachments': attachmentPaths,
    'service-results': resultPaths,
  });
  await pruneOrphanedStorageFiles(guard.supabase, {
    buckets: ['service-attachments', 'service-results'],
    minAgeMs: 2 * 60 * 1000,
  });

  return NextResponse.json({ success: true });
}
