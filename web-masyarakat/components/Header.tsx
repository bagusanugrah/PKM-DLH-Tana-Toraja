'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { UserCircle2 } from 'lucide-react';
import { NavMenu } from './NavMenu';
import { TextSizeControl } from './TextSizeControl';
import { TongkonanIcon } from './TorajaOrnament';
import { siteConfig, SiteConfig } from '../content/site';
import { CITIZEN_SESSION_INVALID_EVENT } from '../lib/citizen-session-client';

export function Header({
  site = siteConfig,
  citizenName = null,
}: {
  site?: SiteConfig;
  citizenName?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isHomePage = pathname === '/';

  const [activeCitizenName, setActiveCitizenName] = useState<string | null>(citizenName);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    setActiveCitizenName(citizenName);
  }, [citizenName]);

  useEffect(() => {
    const isDashboard = pathname.startsWith('/dashboard');
    if (!activeCitizenName && !isDashboard) return;

    let cancelled = false;

    const forceClientLogout = async () => {
      if (loggingOutRef.current || cancelled) return;
      loggingOutRef.current = true;
      try {
        await fetch('/api/citizen/auth/logout', { method: 'POST' }).catch(() => null);
        if (cancelled) return;
        setActiveCitizenName(null);
        if (pathname.startsWith('/dashboard')) {
          window.location.replace('/masuk?reason=akun-dihapus');
          return;
        }
        router.refresh();
      } finally {
        setTimeout(() => {
          loggingOutRef.current = false;
        }, 1500);
      }
    };

    const verifySession = async () => {
      try {
        const res = await fetch('/api/citizen/me', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && !json.user) {
          await forceClientLogout();
        }
      } catch {
        // Abaikan error jaringan sementara agar tidak salah logout
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void verifySession();
      }
    };

    const handleInvalidEvent = () => {
      void forceClientLogout();
    };

    void verifySession();
    const timer = setInterval(verifySession, 10000);
    window.addEventListener('focus', verifySession);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener(CITIZEN_SESSION_INVALID_EVENT, handleInvalidEvent);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', verifySession);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener(CITIZEN_SESSION_INVALID_EVENT, handleInvalidEvent);
    };
  }, [activeCitizenName, pathname, router]);

  return (
    <>
      {/* Skip link for screen readers and keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-3 focus:bg-brand focus:text-white focus:rounded-md focus:shadow-lg focus:font-semibold"
      >
        Lompat ke konten utama
      </a>

      <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-200 shadow-sm">
        {/* Top small official banner */}
        <div className="bg-brand-darker text-white text-xs px-4 py-1 flex items-center justify-between">
          <div className="container mx-auto flex items-center justify-between">
            <span className="font-medium tracking-wide">{site.pemerintah}</span>
            <span className="hidden sm:inline-block text-gray-200">{site.jamLayanan}</span>
          </div>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-2 sm:gap-3">
            {/* Logo and Department Name */}
            <Link
              href="/"
              className="flex items-center gap-2.5 sm:gap-3 focus-visible:rounded-md group py-1 min-w-0"
              aria-label="Kembali ke Beranda DLH Tana Toraja"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-brand flex items-center justify-center text-white shadow-md flex-shrink-0 group-hover:bg-brand-light transition-colors">
                <TongkonanIcon className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-gray-900 text-sm sm:text-lg leading-tight group-hover:text-brand transition-colors truncate">
                  DLH Tana Toraja
                </span>
                <span className="text-xs text-gray-600 hidden sm:inline-block leading-normal truncate">
                  Dinas Lingkungan Hidup Kabupaten Tana Toraja
                </span>
              </div>
            </Link>

            {/* Right actions */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
              <div className="hidden lg:block">
                <NavMenu isLoggedIn={Boolean(activeCitizenName)} />
              </div>

              <TextSizeControl />

              {/* Akun / Dashboard Warga Button (desktop & tablet) */}
              <Link
                href={activeCitizenName ? '/dashboard' : '/masuk'}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-800 font-semibold text-sm min-h-11 transition-colors"
              >
                <UserCircle2 className="w-4 h-4 text-brand" aria-hidden="true" />
                <span>{activeCitizenName ? 'Dashboard' : 'Masuk'}</span>
              </Link>

              {/* F02 Pengaduan Button: Tampil di header mobile (< lg) saat menu navigasi berada di dalam tombol Menu */}
              <Link
                href="/pengaduan"
                className={`lg:hidden inline-flex items-center justify-center px-3 sm:px-4 py-2 rounded-md font-semibold text-sm sm:text-base min-h-11 min-w-11 transition-all ${
                  isHomePage
                    ? 'border-2 border-brand text-brand hover:bg-brand hover:text-white'
                    : 'bg-brand hover:bg-brand-light text-white shadow-sm'
                }`}
                aria-label="Halaman Pengaduan Lingkungan"
              >
                <span>Pengaduan</span>
              </Link>

              {/* Mobile menu trigger */}
              <div className="lg:hidden">
                <NavMenu isLoggedIn={Boolean(activeCitizenName)} />
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
