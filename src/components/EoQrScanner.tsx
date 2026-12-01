'use client';

import { Html5QrcodeScanner } from 'html5-qrcode';
import { useEffect, useRef, useState } from 'react';
type EoEventOption = { id: string; title: string };
type ScanResult = { valid: boolean; alreadyUsed?: boolean; reason?: string; holderName?: string; event?: string; className?: string; gantanganNumber?: number | null; checkedInAt?: string; ticket?: { checkedInAt?: string | null } };

export function EoQrScanner({ events, canScan }: { events: EoEventOption[]; canScan: boolean }) {
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [counts, setCounts] = useState({ total: 0, checkedIn: 0, remaining: 0 });
  const [busy, setBusy] = useState(false);
  const currentEvent = useRef(eventId);
  const inFlight = useRef(false);
  currentEvent.current = eventId;

  useEffect(() => {
    if (!canScan || !events.length) return;
    const scanner = new Html5QrcodeScanner('eo-qr-reader', { fps: 10, qrbox: { width: 250, height: 250 } }, false);
    scanner.render(async (qrCode) => {
      if (inFlight.current) return;
      inFlight.current = true; setBusy(true);
      try {
        const response = await fetch('/api/eo/scanner', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ qrCode, eventId: currentEvent.current }) });
        const data = await response.json() as ScanResult;
        setResult(data);
        playScanTone(data.valid ? 'valid' : data.alreadyUsed ? 'warning' : 'invalid');
        const stats = await fetch(`/api/eo/scanner${currentEvent.current ? `?eventId=${encodeURIComponent(currentEvent.current)}` : ''}`).then((res) => res.json());
        setCounts({ total: stats.total ?? 0, checkedIn: stats.checkedIn ?? 0, remaining: stats.remaining ?? 0 });
      } catch {
        setResult({ valid: false, reason: 'Gagal menghubungi server check-in.' });
      } finally {
        setBusy(false); window.setTimeout(() => { inFlight.current = false; }, 1800);
      }
    }, () => undefined);
    return () => { scanner.clear().catch(() => undefined); };
  }, [canScan, events.length]);

  useEffect(() => {
    if (!eventId || !canScan) return;
    const refresh = () => fetch(`/api/eo/scanner?eventId=${encodeURIComponent(eventId)}`).then((response) => response.ok ? response.json() : null).then((data) => {
      if (data) setCounts({ total: data.total, checkedIn: data.checkedIn, remaining: data.remaining });
    }).catch(() => undefined);
    void refresh();
    const timer = window.setInterval(refresh, 12000);
    return () => window.clearInterval(timer);
  }, [eventId, canScan]);

  const tone = result?.valid ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : result?.alreadyUsed ? 'border-amber-300 bg-amber-50 text-amber-900' : result ? 'border-red-300 bg-red-50 text-red-900' : 'border-slate-200 bg-white text-slate-600';
  return <section className="space-y-5"><header><p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Pintu masuk</p><h1 className="mt-1 text-2xl font-extrabold">Scanner Check-In</h1></header>
    {!canScan && <p className="border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Scanner aktif setelah akun EO disetujui.</p>}
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(260px,.7fr)]"><div className="space-y-4">
      <label className="block max-w-lg text-sm font-semibold">Pilih lomba<select value={eventId} onChange={(event) => { setEventId(event.target.value); setResult(null); }} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2.5">{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select></label>
      {canScan && events.length > 0 ? <div className="border border-slate-200 bg-white p-3"><div id="eo-qr-reader"/><p className="pt-2 text-center text-xs text-slate-500">Izinkan akses kamera dan arahkan ke QR E-Ticket.</p></div> : <div className="border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Tidak ada lomba yang dapat dipindai.</div>}
      <div aria-live="polite" className={`border p-4 ${tone}`}><p className="text-sm font-extrabold">{busy ? 'Memvalidasi tiket…' : result?.valid ? 'VALID · CHECK-IN BERHASIL' : result?.alreadyUsed ? 'SUDAH DIGUNAKAN' : result ? 'TIKET TIDAK VALID' : 'Menunggu scan tiket'}</p>{result?.reason && <p className="mt-1 text-sm">{result.reason}</p>}{result?.valid && <div className="mt-2 grid gap-1 text-sm sm:grid-cols-2"><p>Peserta: <strong>{result.holderName}</strong></p><p>Lomba: <strong>{result.event}</strong></p><p>Kelas: <strong>{result.className}</strong></p><p>Nomor gantangan: <strong>{result.gantanganNumber ?? 'Belum ditetapkan'}</strong></p></div>}{result?.alreadyUsed && result.ticket?.checkedInAt && <p className="mt-1 text-sm">Waktu scan: {new Date(result.ticket.checkedInAt).toLocaleString('id-ID')}</p>}{result?.valid && result.checkedInAt && <p className="mt-1 text-xs">{new Date(result.checkedInAt).toLocaleString('id-ID')}</p>}</div>
  </div><aside className="h-fit border border-slate-200 bg-white p-5"><h2 className="font-bold">Kehadiran lomba</h2><p className="mt-1 text-xs text-slate-500">Diperbarui otomatis</p><div className="mt-5 grid grid-cols-3 gap-2 text-center"><Metric label="Total" value={counts.total}/><Metric label="Check-in" value={counts.checkedIn}/><Metric label="Belum hadir" value={counts.remaining}/></div><div className="mt-5 h-2 overflow-hidden bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${counts.total ? counts.checkedIn / counts.total * 100 : 0}%` }}/></div></aside></div>
  </section>;
}
function Metric({ label, value }: { label: string; value: number }) { return <div className="border border-slate-200 px-2 py-3"><strong className="block text-xl">{value}</strong><span className="text-[10px] text-slate-500">{label}</span></div>; }

function playScanTone(type: 'valid' | 'warning' | 'invalid') {
  try {
    const audio = new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = type === 'valid' ? 880 : type === 'warning' ? 520 : 260;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
    oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + 0.18);
    oscillator.onended = () => { void audio.close(); };
  } catch {}
}
