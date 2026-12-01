import { NextRequest } from 'next/server';

export function getPublicSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');

  const prodVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodVercel) return `https://${prodVercel.replace(/\/$/, '')}`;

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/\/$/, '')}`;

  return 'http://localhost:3000';
}

export function getRequestOrigin(request: NextRequest): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host')?.trim();
  if (host) {
    const protoHeader = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const proto = protoHeader || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  }

  return request.nextUrl.origin.replace(/\/$/, '');
}
