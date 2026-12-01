'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

type PaymentDetails = {
  orderId: string;
  eventTitle: string;
  amount: number;
  status: string;
  expiresAt: string;
  payUrl: string | null;
  method: string;
};

const money = new Intl.NumberFormat('id-ID');

export default function PaymentPage() {
  const { code } = useParams<{ code: string }>();
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/payments/qiospay/${encodeURIComponent(code)}`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Detail pembayaran tidak dapat dimuat.');
        if (active) {
          setPayment(result);
          setError('');
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Detail pembayaran tidak dapat dimuat.');
      }
    };

    void refresh();
    const refreshTimer = window.setInterval(refresh, 15000);
    const clockTimer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.clearInterval(clockTimer);
    };
  }, [code]);

  const expiresAt = payment ? new Date(payment.expiresAt).getTime() : 0;
  const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
  const remainingTime = `${Math.floor(remaining / 3600).toString().padStart(2, '0')}:${Math.floor((remaining % 3600) / 60).toString().padStart(2, '0')}:${(remaining % 60).toString().padStart(2, '0')}`;
  const deadline = payment ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(expiresAt) : '';
  const isPending = payment?.status === 'PENDING';

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <header className="flex h-[50px] items-center justify-center gap-3 bg-[#1B328B] px-4 text-sm font-bold text-white">
        <span>Selesaikan Pembayaran</span><span className="h-5 w-px bg-white/70"/><span className="tabular-nums">{remainingTime}</span>
      </header>
      <section className="mx-auto flex w-full max-w-[480px] flex-col items-center px-5 pb-12 pt-16 text-center sm:pt-[68px]">
        {payment ? <>
          <p className="text-base">Silakan lakukan pembayaran sebelum</p>
          <p className="mt-2 text-base font-semibold">{deadline}</p>
          <p className="mt-2 text-sm text-gray-500">Jika melewati batas waktu tersebut, pesanan akan dibatalkan secara otomatis</p>
          <div className="mt-9 flex min-h-16 w-full items-center justify-center rounded-md bg-[#EFF5FF] px-4 text-sm font-semibold sm:text-base">
            <span className="mr-3 font-black tracking-tight text-black">QRIS</span>{payment.method}
          </div>
          <p className="mt-6 text-[28px] font-extrabold text-[#1B328B]">Rp{money.format(payment.amount)}</p>
          <div className="mt-5 grid w-full grid-cols-2 gap-4 text-left">
            <div><p className="text-xs text-gray-500">Status Pemesanan</p><p className={`mt-1 text-sm font-semibold ${isPending ? 'text-orange-500' : payment.status === 'PAID' ? 'text-green-600' : 'text-red-600'}`}>{payment.status}</p></div>
            <div><p className="text-xs text-gray-500">ID Pesanan</p><p className="mt-1 break-all text-sm font-semibold">{payment.orderId.replace(/^TKT-/, '')}</p></div>
          </div>
          {isPending ? <button type="button" disabled={!payment.payUrl} onClick={() => payment.payUrl && window.location.assign(payment.payUrl)} className="mt-9 min-h-[50px] w-full rounded-md bg-[#3F5FEF] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">Bayar Sekarang</button> : <p className="mt-9 w-full rounded-md bg-gray-100 px-4 py-4 text-sm font-bold">{payment.status === 'PAID' ? 'Pembayaran berhasil diterima' : 'Pesanan ini sudah tidak aktif'}</p>}
          {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        </> : <p className="text-sm text-gray-500">{error || 'Memuat detail pembayaran...'}</p>}
      </section>
    </main>
  );
}