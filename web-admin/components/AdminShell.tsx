'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MessageSquareWarning,
  CalendarClock,
  MapPin,
  Megaphone,
  Briefcase,
  FileCheck2,
  Users,
  HelpCircle,
  Building2,
  ShieldAlert,
  UserCog,
  DatabaseBackup,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import type { AdminUserSession } from '../lib/auth';

interface AdminShellProps {
  admin: AdminUserSession;
  children: React.ReactNode;
}

const navItems = [
  { href: '/', label: 'Ringkasan', icon: LayoutDashboard },
  { href: '/pengaduan', label: 'Pengaduan Warga', icon: MessageSquareWarning },
  { href: '/jadwal', label: 'Jadwal Angkut', icon: CalendarClock },
  { href: '/lokasi', label: 'Lokasi TPS & Bank Sampah', icon: MapPin },
  { href: '/pengumuman', label: 'Pengumuman', icon: Megaphone },
  { href: '/layanan', label: 'Layanan Publik', icon: Briefcase },
  { href: '/pengajuan-layanan', label: 'Pengajuan Layanan', icon: FileCheck2 },
  { href: '/akun-warga', label: 'Akun Warga Terdaftar', icon: Users },
  { href: '/faq', label: 'FAQ Warga', icon: HelpCircle },
  { href: '/profil-dinas', label: 'Profil & Kontak Dinas', icon: Building2 },
  { href: '/backup-reset', label: 'Backup & Reset', icon: DatabaseBackup },
  { href: '/akun', label: 'Akun, Email OTP & SMTP', icon: UserCog },
];

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const forcingLogoutRef = useRef(false);

  const publicSiteUrl = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL?.trim() || '';

  useEffect(() => {
    let cancelled = false;

    const verifyAdminSession = async () => {
      if (forcingLogoutRef.current || cancelled) return;
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && !json.admin && !forcingLogoutRef.current) {
          forcingLogoutRef.current = true;
          await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
          window.location.replace('/login?reason=session-ended');
        }
      } catch {
        // Abaikan gangguan jaringan sementara
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void verifyAdminSession();
      }
    };

    const timer = setInterval(verifyAdminSession, 10000);
    window.addEventListener('focus', verifyAdminSession);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', verifyAdminSession);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Brand header */}
      <div className="px-5 py-4 border-b border-gray-200 bg-brand-darker text-white">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 block">
              Portal Pegawai DLH
            </span>
            <span className="text-base font-extrabold tracking-tight">
              Admin Tana Toraja
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-2 rounded-lg text-emerald-100 hover:bg-white/10 min-h-11 min-w-11 flex items-center justify-center"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu Admin">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold min-h-11 transition-colors ${
                active
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom admin profile & actions */}
      <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-900 truncate">{admin.nama}</p>
          <p className="text-xs text-gray-600 truncate">{admin.email}</p>
        </div>

        {publicSiteUrl && (
          <a
            href={publicSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-gray-800 text-xs font-semibold min-h-11 transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-brand" aria-hidden="true" />
            <span>Lihat Web Masyarakat</span>
          </a>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold min-h-11 transition-colors"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>{loggingOut ? 'Keluar...' : 'Keluar'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:flex-shrink-0 lg:sticky lg:top-0 lg:h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-800 min-h-11 min-w-11 flex items-center justify-center"
            aria-label="Buka menu navigasi admin"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <span className="text-sm font-extrabold text-gray-900 block truncate">
              Admin DLH Tana Toraja
            </span>
            <span className="text-xs text-gray-500 block truncate">{admin.email}</span>
          </div>
        </div>
        <Link
          href="/akun"
          className="px-3 py-2 rounded-lg bg-brand/10 text-brand text-xs font-bold min-h-11 inline-flex items-center whitespace-nowrap"
        >
          Akun
        </Link>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Default Dummy Email Warning */}
        {admin.isDefaultEmail && pathname !== '/akun' && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <strong className="block">Email Admin Masih Menggunakan Email Dummy Default ({admin.email})</strong>
                <span>
                  Segera ganti dengan email Gmail/dinas aktif melalui verifikasi OTP agar dapat menerima notifikasi pengaduan warga dan fitur lupa password.
                </span>
              </div>
            </div>
            <Link
              href="/akun"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold min-h-11 whitespace-nowrap"
            >
              Ganti Email + OTP
            </Link>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}
