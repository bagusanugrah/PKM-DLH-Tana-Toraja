import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getSupabaseServer } from '../../../../../lib/supabase';
import { hashSha256 } from '../../../../../lib/citizen-auth';
import { sendCitizenPasswordResetEmail } from '../../../../../lib/mailer';
import { getRequestOrigin } from '../../../../../lib/site-url';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: 'Database belum dikonfigurasi.' }, { status: 503 });
  }

  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Masukkan alamat email yang valid.' }, { status: 400 });
  }

  const { data: user } = await supabase
    .from('citizen_users')
    .select('id, email, nama')
    .ilike('email', email)
    .maybeSingle();

  if (!user) {
    return NextResponse.json(
      {
        error:
          'Email tersebut belum terdaftar sebagai akun warga. Periksa kembali penulisan email atau silakan daftar akun baru.',
        notRegistered: true,
      },
      { status: 404 }
    );
  }

  await supabase
    .from('citizen_password_resets')
    .update({ used_at: new Date().toISOString() })
    .eq('citizen_id', user.id)
    .is('used_at', null);

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSha256(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  await supabase.from('citizen_password_resets').insert({
    citizen_id: user.id,
    token_hash: tokenHash,
    expires_at: expiresAt,
  });

  const origin = getRequestOrigin(request);
  const resetUrl = `${origin}/reset-password-warga?token=${rawToken}`;

  const mailRes = await sendCitizenPasswordResetEmail(user.email, resetUrl, user.nama);
  if (!mailRes.sent) {
    return NextResponse.json(
      { error: mailRes.error || 'Gagal mengirim email reset password.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message: 'Tautan reset password telah dikirim ke email Anda. Periksa kotak masuk atau folder Spam.',
  });
}
