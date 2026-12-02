import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import { pruneOrphanedStorageFiles } from '../../../../../lib/storage-cleanup';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { dryRun?: boolean } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const dryRun = Boolean(body.dryRun);

  try {
    const result = await pruneOrphanedStorageFiles(guard.supabase, {
      dryRun,
      minAgeMs: 0,
    });
    return NextResponse.json({
      success: true,
      dryRun,
      ...result,
    });
  } catch (err) {
    console.error('Audit/prune storage gagal:', err);
    return NextResponse.json(
      { error: 'Gagal memeriksa atau membersihkan file yatim di Supabase Storage.' },
      { status: 500 }
    );
  }
}
