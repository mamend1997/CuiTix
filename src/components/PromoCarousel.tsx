'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

type Promo = { id: string; title: string; imageUrl: string; targetUrl: string };

export function PromoCarousel({ banners = [] }: { banners?: Promo[] }) {
  const [offset, setOffset] = useState(0);
  const promos = banners;

  useEffect(() => {
    if (promos.length < 2) return;
    const timer = setInterval(() => setOffset((current) => (current + 1) % promos.length), 4000);
    return () => clearInterval(timer);
  }, [promos.length]);

  if (!promos.length) return null;

  return (
    <section className="relative mt-6 overflow-hidden rounded-xl shadow-md">
      <div className="flex transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${offset * 100}%)` }}>
        {promos.map((item) => (
          <a key={item.id} href={item.targetUrl} aria-label={item.title} className="relative aspect-[21/9] min-w-full overflow-hidden bg-slate-100">
            <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
          </a>
        ))}
      </div>
      {promos.length > 1 && <><button aria-label="Banner sebelumnya" onClick={() => setOffset((offset - 1 + promos.length) % promos.length)} className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-gray-800 shadow md:grid"><ChevronLeft size={18} /></button>
      <button aria-label="Banner berikutnya" onClick={() => setOffset((offset + 1) % promos.length)} className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-gray-800 shadow md:grid"><ChevronRight size={18} /></button></>}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
        {promos.map((_, index) => <span key={index} className={`h-1.5 rounded-full transition-all ${index === offset ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`} />)}
      </div>
    </section>
  );
}
