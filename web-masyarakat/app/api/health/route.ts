import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '../../../lib/supabase';
import { isSmtpConfigured } from '../../../lib/mailer';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'web-masyarakat',
    supabaseConfigured: isSupabaseConfigured(),
    smtpConfigured: isSmtpConfigured(),
    time: new Date().toISOString(),
  });
}
