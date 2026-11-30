import { NextRequest, NextResponse } from 'next/server';
import { attachSessionCookie, hashSha256, requireAdminApi } from '../../../../../lib/auth';

const MAX_OTP_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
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
    .from('admin_otps')
    .select('*')
    .eq('id', otpId)
    .eq('admin_id', guard.admin.id)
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
      { error: 'Kode OTP telah kedaluwarsa (melebihi 10 menit). Silakan minta kode baru. Email tidak diubah.' },
      { status: 400 }
    );
  }

  if (otpRow.attempts >= MAX_OTP_ATTEMPTS) {
    return NextResponse.json(
      { error: 'Batas maksimal percobaan OTP (5x) terlampaui. Minta kode OTP baru. Email tidak diubah.' },
      { status: 429 }
    );
  }

  const submittedHash = hashSha256(otpCode);
  if (submittedHash !== otpRow.otp_hash) {
    const nextAttempts = otpRow.attempts + 1;
    await guard.supabase
      .from('admin_otps')
      .update({ attempts: nextAttempts })
      .eq('id', otpRow.id);

    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    return NextResponse.json(
      {
        error:
          remaining > 0
            ? `Kode OTP salah. Sisa percobaan: ${remaining}. Email admin tetap tidak diubah.`
            : 'Kode OTP salah dan batas percobaan habis. Silakan minta kode OTP baru. Email tetap tidak diubah.',
      },
      { status: 400 }
    );
  }

  // OTP VALID! Tandai used_at lalu update email admin
  const nowIso = new Date().toISOString();
  await guard.supabase
    .from('admin_otps')
    .update({ used_at: nowIso })
    .eq('id', otpRow.id);

  const { error: updateEmailErr } = await guard.supabase
    .from('admin_users')
    .update({
      email: otpRow.new_email,
      is_default_email: false,
      updated_at: nowIso,
    })
    .eq('id', guard.admin.id);

  if (updateEmailErr) {
    return NextResponse.json(
      { error: 'Gagal memperbarui email di database.' },
      { status: 500 }
    );
  }

  const response = NextResponse.json({
    success: true,
    newEmail: otpRow.new_email,
    message: `Email admin berhasil diverifikasi dan diubah menjadi ${otpRow.new_email}. Gunakan email baru ini untuk login berikutnya.`,
  });

  // Perbarui session cookie dengan email baru
  attachSessionCookie(response, guard.admin.id, otpRow.new_email);
  return response;
}
