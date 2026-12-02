import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';
import { handleBulkDeleteByStatus } from '../../../../lib/bulk-delete';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const sp = request.nextUrl.searchParams;
  const statusFilter = sp.get('status') || 'Semua';
  const sourceFilter = sp.get('source') || 'Semua';
  const q = (sp.get('q') || '').trim();
  const page = Math.max(1, Number(sp.get('page') || '1') || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit') || '10') || 10));

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = guard.supabase
    .from('complaints')
    .select('*, citizen:citizen_users(id, nama, email, phone)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (statusFilter !== 'Semua') {
    query = query.eq('status', statusFilter);
  }
  if (sourceFilter === 'web' || sourceFilter === 'dashboard') {
    query = query.eq('source', sourceFilter);
  }
  if (q) {
    const safeQ = q.replace(/[%_]/g, '');
    query = query.or(
      `registration_number.ilike.%${safeQ}%,reporter_name.ilike.%${safeQ}%,location_detail.ilike.%${safeQ}%,kecamatan.ilike.%${safeQ}%,problem_type.ilike.%${safeQ}%`
    );
  }

  const { data, count, error } = await query.range(from, to);
  if (error) {
    return NextResponse.json({ error: 'Gagal memuat data pengaduan.' }, { status: 500 });
  }

  return NextResponse.json({
    data: data || [],
    total: count || 0,
    page,
    limit,
  });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  return handleBulkDeleteByStatus({
    supabase: guard.supabase,
    request,
    table: 'complaints',
    allowedStatuses: ['Selesai', 'Ditolak'],
    entityLabel: 'laporan pengaduan',
  });
}
