import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';
import { deleteCitizenAccountsCascade } from '../../../../lib/citizen-cleanup';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const sp = request.nextUrl.searchParams;
  const q = (sp.get('q') || '').trim();
  const page = Math.max(1, Number(sp.get('page') || '1') || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit') || '10') || 10));

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = guard.supabase
    .from('citizen_users')
    .select('id, email, nama, phone, kecamatan, alamat, created_at, updated_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false });

  if (q) {
    const safeQ = q.replace(/[%_]/g, '');
    query = query.or(
      `nama.ilike.%${safeQ}%,email.ilike.%${safeQ}%,phone.ilike.%${safeQ}%,kecamatan.ilike.%${safeQ}%,alamat.ilike.%${safeQ}%`
    );
  }

  const { data: users, count, error } = await query.range(from, to);
  if (error) {
    return NextResponse.json({ error: 'Gagal memuat daftar akun warga.' }, { status: 500 });
  }

  const rows = users || [];
  const citizenIds = rows.map((u) => u.id as string);

  const complaintCountMap = new Map<string, number>();
  const submissionCountMap = new Map<string, number>();

  if (citizenIds.length > 0) {
    const [compRes, subRes] = await Promise.all([
      guard.supabase
        .from('complaints')
        .select('citizen_id')
        .in('citizen_id', citizenIds),
      guard.supabase
        .from('service_submissions')
        .select('citizen_id')
        .in('citizen_id', citizenIds),
    ]);

    for (const c of compRes.data || []) {
      const cid = c.citizen_id as string | null;
      if (cid) complaintCountMap.set(cid, (complaintCountMap.get(cid) || 0) + 1);
    }
    for (const s of subRes.data || []) {
      const cid = s.citizen_id as string | null;
      if (cid) submissionCountMap.set(cid, (submissionCountMap.get(cid) || 0) + 1);
    }
  }

  const enriched = rows.map((u) => ({
    ...u,
    complaints_count: complaintCountMap.get(u.id as string) || 0,
    submissions_count: submissionCountMap.get(u.id as string) || 0,
  }));

  return NextResponse.json({
    data: enriched,
    total: count || 0,
    page,
    limit,
  });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { ids?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  if (!Array.isArray(body.ids) || body.ids.length === 0) {
    return NextResponse.json({ error: 'Pilih minimal satu akun warga untuk dihapus.' }, { status: 400 });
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
      { error: 'Jumlah akun yang dihapus sekaligus harus antara 1 hingga 100.' },
      { status: 400 }
    );
  }

  try {
    const result = await deleteCitizenAccountsCascade(guard.supabase, uniqueIds);
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Akun warga tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
      deletedIds: result.deletedIds,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus akun warga terpilih.' },
      { status: 500 }
    );
  }
}
