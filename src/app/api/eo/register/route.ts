import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/password';
import { normalizePhoneNumber } from '@/lib/phone';

const registrationSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+?[0-9]{8,15}$/),
  city: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(191).transform((email) => email.toLowerCase()),
  password: z.string().min(10).max(128)
});

export async function POST(request: NextRequest) {
  const parsed = registrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Periksa kembali data pendaftaran EO.' }, { status: 400 });
  const phone = normalizePhoneNumber(parsed.data.phone);
  const existing = await prisma.user.findFirst({ where: { OR: [{ email: parsed.data.email }, { phone }] }, select: { id: true } });
  if (existing) return NextResponse.json({ error: 'Email sudah terdaftar.' }, { status: 409 });

  try {
    const user = await prisma.user.create({
      data: {
        fullName: parsed.data.contactName,
        email: parsed.data.email,
        phone,
        passwordHash: await hashPassword(parsed.data.password),
        role: 'EO',
        eventOrganizer: {
          create: {
            organizationName: parsed.data.organizationName,
            contactName: parsed.data.contactName,
            phone,
            city: parsed.data.city,
            status: 'PENDING_VERIFICATION'
          }
        }
      },
      select: { id: true }
    });
    return NextResponse.json({ success: true, userId: user.id, status: 'PENDING_VERIFICATION' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Pendaftaran tidak berhasil. Silakan coba kembali.' }, { status: 500 });
  }
}
