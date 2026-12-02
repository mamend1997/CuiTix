import { redirect } from 'next/navigation';
import { getEoIdentity, isEoApproved, organizerEventWhere } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
import { EoEventManagerView } from '@/components/EoEventManagerView';
export const dynamic = 'force-dynamic';

export default async function EoEventsPage({ searchParams }: { searchParams: { create?: string } }) {
  const identity = await getEoIdentity();
  if (!identity) redirect('/eo/login?callbackUrl=%2Feo%2Fevents');
  const events = await prisma.event.findMany({
    where: organizerEventWhere(identity),
    include: { categories: { orderBy: { name: 'asc' } } },
    orderBy: { startAt: 'desc' }
  });
  const normalizeList = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  const normalizedEvents = events.map((event) => ({
    ...event,
    supportingImageUrls: normalizeList(event.supportingImageUrls),
    facilities: normalizeList(event.facilities)
  }));
  return <EoEventManagerView initialEvents={normalizedEvents} canManage={isEoApproved(identity)} initialFormOpen={searchParams.create === '1'} />;
}
