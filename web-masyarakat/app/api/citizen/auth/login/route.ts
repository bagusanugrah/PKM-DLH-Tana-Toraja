import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServer } from '../../../../../lib/supabase';
import { attachCitizenCookie, verifyPassword } from '../../../../../lib/citizen-auth';

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Database Supabase belum dikonfigurasi.' },
      { status: 503 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email dan password wajib diisi.' },
      { status: 400 }
    );
  }

  const { data: user, error } = await supabase
    .from('citizen_users')
    .select('id, email, password_hash, nama, phone, kecamatan, alamat')
    .ilike('email', email)
    .maybeSingle();

  if (error || !user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json(
      { error: 'Email atau password salah.' },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      nama: user.nama,
      phone: user.phone,
      kecamatan: user.kecamatan,
      alamat: user.alamat,
    },
  });

  attachCitizenCookie(response, user.id, user.email);
  return response;
}
