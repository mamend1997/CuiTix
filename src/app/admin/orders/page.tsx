import { prisma } from '@/lib/prisma';
import { Download, Search } from 'lucide-react';
import { OrderActions } from '@/components/OrderActions';
export const dynamic = 'force-dynamic';
const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

export default async function OrdersPage({ searchParams }: { searchParams: { q?: string; status?: string; event?: string } }) {
  const status = ['PAID', 'PENDING', 'EXPIRED'].includes(searchParams.status ?? '') ? searchParams.status as 'PAID' | 'PENDING' | 'EXPIRED' : undefined;
  const [bookings, events] = await Promise.all([
    prisma.booking.findMany({ where: {
      ...(status ? { status } : {}), ...(searchParams.event ? { eventId: searchParams.event } : {}),
      ...(searchParams.q ? { OR: [{ code: { contains: searchParams.q } }, { buyerName: { contains: searchParams.q } }, { buyerPhone: { contains: searchParams.q } }] } : {})
    }, include: { event: true, items: { include: { category: true } } }, orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.event.findMany({ select: { id: true, title: true }, orderBy: { startAt: 'desc' } })
  ]);
  return <section className="space-y-6"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Manajemen transaksi</p><h1 className="mt-1 text-2xl font-extrabold">Pesanan & peserta</h1></div><a href={`/api/admin/orders?${new URLSearchParams(searchParams as Record<string, string>)}`} className="inline-flex items-center gap-2 rounded bg-[#0038A8] px-4 py-2.5 text-sm font-bold text-white"><Download size={16}/> Export CSV</a></header>
    <form className="grid gap-3 rounded-md border bg-white p-4 md:grid-cols-[1fr_180px_220px_auto]"><label className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input name="q" defaultValue={searchParams.q} placeholder="Kode, nama peserta, nomor HP" className="w-full rounded border px-9 py-2 text-sm"/></label><select name="status" defaultValue={status ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua status</option><option>PAID</option><option>PENDING</option><option>EXPIRED</option></select><select name="event" defaultValue={searchParams.event ?? ''} className="rounded border px-3 py-2 text-sm"><option value="">Semua event</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select><button className="rounded bg-slate-900 px-4 py-2 text-sm font-bold text-white">Filter</button></form>
    <div className="overflow-x-auto rounded-md border bg-white"><table className="w-full min-w-[950px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Kode & tanggal</th><th>Pembeli</th><th>Kontak</th><th>Event / kelas</th><th>Jumlah</th><th>Status</th><th>Total</th><th>Aksi</th></tr></thead><tbody>{bookings.map((booking) => <tr key={booking.id} className="border-t"><td className="p-4 font-bold">{booking.code}<small className="mt-1 block font-normal text-slate-500">{booking.createdAt.toLocaleString('id-ID')}</small></td><td>{booking.buyerName}</td><td>{booking.buyerPhone}<small className="block text-slate-500">{booking.buyerEmail}</small></td><td>{booking.event.title}<small className="block text-slate-500">{booking.items.map((item) => item.category.name).join(', ')}</small></td><td>{booking.items.reduce((sum, item) => sum + item.quantity, 0)}</td><td><span className={booking.status === 'PAID' ? 'font-bold text-emerald-700' : 'font-bold text-amber-700'}>{booking.status}</span></td><td>{money(booking.subtotal)}</td><td><OrderActions bookingId={booking.id} status={booking.status}/></td></tr>)}{bookings.length === 0 && <tr><td className="p-8 text-center text-slate-500" colSpan={8}>Tidak ada pesanan sesuai filter.</td></tr>}</tbody></table></div>
  </section>;
}
