import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { hashSha256, requireAdminApi, verifyPassword } from '../../../../../lib/auth';
import { sendOtpEmail } from '../../../../../lib/mailer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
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

  if (newEmail === guard.admin.email.toLowerCase()) {
    return NextResponse.json(
      { error: 'Email baru sama dengan email admin saat ini.' },
      { status: 400 }
    );
  }

  if (!currentPassword) {
    return NextResponse.json(
      { error: 'Masukkan password saat ini untuk keamanan pergantian email.' },
      { status: 400 }
    );
  }

  const { data: adminRow } = await guard.supabase
    .from('admin_users')
    .select('password_hash')
    .eq('id', guard.admin.id)
    .single();

  if (!adminRow || !verifyPassword(currentPassword, adminRow.password_hash)) {
    return NextResponse.json(
      { error: 'Password saat ini salah. Permintaan OTP ditolak.' },
      { status: 401 }
    );
  }

  // Pastikan email baru belum dipakai admin lain
  const { data: existingOther } = await guard.supabase
    .from('admin_users')
    .select('id')
    .ilike('email', newEmail)
    .neq('id', guard.admin.id)
    .maybeSingle();

  if (existingOther) {
    return NextResponse.json(
      { error: 'Email tersebut sudah terdaftar pada akun admin lain.' },
      { status: 409 }
    );
  }

  // Invalidasi OTP lama yang belum dipakai
  await guard.supabase
    .from('admin_otps')
    .update({ used_at: new Date().toISOString() })
    .eq('admin_id', guard.admin.id)
    .is('used_at', null);

  const otpCode = crypto.randomInt(100000, 999999).toString();
  const otpHash = hashSha256(otpCode);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 menit

  const { data: otpRow, error: insertErr } = await guard.supabase
    .from('admin_otps')
    .insert({
      admin_id: guard.admin.id,
      new_email: newEmail,
      otp_hash: otpHash,
      attempts: 0,
      expires_at: expiresAt,
    })
    .select('id')
    .single();

  if (insertErr || !otpRow) {
    return NextResponse.json(
      { error: 'Gagal membuat kode OTP verifikasi.' },
      { status: 500 }
    );
  }

  const mailRes = await sendOtpEmail(newEmail, otpCode, guard.admin.nama);
  if (!mailRes.sent) {
    // Hapus OTP yang gagal dikirim agar tidak menggantung; email TIDAK berubah
    await guard.supabase.from('admin_otps').delete().eq('id', otpRow.id);
    return NextResponse.json(
      {
        error:
          mailRes.error ||
          'Gagal mengirim kode OTP via Gmail SMTP. Email admin tidak diubah.',
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    otpId: otpRow.id,
    targetEmail: newEmail,
    expiresInMinutes: 10,
    message: `Kode OTP 6 digit telah dikirim ke ${newEmail}. Periksa Kotak Masuk atau folder Spam, lalu masukkan kode untuk menyelesaikan pergantian email.`,
  });
}
