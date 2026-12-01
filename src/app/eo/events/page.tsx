import { redirect } from 'next/navigation';
import { getEoIdentity, isEoApproved, organizerEventWhere } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
import { EoEventManager } from '@/components/EoEventManager';
export const dynamic = 'force-dynamic';

export default async function EoEventsPage() {
  const identity = await getEoIdentity();
  if (!identity) redirect('/admin-login?callbackUrl=%2Feo%2Fevents');
  const events = await prisma.event.findMany({
    where: organizerEventWhere(identity),
    include: { categories: { orderBy: { name: 'asc' } } },
    orderBy: { startAt: 'desc' }
  });
  return <EoEventManager initialEvents={events} canManage={isEoApproved(identity)} />;
}
