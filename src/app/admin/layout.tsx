import Link from 'next/link';
import { BarChart3, CalendarDays, Image, ShoppingBag, ScanLine, FileText, Settings2, Music2, UsersRound } from 'lucide-react';

const navigation = [
  { href: '/admin', label: 'Dashboard', Icon: BarChart3 },
  { href: '/admin/events', label: 'Event & kelas', Icon: CalendarDays },
  { href: '/admin/banners', label: 'Banner promo', Icon: Image },
  { href: '/admin/orders', label: 'Transaksi & pesanan', Icon: ShoppingBag },
  { href: '/scanner', label: 'Scanner check-in', Icon: ScanLine },
  { href: '/admin/pages', label: 'Halaman statis', Icon: FileText },
  { href: '/admin/settings', label: 'Pengaturan brand', Icon: Settings2 },
  { href: '/admin/eo', label: 'Manajemen EO', Icon: UsersRound },
  { href: '/admin/organizers', label: 'Verifikasi EO', Icon: UsersRound }
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#002B80] text-white lg:flex">
      <Link href="/admin" className="flex h-16 items-center gap-3 border-b border-white/15 px-6"><span className="grid h-9 w-9 place-items-center rounded bg-white text-[#0038A8]"><Music2 size={20}/></span><span className="font-extrabold tracking-wide">CuiTix <small className="block text-[10px] font-medium text-blue-200">ADMIN CONSOLE</small></span></Link>
      <nav className="space-y-1 px-3 py-5">{navigation.map(({ href, label, Icon }) => <Link key={href} href={href} className="flex items-center gap-3 rounded px-3 py-2.5 text-sm text-blue-100 transition hover:bg-white/10 hover:text-white"><Icon size={18}/>{label}</Link>)}</nav>
      <div className="mt-auto border-t border-white/15 p-4"><Link href="/" className="text-xs font-semibold text-blue-100 hover:text-white">← Kembali ke website</Link></div>
    </aside>
    <div className="lg:pl-64"><header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7"><nav className="flex max-w-full gap-4 overflow-x-auto lg:hidden">{navigation.map(({ href, label }) => <Link key={href} href={href} className="whitespace-nowrap text-xs font-bold text-slate-700">{label}</Link>)}</nav><p className="hidden text-sm font-bold text-slate-700 lg:block">Pusat Manajemen CuiTix</p><a href="/api/auth/signout" className="ml-auto whitespace-nowrap text-xs font-bold text-slate-600">Keluar</a></header><main className="mx-auto max-w-[1500px] p-4 sm:p-7">{children}</main></div>
  </div>;
}
