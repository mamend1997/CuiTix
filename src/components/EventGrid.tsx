import { EventCard, type EventCardData } from './EventCard';
import { ArrowRight } from 'lucide-react';

export function EventGrid({ events }: { events: EventCardData[] }) {
  return (
    <>
      <div className="mb-4 mt-8 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Lomba Kicau</h2>
        <a href="/jelajah" className="flex items-center gap-1 text-xs font-bold text-[#1687E5]">Lihat Semua <ArrowRight size={13} /></a>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {events.map((event) => <EventCard key={event.id} event={event} />)}
      </div>
      <div className="my-8 flex justify-center">
        <a href="/jelajah" className="rounded-lg bg-sky-50 px-8 py-2.5 text-sm font-semibold text-[#1687E5] hover:bg-sky-100">Lomba Lainnya</a>
      </div>
    </>
  );
}
