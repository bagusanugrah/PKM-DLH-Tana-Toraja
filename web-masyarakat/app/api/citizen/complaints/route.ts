import { NextRequest, NextResponse } from 'next/server';
import { requireCitizenApi } from '../../../../lib/citizen-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const sp = request.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get('page') || '1') || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit') || '10') || 10));
  const statusFilter = sp.get('status') || 'Semua';
  const q = (sp.get('q') || '').trim();

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = guard.supabase
    .from('complaints')
    .select('*', { count: 'exact' })
    .eq('citizen_id', guard.citizen.id)
    .order('created_at', { ascending: false });

  if (statusFilter !== 'Semua') {
    query = query.eq('status', statusFilter);
  }
  if (q) {
    const safeQ = q.replace(/[%_]/g, '');
    query = query.or(
      `registration_number.ilike.%${safeQ}%,problem_type.ilike.%${safeQ}%,location_detail.ilike.%${safeQ}%`
    );
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat riwayat pengaduan.' }, { status: 500 });
  }

  return NextResponse.json({
    data: data || [],
    total: count || 0,
    page,
    limit,
  });
}
