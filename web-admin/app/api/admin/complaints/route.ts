import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const statusFilter = request.nextUrl.searchParams.get('status') || 'Semua';
  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

  let query = guard.supabase
    .from('complaints')
    .select('*')
    .order('created_at', { ascending: false });

  if (statusFilter !== 'Semua') {
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Gagal memuat data pengaduan.' }, { status: 500 });
  }

  let items = data || [];
  if (q) {
    items = items.filter(
      (item) =>
        item.registration_number?.toLowerCase().includes(q) ||
        item.reporter_name?.toLowerCase().includes(q) ||
        item.location_detail?.toLowerCase().includes(q) ||
        item.kecamatan?.toLowerCase().includes(q) ||
        item.problem_type?.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ data: items });
}
