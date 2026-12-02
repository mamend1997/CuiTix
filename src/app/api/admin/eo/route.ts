import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getEoIdentity } from '@/lib/eo-auth';
import { normalizePhoneNumber } from '@/lib/phone';
import { hashPassword } from '@/lib/password';

const createSchema = z.object({
  fullName: z.string().trim().min(3).max(191),
  phone: z.string().trim(),
  email: z.union([z.string().trim().email().max(191), z.literal('')]).optional(),
  password: z.string().min(8).max(128),
  eoName: z.string().trim().min(2).max(191),
  contactPerson: z.string().trim().max(191).optional(),
  city: z.string().trim().min(2).max(100),
  status: z.enum(['APPROVED', 'PENDING_VERIFICATION', 'SUSPENDED']).default('APPROVED'),
  bankName: z.string().trim().max(100).optional(),
  bankAccountNumber: z.string().trim().max(64).optional(),
  bankAccountName: z.string().trim().max(191).optional(),
  platformFeePercent: z.number().min(0).max(100).optional(),
  notes: z.string().trim().max(5000).optional()
}).superRefine((value, ctx) => {
  const digits = value.phone.replace(/[^0-9]/g, '');
  const normalized = normalizePhoneNumber(value.phone);
  if ((!digits.startsWith('08') && !digits.startsWith('628')) || !/^62\d{8,13}$/.test(normalized)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Nomor WhatsApp harus diawali 08 atau 628 dan panjang 10–15 digit.' });
  }
});

export async function GET(request: NextRequest) {
  const identity = await getEoIdentity();
  if (!identity?.role || identity.role !== 'ADMIN') return NextResponse.json({ error: 'Akses khusus administrator.' }, { status: 403 });

  const search = request.nextUrl.searchParams.get('search')?.trim() || '';
  const status = request.nextUrl.searchParams.get('status')?.trim();
  const organizers = await prisma.eventOrganizer.findMany({
    where: {
      ...(status && ['APPROVED', 'PENDING_VERIFICATION', 'SUSPENDED'].includes(status) ? { status: status as 'APPROVED' | 'PENDING_VERIFICATION' | 'SUSPENDED' } : {}),
      ...(search ? { OR: [
        { organizationName: { contains: search } },
        { eoName: { contains: search } },
        { phone: { contains: search } },
        { user: { fullName: { contains: search } } },
        { user: { phone: { contains: search } } },
        { user: { email: { contains: search } } }
      ] } : {})
    },
    include: { user: { select: { id: true, fullName: true, phone: true, email: true, isActive: true } }, _count: { select: { events: true } } },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({
    data: organizers.map((organizer) => ({
      id: organizer.id,
      eoName: organizer.eoName || organizer.organizationName,
      contactPerson: organizer.contactPerson || organizer.contactName,
      city: organizer.city,
      phone: organizer.phone,
      status: organizer.status,
      isActive: organizer.user.isActive,
      bankName: organizer.bankName,
      bankAccountNumber: organizer.bankAccountNumber,
      bankAccountName: organizer.bankAccountName,
      platformFeePercent: organizer.platformFeePercent,
      notes: organizer.notes,
      eventCount: organizer._count.events,
      user: organizer.user
    }))
  });
}

export async function POST(request: NextRequest) {
  const identity = await getEoIdentity();
  if (!identity?.role || identity.role !== 'ADMIN') return NextResponse.json({ error: 'Akses khusus administrator.' }, { status: 403 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Data EO tidak valid.' }, { status: 400 });

  const phone = normalizePhoneNumber(parsed.data.phone);
  const email = parsed.data.email?.trim().toLowerCase() || null;

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const organizer = await prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({ where: { phone }, include: { eventOrganizer: true } });
      const user = existingUser
        ? await tx.user.update({
            where: { id: existingUser.id },
            data: { fullName: parsed.data.fullName, email: email ?? existingUser.email, role: 'EO', isActive: true, passwordHash }
          })
        : await tx.user.create({
            data: { fullName: parsed.data.fullName, phone, email, role: 'EO', isActive: true, passwordHash }
          });

      const profile = await tx.eventOrganizer.upsert({
        where: { userId: user.id },
        update: {
          organizationName: parsed.data.eoName, eoName: parsed.data.eoName,
          contactName: parsed.data.contactPerson || parsed.data.fullName, contactPerson: parsed.data.contactPerson || parsed.data.fullName,
          phone, city: parsed.data.city, status: parsed.data.status,
          bankName: parsed.data.bankName || null, bankAccountNumber: parsed.data.bankAccountNumber || null,
          bankAccountName: parsed.data.bankAccountName || null, platformFeePercent: parsed.data.platformFeePercent ?? 0,
          notes: parsed.data.notes || null
        },
        create: {
          userId: user.id, organizationName: parsed.data.eoName, eoName: parsed.data.eoName,
          contactName: parsed.data.contactPerson || parsed.data.fullName, contactPerson: parsed.data.contactPerson || parsed.data.fullName,
          phone, city: parsed.data.city, status: parsed.data.status,
          bankName: parsed.data.bankName || null, bankAccountNumber: parsed.data.bankAccountNumber || null,
          bankAccountName: parsed.data.bankAccountName || null, platformFeePercent: parsed.data.platformFeePercent ?? 0,
          notes: parsed.data.notes || null
        }
      });

      return { profile, user, existed: Boolean(existingUser) };
    });

    return NextResponse.json({
      success: true,
      message: organizer.existed ? 'Akun ini sudah ada dan telah diperbarui sebagai EO.' : 'Akun EO berhasil dibuat.',
      credentials: { eoName: parsed.data.eoName, phone, initialPassword: parsed.data.password },
      id: organizer.profile.id
    }, { status: organizer.existed ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: 'Nomor WhatsApp atau email sudah digunakan oleh akun lain.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Akun EO tidak dapat disimpan.' }, { status: 500 });
  }
}
