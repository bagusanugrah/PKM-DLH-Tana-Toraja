import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import {
  normalizeServiceFormulirFiles,
  sanitizeFormulirFiles,
} from '../../../../../lib/service-types';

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

  const { error } = await guard.supabase.from('services').delete().eq('id', params.id);
  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus layanan.' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
