import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';
import {
  normalizeServiceFormulirFiles,
  sanitizeFormulirFiles,
  type ServiceFormFile,
  type ServiceStepConfig,
} from '../../../../lib/service-types';
import { ONLINE_SERVICE_TEMPAT } from '../../../../lib/service-format';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data, error } = await guard.supabase
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat daftar layanan.' }, { status: 500 });
  }

  const normalized = (data || []).map((row) => ({
    ...row,
    formulir_files: normalizeServiceFormulirFiles(
      row.formulir_files,
      row.formulir_url,
      row.formulir_nama
    ),
  }));
  return NextResponse.json({ data: normalized });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    nama?: string;
    deskripsi?: string;
    syarat?: string[];
    alur?: string[];
    biaya?: string;
    lama_proses?: string;
    tempat?: string;
    formulir_url?: string | null;
    formulir_nama?: string | null;
    formulir_files?: ServiceFormFile[];
    service_mode?: 'static' | 'online';
    requires_result_document?: boolean;
    online_steps?: ServiceStepConfig[];
    sort_order?: number;
    active?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const nama = (body.nama || '').trim();
  const deskripsi = (body.deskripsi || '').trim();
  const biaya = (body.biaya || '').trim();
  const lama_proses = (body.lama_proses || '').trim();
  const service_mode = body.service_mode === 'online' ? 'online' : 'static';
  const tempat =
    service_mode === 'online' ? ONLINE_SERVICE_TEMPAT : (body.tempat || '').trim();

  if (!nama || !deskripsi || !biaya || !lama_proses || !tempat) {
    return NextResponse.json(
      { error: 'Nama layanan, deskripsi, biaya, lama proses, dan tempat wajib diisi.' },
      { status: 400 }
    );
  }

  const slug =
    nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString().slice(-4);

  const cleanFiles =
    body.formulir_files !== undefined
      ? sanitizeFormulirFiles(body.formulir_files)
      : normalizeServiceFormulirFiles(undefined, body.formulir_url, body.formulir_nama);

  const insertPayload = {
    slug,
    nama,
    deskripsi,
    syarat: Array.isArray(body.syarat) ? body.syarat : [],
    alur: Array.isArray(body.alur) ? body.alur : [],
    biaya,
    lama_proses,
    tempat,
    formulir_url: cleanFiles[0]?.url || null,
    formulir_nama: cleanFiles[0]?.label || null,
    formulir_files: cleanFiles,
    service_mode,
    requires_result_document:
      service_mode === 'online' ? Boolean(body.requires_result_document) : false,
    online_steps:
      service_mode === 'online' && Array.isArray(body.online_steps) ? body.online_steps : [],
    sort_order: Number(body.sort_order ?? 10),
    active: body.active ?? true,
  };

  let { data, error } = await guard.supabase
    .from('services')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error && error.message?.includes('formulir_files')) {
    if (cleanFiles.length > 1) {
      return NextResponse.json(
        {
          error:
            'Kolom formulir_files belum ada di Supabase. Jalankan ulang bagian ALTER TABLE pada supabase/schema.sql untuk menyimpan lebih dari 1 berkas formulir.',
        },
        { status: 500 }
      );
    }
    const { formulir_files: _omitted, ...legacyPayload } = insertPayload;
    void _omitted;
    const retry = await guard.supabase.from('services').insert(legacyPayload).select('*').single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return NextResponse.json({ error: 'Gagal menambah layanan.' }, { status: 500 });
  }
  return NextResponse.json(
    {
      success: true,
      data: {
        ...data,
        formulir_files: normalizeServiceFormulirFiles(
          data.formulir_files,
          data.formulir_url,
          data.formulir_nama
        ),
      },
    },
    { status: 201 }
  );
}
