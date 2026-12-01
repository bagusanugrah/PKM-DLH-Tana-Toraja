import { NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { supabase } = guard;

  const [
    complaintsRes,
    submissionsRes,
    schedulesRes,
    locationsRes,
    announcementsRes,
    servicesRes,
  ] = await Promise.all([
    supabase
      .from('complaints')
      .select('id, registration_number, reporter_name, problem_type, kecamatan, status, source, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('service_submissions')
      .select('id, status'),
    supabase.from('schedules').select('id', { count: 'exact', head: true }).eq('active', true),
    supabase.from('locations').select('id', { count: 'exact', head: true }).eq('active', true),
    supabase.from('announcements').select('id', { count: 'exact', head: true }).eq('active', true),
    supabase.from('services').select('id', { count: 'exact', head: true }).eq('active', true),
  ]);

  const allComplaints = complaintsRes.data || [];
  const statusCounts = {
    total: allComplaints.length,
    baru: allComplaints.filter((c) => c.status === 'Baru').length,
    diproses: allComplaints.filter((c) => c.status === 'Diproses').length,
    selesai: allComplaints.filter((c) => c.status === 'Selesai').length,
    ditolak: allComplaints.filter((c) => c.status === 'Ditolak').length,
  };

  const allSubs = submissionsRes.data || [];
  const submissionCounts = {
    total: allSubs.length,
    menunggu: allSubs.filter((s) => s.status === 'Menunggu').length,
    diproses: allSubs.filter((s) => s.status === 'Diproses' || s.status === 'Perlu Perbaikan').length,
    disetujui: allSubs.filter((s) => s.status === 'Disetujui').length,
    ditolak: allSubs.filter((s) => s.status === 'Ditolak').length,
  };

  const categoryMap: Record<string, number> = {};
  for (const c of allComplaints) {
    const key = c.problem_type || 'Lainnya';
    categoryMap[key] = (categoryMap[key] || 0) + 1;
  }
  const byCategory = Object.entries(categoryMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return NextResponse.json({
    admin: guard.admin,
    stats: {
      complaints: statusCounts,
      submissions: submissionCounts,
      schedulesActive: schedulesRes.count || 0,
      locationsActive: locationsRes.count || 0,
      announcementsActive: announcementsRes.count || 0,
      servicesActive: servicesRes.count || 0,
    },
    byCategory,
    recentComplaints: allComplaints.slice(0, 5),
  });
}
