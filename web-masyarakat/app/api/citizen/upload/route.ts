import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { requireCitizenApi } from '../../../../lib/citizen-auth';

const ALLOWED_TYPES = new Map<string, string>([
  ['application/pdf', 'pdf'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Format upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!file || typeof file !== 'object' || !('arrayBuffer' in file) || file.size === 0) {
    return NextResponse.json({ error: 'Pilih berkas untuk diunggah.' }, { status: 400 });
  }

  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json(
      { error: 'Format berkas harus PDF, JPG, PNG, atau WEBP.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Ukuran berkas maksimal 10 MB.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storagePath = `citizen-${guard.citizen.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error: uploadErr } = await guard.supabase.storage
    .from('service-attachments')
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    console.error('Upload berkas layanan gagal:', uploadErr);
    return NextResponse.json({ error: 'Gagal mengunggah berkas ke server.' }, { status: 500 });
  }

  const { data: pub } = guard.supabase.storage
    .from('service-attachments')
    .getPublicUrl(storagePath);

  return NextResponse.json({
    url: pub.publicUrl,
    name: file.name,
    size: file.size,
  });
}
