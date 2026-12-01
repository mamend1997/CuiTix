import { redirect } from 'next/navigation';
import { getEoIdentity } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
import { EoProfileForm } from '@/components/EoProfileForm';
export const dynamic = 'force-dynamic';

export default async function EoProfilePage() {
  const identity = await getEoIdentity();
  if (!identity) redirect('/admin-login?callbackUrl=%2Feo%2Fprofile');
  if (!identity.eoId) return <p>Profil EO hanya tersedia untuk akun organizer.</p>;
  const profile = await prisma.eventOrganizer.findFirst({ where: { id: identity.eoId, userId: identity.userId } });
  if (!profile) return <p>Profil EO tidak ditemukan.</p>;
  return <EoProfileForm profile={profile}/>;
}
