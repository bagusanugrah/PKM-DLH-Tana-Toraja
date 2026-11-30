import { redirect } from 'next/navigation';
import { getSessionAdmin } from '../../lib/auth';
import { AdminShell } from '../../components/AdminShell';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getSessionAdmin();
  if (!admin) {
    redirect('/login');
  }

  return <AdminShell admin={admin}>{children}</AdminShell>;
}
