'use client';

import { useState } from 'react';
import { Search, TicketCheck } from 'lucide-react';

export default function CheckTicketPage() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState('');
  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-blue-50 text-blue-700"><TicketCheck /></div>
      <h1 className="mt-4 text-center text-2xl font-extrabold">Cek Pendaftaran Lomba</h1>
      <form className="mt-6 flex rounded-lg border p-1" onSubmit={(event) => { event.preventDefault(); setResult(code ? `Pesanan ${code.toUpperCase()} siap diperiksa.` : 'Masukkan kode booking.'); }}>
        <input value={code} onChange={(event) => setCode(event.target.value)} className="h-11 flex-1 px-3 text-sm outline-none" placeholder="Kode pendaftaran atau email" />
        <button aria-label="Cari pesanan" className="grid h-11 w-12 place-items-center rounded-md bg-blue-700 text-white"><Search size={18}/></button>
      </form>
      {result && <div className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">{result}</div>}
    </main>
  );
}
