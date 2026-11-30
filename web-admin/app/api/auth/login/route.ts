import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../lib/supabase';
import { attachSessionCookie, verifyPassword } from '../../../../lib/auth';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase belum dikonfigurasi pada server (.env).' },
      { status: 503 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email dan password wajib diisi.' },
      { status: 400 }
    );
  }

  const { data: admin, error } = await supabase
    .from('admin_users')
    .select('id, email, password_hash, nama, jabatan, is_default_email')
    .ilike('email', email)
    .maybeSingle();

  if (error || !admin || !verifyPassword(password, admin.password_hash)) {
    return NextResponse.json(
      { error: 'Email atau password salah.' },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    success: true,
    admin: {
      id: admin.id,
      email: admin.email,
      nama: admin.nama,
      jabatan: admin.jabatan,
      isDefaultEmail: Boolean(admin.is_default_email),
    },
  });

  attachSessionCookie(response, admin.id, admin.email);
  return response;
}
