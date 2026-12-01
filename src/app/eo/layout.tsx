import Link from 'next/link';
import { BarChart3, CalendarDays, ChartNoAxesCombined, ClipboardList, ScanLine, UserRound, Plus } from 'lucide-react';
import { getEoIdentity } from '@/lib/eo-auth';
import { prisma } from '@/lib/prisma';

const navigation = [
  { href: '/eo', label: 'Ringkasan', Icon: BarChart3 },
  { href: '/eo/events', label: 'Lomba & Kelas', Icon: CalendarDays },
  { href: '/eo/reports', label: 'Laporan Penjualan', Icon: ChartNoAxesCombined },
  { href: '/eo/orders', label: 'Peserta & Pesanan', Icon: ClipboardList },
  { href: '/eo/scanner', label: 'Scanner Check-in', Icon: ScanLine },
  { href: '/eo/profile', label: 'Profil & Pencairan', Icon: UserRound }
];
const statusLabel = { PENDING_VERIFICATION: 'Menunggu verifikasi', APPROVED: 'Terverifikasi', SUSPENDED: 'Ditangguhkan' };

export default async function EoLayout({ children }: { children: React.ReactNode }) {
  const identity = await getEoIdentity();
  if (!identity) return children;
  const organizer = identity.eoId ? await prisma.eventOrganizer.findUnique({ where: { id: identity.eoId }, select: { organizationName: true, status: true } }) : null;
  const name = identity.role === 'ADMIN' ? 'Super Admin' : organizer?.organizationName ?? 'Event Organizer';
  const status = identity.role === 'ADMIN' ? 'ADMIN' : organizer?.status ?? identity.status;
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#002B80] text-white lg:flex">
      <Link href="/eo" className="flex h-16 items-center gap-3 border-b border-white/15 px-5"><img src="/logo2.png" alt="" className="h-9 w-9 rounded bg-white object-contain p-1"/><span className="font-extrabold">CuiTix<small className="block text-[10px] font-medium text-blue-200">EO CONSOLE</small></span></Link>
      <nav className="space-y-1 px-3 py-5">{navigation.map(({ href, label, Icon }) => <Link key={href} href={href} className="flex items-center gap-3 rounded px-3 py-2.5 text-sm text-blue-100 transition hover:bg-white/10 hover:text-white"><Icon size={18}/>{label}</Link>)}</nav>
      <div className="mt-auto border-t border-white/15 p-4"><Link href="/" className="text-xs font-semibold text-blue-100 hover:text-white">← Kembali ke CuiTix</Link></div>
    </aside>
    <div className="lg:pl-64"><header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 sm:px-7"><div className="flex min-h-16 items-center gap-4"><nav className="flex flex-1 gap-4 overflow-x-auto lg:hidden">{navigation.map(({ href, label }) => <Link key={href} href={href} className="whitespace-nowrap text-xs font-bold text-slate-700">{label}</Link>)}</nav><div className="hidden min-w-0 lg:block"><p className="truncate text-sm font-bold">{name}</p><p className="text-[11px] text-slate-500">{status === 'ADMIN' ? 'Super Admin' : statusLabel[status as keyof typeof statusLabel] ?? 'Profil EO'}</p></div>{identity.role === 'EO' && status === 'APPROVED' && <Link href="/eo/events?create=1" className="ml-auto inline-flex shrink-0 items-center gap-2 rounded bg-[#0038A8] px-3 py-2.5 text-xs font-bold text-white sm:px-4 sm:text-sm"><Plus size={16}/> <span className="hidden sm:inline">Buat Lomba Baru</span><span className="sm:hidden">Buat Lomba</span></Link>}{identity.role === 'ADMIN' && <Link href="/admin/organizers" className="ml-auto shrink-0 text-xs font-bold text-blue-800">Kelola EO</Link>}</div></header>
      <main className="mx-auto max-w-[1500px] p-4 sm:p-7">{identity.role === 'EO' && status !== 'APPROVED' && <div className={`mb-6 border px-4 py-3 text-sm ${status === 'SUSPENDED' ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>{status === 'SUSPENDED' ? 'Akun EO ditangguhkan. Hubungi admin CuiTix untuk informasi.' : 'Pendaftaran EO sedang ditinjau. Pengelolaan lomba dan scanner aktif setelah verifikasi.'}</div>}{children}</main>
    </div>
  </div>;
}
