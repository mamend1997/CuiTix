import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ user: null });
  const user = session.user as typeof session.user & { id?: string; phone?: string; role?: string };
  return NextResponse.json({ user: { id: user.id, fullName: user.name || 'Pengguna', phone: user.phone, role: user.role } });
}
