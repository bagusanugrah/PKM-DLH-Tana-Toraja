import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSupabaseServer } from './supabase';

export const CITIZEN_COOKIE_NAME = 'dlh_citizen_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 hari

export interface CitizenUserSession {
  id: string;
  email: string;
  nama: string;
  phone: string;
  kecamatan: string;
  alamat: string;
}

interface TokenPayload {
  sub: string;
  email: string;
  exp: number;
}

function getSessionSecret(): string {
  return (
    process.env.CITIZEN_SESSION_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    'dlh_tana_toraja_citizen_dev_secret_key_2026'
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function hashSha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function signCitizenToken(citizenId: string, email: string): string {
  const payload: TokenPayload = {
    sub: citizenId,
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifyCitizenToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded.sub || !decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function attachCitizenCookie(response: NextResponse, citizenId: string, email: string): void {
  const token = signCitizenToken(citizenId, email);
  response.cookies.set(CITIZEN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearCitizenCookie(response: NextResponse): void {
  response.cookies.set(CITIZEN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionCitizen(): Promise<CitizenUserSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(CITIZEN_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifyCitizenToken(token);
  if (!verified) return null;

  const supabase = getSupabaseServer();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('citizen_users')
    .select('id, email, nama, phone, kecamatan, alamat')
    .eq('id', verified.sub)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: data.id,
    email: data.email,
    nama: data.nama,
    phone: data.phone,
    kecamatan: data.kecamatan || '',
    alamat: data.alamat || '',
  };
}

export async function requireCitizenApi() {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Koneksi database Supabase belum dikonfigurasi.' },
        { status: 503 }
      ),
    };
  }

  const citizen = await getSessionCitizen();
  if (!citizen) {
    const res = NextResponse.json(
      { error: 'Sesi Anda telah berakhir atau akun tidak ditemukan. Silakan masuk kembali.' },
      { status: 401 }
    );
    if (cookies().has(CITIZEN_COOKIE_NAME)) {
      clearCitizenCookie(res);
    }
    return {
      errorResponse: res,
    };
  }

  return { citizen, supabase };
}
