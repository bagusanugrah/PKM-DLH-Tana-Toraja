import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';

interface BulkDeleteOptions {
  supabase: SupabaseClient;
  request: NextRequest;
  table: 'complaints' | 'service_submissions';
  allowedStatuses: string[];
  entityLabel: string;
}

export async function handleBulkDeleteByStatus({
  supabase,
  request,
  table,
  allowedStatuses,
  entityLabel,
}: BulkDeleteOptions): Promise<NextResponse> {
  let body: { ids?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  if (!Array.isArray(body.ids) || body.ids.length === 0) {
    return NextResponse.json(
      { error: `Pilih minimal satu ${entityLabel} untuk dihapus.` },
      { status: 400 }
    );
  }

  const uniqueIds = Array.from(
    new Set(
      body.ids
        .filter((id): id is string => typeof id === 'string')
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );

  if (uniqueIds.length === 0 || uniqueIds.length > 100) {
    return NextResponse.json(
      { error: 'Jumlah item hapus kolektif harus antara 1 hingga 100.' },
      { status: 400 }
    );
  }

  const { data: rows, error: findErr } = await supabase
    .from(table)
    .select('id, status, registration_number')
    .in('id', uniqueIds);

  if (findErr) {
    return NextResponse.json(
      { error: `Gagal memeriksa status ${entityLabel}.` },
      { status: 500 }
    );
  }

  if (!rows || rows.length === 0) {
    return NextResponse.json(
      { error: `Data ${entityLabel} tidak ditemukan.` },
      { status: 404 }
    );
  }

  const forbidden = rows.filter((r) => !allowedStatuses.includes(String(r.status)));
  if (forbidden.length > 0) {
    const allowedText = allowedStatuses.map((s) => `"${s}"`).join(' atau ');
    return NextResponse.json(
      {
        error: `Terdapat ${forbidden.length} ${entityLabel} yang tidak boleh dihapus (contoh: ${forbidden[0].registration_number}). Hanya status ${allowedText} yang diizinkan dihapus.`,
      },
      { status: 400 }
    );
  }

  const targetIds = rows.map((r) => r.id as string);
  const { error: delErr } = await supabase.from(table).delete().in('id', targetIds);

  if (delErr) {
    return NextResponse.json(
      { error: `Gagal menghapus ${entityLabel} terpilih.` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    deletedCount: targetIds.length,
    deletedIds: targetIds,
  });
}
