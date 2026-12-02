import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getEoIdentity, isEoApproved, organizerEventWhere } from '@/lib/eo-auth';
import { persistImageReference } from '@/lib/uploads';

const classSchema = z.object({
  id: z.string().optional(), className: z.string().trim().min(2).max(100), birdType: z.string().trim().min(2).max(80),
  price: z.coerce.number().int().min(0), totalQuota: z.coerce.number().int().min(1), maxPerUser: z.coerce.number().int().min(1).max(20),
  gantanganMode: z.enum(['AUTO_RANDOM', 'SELECT_NUMBER'])
});
const eventSchema = z.object({
  title: z.string().trim().min(3).max(160), description: z.string().max(20000),
  category: z.string().trim().min(2).max(80), city: z.string().trim().min(2).max(100), venue: z.string().trim().min(2).max(160),
  address: z.string().trim().max(300).default(''), googleMapsEmbed: z.string().url().or(z.literal('')).optional().default(''),
  posterUrl: z.string().min(1), supportingImageUrls: z.array(z.string().min(1)).max(8).default([]),
  facilities: z.array(z.string().trim().min(1).max(160)).max(12).default([]), termsAndConditions: z.string().max(20000).default(''),
  eventDate: z.string(), startTime: z.string(), status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'PAUSED', 'SOLD_OUT', 'CLOSED']).default('DRAFT'),
  classes: z.array(classSchema).min(1).max(80)
});
const jsonError = (error: unknown) => NextResponse.json({ error: error instanceof Error ? error.message : 'Permintaan gagal.' }, { status: 400 });

function slugBase(title: string) {
  return title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lomba';
}

async function uniqueEventSlug(title: string) {
  const base = slugBase(title);
  let slug = base;
  let suffix = 2;
  while (await prisma.event.findUnique({ where: { slug }, select: { id: true } })) slug = `${base}-${suffix++}`;
  return slug;
}

function dateFilters(search: URLSearchParams) {
  const createdAt: Prisma.DateTimeFilter = {};
  const from = search.get('from');
  const to = search.get('to');
  if (from && !Number.isNaN(new Date(from).getTime())) createdAt.gte = new Date(from);
  if (to && !Number.isNaN(new Date(to).getTime())) createdAt.lte = new Date(`${to}T23:59:59.999`);
  return Object.keys(createdAt).length ? createdAt : undefined;
}
function csvCell(value: unknown) { return `"${String(value ?? '').replaceAll('"', '""')}"`; }

