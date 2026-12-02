import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getEoIdentity } from '@/lib/eo-auth';
import { normalizePhoneNumber } from '@/lib/phone';
import { hashPassword } from '@/lib/password';

const updateSchema = z.object({
  fullName: z.string().trim().min(3).max(191).optional(),
  phone: z.string().trim().optional(),
  email: z.union([z.string().trim().email().max(191), z.literal('')]).optional(),
  isActive: z.boolean().optional(),
  status: z.enum(['APPROVED', 'PENDING_VERIFICATION', 'SUSPENDED']).optional(),
  eoName: z.string().trim().min(2).max(191).optional(),
  contactPerson: z.string().trim().max(191).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  bankName: z.string().trim().max(100).optional(),
  bankAccountNumber: z.string().trim().max(64).optional(),
  bankAccountName: z.string().trim().max(191).optional(),
  platformFeePercent: z.number().min(0).max(100).optional(),
  notes: z.string().trim().max(5000).optional(),
  password: z.string().min(8).max(128).optional()
});

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const identity = await getEoIdentity();
  if (identity?.role !== 'ADMIN') return NextResponse.json({ error: 'Akses khusus administrator.' }, { status: 403 });

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Data EO tidak valid.' }, { status: 400 });

  const profile = await prisma.eventOrganizer.findUnique({ where: { id: params.id }, include: { user: true } });
  if (!profile) return NextResponse.json({ error: 'Akun EO tidak ditemukan.' }, { status: 404 });

  let normalizedPhone: string | undefined;
  if (parsed.data.phone) {
    normalizedPhone = normalizePhoneNumber(parsed.data.phone);
    const digits = parsed.data.phone.replace(/[^0-9]/g, '');
    if ((!digits.startsWith('08') && !digits.startsWith('628')) || !/^62\d{8,13}$/.test(normalizedPhone)) {
      return NextResponse.json({ error: 'Nomor WhatsApp harus diawali 08 atau 628 dan panjang 10–15 digit.' }, { status: 400 });
    }
  }

  try {
    const passwordHash = parsed.data.password ? await hashPassword(parsed.data.password) : undefined;
    const email = parsed.data.email === undefined ? undefined : (parsed.data.email.trim() ? parsed.data.email.trim().toLowerCase() : null);
    const result = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: profile.userId },
        data: {
          ...(parsed.data.fullName ? { fullName: parsed.data.fullName } : {}),
          ...(normalizedPhone ? { phone: normalizedPhone } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
          ...(passwordHash ? { passwordHash } : {})
        }
      });

      return tx.eventOrganizer.update({
        where: { id: params.id },
        data: {
          ...(parsed.data.status ? { status: parsed.data.status } : {}),
          ...(parsed.data.eoName ? { eoName: parsed.data.eoName, organizationName: parsed.data.eoName } : {}),
          ...(parsed.data.contactPerson ? { contactPerson: parsed.data.contactPerson, contactName: parsed.data.contactPerson } : {}),
          ...(normalizedPhone ? { phone: normalizedPhone } : {}),
          ...(parsed.data.city ? { city: parsed.data.city } : {}),
          ...(parsed.data.bankName !== undefined ? { bankName: parsed.data.bankName || null } : {}),
          ...(parsed.data.bankAccountNumber !== undefined ? { bankAccountNumber: parsed.data.bankAccountNumber || null } : {}),
          ...(parsed.data.bankAccountName !== undefined ? { bankAccountName: parsed.data.bankAccountName || null } : {}),
          ...(parsed.data.platformFeePercent !== undefined ? { platformFeePercent: parsed.data.platformFeePercent } : {}),
          ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {})
        },
        include: { user: { select: { id: true, fullName: true, phone: true, email: true, isActive: true } } }
      });
    });

    return NextResponse.json({
      success: true,
      data: result,
      credentials: parsed.data.password ? { phone: normalizedPhone || result.phone, initialPassword: parsed.data.password } : undefined
    });
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: 'Nomor WhatsApp atau email sudah digunakan akun lain.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Perubahan akun EO gagal disimpan.' }, { status: 500 });
  }
}
