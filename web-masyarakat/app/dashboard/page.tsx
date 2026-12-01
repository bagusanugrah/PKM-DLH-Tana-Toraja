import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSessionCitizen } from '../../lib/citizen-auth';
import { fetchServices } from '../../lib/services';
import { CitizenDashboardClient } from '../../components/CitizenDashboardClient';

export const dynamic = 'force-dynamic';

export default async function CitizenDashboardPage() {
  const citizen = await getSessionCitizen();
  if (!citizen) {
    redirect('/masuk?next=/dashboard');
  }

  const allServices = await fetchServices();
  const onlineServices = allServices.filter((s) => s.serviceMode === 'online');

  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-gray-500">Memuat dashboard warga...</div>}>
      <CitizenDashboardClient initialUser={citizen} onlineServices={onlineServices} />
    </Suspense>
  );
}
