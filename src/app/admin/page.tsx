import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAdminDashboardData, requireAdminSession } from '@/lib/admin';
import { AdminConsoleClient } from '@/components/AdminConsoleClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const adminSession = await requireAdminSession();
  if (!adminSession) {
    notFound();
  }

  const initialData = await getAdminDashboardData();

  return (
    <AdminConsoleClient
      initialData={initialData}
      currentAdminId={adminSession.user.id}
    />
  );
}
