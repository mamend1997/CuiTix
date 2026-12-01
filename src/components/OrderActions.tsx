'use client';

import { useState } from 'react';

export function OrderActions({ bookingId, status }: { bookingId: string; status: string }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function verify() {
    if (!window.confirm('Konfirmasi pembayaran sudah diterima dan terbitkan e-ticket?')) return;
    setBusy(true); setMessage('');
    const response = await fetch('/api/admin/orders', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId }) });
    const result = await response.json();
    if (response.ok) window.location.reload();
    else { setMessage(result.error || 'Verifikasi gagal.'); setBusy(false); }
  }
  async function resend() {
    setBusy(true); setMessage('');
    const response = await fetch('/api/admin/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId, action: 'resend' }) });
    const result = await response.json();
    setMessage(result.error || (response.ok ? 'E-ticket dikirim ulang.' : 'Pengiriman gagal.'));
    setBusy(false);
  }
  return <div className="space-y-1"><div className="flex gap-3">{status === 'PENDING' && <button disabled={busy} onClick={verify} className="text-xs font-bold text-emerald-700">Verifikasi</button>}{status === 'PAID' && <button disabled={busy} onClick={resend} className="text-xs font-bold text-blue-800">Kirim e-ticket</button>}</div>{message && <span className="block max-w-48 text-[10px] leading-4 text-slate-500">{message}</span>}</div>;
}
