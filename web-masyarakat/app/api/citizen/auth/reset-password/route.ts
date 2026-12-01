import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../../lib/supabase';
import { hashPassword, hashSha256 } from '../../../../../lib/citizen-auth';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: 'Database belum dikonfigurasi.' }, { status: 503 });
  }

  let body: { token?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const rawToken = (body.token || '').trim();
  const newPassword = body.newPassword || '';

  if (!rawToken || newPassword.length < 8) {
    return NextResponse.json(
      { error: 'Token wajib ada dan password baru minimal 8 karakter.' },
      { status: 400 }
    );
  }

  const { data: resetRow } = await supabase
    .from('citizen_password_resets')
    .select('id, citizen_id, expires_at, used_at')
    .eq('token_hash', hashSha256(rawToken))
    .maybeSingle();

  if (!resetRow || resetRow.used_at || new Date(resetRow.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: 'Tautan reset password tidak valid atau sudah kedaluwarsa.' },
      { status: 400 }
    );
  }

  const { error: updateErr } = await supabase
    .from('citizen_users')
    .update({
      password_hash: hashPassword(newPassword),
      updated_at: new Date().toISOString(),
    })
    .eq('id', resetRow.citizen_id);

  if (updateErr) {
    return NextResponse.json({ error: 'Gagal memperbarui password.' }, { status: 500 });
  }

  await supabase
    .from('citizen_password_resets')
    .update({ used_at: new Date().toISOString() })
    .eq('id', resetRow.id);

  return NextResponse.json({
    success: true,
    message: 'Password berhasil diperbarui. Silakan masuk dengan password baru Anda.',
  });
}
