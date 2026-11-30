import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../lib/supabase';
import { hashPassword, hashSha256 } from '../../../../lib/auth';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase belum dikonfigurasi pada server.' },
      { status: 503 }
    );
  }

  let body: { token?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const rawToken = (body.token || '').trim();
  const newPassword = body.newPassword || '';

  if (!rawToken) {
    return NextResponse.json({ error: 'Token reset password tidak ditemukan.' }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: 'Password baru minimal 8 karakter.' },
      { status: 400 }
    );
  }

  const tokenHash = hashSha256(rawToken);
  const { data: resetRow, error } = await supabase
    .from('admin_password_resets')
    .select('id, admin_id, expires_at, used_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !resetRow) {
    return NextResponse.json(
      { error: 'Tautan reset password tidak valid atau tidak ditemukan.' },
      { status: 400 }
    );
  }

  if (resetRow.used_at) {
    return NextResponse.json(
      { error: 'Tautan reset password ini sudah pernah digunakan.' },
      { status: 400 }
    );
  }

  if (new Date(resetRow.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: 'Tautan reset password sudah kedaluwarsa. Silakan minta tautan baru.' },
      { status: 400 }
    );
  }

  const passwordHash = hashPassword(newPassword);

  const { error: updateErr } = await supabase
    .from('admin_users')
    .update({
      password_hash: passwordHash,
      updated_at: new Date().toISOString(),
    })
    .eq('id', resetRow.admin_id);

  if (updateErr) {
    return NextResponse.json(
      { error: 'Gagal memperbarui password admin.' },
      { status: 500 }
    );
  }

  await supabase
    .from('admin_password_resets')
    .update({ used_at: new Date().toISOString() })
    .eq('id', resetRow.id);

  return NextResponse.json({
    success: true,
    message: 'Password berhasil diperbarui. Silakan masuk menggunakan password baru Anda.',
  });
}
