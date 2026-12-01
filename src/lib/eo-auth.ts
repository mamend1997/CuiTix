import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export type EoIdentity = {
  userId: string;
  role: 'EO' | 'ADMIN';
  eoId: string | null;
  status: 'PENDING_VERIFICATION' | 'APPROVED' | 'SUSPENDED' | null;
};

type SessionUser = { id?: string; role?: string; eoId?: string | null; eoStatus?: string | null };

export async function getEoIdentity(): Promise<EoIdentity | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;
  if (!user?.id || (user.role !== 'EO' && user.role !== 'ADMIN')) return null;
  if (user.role === 'ADMIN') return { userId: user.id, role: 'ADMIN', eoId: null, status: null };
  if (!user.eoId) return null;
  return {
    userId: user.id,
    role: 'EO',
    eoId: user.eoId,
    status: user.eoStatus === 'APPROVED' || user.eoStatus === 'SUSPENDED' ? user.eoStatus : 'PENDING_VERIFICATION'
  };
}

export function isEoApproved(identity: EoIdentity) {
  return identity.role === 'ADMIN' || identity.status === 'APPROVED';
}

export function organizerEventWhere(identity: EoIdentity) {
  return identity.role === 'ADMIN' ? {} : { organizerId: identity.eoId! };
}
