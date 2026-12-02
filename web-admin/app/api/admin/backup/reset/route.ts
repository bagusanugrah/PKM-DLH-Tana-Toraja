import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, requireAdminApi } from '../../../../../lib/auth';
import {
  RESET_CONFIRM_PHRASE,
  executeResetToDefaults,
  verifyPreResetBackupToken,
} from '../../../../../lib/backup-crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    confirmText?: string;
    backupToken?: string;
    resetAdminAccount?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format request tidak valid.' }, { status: 400 });
  }

  const confirmText = (body.confirmText || '').trim();
  const backupToken = (body.backupToken || '').trim();
  const resetAdminAccount = Boolean(body.resetAdminAccount);

  if (confirmText !== RESET_CONFIRM_PHRASE) {
    return NextResponse.json(
      { error: `Konfirmasi tidak sesuai. Ketik "${RESET_CONFIRM_PHRASE}" dengan tepat.` },
      { status: 400 }
    );
  }

  if (!backupToken || !verifyPreResetBackupToken(backupToken, guard.admin.id)) {
    return NextResponse.json(
      {
        error:
          'Reset dibatalkan: backup otomatis sebelum reset belum terverifikasi atau kedaluwarsa. Ulangi langkah konfirmasi reset.',
      },
      { status: 400 }
    );
  }

  try {
    await executeResetToDefaults(guard.supabase, resetAdminAccount);

    const response = NextResponse.json({
      success: true,
      loggedOut: true,
      message: resetAdminAccount
        ? 'Seluruh data & akun admin berhasil direset ke kondisi default awal. Semua sesi akun telah dikeluarkan.'
        : 'Seluruh data operasional berhasil dihapus dan dikembalikan ke default awal. Semua sesi akun telah dikeluarkan.',
    });

    clearSessionCookie(response);
    return response;
  } catch (err) {
    console.error('Reset database gagal:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal mereset database ke data default.',
      },
      { status: 500 }
    );
  }
}
