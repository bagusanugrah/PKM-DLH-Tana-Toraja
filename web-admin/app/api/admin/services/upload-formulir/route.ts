import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { requireAdminApi } from '../../../../../lib/auth';
import {
  extractStoragePath,
  removeCandidatePathsIfUnreferenced,
} from '../../../../../lib/storage-cleanup';

const ALLOWED_MIME_MAP = new Map<string, string>([
  ['application/pdf', 'pdf'],
  ['application/msword', 'doc'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'],
  ['application/vnd.ms-excel', 'xls'],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const EXT_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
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
    return NextResponse.json({ error: 'Pilih berkas formulir untuk diunggah.' }, { status: 400 });
  }

  const rawExt = file.name.split('.').pop()?.toLowerCase() || '';
  const mappedMime = EXT_TO_MIME[rawExt];
  const ext = ALLOWED_MIME_MAP.get(file.type) || (mappedMime ? rawExt : undefined);
  const contentType = ALLOWED_MIME_MAP.has(file.type) ? file.type : mappedMime;

  if (!ext || !contentType) {
    return NextResponse.json(
      { error: 'Format berkas harus PDF, Word (.doc/.docx), Excel (.xls/.xlsx), JPG, PNG, atau WEBP.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Ukuran berkas maksimal 10 MB.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = `templates/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  let uploadRes = await guard.supabase.storage
    .from('service-attachments')
    .upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });

  // Jika bucket lama belum mengizinkan tipe Word/Excel, perbarui konfigurasi bucket lalu coba ulang
  if (uploadRes.error) {
    await guard.supabase.storage.updateBucket('service-attachments', {
      public: true,
      fileSizeLimit: MAX_BYTES,
      allowedMimeTypes: Array.from(new Set(ALLOWED_MIME_MAP.keys())),
    });
    uploadRes = await guard.supabase.storage
      .from('service-attachments')
      .upload(storagePath, buffer, {
        contentType,
        upsert: false,
      });
  }

  if (uploadRes.error) {
    console.error('Upload formulir layanan gagal:', uploadRes.error);
    return NextResponse.json(
      { error: 'Gagal mengunggah berkas ke penyimpanan Supabase.' },
      { status: 500 }
    );
  }

  const { data: pub } = guard.supabase.storage
    .from('service-attachments')
    .getPublicUrl(storagePath);

  return NextResponse.json({
    url: pub.publicUrl,
    fileName: file.name,
    size: file.size,
  });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { url?: string; urls?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const rawUrls: string[] = [];
  if (typeof body.url === 'string') rawUrls.push(body.url);
  if (Array.isArray(body.urls)) {
    for (const u of body.urls) {
      if (typeof u === 'string') rawUrls.push(u);
    }
  }

  const candidatePaths = rawUrls
    .map((u) => extractStoragePath(u, 'service-attachments'))
    .filter((p): p is string => Boolean(p && p.startsWith('templates/')));

  if (candidatePaths.length === 0) {
    return NextResponse.json({ success: true, removedCount: 0 });
  }

  const summary = await removeCandidatePathsIfUnreferenced(guard.supabase, {
    'service-attachments': candidatePaths,
  });

  return NextResponse.json({
    success: true,
    removedCount: summary['service-attachments']?.length || 0,
  });
}
