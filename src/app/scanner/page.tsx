'use client';

import dynamic from 'next/dynamic';

const Html5QrScanner = dynamic(() => import('@/components/QrScanner'), { ssr: false });

export default function ScannerPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">Scanner Check-in</h1>
      <p className="mt-1 text-sm text-gray-500">Arahkan kamera ke QR Code e-ticket.</p>
      <Html5QrScanner />
    </main>
  );
}
