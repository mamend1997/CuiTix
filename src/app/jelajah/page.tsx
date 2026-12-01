'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Filter, Search } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { EventCard } from '@/components/EventCard';
import { fallbackEvents } from '@/lib/events';

export default function JelajahPage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('Semua Kota');
  const [category, setCategory] = useState('Semua Jenis');
  const [time, setTime] = useState('Pilih Waktu');
  const [sort, setSort] = useState('Terbaru');
  const [filterOpen, setFilterOpen] = useState(false);

  const cities = ['Semua Kota', ...Array.from(new Set(fallbackEvents.map((event) => event.city)))];

  const events = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const getTimeRange = () => {
      if (time === 'Bulan Ini') {
        return [new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)];
      }
      if (time === 'Bulan Depan') {
        return [new Date(now.getFullYear(), now.getMonth() + 1, 1), new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59)];
      }

      const mondayOffset = (now.getDay() + 6) % 7;
      const thisWeekStart = new Date(startOfDay);
      thisWeekStart.setDate(startOfDay.getDate() - mondayOffset);
      if (time === 'Minggu Ini') {
        const thisWeekEnd = new Date(thisWeekStart);
        thisWeekEnd.setDate(thisWeekStart.getDate() + 6);
        thisWeekEnd.setHours(23, 59, 59, 999);
        return [thisWeekStart, thisWeekEnd];
      }
      if (time === 'Minggu Depan') {
        const nextWeekStart = new Date(thisWeekStart);
        nextWeekStart.setDate(thisWeekStart.getDate() + 7);
        const nextWeekEnd = new Date(nextWeekStart);
        nextWeekEnd.setDate(nextWeekStart.getDate() + 6);
        nextWeekEnd.setHours(23, 59, 59, 999);
        return [nextWeekStart, nextWeekEnd];
      }
      return null;
    };

    const timeRange = getTimeRange();
    const filtered = fallbackEvents.filter((event) => {
      const eventDate = new Date(event.startAt);
      const matchesQuery = !normalized || `${event.title} ${event.city} ${event.venue}`.toLowerCase().includes(normalized);
      const matchesCity = city === 'Semua Kota' || event.city === city;
      const matchesCategory = category === 'Semua Jenis' || event.title.toLowerCase().includes(category.toLowerCase());
      const matchesTime = !timeRange || (eventDate >= timeRange[0] && eventDate <= timeRange[1]);
      return matchesQuery && matchesCity && matchesCategory && matchesTime;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'Harga Terendah') return a.price - b.price;
      if (sort === 'Harga Tertinggi') return b.price - a.price;
      if (sort === 'Nama A-Z') return a.title.localeCompare(b.title);
      return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
    });
  }, [query, city, category, time, sort]);

  return (
    <>
      <Navbar events={fallbackEvents} activeMenu="Jelajah" />
      <main className="mx-auto max-w-7xl px-4 pb-10 pt-6">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 pb-5">
          <button
            type="button"
            onClick={() => setFilterOpen((open) => !open)}
            className="flex h-12 items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 text-sm font-bold text-gray-900 shadow-sm"
          >
            <Filter size={17} /> Filter
          </button>

          <label className="relative flex h-12 w-56 items-center">
            <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-full w-full appearance-none rounded-lg border border-gray-200 bg-white pl-4 pr-10 text-sm font-semibold text-gray-900 outline-none">
              <option>Terbaru</option>
              <option>Nama A-Z</option>
              <option>Harga Terendah</option>
              <option>Harga Tertinggi</option>
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-4 text-gray-600" />
          </label>
        </div>

        {filterOpen && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2 md:grid-cols-4">
            <label className="text-xs font-bold text-gray-600">
              Cari lomba
              <div className="mt-1.5 flex h-10 items-center rounded-lg border border-gray-200 bg-white px-3">
                <Search size={15} className="text-gray-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nama, kota, atau venue" className="min-w-0 flex-1 px-2 text-sm outline-none" />
              </div>
            </label>
            <label className="text-xs font-bold text-gray-600">
              Kota
              <select value={city} onChange={(event) => setCity(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none">
                {cities.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-gray-600">
              Jenis burung
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none">
                <option>Semua Jenis</option>
                <option>Murai</option>
                <option>Cucak</option>
                <option>Lovebird</option>
                <option>Kacer</option>
                <option>Kenari</option>
                <option>Anis</option>
              </select>
            </label>
            <label className="text-xs font-bold text-gray-600">
              Waktu
              <div className="relative mt-1.5">
                <select value={time} onChange={(event) => setTime(event.target.value)} className="h-10 w-full appearance-none rounded-lg border border-gray-200 bg-white px-3 pr-10 text-sm outline-none">
                  <option>Pilih Waktu</option>
                  <option>Bulan Ini</option>
                  <option>Bulan Depan</option>
                  <option>Minggu Ini</option>
                  <option>Minggu Depan</option>
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
              </div>
            </label>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-gray-900">Jelajahi Lomba Kicau</h1>
          <span className="text-sm text-gray-500">{events.length} lomba</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {events.map((event) => <EventCard key={event.id} event={event} />)}
        </div>

        {events.length === 0 && (
          <div className="mt-8 rounded-xl border border-dashed border-gray-300 py-16 text-center text-sm text-gray-500">Tidak ada lomba yang sesuai dengan filter.</div>
        )}
      </main>
      <Footer />
    </>
  );
}
