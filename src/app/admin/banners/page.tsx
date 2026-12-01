import { prisma } from '@/lib/prisma';
import { AdminManager } from '@/components/AdminManager';
export const dynamic = 'force-dynamic';
export default async function BannersAdminPage() {
  const banners = await prisma.promoBanner.findMany({ orderBy: { order: 'asc' } });
  return <AdminManager kind="banners" initial={{ banners }} />;
}
