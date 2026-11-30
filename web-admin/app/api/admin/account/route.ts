import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, requireAdminApi, verifyPassword } from '../../../../lib/auth';
import { isSmtpConfigured } from '../../../../lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET() {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  return NextResponse.json({
    admin: guard.admin,
    smtpConfigured: isSmtpConfigured(),
  });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    action?: 'profile' | 'password';
    nama?: string;
    jabatan?: string;
    currentPassword?: string;
    newPassword?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  if (body.action === 'password') {
    const { data: adminRow } = await guard.supabase
      .from('admin_users')
      .select('email, password_hash, is_default_email')
      .eq('id', guard.admin.id)
      .single();

    if (!adminRow) {
      return NextResponse.json({ error: 'Akun admin tidak ditemukan.' }, { status: 404 });
    }

    if (adminRow.is_default_email || adminRow.email.toLowerCase().endsWith('.local')) {
      return NextResponse.json(
        {
          error:
            'Password belum dapat diubah selama akun masih menggunakan email dummy default. Silakan ganti dan verifikasi email Anda dengan OTP terlebih dahulu agar fitur Lupa Password berfungsi.',
        },
        { status: 403 }
      );
    }

    const currentPassword = body.currentPassword || '';
    const newPassword = body.newPassword || '';

    if (!currentPassword || newPassword.length < 8) {
      return NextResponse.json(
        { error: 'Password saat ini wajib diisi dan password baru minimal 8 karakter.' },
        { status: 400 }
      );
    }

    if (!verifyPassword(currentPassword, adminRow.password_hash)) {
      return NextResponse.json(
        { error: 'Password saat ini tidak sesuai.' },
        { status: 400 }
      );
    }

    const { error } = await guard.supabase
      .from('admin_users')
      .update({
        password_hash: hashPassword(newPassword),
        updated_at: new Date().toISOString(),
      })
      .eq('id', guard.admin.id);

    if (error) {
      return NextResponse.json({ error: 'Gagal memperbarui password.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Password berhasil diperbarui.' });
  }

  // Update profile (nama & jabatan) — TIDAK pernah mengizinkan update email di endpoint ini!
  const nama = (body.nama || '').trim();
  const jabatan = (body.jabatan || '').trim();
  if (nama.length < 2) {
    return NextResponse.json({ error: 'Nama admin minimal 2 huruf.' }, { status: 400 });
  }

  const { error } = await guard.supabase
    .from('admin_users')
    .update({
      nama,
      jabatan: jabatan || guard.admin.jabatan,
      updated_at: new Date().toISOString(),
    })
    .eq('id', guard.admin.id);

  if (error) {
    return NextResponse.json({ error: 'Gagal menyimpan profil admin.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: 'Profil admin berhasil diperbarui.' });
}