export async function GET(request: NextRequest, { params }: { params: { resource: string } }) {
  const identity = await getEoIdentity();
  if (!identity) return NextResponse.json({ error: 'Sesi EO tidak ditemukan.' }, { status: 401 });
  const search = request.nextUrl.searchParams;
  const eventId = search.get('eventId') || undefined;
  const eventOwner = { ...organizerEventWhere(identity), ...(eventId ? { id: eventId } : {}) };
  const statuses = ['PAID', 'PENDING', 'EXPIRED', 'REFUNDED'] as const;
  const status = statuses.includes(search.get('status') as typeof statuses[number]) ? search.get('status') as typeof statuses[number] : undefined;
  const createdAt = dateFilters(search);

  if (params.resource === 'events') {
    const events = await prisma.event.findMany({
      where: { ...organizerEventWhere(identity), ...(eventId ? { id: eventId } : {}) },
      include: { eventCategory: true, categories: { include: { ticketClass: true, bookingItems: { include: { booking: { select: { status: true } } } } } } },
      orderBy: { startAt: 'desc' }
    });
    return NextResponse.json({ events });
  }
  if (params.resource === 'profile') {
    if (identity.role === 'ADMIN') {
      const organizers = await prisma.eventOrganizer.findMany({ include: { user: { select: { email: true } }, _count: { select: { events: true } } }, orderBy: { createdAt: 'desc' } });
      return NextResponse.json({ organizers });
    }
    if (!identity.eoId) return NextResponse.json({ error: 'Profil EO tidak ditemukan.' }, { status: 404 });
    const profile = await prisma.eventOrganizer.findFirst({ where: { id: identity.eoId, userId: identity.userId } });
    return profile ? NextResponse.json({ profile }) : NextResponse.json({ error: 'Profil EO tidak ditemukan.' }, { status: 404 });
  }
  if (params.resource === 'orders') {
    const bookingWhere: Prisma.BookingWhereInput = {
      status,
      ...(createdAt ? { createdAt } : {}),
      event: eventOwner,
      ...(search.get('classId') ? { items: { some: { categoryId: search.get('classId')! } } } : {}),
      ...(search.get('q') ? { OR: [
        { code: { contains: search.get('q')! } },
        { buyerName: { contains: search.get('q')! } },
        { buyerPhone: { contains: search.get('q')! } }
      ] } : {})
    };
    const bookings = await prisma.booking.findMany({
      where: bookingWhere, include: { event: true, items: { include: { category: true, tickets: { orderBy: { gantanganNumber: 'asc' } } } } },
      orderBy: { createdAt: 'desc' }, take: 1000
    });
    if (search.get('format') === 'csv') {
      const rows: unknown[][] = [['Event', 'Kelas', 'Nama Peserta', 'Nomor HP', 'Kode Booking', 'Nomor Gantangan', 'Status Bayar', 'Check-in']];
      for (const booking of bookings) for (const item of booking.items) {
        const tickets = item.tickets.length ? item.tickets : [null];
        for (const ticket of tickets) rows.push([booking.event.title, item.category.name, ticket?.holderName ?? booking.buyerName, booking.buyerPhone, booking.code, ticket?.gantanganNumber ?? '', booking.status, ticket?.checkedInAt?.toISOString() ?? '']);
      }
      return new NextResponse(`\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="cuitix-eo-peserta.csv"' } });
    }
    return NextResponse.json({ bookings });
  }
  if (params.resource === 'reports') {
    const bookingItemFilter = createdAt || status ? {
      bookingItems: { some: { booking: { ...(status ? { status } : {}), ...(createdAt ? { createdAt } : {}) } } }
    } : {};
    const categoryWhere: Prisma.TicketCategoryWhereInput = {
      event: eventOwner,
      ...(search.get('classId') ? { id: search.get('classId')! } : {}),
      ...bookingItemFilter
    };
    const categories = await prisma.ticketCategory.findMany({
      where: categoryWhere,
      include: { event: { select: { id: true, title: true } }, bookingItems: { include: { booking: { select: { status: true, createdAt: true } } } } },
      orderBy: [{ event: { title: 'asc' } }, { name: 'asc' }]
    });
    const classRows = categories.map((category) => {
      const paidItems = category.bookingItems.filter((item) => item.booking.status === 'PAID' && (!createdAt || (item.booking.createdAt >= (createdAt.gte ?? new Date(0)) && item.booking.createdAt <= (createdAt.lte ?? new Date('9999-12-31')))));
      const pendingItems = category.bookingItems.filter((item) => item.booking.status === 'PENDING' && (!createdAt || (item.booking.createdAt >= (createdAt.gte ?? new Date(0)) && item.booking.createdAt <= (createdAt.lte ?? new Date('9999-12-31')))));
      const soldCount = paidItems.reduce((sum, item) => sum + item.quantity, 0);
      return { id: category.id, eventId: category.eventId, eventTitle: category.event.title, name: category.name, price: category.price, totalQuota: category.quota, held: category.held, soldCount, pendingCount: pendingItems.reduce((sum, item) => sum + item.quantity, 0), available: Math.max(0, category.quota - category.sold - category.held), gross: paidItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0), soldPercent: category.quota ? Math.round(soldCount / category.quota * 100) : 0 };
    });
    const gross = classRows.reduce((sum, item) => sum + item.gross, 0);
    const paidTickets = classRows.reduce((sum, item) => sum + item.soldCount, 0);
    const pendingTickets = classRows.reduce((sum, item) => sum + item.pendingCount, 0);
    const platformFee = Math.round(gross * 0.05);
    return NextResponse.json({ classes: classRows, summary: { gross, paidTickets, pendingTickets, platformFee, netEstimate: gross - platformFee } });
  }
  if (params.resource === 'scanner') {
    const ticketWhere = { booking: { event: { ...organizerEventWhere(identity), ...(eventId ? { id: eventId } : {}) } } };
    const [tickets, total, checkedIn] = await Promise.all([
      prisma.ticket.findMany({ where: ticketWhere, include: { booking: { include: { event: true } }, bookingItem: { include: { category: true } } }, orderBy: { checkedInAt: 'desc' }, take: 100 }),
      prisma.ticket.count({ where: ticketWhere }),
      prisma.ticket.count({ where: { ...ticketWhere, status: { in: ['USED', 'CHECKED_IN'] } } })
    ]);
    return NextResponse.json({ tickets, total, checkedIn, remaining: total - checkedIn });
  }
  return NextResponse.json({ error: 'Resource EO tidak ditemukan.' }, { status: 404 });
}

export async function POST(request: NextRequest, { params }: { params: { resource: string } }) {
  const identity = await getEoIdentity();
  if (!identity) return NextResponse.json({ error: 'Sesi EO tidak ditemukan.' }, { status: 401 });
  if (params.resource !== 'events') return NextResponse.json({ error: 'Aksi tidak tersedia.' }, { status: 404 });
  if (identity.role === 'EO' && !isEoApproved(identity)) return NextResponse.json({ error: 'EO harus terverifikasi untuk membuat lomba.' }, { status: 403 });
  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data lomba atau kelas tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  if (identity.role === 'EO' && data.status !== 'DRAFT' && data.status !== 'PENDING_REVIEW') return NextResponse.json({ error: 'EO hanya dapat membuat draf atau mengirim lomba untuk review.' }, { status: 400 });
  const startAt = new Date(`${data.eventDate}T${data.startTime}:00`);
  if (Number.isNaN(startAt.getTime())) return NextResponse.json({ error: 'Tanggal dan jam lomba tidak valid.' }, { status: 400 });
  try {
    const posterUrl = await persistImageReference(data.posterUrl);
    const supportingImageUrls = (await Promise.all(data.supportingImageUrls.map((url) => persistImageReference(url)))).filter((url): url is string => Boolean(url));
    const slug = await uniqueEventSlug(data.title);
    const event = await prisma.$transaction(async (tx) => {
      const created = await tx.event.create({ data: {
        organizerId: identity.eoId, title: data.title, slug, description: data.description, category: data.category,
        city: data.city, venue: data.venue, venueName: data.venue, address: data.address || `${data.venue}, ${data.city}`,
        posterUrl, bannerUrl: posterUrl, googleMapsEmbed: data.googleMapsEmbed || null,
        supportingImageUrls, facilities: data.facilities, termsAndConditions: data.termsAndConditions,
        startAt, endAt: new Date(startAt.getTime() + 4 * 60 * 60 * 1000), eventDate: startAt, startTime: data.startTime,
        status: data.status
      } });
      for (const ticketClass of data.classes) {
        const category = await tx.ticketCategory.create({ data: {
          eventId: created.id, name: ticketClass.className, birdType: ticketClass.birdType, price: ticketClass.price,
          quota: ticketClass.totalQuota, totalQuota: ticketClass.totalQuota, maxPerBooking: ticketClass.maxPerUser, maxPerUser: ticketClass.maxPerUser,
          gantanganMode: ticketClass.gantanganMode, saleStartsAt: new Date(), saleEndsAt: startAt
        } });
        await tx.ticketClass.create({ data: {
          eventId: created.id, ticketCategoryId: category.id, className: ticketClass.className, birdType: ticketClass.birdType,
          price: ticketClass.price, totalQuota: ticketClass.totalQuota, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode
        } });
      }
      return created;
    });
    revalidatePath('/'); revalidatePath('/jelajah'); revalidatePath('/eo/events'); revalidatePath('/eo');
    return NextResponse.json({ id: event.id }, { status: 201 });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: NextRequest, { params }: { params: { resource: string } }) {
  const identity = await getEoIdentity();
  if (!identity) return NextResponse.json({ error: 'Sesi EO tidak ditemukan.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (params.resource === 'scanner') {
    if (identity.role === 'EO' && !isEoApproved(identity)) return NextResponse.json({ error: 'Akun EO belum disetujui untuk check-in.' }, { status: 403 });
    const parsed = z.object({ qrCode: z.string().min(10).max(200), eventId: z.string().optional() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ valid: false, reason: 'Format QR tidak valid.' }, { status: 400 });
    const eventFilter = { ...organizerEventWhere(identity), ...(parsed.data.eventId ? { id: parsed.data.eventId } : {}) };
    const ticket = await prisma.ticket.findFirst({
      where: { qrCode: parsed.data.qrCode, booking: { event: eventFilter } },
      include: { booking: { include: { event: true } }, bookingItem: { include: { category: true } } }
    });
    if (!ticket) return NextResponse.json({ valid: false, reason: 'Tiket tidak ditemukan pada lomba EO ini.' }, { status: 404 });
    if (ticket.booking.status !== 'PAID') return NextResponse.json({ valid: false, reason: 'Pesanan belum lunas atau sudah kedaluwarsa.' }, { status: 409 });
    if (ticket.status === 'USED' || ticket.status === 'CHECKED_IN') return NextResponse.json({ valid: false, alreadyUsed: true, reason: 'Tiket sudah check-in.', checkedInAt: ticket.checkedInAt, ticket }, { status: 409 });
    if (ticket.status === 'VOID') return NextResponse.json({ valid: false, reason: 'Tiket dibatalkan.' }, { status: 409 });
    const update = await prisma.ticket.updateMany({ where: { id: ticket.id, status: 'ACTIVE' }, data: { status: 'CHECKED_IN', checkedInAt: new Date() } });
    if (!update.count) return NextResponse.json({ valid: false, alreadyUsed: true, reason: 'Tiket sudah check-in.' }, { status: 409 });
    const checkedInAt = new Date();
    const saved = await prisma.ticket.findUnique({ where: { id: ticket.id }, include: { booking: { include: { event: true } }, bookingItem: { include: { category: true } } } });
    revalidatePath('/eo/scanner');
    return NextResponse.json({ valid: true, holderName: ticket.holderName, event: ticket.booking.event.title, className: ticket.bookingItem?.category.name ?? 'Kelas', gantanganNumber: ticket.gantanganNumber, checkedInAt: saved?.checkedInAt ?? checkedInAt });
  }
  if (params.resource === 'profile') {
    if (identity.role !== 'EO' || !identity.eoId) return NextResponse.json({ error: 'Profil EO tidak tersedia.' }, { status: 403 });
    const parsed = z.object({ organizationName: z.string().trim().min(2).max(120), contactName: z.string().trim().min(2).max(100), phone: z.string().regex(/^\+?[0-9]{8,15}$/), city: z.string().trim().min(2), bankName: z.string().max(100).optional(), bankAccountName: z.string().max(120).optional(), bankAccountNumber: z.string().max(60).optional(), eWalletProvider: z.string().max(60).optional(), eWalletAccount: z.string().max(80).optional() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Data profil tidak valid.' }, { status: 400 });
    const profile = await prisma.eventOrganizer.update({ where: { id: identity.eoId, userId: identity.userId }, data: parsed.data });
    revalidatePath('/eo/profile');
    return NextResponse.json({ success: true, profile });
  }
  if (params.resource !== 'events') return NextResponse.json({ error: 'Aksi tidak tersedia.' }, { status: 404 });
  if (identity.role === 'EO' && !isEoApproved(identity)) return NextResponse.json({ error: 'Akun EO belum disetujui.' }, { status: 403 });
  const parsed = z.object({ id: z.string().min(1), ...eventSchema.partial().shape }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Data perubahan tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  const event = await prisma.event.findFirst({ where: { id: parsed.data.id, ...organizerEventWhere(identity) }, select: { id: true, organizerId: true, startAt: true } });
  if (!event) return NextResponse.json({ error: 'Lomba tidak ditemukan atau bukan milik akun ini.' }, { status: 404 });
  const { id, classes, status, ...fields } = parsed.data;
  const allowedStatus = identity.role === 'ADMIN' ? status : status && ['DRAFT', 'PENDING_REVIEW', 'PAUSED', 'CLOSED'].includes(status) ? status : undefined;
  try {
    const posterUrl = fields.posterUrl === undefined ? undefined : await persistImageReference(fields.posterUrl);
    const supportingImageUrls = fields.supportingImageUrls === undefined ? undefined : (await Promise.all(fields.supportingImageUrls.map((url) => persistImageReference(url)))).filter((url): url is string => Boolean(url));
    await prisma.$transaction(async (tx) => {
      const updateData: Prisma.EventUpdateInput = {};
      if (fields.title !== undefined) updateData.title = fields.title;
      if (fields.description !== undefined) updateData.description = fields.description;
      if (fields.category !== undefined) updateData.category = fields.category;
      if (fields.city !== undefined) updateData.city = fields.city;
      if (fields.venue !== undefined) { updateData.venue = fields.venue; updateData.venueName = fields.venue; }
      if (fields.address !== undefined) updateData.address = fields.address;
      if (fields.googleMapsEmbed !== undefined) updateData.googleMapsEmbed = fields.googleMapsEmbed || null;
      if (fields.posterUrl !== undefined) { updateData.posterUrl = posterUrl; updateData.bannerUrl = posterUrl; }
      if (supportingImageUrls !== undefined) updateData.supportingImageUrls = supportingImageUrls;
      if (fields.facilities !== undefined) updateData.facilities = fields.facilities;
      if (fields.termsAndConditions !== undefined) updateData.termsAndConditions = fields.termsAndConditions;
      if (fields.eventDate !== undefined && fields.startTime !== undefined) {
        const startAt = new Date(`${fields.eventDate}T${fields.startTime}:00`);
        updateData.startAt = startAt; updateData.eventDate = startAt; updateData.startTime = fields.startTime; updateData.endAt = new Date(startAt.getTime() + 4 * 60 * 60 * 1000);
      }
      if (allowedStatus) updateData.status = allowedStatus;
      await tx.event.update({ where: { id: event.id, ...organizerEventWhere(identity) }, data: updateData });
      if (classes) {
        const keepIds: string[] = [];
        for (const ticketClass of classes) {
          const existing = ticketClass.id ? await tx.ticketCategory.findFirst({ where: { id: ticketClass.id, eventId: event.id } }) : null;
          if (existing && ticketClass.totalQuota < existing.sold + existing.held) throw new Error(`Kuota ${existing.name} tidak boleh di bawah tiket terjual + hold.`);
          const category = existing ? await tx.ticketCategory.update({ where: { id: existing.id }, data: {
            name: ticketClass.className, birdType: ticketClass.birdType, price: ticketClass.price, quota: ticketClass.totalQuota, totalQuota: ticketClass.totalQuota,
            maxPerBooking: ticketClass.maxPerUser, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode
          } }) : await tx.ticketCategory.create({ data: {
            eventId: event.id, name: ticketClass.className, birdType: ticketClass.birdType, price: ticketClass.price, quota: ticketClass.totalQuota, totalQuota: ticketClass.totalQuota,
            maxPerBooking: ticketClass.maxPerUser, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode, saleStartsAt: new Date(), saleEndsAt: event.startAt
          } });
          keepIds.push(category.id);
          await tx.ticketClass.upsert({ where: { ticketCategoryId: category.id }, update: {
            className: ticketClass.className, birdType: ticketClass.birdType, price: ticketClass.price, totalQuota: ticketClass.totalQuota, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode
          }, create: { eventId: event.id, ticketCategoryId: category.id, className: ticketClass.className, birdType: ticketClass.birdType, price: ticketClass.price, totalQuota: ticketClass.totalQuota, maxPerUser: ticketClass.maxPerUser, gantanganMode: ticketClass.gantanganMode } });
        }
        const removable = await tx.ticketCategory.findMany({ where: { eventId: event.id, id: { notIn: keepIds } }, select: { id: true } });
        for (const category of removable) {
          const used = await tx.bookingItem.count({ where: { categoryId: category.id } });
          if (!used) await tx.ticketCategory.delete({ where: { id: category.id } });
        }
      }
    });
    revalidatePath('/'); revalidatePath('/jelajah'); revalidatePath('/eo/events'); revalidatePath('/eo/reports');
    return NextResponse.json({ success: true });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: NextRequest, { params }: { params: { resource: string } }) {
  const identity = await getEoIdentity();
  if (!identity) return NextResponse.json({ error: 'Sesi EO tidak ditemukan.' }, { status: 401 });
  if (params.resource !== 'events') return NextResponse.json({ error: 'Aksi tidak tersedia.' }, { status: 404 });
  if (identity.role === 'EO' && !isEoApproved(identity)) return NextResponse.json({ error: 'Akun EO belum disetujui.' }, { status: 403 });
  const parsed = z.object({ id: z.string().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'ID lomba tidak valid.' }, { status: 400 });
  const event = await prisma.event.findFirst({ where: { id: parsed.data.id, ...organizerEventWhere(identity) }, select: { id: true } });
  if (!event) return NextResponse.json({ error: 'Lomba tidak ditemukan atau bukan milik akun ini.' }, { status: 404 });
  const bookingCount = await prisma.booking.count({ where: { eventId: event.id } });
  if (bookingCount) await prisma.event.update({ where: { id: event.id }, data: { status: 'CLOSED' } });
  else await prisma.event.delete({ where: { id: event.id } });
  revalidatePath('/'); revalidatePath('/jelajah'); revalidatePath('/eo/events');
  return NextResponse.json({ success: true, archived: bookingCount > 0 });
}
