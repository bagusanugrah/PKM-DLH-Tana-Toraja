import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Admin DLH Tana Toraja',
    template: '%s | Admin DLH Tana Toraja',
  },
  description:
    'Panel Administrasi Resmi Dinas Lingkungan Hidup Kabupaten Tana Toraja.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-gray-50 text-gray-900 font-sans antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
