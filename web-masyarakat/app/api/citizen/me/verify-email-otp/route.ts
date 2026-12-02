import { NextRequest, NextResponse } from 'next/server';
import {
  attachCitizenCookie,
  hashSha256,
  requireCitizenApi,
} from '../../../../../lib/citizen-auth';

export const dynamic = 'force-dynamic';

const MAX_OTP_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { otpId?: string; otpCode?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const otpId = (body.otpId || '').trim();
  const otpCode = (body.otpCode || '').trim();

  if (!otpId || !/^\d{6}$/.test(otpCode)) {
    return NextResponse.json(
      { error: 'Masukkan kode OTP 6 digit angka dengan benar. Email belum diubah.' },
      { status: 400 }
    );
  }

  const { data: otpRow, error } = await guard.supabase
    .from('citizen_email_otps')
    .select('*')
    .eq('id', otpId)
    .eq('citizen_id', guard.citizen.id)
    .maybeSingle();

  if (error || !otpRow) {
    return NextResponse.json(
      { error: 'Sesi OTP tidak ditemukan. Silakan minta kode OTP baru. Email tidak diubah.' },
      { status: 404 }
    );
  }

  if (otpRow.used_at) {
    return NextResponse.json(
      { error: 'Kode OTP ini sudah tidak berlaku atau sudah digunakan. Email tidak diubah.' },
      { status: 400 }
    );
  }

  if (new Date(otpRow.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      {
        error:
          'Kode OTP telah kedaluwarsa (melebihi 10 menit). Silakan minta kode baru. Email tidak diubah.',
      },
      { status: 400 }
    );
  }

  if (otpRow.attempts >= MAX_OTP_ATTEMPTS) {
    return NextResponse.json(
      {
        error:
          'Batas maksimal percobaan OTP (5x) terlampaui. Minta kode OTP baru. Email tidak diubah.',
      },
      { status: 429 }
    );
  }

  const submittedHash = hashSha256(otpCode);
  if (submittedHash !== otpRow.otp_hash) {
    const nextAttempts = otpRow.attempts + 1;
    await guard.supabase
      .from('citizen_email_otps')
      .update({ attempts: nextAttempts })
      .eq('id', otpRow.id);

    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    return NextResponse.json(
      {
        error:
          remaining > 0
            ? `Kode OTP salah. Sisa percobaan: ${remaining}. Email akun tetap tidak diubah.`
            : 'Kode OTP salah dan batas percobaan habis. Silakan minta kode OTP baru. Email akun tetap tidak diubah.',
      },
      { status: 400 }
    );
  }

  // Pastikan email baru belum keburu dipakai akun lain saat menunggu OTP
  const { data: existingOther } = await guard.supabase
    .from('citizen_users')
    .select('id')
    .ilike('email', otpRow.new_email)
    .neq('id', guard.citizen.id)
    .maybeSingle();

  if (existingOther) {
    return NextResponse.json(
      { error: 'Email tersebut sudah terdaftar pada akun warga lain.' },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data: consumedRow } = await guard.supabase
    .from('citizen_email_otps')
    .update({ used_at: nowIso })
    .eq('id', otpRow.id)
    .is('used_at', null)
    .select('id')
    .maybeSingle();

  if (!consumedRow) {
    return NextResponse.json(
      { error: 'Kode OTP ini sudah digunakan. Silakan minta kode OTP baru jika masih diperlukan.' },
      { status: 400 }
    );
  }

  const { data: updatedUser, error: updateEmailErr } = await guard.supabase
    .from('citizen_users')
    .update({
      email: otpRow.new_email,
      updated_at: nowIso,
    })
    .eq('id', guard.citizen.id)
    .select('id, email, nama, phone, kecamatan, alamat')
    .single();

  if (updateEmailErr || !updatedUser) {
    return NextResponse.json(
      { error: 'Gagal memperbarui email di database.' },
      { status: 500 }
    );
  }

  const response = NextResponse.json({
    success: true,
    user: updatedUser,
    newEmail: otpRow.new_email,
    message: `Email akun berhasil diverifikasi dan diubah menjadi ${otpRow.new_email}. Gunakan email baru ini untuk masuk berikutnya.`,
  });

  attachCitizenCookie(response, guard.citizen.id, otpRow.new_email);
  return response;
}
