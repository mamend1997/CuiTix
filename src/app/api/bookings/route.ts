import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const bookingSchema = z.object({
  eventId: z.string().cuid(),
  categoryId: z.string().cuid(),
  quantity: z.number().int().min(1).max(8),
  buyerName: z.string().trim().min(3).max(100),
  buyerEmail: z.string().email().max(254),
  buyerPhone: z.string().regex(/^\+?[0-9]{8,15}$/)
});

const inflight = new Map<string, number>();

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  const now = Date.now();
  const count = inflight.get(ip) ?? 0;
  if (count >= 20) return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 });
  inflight.set(ip, count + 1); setTimeout(() => inflight.set(ip, Math.max(0, (inflight.get(ip) ?? 1) - 1)), 60_000);

  const parsed = bookingSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Data pemesanan tidak valid', details: parsed.error.flatten() }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string; quota: number; sold: number; held: number; price: number; maxPerBooking: number; saleEndsAt: Date }>>`
        SELECT id, quota, sold, held, price, \`maxPerBooking\`, \`saleEndsAt\`
        FROM \`TicketCategory\` WHERE id = ${parsed.data.categoryId} AND \`eventId\` = ${parsed.data.eventId}
        FOR UPDATE
      `;
      const category = locked[0];
      if (!category) throw new Error('Kategori tiket tidak ditemukan');
      if (parsed.data.quantity > category.maxPerBooking) throw new Error('Jumlah melebihi batas pembelian');
      if (category.saleEndsAt < new Date()) throw new Error('Penjualan tiket sudah berakhir');
      if (category.sold + category.held + parsed.data.quantity > category.quota) throw new Error('Stok tiket tidak mencukupi');

      await tx.ticketCategory.update({
        where: { id: category.id },
        data: { held: { increment: parsed.data.quantity } }
      });

      const code = `TKT-${crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`;
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      const booking = await tx.booking.create({
        data: {
          code, eventId: parsed.data.eventId, buyerName: parsed.data.buyerName,
          buyerEmail: parsed.data.buyerEmail, buyerPhone: parsed.data.buyerPhone,
          subtotal: category.price * parsed.data.quantity, expiresAt,
          items: { create: { categoryId: category.id, quantity: parsed.data.quantity, unitPrice: category.price } },
          payment: { create: { provider: 'sandbox', amount: category.price * parsed.data.quantity, status: 'PENDING' } }
        }
      });
      return { code, expiresAt, bookingId: booking.id, subtotal: booking.subtotal };
    }, { isolationLevel: 'Serializable' });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuat reservasi';
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
