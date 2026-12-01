import { randomInt } from 'node:crypto';
import type { Prisma } from '@prisma/client';

export async function allocateGantanganNumbers(tx: Prisma.TransactionClient, categoryId: string, count: number, quota: number) {
  await tx.$queryRaw`SELECT id FROM \`TicketCategory\` WHERE id = ${categoryId} FOR UPDATE`;
  const tickets = await tx.ticket.findMany({
    where: { bookingItem: { categoryId }, gantanganNumber: { not: null } },
    select: { gantanganNumber: true }
  });
  const used = new Set(tickets.map((ticket) => ticket.gantanganNumber).filter((number): number is number => number !== null));
  const available = Array.from({ length: quota }, (_, index) => index + 1).filter((number) => !used.has(number));
  if (available.length < count) throw new Error('Nomor gantangan kelas ini sudah habis');
  const selected: number[] = [];
  while (selected.length < count) {
    const index = randomInt(available.length);
    selected.push(available[index]);
    available.splice(index, 1);
  }
  return selected;
}
