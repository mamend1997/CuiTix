import { redirect } from 'next/navigation';
import { getEoIdentity } from '@/lib/eo-auth';
import EoAdminManager from '@/components/EoAdminManager';

export const dynamic = 'force-dynamic';

export default async function AdminEoPage() {
  const identity = await getEoIdentity();
  if (identity?.role !== 'ADMIN') redirect('/admin');
  return <EoAdminManager />;
}
