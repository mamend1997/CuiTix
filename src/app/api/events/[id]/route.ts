import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const event = await prisma.event.findFirst({
    where: { OR: [{ id: params.id }, { slug: params.id }], status: 'PUBLISHED' },
    include: { categories: { orderBy: { price: 'asc' } } }
  });
  if (!event) return NextResponse.json({ error: 'Event tidak ditemukan' }, { status: 404 });
  return NextResponse.json({
    id: event.id, title: event.title, description: event.description, category: event.category,
    city: event.city, venue: event.venueName ?? event.venue, startAt: event.startAt, googleMapsEmbed: event.googleMapsEmbed,
    posterUrl: event.bannerUrl ?? event.posterUrl,
    categories: event.categories.map((category) => ({ id: category.id, name: category.name, price: category.price, available: Math.max(0, category.quota - category.sold - category.held) }))
  });
}
