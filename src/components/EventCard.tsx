'use client';

import { CalendarDays, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export type EventCardData = {
  id: string; title: string; posterUrl: string; city: string; venue: string; startAt: string; price: number;
};

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
}

export function formatPrice(price: number) {
  return price === 0 ? 'Gratis' : `Rp ${new Intl.NumberFormat('id-ID').format(price)}`;
}

export function EventCard({ event }: { event: EventCardData }) {
  const cardRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(card);
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -5% 0px' });

    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const isLongTitle = event.title.length > 28;

  return (
    <article
      ref={cardRef}
      className={`event-card flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition duration-500 hover:-translate-y-0.5 hover:shadow-md ${isVisible ? 'event-card-visible' : ''}`}
    >
      <a href={`/events/${event.id}`}>
        <div className="aspect-[16/9] w-full bg-[#e9eef5]" aria-label={event.title}>
          {event.posterUrl && <img src={event.posterUrl} alt={event.title} className="h-full w-full object-cover" />}
        </div>
      </a>
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <a href={`/events/${event.id}`} className="group block h-8 overflow-hidden">
          {isLongTitle ? (
            <div className="event-title-marquee">
              <span className="event-title-track text-sm font-bold uppercase text-gray-900 transition-colors duration-200 group-hover:text-[#1687E5]">{event.title}</span>
            </div>
          ) : (
            <h3 className="line-clamp-2 text-sm font-bold uppercase text-gray-900 transition-colors duration-200 group-hover:text-[#1687E5]">{event.title}</h3>
          )}
        </a>
        <div className="mt-1 space-y-0.5 text-xs text-gray-500">
          <p className="flex items-center gap-1.5"><CalendarDays size={13} /> {formatDate(event.startAt)}</p>
          <p className="flex items-center gap-1.5"><MapPin size={13} /> {event.city} - {event.venue}</p>
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t border-gray-100 pt-2">
          <span className="text-[11px] text-gray-400">Mulai dari</span>
          <span className="text-sm font-bold text-[#1687E5]">{formatPrice(event.price)}</span>
        </div>
      </div>
    </article>
  );
}
