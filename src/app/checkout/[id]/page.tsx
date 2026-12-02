'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, MapPin, Minus, Plus, ShieldCheck, Timer, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';

const fallbackTicketCategories: Record<string, { name: string; price: number }> = {
  vip: { name: 'VIP', price: 750000 },
  presale: { name: 'Presale', price: 350000 },
  reguler: { name: 'Reguler', price: 150000 }
};

export default function CheckoutPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [event, setEvent] = useState<any>(fallbackEvents.find((item) => item.id === params.id) ?? fallbackEvents[0]);
  const [ticketCategories, setTicketCategories] = useState(fallbackTicketCategories);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const raw of searchParams.getAll('item')) {
      const [id, quantity] = raw.split(':');
      if (id) initial[id] = Math.max(1, Number(quantity) || 1);
    }
    if (Object.keys(initial).length === 0) initial.reguler = 1;
    return initial;
  });
  const [remainingSeconds, setRemainingSeconds] = useState(5 * 60);
  const [buyer, setBuyer] = useState({ name: '', identityType: 'KTP', identityNumber: '', address: '', email: '', phone: '' });
  const [sameTickets, setSameTickets] = useState<Record<string, boolean>>({});
  const [ticketDetails, setTicketDetails] = useState<Record<string, { name: string; identityType: string; identityNumber: string; address: string; phone: string }>>({});
  const [showOrderConfirmation, setShowOrderConfirmation] = useState(false);
  const [paymentStep, setPaymentStep] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('qiospay-qris');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  useEffect(() => {
    fetch(`/api/events/${encodeURIComponent(params.id)}`).then((response) => response.ok ? response.json() : null).then((data) => {
      if (!data) return;
      setEvent(data);
      const categories = Object.fromEntries(data.categories.map((category: { id: string; name: string; price: number }) => [category.id, { name: category.name, price: category.price }])) as Record<string, { name: string; price: number }>;
      if (!Object.keys(categories).length) return;
      setTicketCategories(categories);
      setQuantities((current) => Object.keys(current).some((id) => categories[id]) ? current : { [Object.keys(categories)[0]]: 1 });
    }).catch(() => undefined);
  }, [params.id]);
  const selectedItems = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([id, quantity]) => ticketCategories[id] ? { id, ...ticketCategories[id], quantity } : null)
    .filter((item): item is { id: string; name: string; price: number; quantity: number } => item !== null);
  const totalItems = selectedItems.reduce((total, item) => total + item.quantity, 0);
  const subtotal = selectedItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const fee = subtotal > 0 ? 5000 : 0;
  const ticketEntries = useMemo(() => {
    let ticketNumber = 0;
    return selectedItems.flatMap((item) =>
      Array.from({ length: item.quantity }, () => {
        ticketNumber += 1;
        return { key: `${item.id}-${ticketNumber}`, id: item.id, name: item.name, index: ticketNumber };
      })
    );
  }, [selectedItems]);
  useEffect(() => {
    fetch('/api/auth/me').then((response) => response.json()).then((data) => {
      if (!data.user) window.dispatchEvent(new CustomEvent('cuitix-open-login'));
    }).catch(() => window.dispatchEvent(new CustomEvent('cuitix-open-login')));
  }, []);

  useEffect(() => {
    if (remainingSeconds <= 0) return;
    const timer = window.setInterval(() => setRemainingSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [remainingSeconds]);

  const remainingTime = `${Math.floor(remainingSeconds / 60).toString().padStart(2, '0')}:${(remainingSeconds % 60).toString().padStart(2, '0')}`;

  async function createQiospayInvoice() {
    setSubmittingPayment(true);
    setPaymentError('');
    try {
      const response = await fetch('/api/payments/qiospay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          buyerName: buyer.name,
          buyerEmail: buyer.email,
          buyerPhone: buyer.phone,
          items: selectedItems.map(({ id, quantity }) => ({ id, quantity }))
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Tagihan pembayaran gagal dibuat.');
      router.push(`/payment/${encodeURIComponent(result.bookingCode)}`);
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Tagihan pembayaran gagal dibuat.');
      setSubmittingPayment(false);
    }
  }

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Jelajah" />
      <main className="bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1687E5]"><span className={`grid h-7 w-7 place-items-center rounded-full text-xs text-white ${paymentStep ? 'bg-green-600' : 'bg-[#1687E5]'}`}>{paymentStep ? '✓' : '1'}</span><span className={paymentStep ? 'text-gray-400' : ''}>Isi Identitas</span><span className="h-px w-12 bg-gray-300"/><span className={`grid h-7 w-7 place-items-center rounded-full text-xs ${paymentStep ? 'bg-[#1687E5] text-white' : 'bg-white text-gray-400'}`}>2</span><span className={paymentStep ? '' : 'text-gray-400'}>Pembayaran</span></div>
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700">
              <Timer size={17}/>
              <div className="text-right"><p className="text-[10px] leading-none">Batas waktu tersisa</p><p className="mt-1 text-sm font-extrabold tabular-nums">{remainingTime}</p></div>
            </div>
          </div>
          <a href={`/events/${event.id}`} className="flex items-center gap-2 text-sm font-bold text-[#1687E5]"><ChevronLeft size={17}/>Kembali ke lomba</a>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
              <div className="space-y-5">
                {paymentStep ? (
                  <section className="rounded-xl border border-gray-200 bg-white p-5">
                    <h1 className="text-xl font-extrabold text-gray-900">Pilih Metode Pembayaran</h1>
                    <p className="mt-1 text-sm text-gray-500">Pilih metode pembayaran untuk menyelesaikan pesanan Anda.</p>
                    <div className="mt-5 space-y-3">
                      {[
                        { id: 'qiospay-qris', name: 'E-Wallet/QRIS - QRIS', detail: 'Bayar dengan QRIS melalui aplikasi e-wallet atau mobile banking' }
                      ].map((method) => (
                        <button key={method.id} type="button" onClick={() => setSelectedPaymentMethod(method.id)} className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors ${selectedPaymentMethod === method.id ? 'border-[#1687E5] bg-blue-50' : 'border-gray-200 hover:border-gray-400'}`}>
                          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${selectedPaymentMethod === method.id ? 'border-[#1687E5]' : 'border-gray-300'}`}>{selectedPaymentMethod === method.id && <span className="h-2.5 w-2.5 rounded-full bg-[#1687E5]" />}</span>
                          <span><span className="block text-sm font-bold text-gray-900">{method.name}</span><span className="mt-1 block text-xs text-gray-500">{method.detail}</span></span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-4 flex items-center gap-1 text-xs text-gray-500"><ShieldCheck size={13}/>Pembayaran aman & terenkripsi</p>
                  </section>
                ) : <>
                <section className="rounded-xl border border-gray-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 font-extrabold text-gray-900"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#1687E5] text-xs text-white">1</span>Data Pemesan</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-bold text-gray-700">Nama Lengkap<span className="text-red-500">*</span>
                      <input value={buyer.name} onChange={(event) => setBuyer({ ...buyer, name: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan nama lengkap Anda" />
                    </label>
                    <label className="text-xs font-bold text-gray-700">Tipe Identitas<span className="text-red-500">*</span>
                      <select value={buyer.identityType} onChange={(event) => setBuyer({ ...buyer, identityType: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none focus:border-[#1687E5]"><option>KTP</option><option>SIM</option><option>Paspor</option><option>Kartu Pelajar</option></select>
                    </label>
                    <label className="text-xs font-bold text-gray-700">Nomor Identitas<span className="text-red-500">*</span>
                      <input value={buyer.identityNumber} onChange={(event) => setBuyer({ ...buyer, identityNumber: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan nomor identitas Anda" />
                    </label>
                    <label className="text-xs font-bold text-gray-700">Alamat<span className="text-red-500">*</span>
                      <input value={buyer.address} onChange={(event) => setBuyer({ ...buyer, address: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan alamat lengkap Anda" />
                    </label>
                    <label className="text-xs font-bold text-gray-700">Nomor WhatsApp<span className="text-red-500">*</span>
                      <div className="mt-2 flex h-11 overflow-hidden rounded-lg border border-gray-300"><span className="flex items-center border-r border-gray-300 px-3 text-sm text-gray-700">🇮🇩 +62</span><input value={buyer.phone} onChange={(event) => setBuyer({ ...buyer, phone: event.target.value })} className="min-w-0 flex-1 px-3 text-sm font-normal outline-none" placeholder="81234567890" /></div>
                    </label>
                    <label className="text-xs font-bold text-gray-700 sm:col-span-2">Email<span className="text-red-500">*</span>
                      <input type="email" value={buyer.email} onChange={(event) => setBuyer({ ...buyer, email: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none focus:border-[#1687E5]" placeholder="Masukkan alamat email Anda" />
                    </label>
                  </div>
                </section>

                {ticketEntries.map((ticket) => (
                  <section key={ticket.key} className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-start justify-between gap-4">
                      <h2 className="flex items-center gap-2 font-extrabold text-gray-900"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#1687E5] text-xs text-white">{ticket.index}</span>Detail Pesanan-{ticket.index}</h2>
                      <div className="flex shrink-0 items-center gap-2 text-xs text-gray-600">
                        <span>Samakan dengan detail pemesan</span>
                        <button
                          type="button"
                          role="switch"
                          aria-label="Samakan dengan detail pemesan"
                          aria-checked={sameTickets[ticket.key] ?? true}
                          onClick={() => setSameTickets((current) => ({ ...current, [ticket.key]: !(current[ticket.key] ?? true) }))}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${(sameTickets[ticket.key] ?? true) ? 'bg-[#1687E5]' : 'bg-gray-300'}`}
                        >
                          <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${(sameTickets[ticket.key] ?? true) ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>
                    <p className="mt-4 font-bold text-gray-900">{ticket.name}</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-bold text-gray-700">Nama Lengkap<span className="text-red-500">*</span><input value={(sameTickets[ticket.key] ?? true) ? buyer.name : ticketDetails[ticket.key]?.name ?? ''} readOnly={(sameTickets[ticket.key] ?? true)} onChange={(event) => setTicketDetails((current) => ({ ...current, [ticket.key]: { ...current[ticket.key], name: event.target.value, identityType: current[ticket.key]?.identityType ?? 'KTP', identityNumber: current[ticket.key]?.identityNumber ?? '', address: current[ticket.key]?.address ?? '', phone: current[ticket.key]?.phone ?? '' } }))} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none" placeholder="Masukkan nama lengkap" /></label>
                      <label className="text-xs font-bold text-gray-700">Tipe Identitas<span className="text-red-500">*</span><select value={(sameTickets[ticket.key] ?? true) ? buyer.identityType : ticketDetails[ticket.key]?.identityType ?? 'KTP'} disabled={(sameTickets[ticket.key] ?? true)} onChange={(event) => setTicketDetails((current) => ({ ...current, [ticket.key]: { ...current[ticket.key], identityType: event.target.value, name: current[ticket.key]?.name ?? '', identityNumber: current[ticket.key]?.identityNumber ?? '', address: current[ticket.key]?.address ?? '', phone: current[ticket.key]?.phone ?? '' } }))} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none"><option>KTP</option><option>SIM</option><option>Paspor</option><option>Kartu Pelajar</option></select></label>
                      <label className="text-xs font-bold text-gray-700">Nomor Identitas<span className="text-red-500">*</span><input value={(sameTickets[ticket.key] ?? true) ? buyer.identityNumber : ticketDetails[ticket.key]?.identityNumber ?? ''} readOnly={(sameTickets[ticket.key] ?? true)} onChange={(event) => setTicketDetails((current) => ({ ...current, [ticket.key]: { ...current[ticket.key], identityNumber: event.target.value, name: current[ticket.key]?.name ?? '', identityType: current[ticket.key]?.identityType ?? 'KTP', address: current[ticket.key]?.address ?? '', phone: current[ticket.key]?.phone ?? '' } }))} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none" placeholder="Masukkan nomor identitas" /></label>
                      <label className="text-xs font-bold text-gray-700">Alamat<span className="text-red-500">*</span><input value={(sameTickets[ticket.key] ?? true) ? buyer.address : ticketDetails[ticket.key]?.address ?? ''} readOnly={(sameTickets[ticket.key] ?? true)} onChange={(event) => setTicketDetails((current) => ({ ...current, [ticket.key]: { ...current[ticket.key], address: event.target.value, name: current[ticket.key]?.name ?? '', identityType: current[ticket.key]?.identityType ?? 'KTP', identityNumber: current[ticket.key]?.identityNumber ?? '', phone: current[ticket.key]?.phone ?? '' } }))} className="mt-2 h-11 w-full rounded-lg border border-gray-300 px-3 text-sm font-normal outline-none" placeholder="Masukkan alamat lengkap" /></label>
                      <label className="text-xs font-bold text-gray-700">Nomor WhatsApp<span className="text-red-500">*</span><div className="mt-2 flex h-11 overflow-hidden rounded-lg border border-gray-300"><span className="flex items-center border-r border-gray-300 px-3 text-sm text-gray-700">🇮🇩 +62</span><input value={(sameTickets[ticket.key] ?? true) ? buyer.phone : ticketDetails[ticket.key]?.phone ?? ''} readOnly={(sameTickets[ticket.key] ?? true)} onChange={(event) => setTicketDetails((current) => ({ ...current, [ticket.key]: { ...current[ticket.key], phone: event.target.value, name: current[ticket.key]?.name ?? '', identityType: current[ticket.key]?.identityType ?? 'KTP', identityNumber: current[ticket.key]?.identityNumber ?? '', address: current[ticket.key]?.address ?? '' } }))} className="min-w-0 flex-1 px-3 text-sm font-normal outline-none" placeholder="81234567890" /></div></label>
                    </div>
                  </section>
                ))}
                </>}
              </div>

              <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
                <h2 className="font-extrabold text-gray-900">{paymentStep ? 'Rincian Pesanan' : 'Ringkasan Pesanan'}</h2>
                <div className="mt-4 flex gap-3 border-b border-gray-100 pb-4">
                  <div className="h-16 w-20 shrink-0 rounded-lg bg-[#E9EEF5]" />
                  <div className="min-w-0"><p className="line-clamp-2 text-sm font-extrabold text-gray-900">{event.title}</p><p className="mt-1 flex items-center gap-1 text-xs text-gray-500"><CalendarDays size={12}/>{new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(event.startAt))}</p><p className="mt-1 flex items-center gap-1 text-xs text-gray-500"><MapPin size={12}/>{event.city}</p></div>
                </div>

                <div className="mt-4 divide-y divide-gray-100">
                  {selectedItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div><p className="text-sm font-bold text-gray-900">{item.name}</p><p className="mt-1 text-xs text-gray-500">{paymentStep ? `x${item.quantity}` : `Rp ${new Intl.NumberFormat('id-ID').format(item.price)}`}</p></div>
                      {!paymentStep && <div className="flex items-center rounded-lg border"><button aria-label={`Kurangi ${item.name}`} className="p-2" onClick={() => setQuantities((current) => ({ ...current, [item.id]: Math.max(0, (current[item.id] ?? 0) - 1) }))} disabled={item.quantity === 0}><Minus size={15}/></button><span className="w-8 text-center text-sm font-bold">{item.quantity}</span><button aria-label={`Tambah ${item.name}`} className="p-2" onClick={() => setQuantities((current) => ({ ...current, [item.id]: Math.min(8, (current[item.id] ?? 0) + 1) }))}><Plus size={15}/></button></div>}
                      {paymentStep && <span className="text-sm font-semibold text-gray-900">Rp {new Intl.NumberFormat('id-ID').format(item.price * item.quantity)}</span>}
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm"><div className="flex justify-between text-gray-500"><span>Subtotal</span><span>Rp {new Intl.NumberFormat('id-ID').format(subtotal)}</span></div><div className="flex justify-between text-gray-500"><span>Biaya layanan</span><span>Rp {new Intl.NumberFormat('id-ID').format(fee)}</span></div><div className="flex justify-between border-t pt-3 text-base font-extrabold text-gray-900"><span>{paymentStep ? 'Total Bayar' : `Total ${totalItems} tiket`}</span><span className="text-[#1687E5]">Rp {new Intl.NumberFormat('id-ID').format(subtotal + fee)}</span></div></div>

                {paymentStep && <div className="mt-4 space-y-3 border-t border-gray-100 pt-4 text-xs leading-5 text-gray-700">
                  <label className="flex items-start gap-2"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#1687E5]"/><span>Saya menyetujui <a href="/syarat-ketentuan" target="_blank" rel="noreferrer" className="font-semibold text-[#1687E5]">Syarat & Ketentuan</a> yang berlaku di Cuitix</span></label>
                  <label className="flex items-start gap-2"><input type="checkbox" checked={acceptedPrivacy} onChange={(event) => setAcceptedPrivacy(event.target.checked)} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#1687E5]"/><span>Saya menyetujui <a href="/kebijakan-privasi" target="_blank" rel="noreferrer" className="font-semibold text-[#1687E5]">Kebijakan Privasi & Pemrosesan Data</a> yang berlaku di Cuitix</span></label>
                </div>}

                {!paymentStep && <button type="button" onClick={() => setShowOrderConfirmation(true)} className="mt-5 w-full rounded-lg bg-[#1687E5] py-3 text-sm font-bold text-white">Lanjutkan Saja</button>}
                {paymentError && <p role="alert" className="mt-4 text-sm text-red-600">{paymentError}</p>}
                {paymentStep && <div className="mt-5 flex gap-2"><button type="button" onClick={() => setPaymentStep(false)} aria-label="Kembali ke data pemesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#1687E5] text-[#1687E5]"><ChevronLeft size={19}/></button><button type="button" onClick={createQiospayInvoice} disabled={submittingPayment || !selectedPaymentMethod || !acceptedTerms || !acceptedPrivacy} className="min-w-0 flex-1 rounded-lg bg-[#1687E5] py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{submittingPayment ? 'Memproses...' : 'Bayar Sekarang'}</button></div>}
                {!paymentStep && <p className="mt-3 flex items-center justify-center gap-1 text-xs text-gray-500"><ShieldCheck size={13}/>Pembayaran aman & terenkripsi</p>}
              </aside>
            </div>
        </div>
      </main>
      {showOrderConfirmation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowOrderConfirmation(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="confirm-order-title" className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 id="confirm-order-title" className="text-lg font-extrabold text-gray-900">Konfirmasi Pesanan</h2>
              <button type="button" onClick={() => setShowOrderConfirmation(false)} aria-label="Tutup" className="rounded-md p-1 text-gray-500 hover:bg-gray-100"><X size={20}/></button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
              <h3 className="font-bold text-gray-900">{event.title}</h3>
              <div className="mt-3 space-y-2 border-b border-gray-200 pb-3">
                {selectedItems.map((item) => <div key={item.id} className="flex justify-between gap-3 text-sm"><span className="text-gray-600">{item.name} x{item.quantity}</span><span className="font-semibold text-gray-900">Rp {new Intl.NumberFormat('id-ID').format(item.price * item.quantity)}</span></div>)}
              </div>
              <div className="mt-3 space-y-2 text-sm"><div className="flex justify-between text-gray-600"><span>Subtotal</span><span>Rp {new Intl.NumberFormat('id-ID').format(subtotal)}</span></div><div className="flex justify-between text-gray-600"><span>Biaya layanan</span><span>Rp {new Intl.NumberFormat('id-ID').format(fee)}</span></div><div className="flex justify-between border-t border-gray-200 pt-3 font-extrabold text-gray-900"><span>Total Bayar</span><span>Rp {new Intl.NumberFormat('id-ID').format(subtotal + fee)}</span></div></div>
              <div className="mt-5 rounded-lg bg-blue-50 p-4 text-sm leading-6 text-gray-700">
                <p className="font-extrabold text-gray-900">Informasi Penting:</p>
                <ol className="mt-2 list-decimal space-y-2 pl-5">
                  <li>Invoice dan E-Tiket akan dikirim ke email berikut <strong className="break-all">{buyer.email || 'email yang didaftarkan'}</strong></li>
                  <li>E-Tiket juga akan dikirim melalui WhatsApp ke nomor berikut <strong>{buyer.phone ? `+62 ${buyer.phone}` : '(nomor yang didaftarkan)'}</strong></li>
                  <li>Jika belum menerima notifikasi email setelah pembayaran:
                    <ul className="mt-1 list-disc pl-5"><li>Cari “CuiTix” pada kolom pencarian email</li><li>Periksa folder spam/promosi pada email</li></ul>
                  </li>
                </ol>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setShowOrderConfirmation(false)} className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-bold text-gray-700">Edit Data</button>
              <button type="button" onClick={() => { setShowOrderConfirmation(false); setPaymentStep(true); }} className="rounded-lg bg-[#1687E5] px-5 py-2.5 text-sm font-bold text-white">Saya Mengerti</button>
            </div>
          </section>
        </div>
      )}
      <Footer />
    </>
  );
}
