import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function getSupabaseCreds() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)?.trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseCreds();
  return Boolean(
    url &&
      key &&
      url.startsWith('http') &&
      !url.includes('your-project-ref') &&
      !key.includes('your-supabase')
  );
}

/**
 * Server-side Supabase client menggunakan secret / service_role key.
 * JANGAN pernah diimpor di komponen 'use client'.
 */
export function getSupabaseServer(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const { url, key } = getSupabaseCreds();
  if (!cachedClient) {
    cachedClient = createClient(url!, key!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
      },
    });
  }
  return cachedClient;
}
