import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { decryptSecret } from '@/lib/cms-secrets';

const serviceFee = 5000;
const categoryConfig = {
  vip: { name: 'Kelas Raja', fallbackPrice: 750000 },
  presale: { name: 'Kelas Utama', fallbackPrice: 350000 },
  reguler: { name: 'Kelas Terbuka', fallbackPrice: 150000 }
} as const;

const eventSlugs: Record<string, string> = {
  'murai-batu-nasional': 'piala-murai-batu-nasional-2026',
  'cucak-ijo-jabar': 'kejuaraan-cucak-ijo-jabar',
  'lovebird-surabaya': 'festival-lovebird-surabaya'
};
const recentRequests = new Map<string, number>();

const schema = z.object({
  eventId: z.string().min(1),
  buyerName: z.string().trim().min(3).max(100),
  buyerEmail: z.string().email().max(254),
  buyerPhone: z.string().trim().min(8).max(20),
  items: z.array(z.object({
    id: z.string().min(1).max(100),
    quantity: z.number().int().min(1).max(8)
  })).min(1).max(80)
}).superRefine((value, context) => {
  if (new Set(value.items.map((item) => item.id)).size !== value.items.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: 'Kategori tiket duplikat', path: ['items'] });
  }
});

function qiospayBaseUrl() {
  return (process.env.QIOSPAY_BASE_URL || 'https://my.qiospay.com/v1').replace(/\/+$/, '');
}

async function releaseBooking(bookingId: string) {
  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { items: true } });
    if (!booking || booking.status !== 'PENDING') return;
    await tx.booking.update({ where: { id: booking.id }, data: { status: 'CANCELLED' } });
    await tx.payment.updateMany({ where: { bookingId: booking.id }, data: { status: 'FAILED' } });
    for (const item of booking.items) {
      await tx.ticketCategory.update({ where: { id: item.categoryId }, data: { held: { decrement: item.quantity } } });
    }
  }, { isolationLevel: 'Serializable' });
}

