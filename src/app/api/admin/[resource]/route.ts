import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { encryptSecret } from '@/lib/cms-secrets';
import { allocateGantanganNumbers } from '@/lib/gantangan';
import { persistImageReference } from '@/lib/uploads';

const classSchema = z.object({
  className: z.string().trim().min(2), birdType: z.string().trim().min(2), price: z.coerce.number().int().min(0),
  totalQuota: z.coerce.number().int().min(1), maxPerUser: z.coerce.number().int().min(1), gantanganMode: z.enum(['AUTO_RANDOM', 'SELECT_NUMBER'])
});
const invalid = (error: unknown) => NextResponse.json({ error: error instanceof Error ? error.message : 'Data tidak valid' }, { status: 400 });

export async function GET(request: NextRequest, { params }: { params: { resource: string } }) {
  if (params.resource !== 'orders') return NextResponse.json({ error: 'Modul tidak ditemukan' }, { status: 404 });
  const search = request.nextUrl.searchParams;
  const status = ['PAID', 'PENDING', 'EXPIRED'].includes(search.get('status') ?? '') ? search.get('status') as 'PAID' | 'PENDING' | 'EXPIRED' : undefined;
  const query = search.get('q');
  const bookings = await prisma.booking.findMany({
    where: { ...(status ? { status } : {}), ...(search.get('event') ? { eventId: search.get('event')! } : {}),
      ...(query ? { OR: [{ code: { contains: query } }, { buyerName: { contains: query } }, { buyerPhone: { contains: query } }] } : {}) },
    include: { event: true, items: { include: { category: true } } }, orderBy: { createdAt: 'desc' }
  });
  const cell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const rows = [['Kode', 'Nama Peserta', 'Nomor HP', 'Email', 'Event', 'Kelas', 'Jumlah', 'Status', 'Total'], ...bookings.map((booking) => [
    booking.code, booking.buyerName, booking.buyerPhone, booking.buyerEmail, booking.event.title,
    booking.items.map((item) => item.category.name).join('; '), booking.items.reduce((sum, item) => sum + item.quantity, 0), booking.status, booking.subtotal
  ])];
  return new NextResponse(`\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="cuitix-peserta.csv"' }
  });
}

export async function POST(request: NextRequest, { params }: { params: { resource: string } }) {
  try {
    const body = await request.json();
    if (params.resource === 'orders') {
      return NextResponse.json({ error: 'Pengiriman ulang belum aktif: konfigurasi email/WhatsApp provider diperlukan.' }, { status: 501 });
    }
    const resource = params.resource;
    if (resource === 'events') {
      const payload = z.object({
        id: z.string().optional(),
        title: z.string().trim().min(3), slug: z.string().trim().min(3).regex(/^[a-z0-9-]+$/), description: z.string().default(''),
        category: z.string().default('Umum'), city: z.string().trim().min(2), venue: z.string().trim().min(2), address: z.string().default(''),
        googleMapsEmbed: z.string().url().or(z.literal('')).optional().default(''),
        posterUrl: z.string().optional().default(''), eventDate: z.string(), startTime: z.string(), status: z.enum(['DRAFT', 'PUBLISHED', 'SOLD_OUT', 'ENDED']),
        isFeatured: z.boolean().default(false), classes: z.array(classSchema).min(1)
      }).parse(body);
      const posterUrl = await persistImageReference(payload.posterUrl);
      const startAt = new Date(`${payload.eventDate}T${payload.startTime}:00`);
      const category = await prisma.eventCategory.findFirst({ where: { name: payload.category } });
      if (payload.id) {
        const event = await prisma.event.update({ where: { id: payload.id }, data: {
          title: payload.title, slug: payload.slug, description: payload.description, category: payload.category,
          city: payload.city, venue: payload.venue, venueName: payload.venue, address: payload.address || `${payload.venue}, ${payload.city}`,
          posterUrl, bannerUrl: posterUrl, startAt,
          endAt: new Date(startAt.getTime() + 4 * 60 * 60 * 1000), eventDate: startAt, startTime: payload.startTime,
          status: payload.status, isFeatured: payload.isFeatured, eventCategoryId: category?.id, googleMapsEmbed: payload.googleMapsEmbed || null
        } });
        for (const ticketClass of payload.classes) {
          const classData = { birdType: ticketClass.birdType, price: ticketClass.price, totalQuota: ticketClass.totalQuota, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode };
          const priorClass = await prisma.ticketClass.findFirst({ where: { eventId: event.id, className: ticketClass.className } });
          if (priorClass) await prisma.ticketClass.update({ where: { id: priorClass.id }, data: classData });
          else await prisma.ticketClass.create({ data: { eventId: event.id, className: ticketClass.className, ...classData } });
          const categoryData = { birdType: ticketClass.birdType, price: ticketClass.price, quota: ticketClass.totalQuota, totalQuota: ticketClass.totalQuota, maxPerBooking: ticketClass.maxPerUser, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode, saleEndsAt: startAt };
          const priorCategory = await prisma.ticketCategory.findFirst({ where: { eventId: event.id, name: ticketClass.className } });
          if (priorCategory) await prisma.ticketCategory.update({ where: { id: priorCategory.id }, data: categoryData });
          else await prisma.ticketCategory.create({ data: { eventId: event.id, name: ticketClass.className, saleStartsAt: new Date(), ...categoryData } });
        }
        const keptNames = payload.classes.map((ticketClass) => ticketClass.className);
        const staleCategories = await prisma.ticketCategory.findMany({ where: { eventId: event.id, name: { notIn: keptNames } }, select: { id: true, name: true } });
        const deletedNames: string[] = [];
        for (const staleCategory of staleCategories) {
          const bookings = await prisma.bookingItem.count({ where: { categoryId: staleCategory.id } });
          if (bookings === 0) {
            await prisma.ticketCategory.delete({ where: { id: staleCategory.id } });
            deletedNames.push(staleCategory.name);
          }
        }
        if (deletedNames.length) await prisma.ticketClass.deleteMany({ where: { eventId: event.id, className: { in: deletedNames } } });
        revalidatePath('/'); revalidatePath('/jelajah'); revalidatePath('/admin/events');
        return NextResponse.json({ id: event.id });
      }
      const event = await prisma.event.create({
        data: {
          title: payload.title, slug: payload.slug, description: payload.description, category: payload.category,
          city: payload.city, venue: payload.venue, venueName: payload.venue, address: payload.address || `${payload.venue}, ${payload.city}`,
          posterUrl, bannerUrl: posterUrl, startAt,
          endAt: new Date(startAt.getTime() + 4 * 60 * 60 * 1000), eventDate: startAt, startTime: payload.startTime,
          status: payload.status, isFeatured: payload.isFeatured, eventCategoryId: category?.id, googleMapsEmbed: payload.googleMapsEmbed || null,
          ticketClasses: { create: payload.classes },
          categories: { create: payload.classes.map((ticketClass) => ({
            name: ticketClass.className, birdType: ticketClass.birdType, price: ticketClass.price,
            quota: ticketClass.totalQuota, totalQuota: ticketClass.totalQuota, maxPerBooking: ticketClass.maxPerUser,
            maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode,
            saleStartsAt: new Date(), saleEndsAt: startAt
          })) }
        }
      });
      revalidatePath('/'); revalidatePath('/jelajah'); revalidatePath('/admin/events');
      return NextResponse.json({ id: event.id });
    }
    if (resource === 'banners') {
      const payload = z.object({ title: z.string().trim().min(2), imageUrl: z.string().min(1), targetUrl: z.string().trim().min(1), order: z.coerce.number().int(), isActive: z.boolean() }).parse(body);
      const imageUrl = await persistImageReference(payload.imageUrl);
      if (!imageUrl) throw new Error('Gambar banner wajib diisi.');
      const banner = body.id
        ? await prisma.promoBanner.update({ where: { id: body.id }, data: { ...payload, imageUrl } })
        : await prisma.promoBanner.create({ data: { ...payload, imageUrl } });
      revalidatePath('/'); return NextResponse.json({ id: banner.id });
    }
    if (resource === 'settings') {
      const payload = z.object({
        brandName: z.string().trim().min(1), tagline: z.string(), logoUrl: z.string(), faviconUrl: z.string(), primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        aboutDescription: z.string(), contactEmail: z.string().email(), contactWhatsapp: z.string(), address: z.string(), copyrightText: z.string(), metaDescription: z.string(),
        socialLinks: z.record(z.string()), appStoreLinks: z.record(z.string()), popularCities: z.string(), announcementLinks: z.string(),
        provider: z.string(), paymentMode: z.enum(['SANDBOX', 'PRODUCTION']), apiKey: z.string(), serverKey: z.string()
      }).parse(body);
      const { provider, paymentMode, apiKey, serverKey, popularCities, announcementLinks, logoUrl, faviconUrl, ...settings } = payload;
      const savedLogoUrl = await persistImageReference(logoUrl);
      const savedFaviconUrl = await persistImageReference(faviconUrl);
      const announcementItems = announcementLinks.split('\n').map((item) => item.trim()).filter(Boolean).map((item) => {
        const [label, href] = item.split('|');
        return { label: label?.trim() ?? '', href: href?.trim() ?? '' };
      }).filter((item) => item.label && item.href);
      await prisma.siteSettings.upsert({ where: { id: 'main' }, update: { ...settings, logoUrl: savedLogoUrl, faviconUrl: savedFaviconUrl, announcementLinks: announcementItems, popularCities: popularCities.split(',').map((city) => city.trim()).filter(Boolean) }, create: { id: 'main', ...settings, logoUrl: savedLogoUrl, faviconUrl: savedFaviconUrl, announcementLinks: announcementItems, popularCities: popularCities.split(',').map((city) => city.trim()).filter(Boolean) } });
      await prisma.paymentGatewaySettings.upsert({
        where: { id: 'main' },
        update: { provider, mode: paymentMode, ...(apiKey ? { encryptedApiKey: encryptSecret(apiKey) } : {}), ...(serverKey ? { encryptedServerKey: encryptSecret(serverKey) } : {}) },
        create: { id: 'main', provider, mode: paymentMode, encryptedApiKey: encryptSecret(apiKey), encryptedServerKey: encryptSecret(serverKey) }
      });
      revalidatePath('/'); revalidatePath('/tentang'); revalidatePath('/faq');
      return NextResponse.json({ success: true });
    }
    if (resource === 'pages') {
      const payload = z.object({ slug: z.string().trim().min(2), title: z.string().trim().min(2), content: z.string() }).parse(body);
      const page = await prisma.staticPage.upsert({ where: { slug: payload.slug }, update: { title: payload.title, content: payload.content }, create: payload });
      revalidatePath(`/${page.slug}`); return NextResponse.json({ id: page.id });
    }
    return NextResponse.json({ error: 'Modul tidak ditemukan' }, { status: 404 });
  } catch (error) { return invalid(error); }
}

export async function PATCH(request: NextRequest, { params }: { params: { resource: string } }) {
  try {
    const body = await request.json();
    if (params.resource === 'orders') {
      const { bookingId } = z.object({ bookingId: z.string().min(1) }).parse(body);
      await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM \`Booking\` WHERE id = ${bookingId} FOR UPDATE`;
        const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { items: { include: { category: true } }, payment: true } });
        if (!booking) throw new Error('Pesanan tidak ditemukan');
        if (booking.status === 'PAID') return;
        if (booking.status !== 'PENDING') throw new Error('Hanya pesanan pending yang dapat diverifikasi');
        await tx.booking.update({ where: { id: booking.id }, data: { status: 'PAID' } });
        if (booking.payment) await tx.payment.update({ where: { bookingId: booking.id }, data: { status: 'PAID', paidAt: new Date() } });
        else await tx.payment.create({ data: { bookingId: booking.id, provider: 'manual', amount: booking.subtotal, status: 'PAID', paidAt: new Date() } });
        for (const item of booking.items) {
          await tx.ticketCategory.update({ where: { id: item.categoryId }, data: { held: { decrement: item.quantity }, sold: { increment: item.quantity }, soldCount: { increment: item.quantity } } });
          await tx.ticketClass.updateMany({ where: { eventId: booking.eventId, className: item.category.name }, data: { soldCount: { increment: item.quantity } } });
          const gantanganNumbers = await allocateGantanganNumbers(tx, item.categoryId, item.quantity, item.category.quota);
          await Promise.all(Array.from({ length: item.quantity }, (_, index) => tx.ticket.create({
            data: { bookingId: booking.id, bookingItemId: item.id, gantanganNumber: gantanganNumbers[index], qrCode: `${booking.code}-${index + 1}-${randomUUID().slice(0, 8)}`, holderName: booking.buyerName }
          })));
        }
      }, { isolationLevel: 'Serializable' });
      revalidatePath('/admin/orders'); revalidatePath('/admin');
      return NextResponse.json({ success: true });
    }
    if (params.resource === 'events') {
      const event = await prisma.event.update({ where: { id: body.id }, data: { status: body.status } });
      revalidatePath('/'); revalidatePath('/jelajah');
      return NextResponse.json({ id: event.id });
    }
    if (params.resource === 'banners') {
      const banner = await prisma.promoBanner.update({ where: { id: body.id }, data: { isActive: Boolean(body.isActive) } });
      revalidatePath('/'); return NextResponse.json({ id: banner.id });
    }
    return NextResponse.json({ error: 'Modul tidak ditemukan' }, { status: 404 });
  } catch (error) { return invalid(error); }
}

export async function DELETE(request: NextRequest, { params }: { params: { resource: string } }) {
  try {
    const { id } = await request.json();
    if (params.resource === 'events') {
      const bookingCount = await prisma.booking.count({ where: { eventId: id } });
      if (bookingCount) await prisma.event.update({ where: { id }, data: { status: 'DRAFT' } });
      else await prisma.event.delete({ where: { id } });
      revalidatePath('/'); revalidatePath('/jelajah');
    }
    else if (params.resource === 'banners') await prisma.promoBanner.delete({ where: { id } });
    else if (params.resource === 'pages') await prisma.staticPage.delete({ where: { id } });
    else return NextResponse.json({ error: 'Penghapusan tidak tersedia untuk modul ini' }, { status: 400 });
    revalidatePath('/'); return NextResponse.json({ success: true });
  } catch (error) { return invalid(error); }
}
