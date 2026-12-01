import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../../lib/supabase';
import { attachCitizenCookie, hashSha256 } from '../../../../../lib/citizen-auth';

const MAX_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Database Supabase belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  let body: { otpId?: string; otpCode?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const otpId = (body.otpId || '').trim();
  const otpCode = (body.otpCode || '').trim();

  if (!otpId || !/^\d{6}$/.test(otpCode)) {
    return NextResponse.json(
      { error: 'Masukkan 6 digit angka kode OTP dengan benar. Akun belum dibuat.' },
      { status: 400 }
    );
  }

  const { data: otpRow, error } = await supabase
    .from('citizen_registration_otps')
    .select('*')
    .eq('id', otpId)
    .maybeSingle();

  if (error || !otpRow) {
    return NextResponse.json(
      { error: 'Sesi pendaftaran OTP tidak ditemukan. Silakan daftar ulang. Akun belum dibuat.' },
      { status: 404 }
    );
  }

  if (otpRow.used_at) {
    return NextResponse.json(
      { error: 'Kode OTP sudah tidak berlaku. Silakan daftar ulang.' },
      { status: 400 }
    );
  }

  if (new Date(otpRow.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: 'Kode OTP telah kedaluwarsa (lebih dari 10 menit). Akun belum dibuat, silakan minta OTP baru.' },
      { status: 400 }
    );
  }

  if (otpRow.attempts >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: 'Batas percobaan OTP (5x) habis. Akun belum dibuat, silakan daftar ulang.' },
      { status: 429 }
    );
  }

  if (hashSha256(otpCode) !== otpRow.otp_hash) {
    const nextAttempts = otpRow.attempts + 1;
    await supabase
      .from('citizen_registration_otps')
      .update({ attempts: nextAttempts })
      .eq('id', otpRow.id);

    const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);
    return NextResponse.json(
      {
        error:
          remaining > 0
            ? `Kode OTP salah. Sisa percobaan: ${remaining}. Akun belum dibuat.`
            : 'Kode OTP salah dan batas percobaan habis. Akun tidak dibuat, silakan daftar ulang.',
      },
      { status: 400 }
    );
  }

  // Cek ulang apakah email keburu dipakai saat menunggu OTP
  const { data: dup } = await supabase
    .from('citizen_users')
    .select('id')
    .ilike('email', otpRow.email)
    .maybeSingle();

  if (dup) {
    return NextResponse.json(
      { error: 'Email tersebut sudah terdaftar.' },
      { status: 409 }
    );
  }

  // OTP VALID! Baru sekarang INSERT akun warga ke citizen_users
  const { data: createdUser, error: createErr } = await supabase
    .from('citizen_users')
    .insert({
      email: otpRow.email,
      password_hash: otpRow.password_hash,
      nama: otpRow.nama,
      phone: otpRow.phone,
      kecamatan: otpRow.kecamatan || '',
      alamat: otpRow.alamat || '',
    })
    .select('id, email, nama, phone, kecamatan, alamat')
    .single();

  if (createErr || !createdUser) {
    return NextResponse.json(
      { error: 'Gagal membuat akun warga di database.' },
      { status: 500 }
    );
  }

  await supabase
    .from('citizen_registration_otps')
    .update({ used_at: new Date().toISOString() })
    .eq('id', otpRow.id);

  const response = NextResponse.json(
    {
      success: true,
      user: createdUser,
      message: 'Verifikasi OTP berhasil! Akun warga Anda telah aktif.',
    },
    { status: 201 }
  );

  attachCitizenCookie(response, createdUser.id, createdUser.email);
  return response;
}
