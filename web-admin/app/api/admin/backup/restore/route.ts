import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, requireAdminApi } from '../../../../../lib/auth';
import {
  RESTORE_CONFIRM_PHRASE,
  executeRestoreFromArchive,
  verifyBackupArchive,
} from '../../../../../lib/backup-crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_ZIP_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Format upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  const mode = String(formData.get('mode') || 'verify');
  const confirmText = String(formData.get('confirmText') || '').trim();

  if (!file || typeof file !== 'object' || !('arrayBuffer' in file) || file.size === 0) {
    return NextResponse.json({ error: 'Pilih file backup (.zip) terlebih dahulu.' }, { status: 400 });
  }

  if (!file.name.toLowerCase().endsWith('.zip')) {
    return NextResponse.json(
      { error: 'Hanya file berekstensi .zip hasil backup sistem yang diperbolehkan.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_ZIP_BYTES) {
    return NextResponse.json({ error: 'Ukuran file backup maksimal 50 MB.' }, { status: 400 });
  }

  const zipBuffer = Buffer.from(await file.arrayBuffer());
  const verification = await verifyBackupArchive(zipBuffer);

  if (!verification.ok) {
    return NextResponse.json({ valid: false, error: verification.error }, { status: 400 });
  }

  const { manifest } = verification.archive;
  const summary = {
    createdAt: manifest.createdAt,
    createdBy: manifest.createdBy,
    reason: manifest.reason,
    projectRef: manifest.projectRef,
    counts: manifest.counts,
    storageFilesCount: manifest.storageFilesCount,
  };

  if (mode === 'verify') {
    return NextResponse.json({ valid: true, summary });
  }

  if (mode !== 'execute') {
    return NextResponse.json({ error: 'Mode restore tidak dikenali.' }, { status: 400 });
  }

  if (confirmText !== RESTORE_CONFIRM_PHRASE) {
    return NextResponse.json(
      { error: `Ketik frasa konfirmasi "${RESTORE_CONFIRM_PHRASE}" dengan tepat.` },
      { status: 400 }
    );
  }

  try {
    await executeRestoreFromArchive(guard.supabase, verification.archive);
    const response = NextResponse.json({
      success: true,
      loggedOut: true,
      message: 'Seluruh data dan berkas dari file backup berhasil dipulihkan. Semua sesi akun telah dikeluarkan.',
      summary,
    });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    console.error('Restore backup gagal:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memulihkan data dari file backup.',
      },
      { status: 500 }
    );
  }
}
