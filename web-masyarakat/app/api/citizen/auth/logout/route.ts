import { NextResponse } from 'next/server';
import { clearCitizenCookie } from '../../../../../lib/citizen-auth';

export async function POST() {
  const response = NextResponse.json({ success: true });
  clearCitizenCookie(response);
  return response;
}
