import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { applyQiospayStatus } from '@/lib/qiospay';

export async function POST(request: NextRequest) {
  const secret = process.env.QIOSPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook belum dikonfigurasi' }, { status: 503 });

  const rawBody = await request.text();
  const signatureHeader = request.headers.get('x-qiospay-signature') ?? '';
  const timestamp = signatureHeader.match(/(?:^|,)\s*t=(\d+)/)?.[1];
  const signature = signatureHeader.match(/(?:^|,)\s*v1=([a-fA-F0-9]{64})/)?.[1];
  if (!timestamp || !signature || Math.abs(Date.now() / 1000 - Number(timestamp)) > 600) {
    return NextResponse.json({ error: 'Tanda tangan webhook tidak valid' }, { status: 401 });
  }

  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest();
  const received = Buffer.from(signature, 'hex');
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return NextResponse.json({ error: 'Tanda tangan webhook tidak valid' }, { status: 401 });
  }

  let payload: { event?: unknown; data?: Record<string, unknown> };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Payload webhook tidak valid' }, { status: 400 });
  }

  const data = payload.data ?? {};
  const orderCode = typeof data.ref_id === 'string' ? data.ref_id : typeof data.order_id === 'string' ? data.order_id : '';
  const eventStatus = typeof payload.event === 'string' ? payload.event.split('.').at(-1) ?? '' : '';
  const status = typeof data.status === 'string' ? data.status : eventStatus;
  if (!orderCode || !['paid', 'expired', 'cancelled', 'canceled'].includes(status.toLowerCase())) {
    return NextResponse.json({ received: true });
  }

  const paidAmount = Number.isSafeInteger(data.total_amount)
    ? data.total_amount as number
    : Number.isSafeInteger(data.amount) && Number.isSafeInteger(data.unique_code)
      ? (data.amount as number) + (data.unique_code as number)
      : undefined;
  const applied = await applyQiospayStatus(orderCode, status, paidAmount);
  return applied
    ? NextResponse.json({ received: true })
    : NextResponse.json({ error: 'Pesanan tidak ditemukan atau nominal tidak cocok' }, { status: 404 });
}