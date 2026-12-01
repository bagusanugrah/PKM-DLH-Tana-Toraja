import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getSupabaseServer } from '../../../../../lib/supabase';
import { hashPassword, hashSha256 } from '../../../../../lib/citizen-auth';
import { sendCitizenOtpEmail } from '../../../../../lib/mailer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Database Supabase belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  let body: {
    nama?: string;
    email?: string;
    phone?: string;
    kecamatan?: string;
    alamat?: string;
    password?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const nama = (body.nama || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const phone = (body.phone || '').trim();
  const kecamatan = (body.kecamatan || '').trim();
  const alamat = (body.alamat || '').trim();
  const password = body.password || '';

  if (nama.length < 2) {
    return NextResponse.json({ error: 'Nama lengkap minimal 2 huruf.' }, { status: 400 });
  }
  if (!EMAIL_REGEX.test(email) || email.endsWith('.local')) {
    return NextResponse.json(
      { error: 'Masukkan alamat email aktif yang valid.' },
      { status: 400 }
    );
  }
  if (phone.replace(/[^0-9]/g, '').length < 9) {
    return NextResponse.json(
      { error: 'Nomor HP / WhatsApp aktif minimal 9 digit.' },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password minimal 8 karakter.' },
      { status: 400 }
    );
  }

  // Cek apakah email sudah terdaftar di citizen_users
  const { data: existingUser } = await supabase
    .from('citizen_users')
    .select('id')
    .ilike('email', email)
    .maybeSingle();

  if (existingUser) {
    return NextResponse.json(
      { error: 'Email ini sudah terdaftar. Silakan masuk atau gunakan Lupa Password.' },
      { status: 409 }
    );
  }

  // Nonaktifkan OTP pendaftaran lama untuk email ini
  await supabase
    .from('citizen_registration_otps')
    .update({ used_at: new Date().toISOString() })
    .ilike('email', email)
    .is('used_at', null);

  const otpCode = crypto.randomInt(100000, 999999).toString();
  const otpHash = hashSha256(otpCode);
  const passwordHash = hashPassword(password);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  // PENTING: Hanya simpan di tabel pending OTP. Akun di citizen_users BELUM dibuat!
  const { data: otpRow, error: insertErr } = await supabase
    .from('citizen_registration_otps')
    .insert({
      email,
      nama,
      phone,
      kecamatan,
      alamat,
      password_hash: passwordHash,
      otp_hash: otpHash,
      attempts: 0,
      expires_at: expiresAt,
    })
    .select('id')
    .single();

  if (insertErr || !otpRow) {
    return NextResponse.json(
      { error: 'Gagal memproses pendaftaran. Silakan coba lagi.' },
      { status: 500 }
    );
  }

  const mailRes = await sendCitizenOtpEmail(email, otpCode, nama);
  if (!mailRes.sent) {
    await supabase.from('citizen_registration_otps').delete().eq('id', otpRow.id);
    return NextResponse.json(
      {
        error:
          mailRes.error ||
          'Gagal mengirim kode OTP ke email Anda. Akun belum dibuat.',
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    otpId: otpRow.id,
    email,
    message: `Kode OTP 6 digit telah dikirim ke ${email}. Cek Kotak Masuk (atau folder Spam jika tidak ditemukan), lalu verifikasi kode untuk membuat akun Anda.`,
  });
}
