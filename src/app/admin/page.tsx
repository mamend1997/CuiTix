import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { CircleDollarSign, Ticket, CalendarDays, Clock3, ArrowUpRight } from 'lucide-react';
export const dynamic = 'force-dynamic';
const currency = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

export default async function AdminPage() {
  const since = new Date(); since.setDate(since.getDate() - 6); since.setHours(0, 0, 0, 0);
  const [income, sold, activeEvents, pending, bookings, daily] = await Promise.all([
    prisma.booking.aggregate({ _sum: { subtotal: true }, where: { status: 'PAID' } }),
    prisma.bookingItem.aggregate({ _sum: { quantity: true }, where: { booking: { status: 'PAID' } } }),
    prisma.event.count({ where: { status: 'PUBLISHED' } }),
    prisma.booking.count({ where: { status: 'PENDING' } }),
    prisma.booking.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { event: true } }),
    prisma.booking.findMany({ where: { status: 'PAID', createdAt: { gte: since } }, select: { createdAt: true, items: { select: { quantity: true } } } })
  ]);
  const chart = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(since); date.setDate(since.getDate() + index);
    const count = daily.reduce((sum, booking) => sum + (booking.createdAt.toDateString() === date.toDateString() ? booking.items.reduce((total, item) => total + item.quantity, 0) : 0), 0);
    return { label: date.toLocaleDateString('id-ID', { weekday: 'short' }), count };
  });
  const stats = [
    { label: 'Pendapatan tiket', value: currency(income._sum.subtotal ?? 0), Icon: CircleDollarSign, color: 'text-emerald-700', bg: 'bg-emerald-50' },
    { label: 'Tiket terjual', value: (sold._sum.quantity ?? 0).toLocaleString('id-ID'), Icon: Ticket, color: 'text-blue-800', bg: 'bg-blue-50' },
    { label: 'Event aktif', value: activeEvents.toLocaleString('id-ID'), Icon: CalendarDays, color: 'text-violet-700', bg: 'bg-violet-50' },
    { label: 'Transaksi pending', value: pending.toLocaleString('id-ID'), Icon: Clock3, color: 'text-amber-700', bg: 'bg-amber-50' }
  ];
  const max = Math.max(...chart.map((item) => item.count), 1);
  return <div className="space-y-7"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Dashboard Overview</p><h1 className="mt-1 text-2xl font-extrabold">Selamat datang di CuiTix</h1></div><Link href="/admin/events" className="rounded bg-[#0038A8] px-4 py-2.5 text-sm font-bold text-white">+ Buat event</Link></header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({ label, value, Icon, color, bg }) => <article key={label} className="rounded-md border border-slate-200 bg-white p-5"><span className={`grid h-10 w-10 place-items-center rounded ${bg} ${color}`}><Icon size={20}/></span><p className="mt-4 text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-extrabold text-slate-950">{value}</p></article>)}</div>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]"><section className="rounded-md border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-bold">Tiket terjual</h2><p className="mt-1 text-xs text-slate-500">7 hari terakhir</p></div><Ticket size={19} className="text-blue-800"/></div><div className="mt-7 flex h-48 items-end gap-3 border-b border-slate-200 px-2">{chart.map((item) => <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold text-slate-600">{item.count}</span><div className="w-full max-w-10 rounded-t-sm bg-[#1687E5]" style={{ height: `${Math.max(4, item.count / max * 72)}%` }}/><span className="text-[10px] text-slate-500">{item.label}</span></div>)}</div></section>
      <section className="overflow-hidden rounded-md border border-slate-200 bg-white"><div className="flex items-center justify-between border-b p-5"><h2 className="font-bold">Transaksi terbaru</h2><Link href="/admin/orders" className="flex items-center gap-1 text-xs font-bold text-blue-800">Semua <ArrowUpRight size={14}/></Link></div><div className="divide-y">{bookings.map((booking) => <div key={booking.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate text-sm font-bold">{booking.buyerName}</p><p className="mt-1 truncate text-xs text-slate-500">{booking.code} · {booking.event.title}</p></div><div className="shrink-0 text-right"><p className="text-sm font-bold">{currency(booking.subtotal)}</p><span className={`text-[10px] font-bold ${booking.status === 'PAID' ? 'text-emerald-700' : 'text-amber-700'}`}>{booking.status}</span></div></div>)}{bookings.length === 0 && <p className="p-5 text-sm text-slate-500">Belum ada transaksi.</p>}</div></section></div>
  </div>;
}
