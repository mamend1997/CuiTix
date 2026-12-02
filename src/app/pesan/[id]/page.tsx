'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, MapPin, Minus, Plus, ShieldCheck, Ticket } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

const fallbackTicketCategories = [
  { id: 'reguler', name: 'Reguler', price: 150000, available: 880, description: 'Akses area lomba dan penonton.' },
  { id: 'presale', name: 'Presale', price: 350000, available: 420, description: 'Nomor gantangan prioritas dan akses area peserta.' },
  { id: 'vip', name: 'VIP', price: 750000, available: 180, description: 'Akses VIP, nomor gantangan pilihan, dan area istirahat.' }
];

export default function PesanTicketPage({ params }: { params: { id: string } }) {
  const [event, setEvent] = useState<any>(fallbackEvents.find((item) => item.id === params.id) ?? fallbackEvents[0]);
  const [ticketCategories, setTicketCategories] = useState(fallbackTicketCategories);
  const [quantities, setQuantities] = useState<Record<string, number>>({ reguler: 0, presale: 0, vip: 0 });
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginChecked, setLoginChecked] = useState(false);

  useEffect(() => {
    const syncLogin = () => setLoggedIn(true);
    fetch('/api/auth/me').then((response) => response.json()).then((data) => setLoggedIn(Boolean(data.user))).catch(() => setLoggedIn(false));
    setLoginChecked(true);
    window.addEventListener('cuitix-login-success', syncLogin);
    return () => window.removeEventListener('cuitix-login-success', syncLogin);
  }, []);

  useEffect(() => {
    fetch(`/api/events/${encodeURIComponent(params.id)}`).then((response) => response.ok ? response.json() : null).then((data) => {
      if (!data) return;
      setEvent(data);
      const categories = data.categories.map((category: { id: string; name: string; birdType?: string; price: number; available: number; quota?: number; maxPerUser?: number }) => ({ ...category, birdType: category.birdType || event.category || 'Umum', description: 'Kelas gantangan lomba.' }));
      if (!categories.length) return;
      setTicketCategories(categories);
      setQuantities((current) => Object.keys(current).some((id) => categories.some((category: { id: string }) => category.id === id)) ? current : Object.fromEntries(categories.map((category: { id: string }) => [category.id, 0])));
    }).catch(() => undefined);
  }, [params.id]);

  useEffect(() => {
    if (loginChecked && !loggedIn) window.dispatchEvent(new CustomEvent('cuitix-open-login'));
  }, [loginChecked, loggedIn]);

  const selectedItems = useMemo(() => ticketCategories
    .filter((category) => (quantities[category.id] ?? 0) > 0)
    .map((category) => ({ ...category, quantity: quantities[category.id], lineTotal: quantities[category.id] * category.price })), [quantities]);

  const totalItems = selectedItems.reduce((total, item) => total + item.quantity, 0);
  const subtotal = selectedItems.reduce((total, item) => total + item.lineTotal, 0);
  const fee = subtotal > 0 ? 5000 : 0;

  const updateQuantity = (id: string, delta: number) => {
    setQuantities((current) => {
      const category = ticketCategories.find((item) => item.id === id)!;
      const next = Math.max(0, Math.min(category.available, (current[id] ?? 0) + delta));
      return { ...current, [id]: next };
    });
  };

  const checkoutUrl = `/checkout/${event.id}?${selectedItems.map((item) => `item=${item.id}:${item.quantity}`).join('&')}`;

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Jelajah" />
      <main className="bg-[#F7F9FC] pb-16">
        <div className="mx-auto max-w-7xl px-4 pt-6">
          <a href={`/events/${event.id}`} className="flex items-center gap-2 text-sm font-bold text-[#1687E5]"><ChevronLeft size={17}/>Kembali ke lomba</a>

          <div className="mt-4 aspect-[16/5] overflow-hidden rounded-xl bg-[#E9EEF5]">
            <img src={event.posterUrl || 'https://images.unsplash.com/photo-1520637836862-4d197d17c93a?w=1400'} alt={event.title} className="h-full w-full object-cover" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
            <section>
              <h1 className="text-xl font-extrabold text-gray-900">Pilih Kelas Gantangan</h1>
              <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="border-b px-4 py-3">Sesi</th>
                      <th className="border-b px-4 py-3">Jenis Burung</th>
                      <th className="border-b px-4 py-3">Kelas</th>
                      <th className="border-b px-4 py-3">Harga</th>
                      <th className="border-b px-4 py-3 text-center">Gantangan</th>
                      <th className="border-b px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...ticketCategories].sort((a, b) => a.price - b.price).map((category, index) => {
                      const quantity = quantities[category.id] ?? 0;
                      const gantangan = Math.max(0, category.available);
                      const maxPerUser = (category as any).maxPerUser || 4;
                      return (
                        <tr key={category.id} className="border-b border-gray-100 last:border-0 hover:bg-sky-50/40">
                          <td className="px-4 py-4 font-bold text-slate-700">{index + 1}</td>
                          <td className="px-4 py-4 font-bold uppercase text-slate-900">{(category as any).birdType || 'UMUM'}</td>
                          <td className="px-4 py-4 font-bold text-slate-800">{category.name}</td>
                          <td className="whitespace-nowrap px-4 py-4 font-extrabold text-[#1687E5]">Rp {new Intl.NumberFormat('id-ID').format(category.price)}</td>
                          <td className="px-4 py-4 text-center"><span className="inline-flex min-w-12 justify-center rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold">G{gantangan}</span></td>
                          <td className="px-4 py-4 text-center">
                            {quantity === 0 ? (
                              <button type="button" disabled={gantangan === 0} onClick={() => updateQuantity(category.id, 1)} className="min-w-20 rounded-lg bg-[#1687E5] px-4 py-2 text-xs font-bold text-white disabled:bg-gray-300">Pilih</button>
                            ) : (
                              <div className="inline-flex items-center rounded-lg border border-[#1687E5] bg-white">
                                <button type="button" aria-label={`Kurangi ${category.name}`} onClick={() => updateQuantity(category.id, -1)} className="grid h-9 w-9 place-items-center text-gray-700"><Minus size={16}/></button>
                                <span className="w-8 text-center text-sm font-bold text-[#1687E5]">{quantity}</span>
                                <button type="button" aria-label={`Tambah ${category.name}`} onClick={() => updateQuantity(category.id, 1)} disabled={quantity >= gantangan || quantity >= maxPerUser} className="grid h-9 w-9 place-items-center text-[#1687E5] disabled:text-gray-300"><Plus size={16}/></button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
              <h2 className="flex items-center gap-2 font-extrabold text-gray-900"><Ticket size={18} className="text-[#1687E5]"/>Rincian Pesanan</h2>

              {selectedItems.length === 0 ? (
                <p className="mt-5 rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">Belum ada tiket dipilih</p>
              ) : (
                <div className="mt-4 divide-y divide-gray-100">
                  {selectedItems.map((item) => (
                    <div key={item.id} className="flex justify-between gap-3 py-3">
                      <div><p className="text-sm font-bold text-gray-900">{item.name}</p><p className="mt-1 text-xs text-gray-500">×{item.quantity}</p></div>
                      <p className="text-sm font-bold text-gray-900">Rp {new Intl.NumberFormat('id-ID').format(item.lineTotal)}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
                <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>Rp {new Intl.NumberFormat('id-ID').format(subtotal)}</span></div>
                <div className="flex justify-between text-gray-500"><span>Biaya layanan</span><span>Rp {new Intl.NumberFormat('id-ID').format(fee)}</span></div>
                <div className="flex justify-between border-t pt-3 text-base font-extrabold text-gray-900"><span>Total {totalItems} tiket</span><span className="text-[#1687E5]">Rp {new Intl.NumberFormat('id-ID').format(subtotal + fee)}</span></div>
              </div>

              <a href={selectedItems.length > 0 ? checkoutUrl : '#'} aria-disabled={selectedItems.length === 0} onClick={(event) => { if (selectedItems.length === 0) event.preventDefault(); }} className={`mt-5 block w-full rounded-lg py-3 text-center text-sm font-bold text-white ${selectedItems.length > 0 ? 'bg-[#1687E5]' : 'pointer-events-none bg-gray-300'}`}>Pesan Sekarang</a>
              <p className="mt-3 flex items-center justify-center gap-1 text-xs text-gray-500"><ShieldCheck size={13}/>Stok diamankan selama 15 menit</p>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
