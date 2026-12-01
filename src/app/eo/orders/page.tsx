import { Prisma } from '@prisma/client';
import { redirect } from 'next/navigation';
import { Download, Search } from 'lucide-react';
import { getEoIdentity, organizerEventWhere } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';
import { PrintButton } from '@/components/PrintButton';
export const dynamic = 'force-dynamic';
const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
const statuses = ['PAID', 'PENDING', 'EXPIRED', 'REFUNDED'] as const;

export default async function EoOrdersPage({ searchParams }: { searchParams: { q?: string; status?: string; eventId?: string; classId?: string; from?: string; to?: string } }) {
  const identity = await getEoIdentity();
  if (!identity) redirect('/admin-login?callbackUrl=%2Feo%2Forders');
  const status = statuses.includes(searchParams.status as typeof statuses[number]) ? searchParams.status as typeof statuses[number] : undefined;
  const createdAt: Prisma.DateTimeFilter = {};
  if (searchParams.from) createdAt.gte = new Date(searchParams.from);
  if (searchParams.to) createdAt.lte = new Date(`${searchParams.to}T23:59:59.999`);
  const where: Prisma.BookingWhereInput = {
    event: { ...organizerEventWhere(identity), ...(searchParams.eventId ? { id: searchParams.eventId } : {}) },
    ...(status ? { status } : {}), ...(Object.keys(createdAt).length ? { createdAt } : {}),
    ...(searchParams.classId ? { items: { some: { categoryId: searchParams.classId } } } : {}),
    ...(searchParams.q ? { OR: [{ code: { contains: searchParams.q } }, { buyerName: { contains: searchParams.q } }, { buyerPhone: { contains: searchParams.q } }] } : {})
  };
  const [bookings, events, categories] = await Promise.all([
    prisma.booking.findMany({ where, include: { event: true, items: { include: { category: true, tickets: { orderBy: { gantanganNumber: 'asc' } } } } }, orderBy: { createdAt: 'desc' }, take: 1000 }),
    prisma.event.findMany({ where: organizerEventWhere(identity), select: { id: true, title: true }, orderBy: { startAt: 'desc' } }),
    prisma.ticketCategory.findMany({ where: { event: { ...organizerEventWhere(identity), ...(searchParams.eventId ? { id: searchParams.eventId } : {}) } }, select: { id: true, name: true, eventId: true }, orderBy: { name: 'asc' } })
  ]);
  const query = new URLSearchParams(Object.entries(searchParams).filter((entry): entry is [string, string] => Boolean(entry[1])));
  query.set('format', 'csv');
  return <section className="space-y-6"><header className="flex flex-wrap items-end justify-between gap-4 print:hidden"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Pendaftaran peserta</p><h1 className="mt-1 text-2xl font-extrabold">Data Peserta & Pesanan</h1></div><div className="flex gap-2"><a href={`/api/eo/orders?${query}`} className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-3 py-2 text-sm font-bold text-white"><Download size={16}/> Export CSV</a><PrintButton/></div></header>
    <form className="grid gap-3 border border-slate-200 bg-white p-4 md:grid-cols-3 xl:grid-cols-6 print:hidden"><label className="relative xl:col-span-2"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input name="q" defaultValue={searchParams.q} placeholder="Kode / nama / nomor HP" className="w-full rounded border px-9 py-2 text-sm"/></label><select name="eventId" defaultValue={searchParams.eventId ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua lomba</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><select name="classId" defaultValue={searchParams.classId ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua kelas</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><select name="status" defaultValue={status ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><button className="rounded bg-slate-900 px-4 py-2 text-sm font-bold text-white">Filter</button><label className="text-xs font-semibold">Dari<input type="date" name="from" defaultValue={searchParams.from} className="mt-1 w-full rounded border px-2 py-2 text-sm font-normal"/></label><label className="text-xs font-semibold">Sampai<input type="date" name="to" defaultValue={searchParams.to} className="mt-1 w-full rounded border px-2 py-2 text-sm font-normal"/></label></form>
    <div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[1050px] text-left text-xs"><thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Booking</th><th>Peserta / kontak</th><th>Lomba / kelas</th><th>Nomor gantangan</th><th>Status bayar</th><th>Check-in</th><th>Nilai</th></tr></thead><tbody>{bookings.flatMap((booking) => booking.items.flatMap((item) => (item.tickets.length ? item.tickets : [null]).map((ticket, index) => <tr key={`${booking.id}-${item.id}-${index}`} className="border-t"><td className="p-3 font-bold">{booking.code}<small className="mt-1 block font-normal text-slate-500">{booking.createdAt.toLocaleDateString('id-ID')}</small></td><td>{ticket?.holderName ?? booking.buyerName}<small className="block text-slate-500">{booking.buyerPhone}</small></td><td>{booking.event.title}<small className="block text-slate-500">{item.category.name}</small></td><td>{ticket?.gantanganNumber ?? '—'}</td><td className={booking.status === 'PAID' ? 'font-bold text-emerald-700' : 'font-bold text-amber-700'}>{booking.status}</td><td>{ticket?.checkedInAt ? ticket.checkedInAt.toLocaleString('id-ID') : ticket?.status === 'CHECKED_IN' || ticket?.status === 'USED' ? 'Sudah hadir' : 'Belum hadir'}</td><td>{money(item.unitPrice)}</td></tr>)))}{!bookings.length && <tr><td className="p-8 text-center text-slate-500" colSpan={7}>Tidak ada peserta sesuai filter.</td></tr>}</tbody></table></div>
  </section>;
}
