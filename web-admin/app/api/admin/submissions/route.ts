import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';
import { handleBulkDeleteByStatus } from '../../../../lib/bulk-delete';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const sp = request.nextUrl.searchParams;
  const statusFilter = sp.get('status') || 'Semua';
  const serviceIdFilter = sp.get('serviceId') || 'Semua';
  const q = (sp.get('q') || '').trim();
  const page = Math.max(1, Number(sp.get('page') || '1') || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit') || '10') || 10));

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = guard.supabase
    .from('service_submissions')
    .select(
      `
      *,
      service:services(id, slug, nama, requires_result_document, online_steps),
      citizen:citizen_users(id, nama, email, phone, kecamatan)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false });

  if (statusFilter !== 'Semua') {
    query = query.eq('status', statusFilter);
  }
  if (serviceIdFilter !== 'Semua') {
    query = query.eq('service_id', serviceIdFilter);
  }
  if (q) {
    const safeQ = q.replace(/[%_]/g, '');
    query = query.ilike('registration_number', `%${safeQ}%`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) {
    return NextResponse.json({ error: 'Gagal memuat data pengajuan layanan.' }, { status: 500 });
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
    table: 'service_submissions',
    allowedStatuses: ['Ditolak'],
    entityLabel: 'pengajuan layanan',
  });
}
