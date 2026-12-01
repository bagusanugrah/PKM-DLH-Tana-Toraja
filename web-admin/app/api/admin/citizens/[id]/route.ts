import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import { deleteCitizenAccountsCascade } from '../../../../../lib/citizen-cleanup';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const { data: citizen, error } = await guard.supabase
    .from('citizen_users')
    .select('id, email, nama, phone, kecamatan, alamat, created_at, updated_at')
    .eq('id', params.id)
    .maybeSingle();

  if (error || !citizen) {
    return NextResponse.json({ error: 'Akun warga tidak ditemukan.' }, { status: 404 });
  }

  const [compRes, subRes] = await Promise.all([
    guard.supabase
      .from('complaints')
      .select('id, registration_number, problem_type, status, created_at')
      .eq('citizen_id', params.id)
      .order('created_at', { ascending: false })
      .limit(20),
    guard.supabase
      .from('service_submissions')
      .select('id, registration_number, status, created_at, service:services(nama)')
      .eq('citizen_id', params.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  return NextResponse.json({
    citizen,
    complaints: compRes.data || [],
    submissions: subRes.data || [],
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  try {
    const result = await deleteCitizenAccountsCascade(guard.supabase, [params.id]);
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Akun warga tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus akun warga.' },
      { status: 500 }
    );
  }
}
