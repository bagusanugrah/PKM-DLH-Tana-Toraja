import type { Metadata } from 'next';
import './globals.css';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { getSiteBundle } from '../lib/api';
import { getSessionCitizen } from '../lib/citizen-auth';
import { getPublicSiteUrl } from '../lib/site-url';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(getPublicSiteUrl()),
  title: {
    default: 'Dinas Lingkungan Hidup Kabupaten Tana Toraja',
    template: '%s | DLH Kabupaten Tana Toraja',
  },
  description:
    'Situs resmi Dinas Lingkungan Hidup Kabupaten Tana Toraja: jadwal angkut sampah, lokasi TPS, layanan, dan pengaduan lingkungan.',
  keywords: [
    'DLH Tana Toraja',
    'Dinas Lingkungan Hidup Tana Toraja',
    'jadwal sampah Makale',
    'TPS Tana Toraja',
    'pengaduan lingkungan Toraja',
    'bank sampah Tana Toraja',
  ],
  authors: [{ name: 'Dinas Lingkungan Hidup Kabupaten Tana Toraja' }],
  creator: 'Pemerintah Kabupaten Tana Toraja',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: '/',
    siteName: 'Dinas Lingkungan Hidup Kabupaten Tana Toraja',
    title: 'Dinas Lingkungan Hidup Kabupaten Tana Toraja',
    description:
      'Situs resmi Dinas Lingkungan Hidup Kabupaten Tana Toraja: jadwal angkut sampah, lokasi TPS, layanan, dan pengaduan lingkungan.',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ site }, citizen] = await Promise.all([getSiteBundle(), getSessionCitizen()]);

  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-white text-gray-900 font-sans antialiased overflow-x-hidden">
        <Header site={site} citizenName={citizen?.nama || null} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer site={site} />
      </body>
    </html>
  );
}
