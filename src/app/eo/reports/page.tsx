import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { redirect } from 'next/navigation';
import { Download } from 'lucide-react';
import { getEoIdentity, organizerEventWhere } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
export const dynamic = 'force-dynamic';
const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
const statuses = ['PAID', 'PENDING', 'EXPIRED', 'REFUNDED'] as const;

export default async function EoReportsPage({ searchParams }: { searchParams: { eventId?: string; classId?: string; status?: string; from?: string; to?: string } }) {
  const identity = await getEoIdentity();
  if (!identity) redirect('/admin-login?callbackUrl=%2Feo%2Freports');
  const status = statuses.includes(searchParams.status as typeof statuses[number]) ? searchParams.status as typeof statuses[number] : undefined;
  const createdAt: Prisma.DateTimeFilter = {};
  if (searchParams.from && !Number.isNaN(new Date(searchParams.from).getTime())) createdAt.gte = new Date(searchParams.from);
  if (searchParams.to && !Number.isNaN(new Date(searchParams.to).getTime())) createdAt.lte = new Date(`${searchParams.to}T23:59:59.999`);
  const eventOwner = { ...organizerEventWhere(identity), ...(searchParams.eventId ? { id: searchParams.eventId } : {}) };
  const bookingFilter = { ...(status ? { status } : {}), ...(Object.keys(createdAt).length ? { createdAt } : {}) };
  const [categories, events] = await Promise.all([
    prisma.ticketCategory.findMany({
      where: { event: eventOwner, ...(searchParams.classId ? { id: searchParams.classId } : {}) },
      include: { event: { select: { title: true } }, bookingItems: { where: { booking: bookingFilter }, include: { booking: { select: { status: true, createdAt: true } } } } },
      orderBy: [{ event: { title: 'asc' } }, { name: 'asc' }]
    }),
    prisma.event.findMany({ where: organizerEventWhere(identity), select: { id: true, title: true }, orderBy: { startAt: 'desc' } })
  ]);
  const rows = categories.map((category) => {
    const soldCount = category.bookingItems.filter((item) => item.booking.status === 'PAID').reduce((sum, item) => sum + item.quantity, 0);
    const pendingCount = category.bookingItems.filter((item) => item.booking.status === 'PENDING').reduce((sum, item) => sum + item.quantity, 0);
    const gross = category.bookingItems.filter((item) => item.booking.status === 'PAID').reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return { id: category.id, eventId: category.eventId, eventTitle: category.event.title, name: category.name, price: category.price, quota: category.quota, soldCount, pendingCount, available: Math.max(0, category.quota - category.sold - category.held), gross, percent: category.quota ? Math.round(soldCount / category.quota * 100) : 0 };
  });
  const gross = rows.reduce((sum, row) => sum + row.gross, 0);
  const paidTickets = rows.reduce((sum, row) => sum + row.soldCount, 0);
  const pendingTickets = rows.reduce((sum, row) => sum + row.pendingCount, 0);
  const platformFee = Math.round(gross * 0.05);
  const since = new Date(); since.setDate(since.getDate() - 6); since.setHours(0, 0, 0, 0);
  const dailyBookings = await prisma.booking.findMany({ where: { event: eventOwner, status: 'PAID', createdAt: { gte: since } }, include: { items: { select: { quantity: true } } } });
  const chart = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(since); date.setDate(since.getDate() + index);
    return { label: date.toLocaleDateString('id-ID', { weekday: 'short' }), count: dailyBookings.filter((booking) => booking.createdAt.toDateString() === date.toDateString()).reduce((sum, booking) => sum + booking.items.reduce((total, item) => total + item.quantity, 0), 0) };
  });
  const max = Math.max(...chart.map((item) => item.count), 1);
  const exportQuery = new URLSearchParams({ ...(searchParams.eventId ? { eventId: searchParams.eventId } : {}), ...(searchParams.classId ? { classId: searchParams.classId } : {}), ...(searchParams.status ? { status: searchParams.status } : {}), ...(searchParams.from ? { from: searchParams.from } : {}), ...(searchParams.to ? { to: searchParams.to } : {}), format: 'csv' });
  return <section className="space-y-6"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Keuangan lomba</p><h1 className="mt-1 text-2xl font-extrabold">Laporan Penjualan</h1></div><Link href={`/api/eo/orders?${exportQuery}`} className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-3 py-2 text-sm font-bold text-white"><Download size={16}/> Export rekap CSV</Link></header>
    <form className="grid gap-3 border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"><select name="eventId" defaultValue={searchParams.eventId ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua lomba</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><select name="classId" defaultValue={searchParams.classId ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua kelas</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><select name="status" defaultValue={status ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input name="from" type="date" defaultValue={searchParams.from} className="rounded border px-3 py-2 text-sm"/><div className="flex gap-2"><input name="to" type="date" defaultValue={searchParams.to} className="min-w-0 flex-1 rounded border px-3 py-2 text-sm"/><button className="rounded bg-slate-900 px-4 py-2 text-sm font-bold text-white">Filter</button></div></form>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Stat label="Penjualan kotor" value={money(gross)}/><Stat label="Tiket paid" value={paidTickets.toLocaleString('id-ID')}/><Stat label="Estimasi platform (5%)" value={money(platformFee)}/><Stat label="Estimasi bersih EO" value={money(gross - platformFee)}/><Stat label="Tiket pending" value={pendingTickets.toLocaleString('id-ID')}/></div>
    <section className="border border-slate-200 bg-white p-5"><h2 className="font-bold">Tren tiket terjual · 7 hari</h2><div className="mt-6 flex h-44 items-end gap-3 border-b border-slate-200 px-2">{chart.map((item) => <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold">{item.count}</span><div className="w-full max-w-10 bg-[#1687E5]" style={{ height: `${Math.max(4, item.count / max * 72)}%` }}/><span className="text-[10px] text-slate-500">{item.label}</span></div>)}</div></section>
    <div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Lomba / Kelas</th><th>Harga</th><th>Kuota</th><th>Terjual</th><th>Sisa</th><th>Terjual %</th><th>Subtotal paid</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id} className="border-t"><td className="p-4 font-bold">{row.eventTitle}<small className="block font-normal text-slate-500">{row.name} · hold {row.pendingCount}</small></td><td>{money(row.price)}</td><td>{row.quota}</td><td>{row.soldCount}</td><td>{row.available}</td><td>{row.percent}%</td><td>{money(row.gross)}</td></tr>)}{!rows.length && <tr><td colSpan={7} className="p-8 text-center text-slate-500">Tidak ada kelas untuk filter ini.</td></tr>}</tbody></table></div>
  </section>;
}
function Stat({ label, value }: { label: string; value: string }) { return <article className="border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-lg font-extrabold">{value}</p></article>; }
