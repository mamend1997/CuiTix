'use client';

import { Html5QrcodeScanner } from 'html5-qrcode';
import { useEffect, useState } from 'react';

export default function QrScanner() {
  const [result, setResult] = useState('');

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('qr-reader', { fps: 10, qrbox: 280 }, false);
    scanner.render(async (text) => {
      setResult('Memvalidasi...');
      const response = await fetch('/api/checkin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ qrCode: text }) });
      const data = await response.json();
      setResult(data.valid ? `VALID: ${data.holderName} - ${data.event}` : `DITOLAK: ${data.reason}`);
    }, () => undefined);
    return () => { scanner.clear().catch(() => undefined); };
  }, []);

  return <div className="mt-6"><div id="qr-reader" /><div className={`mt-4 rounded-lg p-3 text-center text-sm font-bold ${result.startsWith('VALID') ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>{result || 'Menunggu scan...'}</div></div>;
}
