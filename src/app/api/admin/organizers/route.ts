import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getEoIdentity } from '@/lib/eo-auth';

export async function PATCH(request: NextRequest) {
  const identity = await getEoIdentity();
  if (identity?.role !== 'ADMIN') return NextResponse.json({ error: 'Hanya Super Admin yang dapat mengubah verifikasi EO.' }, { status: 403 });
  const parsed = z.object({ id: z.string().min(1), status: z.enum(['PENDING_VERIFICATION', 'APPROVED', 'SUSPENDED']) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data verifikasi tidak valid.' }, { status: 400 });
  const organizer = await prisma.eventOrganizer.update({ where: { id: parsed.data.id }, data: { status: parsed.data.status }, select: { id: true, status: true } }).catch(() => null);
  return organizer ? NextResponse.json({ organizer }) : NextResponse.json({ error: 'EO tidak ditemukan.' }, { status: 404 });
}
