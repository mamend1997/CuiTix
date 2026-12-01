import Link from 'next/link';
import { CalendarDays, CircleDollarSign, Clock3, Ticket } from 'lucide-react';
import { getEoIdentity, organizerEventWhere } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
export const dynamic = 'force-dynamic';
const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

export default async function EoDashboardPage() {
  const identity = await getEoIdentity();
  if (!identity) return null;
  const eventOwner = organizerEventWhere(identity);
  const since = new Date(); since.setDate(since.getDate() - 6); since.setHours(0, 0, 0, 0);
  const bookingOwner = { event: eventOwner };
  const [income, sold, activeEvents, pending, bookings, daily] = await Promise.all([
    prisma.booking.aggregate({ _sum: { subtotal: true }, where: { ...bookingOwner, status: 'PAID' } }),
    prisma.bookingItem.aggregate({ _sum: { quantity: true }, where: { booking: { ...bookingOwner, status: 'PAID' } } }),
    prisma.event.count({ where: { ...eventOwner, status: { in: ['PUBLISHED', 'PAUSED', 'PENDING_REVIEW'] } } }),
    prisma.booking.count({ where: { ...bookingOwner, status: 'PENDING' } }),
    prisma.booking.findMany({ where: bookingOwner, take: 5, orderBy: { createdAt: 'desc' }, include: { event: true } }),
    prisma.booking.findMany({ where: { ...bookingOwner, status: 'PAID', createdAt: { gte: since } }, select: { createdAt: true, items: { select: { quantity: true } } } })
  ]);
  const chart = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(since); date.setDate(since.getDate() + index);
    const count = daily.reduce((sum, booking) => sum + (booking.createdAt.toDateString() === date.toDateString() ? booking.items.reduce((total, item) => total + item.quantity, 0) : 0), 0);
    return { label: date.toLocaleDateString('id-ID', { weekday: 'short' }), count };
  });
  const max = Math.max(...chart.map((item) => item.count), 1);
  const stats = [
    { label: 'Penjualan kotor', value: money(income._sum.subtotal ?? 0), Icon: CircleDollarSign, color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { label: 'Tiket terjual', value: (sold._sum.quantity ?? 0).toLocaleString('id-ID'), Icon: Ticket, color: 'text-blue-800', bg: 'bg-blue-50' },
    { label: 'Lomba aktif', value: activeEvents.toLocaleString('id-ID'), Icon: CalendarDays, color: 'text-violet-700', bg: 'bg-violet-50' },
    { label: 'Pembayaran pending', value: pending.toLocaleString('id-ID'), Icon: Clock3, color: 'text-amber-700', bg: 'bg-amber-50' }
  ];
  return <div className="space-y-7"><header><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Dashboard EO</p><h1 className="mt-1 text-2xl font-extrabold">Ringkasan penjualan lomba</h1></header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ label, value, Icon, color, bg }) => <article key={label} className="border border-slate-200 bg-white p-5"><span className={`grid h-10 w-10 place-items-center ${bg} ${color}`}><Icon size={20}/></span><p className="mt-4 text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold">{value}</p></article>)}</div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]"><section className="border border-slate-200 bg-white p-5"><h2 className="font-bold">Tiket terjual · 7 hari</h2><div className="mt-6 flex h-48 items-end gap-3 border-b border-slate-200 px-2">{chart.map((item) => <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold text-slate-600">{item.count}</span><div className="w-full max-w-10 bg-[#1687E5]" style={{ height: `${Math.max(4, item.count / max * 72)}%` }}/><span className="text-[10px] text-slate-500">{item.label}</span></div>)}</div></section>
      <section className="overflow-hidden border border-slate-200 bg-white"><div className="flex items-center justify-between border-b p-5"><h2 className="font-bold">Pesanan terbaru</h2><Link href="/eo/orders" className="text-xs font-bold text-blue-800">Semua pesanan</Link></div><div className="divide-y">{bookings.map((booking) => <div key={booking.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-bold">{booking.buyerName}</p><p className="truncate text-xs text-slate-500">{booking.code} · {booking.event.title}</p></div><div className="shrink-0 text-right"><p className="text-sm font-bold">{money(booking.subtotal)}</p><span className="text-[10px] font-bold text-slate-500">{booking.status}</span></div></div>)}{!bookings.length && <p className="p-5 text-sm text-slate-500">Belum ada pesanan.</p>}</div></section></div>
  </div>;
}
