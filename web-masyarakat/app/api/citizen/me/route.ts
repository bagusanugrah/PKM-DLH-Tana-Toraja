import { NextRequest, NextResponse } from 'next/server';
import {
  CITIZEN_COOKIE_NAME,
  clearCitizenCookie,
  getSessionCitizen,
  hashPassword,
  requireCitizenApi,
  verifyPassword,
} from '../../../../lib/citizen-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getSessionCitizen();
  const res = NextResponse.json(
    { user },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  if (!user && request.cookies.has(CITIZEN_COOKIE_NAME)) {
    clearCitizenCookie(res);
  }
  return res;
}

export async function PATCH(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    action?: 'profile' | 'password';
    nama?: string;
    phone?: string;
    kecamatan?: string;
    alamat?: string;
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  if (body.action === 'password') {
    const currentPassword = body.currentPassword || '';
    const newPassword = body.newPassword || '';
    const confirmPassword = body.confirmPassword || '';
    if (!currentPassword || newPassword.length < 8) {
      return NextResponse.json(
        { error: 'Password saat ini wajib diisi dan password baru minimal 8 karakter.' },
        { status: 400 }
      );
    }
    if (!confirmPassword || newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'Konfirmasi password baru tidak cocok.' },
        { status: 400 }
      );
    }

    const { data: userRow } = await guard.supabase
      .from('citizen_users')
      .select('password_hash')
      .eq('id', guard.citizen.id)
      .single();

    if (!userRow || !verifyPassword(currentPassword, userRow.password_hash)) {
      return NextResponse.json({ error: 'Password saat ini salah.' }, { status: 400 });
    }

    const { error } = await guard.supabase
      .from('citizen_users')
      .update({
        password_hash: hashPassword(newPassword),
        updated_at: new Date().toISOString(),
      })
      .eq('id', guard.citizen.id);

    if (error) {
      return NextResponse.json({ error: 'Gagal memperbarui password.' }, { status: 500 });
    }
    return NextResponse.json({ success: true, message: 'Password akun berhasil diperbarui.' });
  }

  const nama = (body.nama || '').trim();
  const phone = (body.phone || '').trim();
  const kecamatan = (body.kecamatan || '').trim();
  const alamat = (body.alamat || '').trim();

  if (nama.length < 2 || phone.replace(/[^0-9]/g, '').length < 9) {
    return NextResponse.json(
      { error: 'Nama minimal 2 huruf dan nomor HP minimal 9 digit.' },
      { status: 400 }
    );
  }

  const { data, error } = await guard.supabase
    .from('citizen_users')
    .update({
      nama,
      phone,
      kecamatan,
      alamat,
      updated_at: new Date().toISOString(),
    })
    .eq('id', guard.citizen.id)
    .select('id, email, nama, phone, kecamatan, alamat')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal memperbarui profil.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    user: data,
    message: 'Profil akun warga berhasil disimpan.',
  });
}
