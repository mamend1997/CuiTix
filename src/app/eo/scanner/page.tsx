import { redirect } from 'next/navigation';
import { getEoIdentity, isEoApproved, organizerEventWhere } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
import { EoQrScanner } from '@/components/EoQrScanner';
export const dynamic = 'force-dynamic';

export default async function EoScannerPage() {
  const identity = await getEoIdentity();
  if (!identity) redirect('/admin-login?callbackUrl=%2Feo%2Fscanner');
  const events = await prisma.event.findMany({ where: organizerEventWhere(identity), select: { id: true, title: true }, orderBy: { startAt: 'desc' } });
  return <EoQrScanner events={events} canScan={isEoApproved(identity)} />;
}
