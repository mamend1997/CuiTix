import { Navbar } from '@/components/Navbar';
import { PromoCarousel } from '@/components/PromoCarousel';
import { EventGrid } from '@/components/EventGrid';
import { Footer } from '@/components/Footer';
import { fallbackEvents } from '@/lib/events';
import { prisma } from '@/lib/prisma';

export const revalidate = 0;

export default async function HomePage() {
  const [settings, banners, records] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 'main' } }).catch(() => null),
    prisma.promoBanner.findMany({ where: { isActive: true }, orderBy: { order: 'asc' } }).catch(() => []),
    prisma.event.findMany({ where: { status: 'PUBLISHED' }, include: { categories: { orderBy: { price: 'asc' }, take: 1 } }, orderBy: [{ isFeatured: 'desc' }, { startAt: 'asc' }], take: 12 }).catch(() => [])
  ]);
  const events = records.length ? records.map((event) => ({
    id: event.id, title: event.title, posterUrl: event.bannerUrl ?? event.posterUrl ?? '', city: event.city, venue: event.venueName ?? event.venue,
    startAt: event.startAt.toISOString(), price: event.categories[0]?.price ?? 0
  })) : fallbackEvents;
  return (
    <>
      <Navbar events={events} activeMenu="Beranda" settings={settings} />
      <main className="mx-auto max-w-7xl px-4 pb-4">
        <PromoCarousel banners={banners} />
        <EventGrid events={events} />
      </main>
      <Footer settings={settings} />
    </>
  );
}
