import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import {
  buildBackupZipBuffer,
  signPreResetBackupToken,
} from '../../../../../lib/backup-crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const reasonParam = request.nextUrl.searchParams.get('reason');
  const reason = reasonParam === 'pre-reset' ? 'pre-reset' : 'manual';

  try {
    const { zipBuffer, fileName, backupSha256 } = await buildBackupZipBuffer({
      supabase: guard.supabase,
      createdBy: guard.admin.email,
      reason,
    });

    const backupToken = signPreResetBackupToken(guard.admin.id, backupSha256);

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'X-Backup-Token': backupToken,
        'X-Backup-Filename': fileName,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Export backup gagal:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal membuat file backup ZIP.',
      },
      { status: 500 }
    );
  }
}
