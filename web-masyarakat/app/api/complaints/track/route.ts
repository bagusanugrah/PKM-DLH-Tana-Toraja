import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const reg = request.nextUrl.searchParams.get('reg')?.trim().toUpperCase();
  if (!reg) {
    return NextResponse.json(
      { error: 'Masukkan nomor registrasi laporan (contoh: DLH-20261128-1234).' },
      { status: 400 }
    );
  }

  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Layanan pelacakan status belum terhubung ke database.' },
      { status: 503 }
    );
  }

  // Sengaja TIDAK memilih reporter_name dan reporter_phone demi kepatuhan UU PDP
  const { data, error } = await supabase
    .from('complaints')
    .select(
      'registration_number, status, problem_type, kecamatan, location_detail, location_lat, location_lng, assigned_officer, resolution_note, resolved_at, created_at, updated_at'
    )
    .eq('registration_number', reg)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: 'Gagal memeriksa status laporan.' },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: `Nomor registrasi "${reg}" tidak ditemukan. Periksa kembali penulisan Anda.` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    registrationNumber: data.registration_number,
    status: data.status,
    problemType: data.problem_type,
    kecamatan: data.kecamatan,
    locationDetail: data.location_detail,
    locationLat: data.location_lat ?? null,
    locationLng: data.location_lng ?? null,
    assignedOfficer: data.assigned_officer,
    resolutionNote: data.resolution_note,
    resolvedAt: data.resolved_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  });
}