export async function POST(request: NextRequest) {
  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  const lastRequestAt = recentRequests.get(clientIp) ?? 0;
  if (Date.now() - lastRequestAt < 3000) {
    return NextResponse.json({ error: 'Tunggu sebentar sebelum mencoba lagi.' }, { status: 429 });
  }
  recentRequests.set(clientIp, Date.now());

  const configuredGateway = await prisma.paymentGatewaySettings.findUnique({ where: { id: 'main' } }).catch(() => null);
  if (configuredGateway && configuredGateway.provider !== 'qiospay') {
    return NextResponse.json({ error: `Provider ${configuredGateway.provider} belum terintegrasi pada checkout.` }, { status: 503 });
  }
  const apiKey = process.env.QIOSPAY_API_KEY || decryptSecret(configuredGateway?.encryptedApiKey ?? null);
  if (!apiKey) return NextResponse.json({ error: 'Integrasi QiosPay belum dikonfigurasi' }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data pemesanan tidak valid' }, { status: 400 });

  const phoneDigits = parsed.data.buyerPhone.replace(/\D/g, '');
  const buyerPhone = phoneDigits.startsWith('0') ? `+62${phoneDigits.slice(1)}` : phoneDigits.startsWith('62') ? `+${phoneDigits}` : `+62${phoneDigits}`;
  if (!/^\+?[0-9]{8,15}$/.test(buyerPhone)) return NextResponse.json({ error: 'Nomor WhatsApp tidak valid' }, { status: 400 });

  let booking: { id: string; code: string; expiresAt: Date; subtotal: number; eventTitle: string; amount: number };
  try {
    booking = await prisma.$transaction(async (tx) => {
      const eventSlug = eventSlugs[parsed.data.eventId] ?? parsed.data.eventId;
      const event = await tx.event.findFirst({ where: { OR: [{ id: eventSlug }, { slug: eventSlug }], status: 'PUBLISHED' } });
      if (!event) throw new Error('Lomba belum tersedia untuk pembayaran online');

      const reservedItems: Array<{ categoryId: string; quantity: number; unitPrice: number }> = [];
      let subtotal = 0;
      for (const item of parsed.data.items) {
        const legacyCategory = categoryConfig[item.id as keyof typeof categoryConfig];
        const category = legacyCategory
          ? await tx.ticketCategory.findFirst({ where: { eventId: event.id, name: legacyCategory.name } })
          : await tx.ticketCategory.findFirst({ where: { id: item.id, eventId: event.id } });
        if (!category) throw new Error(`Kategori ${item.id} tidak tersedia untuk lomba ini`);

        const locked = await tx.$queryRaw<Array<{ quota: number; sold: number; held: number; maxPerBooking: number; saleEndsAt: Date }>>`
          SELECT quota, sold, held, \`maxPerBooking\`, \`saleEndsAt\`
          FROM \`TicketCategory\` WHERE id = ${category.id} FOR UPDATE
        `;
        const stock = locked[0];
        if (!stock || stock.saleEndsAt < new Date()) throw new Error('Penjualan kategori tiket ini sudah berakhir');
        if (item.quantity > stock.maxPerBooking || stock.sold + stock.held + item.quantity > stock.quota) {
          throw new Error('Stok tiket tidak mencukupi atau jumlah melebihi batas pembelian');
        }

        await tx.ticketCategory.update({ where: { id: category.id }, data: { held: { increment: item.quantity } } });
        reservedItems.push({ categoryId: category.id, quantity: item.quantity, unitPrice: category.price });
        subtotal += category.price * item.quantity;
      }

      const amount = subtotal + serviceFee;
      if (amount < 1000 || amount > 10000000) throw new Error('Total pesanan di luar batas transaksi QiosPay');

      const code = `TKT-${crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`;
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      const created = await tx.booking.create({
        data: {
          code,
          eventId: event.id,
          buyerName: parsed.data.buyerName,
          buyerEmail: parsed.data.buyerEmail,
          buyerPhone,
          subtotal,
          expiresAt,
          items: { create: reservedItems },
          payment: { create: { provider: 'qiospay', amount, status: 'PENDING' } }
        }
      });
      return { id: created.id, code, expiresAt, subtotal, amount, eventTitle: event.title };
    }, { isolationLevel: 'Serializable' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuat reservasi';
    return NextResponse.json({ error: message }, { status: 409 });
  }

  try {
    const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/+$/, '');
    const invoiceResponse = await fetch(`${qiospayBaseUrl()}/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({
        order_id: booking.code,
        amount: booking.amount,
        keterangan: `Tiket ${booking.eventTitle}`,
        callback_url: `${siteUrl}/api/payments/qiospay/webhook`,
        redirect_url: `${siteUrl}/payment/${booking.code}`,
        expired_menit: 60,
        whatsapp_buyer: buyerPhone
      })
    });
    const responseBody = await invoiceResponse.json().catch(() => null);
    const invoice = z.object({ data: z.object({ id: z.string(), pay_url: z.string().url(), total_amount: z.number().int().positive(), expires_at: z.string().optional() }).passthrough() }).safeParse(responseBody);
    if (!invoiceResponse.ok || !invoice.success) {
      await releaseBooking(booking.id);
      return NextResponse.json({ error: 'QiosPay gagal membuat tagihan. Silakan coba kembali.' }, { status: 502 });
    }

    const payUrl = new URL(invoice.data.data.pay_url);
    if (payUrl.protocol !== 'https:' || payUrl.hostname !== 'my.qiospay.com') {
      await releaseBooking(booking.id);
      return NextResponse.json({ error: 'URL pembayaran dari QiosPay tidak valid' }, { status: 502 });
    }

    await prisma.payment.update({
      where: { bookingId: booking.id },
      data: { externalId: invoice.data.data.id, amount: invoice.data.data.total_amount }
    });
    if (invoice.data.data.expires_at) {
      const providerExpiry = new Date(invoice.data.data.expires_at);
      if (!Number.isNaN(providerExpiry.getTime())) {
        await prisma.booking.update({ where: { id: booking.id }, data: { expiresAt: providerExpiry } });
      }
    }

    return NextResponse.json({ bookingCode: booking.code });
  } catch {
    await releaseBooking(booking.id).catch(() => undefined);
    return NextResponse.json({ error: 'Tidak dapat terhubung ke QiosPay. Silakan coba kembali.' }, { status: 502 });
  }
}