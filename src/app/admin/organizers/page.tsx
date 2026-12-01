import { redirect } from 'next/navigation';
import { getEoIdentity } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
import { OrganizerReviewPanel } from '@/components/OrganizerReviewPanel';
export const dynamic = 'force-dynamic';

export default async function AdminOrganizersPage() {
  const identity = await getEoIdentity();
  if (identity?.role !== 'ADMIN') redirect('/admin');
  const organizers = await prisma.eventOrganizer.findMany({ include: { user: { select: { email: true } }, _count: { select: { events: true } } }, orderBy: { createdAt: 'desc' } });
  return <OrganizerReviewPanel initial={organizers}/>;
}
