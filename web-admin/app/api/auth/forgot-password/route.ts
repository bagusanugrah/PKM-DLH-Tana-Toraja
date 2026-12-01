import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getSupabaseServer } from '../../../../lib/supabase';
import { hashSha256 } from '../../../../lib/auth';
import { sendPasswordResetEmail } from '../../../../lib/mailer';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase belum dikonfigurasi pada server.' },
      { status: 503 }
    );
  }

  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return NextResponse.json(
      { error: 'Masukkan alamat email admin yang valid.' },
      { status: 400 }
    );
  }

  const { data: admin } = await supabase
    .from('admin_users')
    .select('id, email, nama, is_default_email')
    .ilike('email', email)
    .maybeSingle();

  if (!admin) {
    // Tetap kembalikan pesan netral agar tidak membocorkan apakah email terdaftar
    return NextResponse.json({
      success: true,
      message:
        'Jika email tersebut terdaftar sebagai admin aktif, tautan reset password telah dikirim. Periksa kotak masuk atau folder Spam Anda.',
    });
  }

  if (admin.is_default_email || admin.email.endsWith('.local')) {
    return NextResponse.json(
      {
        error:
          'Akun ini masih menggunakan email dummy default (.local) yang tidak bisa menerima email. Silakan masuk dengan kredensial default lalu ubah email melalui Pengaturan Akun + OTP terlebih dahulu.',
      },
      { status: 400 }
    );
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSha256(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 menit

  // Invalidasi token reset lama yang belum dipakai
  await supabase
    .from('admin_password_resets')
    .update({ used_at: new Date().toISOString() })
    .eq('admin_id', admin.id)
    .is('used_at', null);

  const { error: insertErr } = await supabase.from('admin_password_resets').insert({
    admin_id: admin.id,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  if (insertErr) {
    return NextResponse.json(
      { error: 'Gagal membuat token reset password.' },
      { status: 500 }
    );
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host')?.trim();
  const protoHeader = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const detectedOrigin = host
    ? `${protoHeader || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https')}://${host}`
    : request.nextUrl.origin;

  const origin = process.env.NEXT_PUBLIC_ADMIN_URL?.trim() || detectedOrigin || 'http://localhost:3001';
  const resetUrl = `${origin.replace(/\/$/, '')}/reset-password?token=${rawToken}`;

  const mailRes = await sendPasswordResetEmail(admin.email, resetUrl, admin.nama);
  if (!mailRes.sent) {
    return NextResponse.json(
      { error: mailRes.error || 'Gagal mengirim email reset password.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message:
      'Tautan reset password telah dikirim ke email admin Anda. Periksa kotak masuk atau folder Spam.',
  });
}
