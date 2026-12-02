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
    supportingImageUrls: Array.isArray(event.supportingImageUrls) ? event.supportingImageUrls.filter((url): url is string => typeof url === 'string') : [],
    facilities: Array.isArray(event.facilities) ? event.facilities.filter((item): item is string => typeof item === 'string') : [],
    termsAndConditions: event.termsAndConditions,
    categories: event.categories.map((category) => ({ id: category.id, name: category.name, birdType: category.birdType, price: category.price, available: Math.max(0, category.quota - category.sold - category.held), quota: category.quota, maxPerUser: category.maxPerUser }))
  });
}
