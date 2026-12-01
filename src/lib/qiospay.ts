import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { allocateGantanganNumbers } from '@/lib/gantangan';

export function getQiospayBaseUrl() {
  return (process.env.QIOSPAY_BASE_URL || 'https://my.qiospay.com/v1').replace(/\/+$/, '');
}

export async function applyQiospayStatus(orderCode: string, status: string, paidAmount?: number) {
  const normalizedStatus = status.toLowerCase();
  if (!['paid', 'expired', 'cancelled', 'canceled'].includes(normalizedStatus)) return false;

  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { code: orderCode },
      include: { items: { include: { category: true } }, payment: true }
    });
    if (!booking?.payment) return false;
    if (normalizedStatus === 'paid' && paidAmount !== booking.payment.amount) return false;
    if (booking.status !== 'PENDING') {
      if (normalizedStatus === 'paid') return booking.status === 'PAID';
      if (normalizedStatus === 'expired') return booking.status === 'EXPIRED';
      return booking.status === 'CANCELLED';
    }

    if (normalizedStatus === 'paid') {
      await tx.booking.update({ where: { id: booking.id }, data: { status: 'PAID' } });
      await tx.payment.update({ where: { bookingId: booking.id }, data: { status: 'PAID', paidAt: new Date() } });
      for (const item of booking.items) {
        await tx.ticketCategory.update({ where: { id: item.categoryId }, data: { held: { decrement: item.quantity }, sold: { increment: item.quantity }, soldCount: { increment: item.quantity } } });
        await tx.ticketClass.updateMany({ where: { ticketCategoryId: item.categoryId }, data: { soldCount: { increment: item.quantity } } });
        const gantanganNumbers = await allocateGantanganNumbers(tx, item.categoryId, item.quantity, item.category.quota);
        await Promise.all(Array.from({ length: item.quantity }, (_, index) => tx.ticket.create({
          data: { bookingId: booking.id, bookingItemId: item.id, gantanganNumber: gantanganNumbers[index], qrCode: `${booking.code}-${index + 1}-${randomUUID().slice(0, 8)}`, holderName: booking.buyerName }
        })));
      }
      return true;
    }

    const isExpired = normalizedStatus === 'expired';
    await tx.booking.update({ where: { id: booking.id }, data: { status: isExpired ? 'EXPIRED' : 'CANCELLED' } });
    await tx.payment.update({ where: { bookingId: booking.id }, data: { status: isExpired ? 'EXPIRED' : 'CANCELLED' } });
    for (const item of booking.items) {
      await tx.ticketCategory.update({ where: { id: item.categoryId }, data: { held: { decrement: item.quantity } } });
    }
    return true;
  }, { isolationLevel: 'Serializable' });
}