import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { allocateGantanganNumbers } from '@/lib/gantangan';

const schema = z.object({ bookingCode: z.string().regex(/^TKT-[A-Z0-9]{10}$/), outcome: z.enum(['success', 'failed']) });

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Payload pembayaran tidak valid' }, { status: 400 });

  const booking = await prisma.booking.findUnique({ where: { code: parsed.data.bookingCode }, include: { items: { include: { category: true } }, payment: true } });
  if (!booking) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  if (booking.expiresAt < new Date()) return NextResponse.json({ error: 'Reservasi telah kedaluwarsa' }, { status: 410 });

  if (parsed.data.outcome === 'failed') {
    await prisma.payment.update({ where: { bookingId: booking.id }, data: { status: 'FAILED' } });
    return NextResponse.json({ success: false, status: 'FAILED' });
  }

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({ where: { id: booking.id }, data: { status: 'PAID' } });
    await tx.payment.update({ where: { bookingId: booking.id }, data: { status: 'PAID', paidAt: new Date() } });
    for (const item of booking.items) {
      await tx.ticketCategory.update({ where: { id: item.categoryId }, data: { held: { decrement: item.quantity }, sold: { increment: item.quantity }, soldCount: { increment: item.quantity } } });
      await tx.ticketClass.updateMany({ where: { ticketCategoryId: item.categoryId }, data: { soldCount: { increment: item.quantity } } });
      const gantanganNumbers = await allocateGantanganNumbers(tx, item.categoryId, item.quantity, item.category.quota);
      await Promise.all(Array.from({ length: item.quantity }, (_, i) => tx.ticket.create({
        data: { bookingId: booking.id, bookingItemId: item.id, gantanganNumber: gantanganNumbers[i], qrCode: `${booking.code}-${i + 1}-${crypto.randomUUID().slice(0, 8)}`, holderName: booking.buyerName }
      })));
    }
  }, { isolationLevel: 'Serializable' });

  return NextResponse.json({ success: true, status: 'PAID', bookingCode: booking.code });
}
