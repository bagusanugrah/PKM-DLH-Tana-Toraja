import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import {
  hashSha256,
  requireCitizenApi,
  verifyPassword,
} from '../../../../../lib/citizen-auth';
import { sendCitizenEmailChangeOtpEmail } from '../../../../../lib/mailer';

export const dynamic = 'force-dynamic';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { newEmail?: string; currentPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const newEmail = (body.newEmail || '').trim().toLowerCase();
  const currentPassword = body.currentPassword || '';

  if (!EMAIL_REGEX.test(newEmail) || newEmail.endsWith('.local')) {
    return NextResponse.json(
      { error: 'Masukkan alamat email aktif yang valid (bukan domain .local).' },
      { status: 400 }
    );
  }

  if (newEmail === guard.citizen.email.toLowerCase()) {
    return NextResponse.json(
      { error: 'Email baru sama dengan email akun Anda saat ini.' },
      { status: 400 }
    );
  }

  if (!currentPassword) {
    return NextResponse.json(
      { error: 'Masukkan password akun saat ini untuk keamanan pergantian email.' },
      { status: 400 }
    );
  }

  const { data: citizenRow } = await guard.supabase
    .from('citizen_users')
    .select('password_hash')
    .eq('id', guard.citizen.id)
    .single();

  if (!citizenRow || !verifyPassword(currentPassword, citizenRow.password_hash)) {
    return NextResponse.json(
      { error: 'Password saat ini salah. Permintaan OTP ditolak.' },
      { status: 400 }
    );
  }

  // Pastikan email baru belum dipakai akun warga lain
  const { data: existingOther } = await guard.supabase
    .from('citizen_users')
    .select('id')
    .ilike('email', newEmail)
    .neq('id', guard.citizen.id)
    .maybeSingle();

  if (existingOther) {
    return NextResponse.json(
      { error: 'Email tersebut sudah terdaftar pada akun warga lain.' },
      { status: 409 }
    );
  }

  // Invalidasi OTP pergantian email lama yang belum terpakai
  await guard.supabase
    .from('citizen_email_otps')
    .update({ used_at: new Date().toISOString() })
    .eq('citizen_id', guard.citizen.id)
    .is('used_at', null);

  const otpCode = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashSha256(otpCode);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { data: otpRow, error: insertErr } = await guard.supabase
    .from('citizen_email_otps')
    .insert({
      citizen_id: guard.citizen.id,
      new_email: newEmail,
      otp_hash: otpHash,
      attempts: 0,
      expires_at: expiresAt,
    })
    .select('id')
    .single();

  if (insertErr || !otpRow) {
    const missingTable =
      insertErr?.code === '42P01' ||
      insertErr?.code === 'PGRST205' ||
      insertErr?.message?.includes('citizen_email_otps');
    return NextResponse.json(
      {
        error: missingTable
          ? 'Tabel verifikasi OTP email warga (citizen_email_otps) belum dibuat di Supabase. Jalankan ulang supabase/schema.sql di SQL Editor.'
          : 'Gagal membuat kode OTP verifikasi email.',
      },
      { status: 500 }
    );
  }

  const mailRes = await sendCitizenEmailChangeOtpEmail(newEmail, otpCode, guard.citizen.nama);
  if (!mailRes.sent) {
    await guard.supabase.from('citizen_email_otps').delete().eq('id', otpRow.id);
    return NextResponse.json(
      {
        error:
          mailRes.error ||
          'Gagal mengirim kode OTP ke email baru Anda. Email akun tidak diubah.',
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    otpId: otpRow.id,
    targetEmail: newEmail,
    expiresInMinutes: 10,
    message: `Kode OTP 6 digit telah dikirim ke ${newEmail}. Periksa Kotak Masuk atau folder Spam, lalu masukkan kode untuk mengubah email akun Anda.`,
  });
}
