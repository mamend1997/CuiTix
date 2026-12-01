import { prisma } from '@/lib/prisma';
import { AdminManager } from '@/components/AdminManager';
export const dynamic = 'force-dynamic';
export default async function PagesAdminPage() {
  const pages = await prisma.staticPage.findMany({ orderBy: { slug: 'asc' } });
  return <AdminManager kind="pages" initial={{ pages }} />;
}
