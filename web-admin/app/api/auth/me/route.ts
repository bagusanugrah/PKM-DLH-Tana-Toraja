import { NextRequest, NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  getSessionAdmin,
} from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = await getSessionAdmin();
  const res = NextResponse.json(
    { admin },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  if (!admin && request.cookies.has(SESSION_COOKIE_NAME)) {
    clearSessionCookie(res);
  }
  return res;
}
