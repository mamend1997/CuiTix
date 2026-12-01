import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST() {
  const expired = await prisma.booking.findMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date() } },
    include: { items: true }
  });

  await prisma.$transaction(async (tx) => {
    for (const booking of expired) {
      await tx.booking.update({ where: { id: booking.id }, data: { status: 'EXPIRED' } });
      await tx.payment.updateMany({ where: { bookingId: booking.id }, data: { status: 'EXPIRED' } });
      for (const item of booking.items) {
        await tx.ticketCategory.update({ where: { id: item.categoryId }, data: { held: { decrement: item.quantity } } });
      }
    }
  }, { isolationLevel: 'Serializable' });

  return NextResponse.json({ expired: expired.length });
}
