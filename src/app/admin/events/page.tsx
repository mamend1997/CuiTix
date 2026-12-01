import { prisma } from '@/lib/prisma';
import { AdminManager } from '@/components/AdminManager';
export const dynamic = 'force-dynamic';
export default async function EventsAdminPage() {
  const events = await prisma.event.findMany({ include: { categories: true }, orderBy: { startAt: 'desc' } });
  const categories = await prisma.eventCategory.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  return <AdminManager kind="events" initial={{ events, categories }} />;
}
