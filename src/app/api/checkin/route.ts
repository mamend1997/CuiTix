import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const schema = z.object({ qrCode: z.string().min(10).max(200) });

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ valid: false, reason: 'Format QR tidak valid' }, { status: 400 });
  const ticket = await prisma.ticket.findUnique({ where: { qrCode: parsed.data.qrCode }, include: { booking: { include: { event: true } } } });
  if (!ticket) return NextResponse.json({ valid: false, reason: 'Tiket tidak ditemukan' }, { status: 404 });
  if (ticket.status === 'USED') return NextResponse.json({ valid: false, reason: 'Tiket sudah digunakan', ticket }, { status: 409 });
  if (ticket.status === 'VOID') return NextResponse.json({ valid: false, reason: 'Tiket dibatalkan' }, { status: 409 });
  await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'USED', checkedInAt: new Date() } });
  return NextResponse.json({ valid: true, holderName: ticket.holderName, event: ticket.booking.event.title });
}
