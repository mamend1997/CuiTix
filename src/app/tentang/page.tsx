import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';
import { CheckCircle2, CreditCard, LayoutDashboard, QrCode, ShieldCheck } from 'lucide-react';

const strengths = [
  { icon: CheckCircle2, title: 'Booking & Pilih Nomor Gantangan Real-Time', text: 'Peserta dapat melihat ketersediaan kelas dan mengamankan kuota gantangan secara langsung.' },
  { icon: ShieldCheck, title: 'Sistem Anti-Bentrok & Aman', text: 'Penguncian kuota otomatis memastikan tidak ada tiket ganda pada satu nomor gantangan.' },
  { icon: CreditCard, title: 'Pembayaran Otomatis & Instan', text: 'QRIS, Virtual Account, dan E-Wallet dengan konfirmasi otomatis dalam hitungan detik.' },
  { icon: QrCode, title: 'E-Ticket QR Code Praktis', text: 'Tiket digital terbit setelah pembayaran dan siap dipindai di pintu masuk gantangan.' },
  { icon: LayoutDashboard, title: 'Dashboard Transparan untuk EO', text: 'Pantau penjualan per kelas, rekap peserta, dan validasi tiket secara tertib.' }
];

export default function TentangPage() {
  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Tentang" />
      <main>
        <section className="relative min-h-[280px] overflow-hidden bg-[#1687E5] md:min-h-[360px]">
          <div className="absolute inset-0" />
        </section>

        <section className="mx-auto max-w-5xl px-4 py-12 md:py-16">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:p-10">
            <p className="text-base leading-8 text-gray-700"><strong className="text-gray-900">CuiTix</strong> adalah platform pemesanan tiket online yang dirancang khusus untuk mempermudah para Kicaumania dan Event Organizer (EO) dalam menyelenggarakan maupun mengikuti berbagai gelaran lomba burung berkicau, mulai dari tingkat Latber, Latpres, Regional, hingga Nasional.</p>
            <p className="mt-5 text-base leading-8 text-gray-700">Hadir sebagai solusi modern atas sistem pemesanan tiket manual yang rentan antrean dan kehabisan nomor gantangan, CuiTix menghadirkan pengalaman <em>war</em> dan booking tiket yang cepat, transparan, serta akurat secara <em>real-time</em>.</p>

            <h2 className="mt-10 text-2xl font-extrabold text-gray-900">Keunggulan Utama CuiTix</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {strengths.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-xl border border-gray-200 p-5">
                  <Icon size={22} className="text-[#1687E5]" />
                  <h3 className="mt-3 font-bold text-gray-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-600">{text}</p>
                </article>
              ))}
            </div>

            <p className="mt-8 text-base leading-8 text-gray-700">Bersama <strong className="text-gray-900">CuiTix</strong>, pesan tiket lomba makin sat-set, gantangan tertata rapi, dan Kicaumania tinggal fokus menyiapkan gacoan terbaiknya!</p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {['Komunitas Kicaumania', 'Arena Lomba Resmi', 'Pengalaman Sat-set'].map((label, index) => (
              <div key={label} className="aspect-[16/10] overflow-hidden rounded-xl border border-gray-200 bg-[#E9EEF5]">
                <div className="flex h-full items-end p-5" style={{ background: index === 1 ? 'linear-gradient(135deg, #E9EEF5, #BFD9F3)' : 'linear-gradient(135deg, #F2F6FA, #D5E5F5)' }}>
                  <span className="rounded-md bg-white/90 px-3 py-2 text-sm font-bold text-[#1687E5] shadow-sm">{label}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
