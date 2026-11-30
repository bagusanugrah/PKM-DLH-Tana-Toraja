import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '../../../../../lib/auth';
import { sendTestEmail } from '../../../../../lib/mailer';

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { testEmail?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const target = (body.testEmail || guard.admin.email).trim().toLowerCase();
  if (!target || target.endsWith('.local')) {
    return NextResponse.json(
      {
        error:
          'Masukkan alamat email tujuan nyata (atau ganti email dummy default terlebih dahulu) untuk menguji pengiriman Gmail SMTP.',
      },
      { status: 400 }
    );
  }

  const res = await sendTestEmail(target);
  if (!res.sent) {
    return NextResponse.json({ error: res.error || 'Gagal mengirim email uji.' }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    message: `Email uji berhasil dikirim ke ${target}. Konfigurasi Gmail SMTP berfungsi normal.`,
  });
}
