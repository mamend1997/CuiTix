import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { applyQiospayStatus, getQiospayBaseUrl } from '@/lib/qiospay';

export async function GET(_request: Request, { params }: { params: { code: string } }) {
  const apiKey = process.env.QIOSPAY_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'Integrasi QiosPay belum dikonfigurasi' }, { status: 503 });

  const booking = await prisma.booking.findUnique({
    where: { code: params.code },
    include: { event: true, items: { include: { category: true } }, payment: true }
  });
  if (!booking?.payment || booking.payment.provider !== 'qiospay') {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  let providerStatus = booking.payment.status;
  let payUrl: string | null = null;
  try {
    const invoiceResponse = await fetch(`${getQiospayBaseUrl()}/invoices/${encodeURIComponent(booking.payment.externalId || booking.code)}`, {
      headers: { 'x-api-key': apiKey },
      cache: 'no-store'
    });
    const body = await invoiceResponse.json().catch(() => null);
    const invoice = body && typeof body === 'object' && 'data' in body ? body.data : null;
    if (invoiceResponse.ok && invoice && typeof invoice === 'object') {
      if (typeof invoice.status === 'string') providerStatus = invoice.status.toUpperCase();
      if (typeof invoice.pay_url === 'string') {
        try {
          const parsedUrl = new URL(invoice.pay_url);
          if (parsedUrl.protocol === 'https:' && parsedUrl.hostname === 'my.qiospay.com') payUrl = parsedUrl.toString();
        } catch { /* Invalid provider URLs are not exposed to the browser. */ }
      }
      if (providerStatus === 'PAID') {
        const amount = Number.isSafeInteger(invoice.total_amount) ? invoice.total_amount as number : undefined;
        await applyQiospayStatus(booking.code, providerStatus, amount);
      } else if (['EXPIRED', 'CANCELLED', 'CANCELED'].includes(providerStatus)) {
        await applyQiospayStatus(booking.code, providerStatus);
      }
    }
  } catch {
    return NextResponse.json({ error: 'Status pembayaran belum dapat diperiksa' }, { status: 502 });
  }

  const status = providerStatus === 'PAID' ? 'PAID' : booking.status === 'PENDING' ? providerStatus : booking.status;
  return NextResponse.json({
    orderId: booking.code,
    eventTitle: booking.event.title,
    amount: booking.payment.amount,
    status,
    expiresAt: booking.expiresAt,
    payUrl,
    method: 'E-Wallet/QRIS - QRIS'
  });
}