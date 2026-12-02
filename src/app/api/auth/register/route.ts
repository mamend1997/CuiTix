import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/password';
import { normalizePhoneNumber } from '@/lib/phone';

const passwordPattern = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const registerSchema = z.object({
  fullName: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter.'),
  phone: z.string().trim(),
  password: z.string().regex(passwordPattern, 'Kata sandi harus 8+ karakter dengan huruf besar, angka, dan simbol.')
}).superRefine((value, ctx) => {
  const digits = value.phone.replace(/[^0-9]/g, '');
  const phone = normalizePhoneNumber(value.phone);
  if (!/^62\d{8,13}$/.test(phone) || (!digits.startsWith('08') && !digits.startsWith('628'))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Nomor WhatsApp harus diawali 08 atau 628 dan panjang 10–15 digit.' });
  }
});

export async function POST(request: NextRequest) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Data pendaftaran tidak valid.' }, { status: 400 });
  }

  const phone = normalizePhoneNumber(parsed.data.phone);
  try {
    const existing = await prisma.user.findUnique({ where: { phone }, select: { id: true } });
    if (existing) {
      return NextResponse.json({ error: 'Nomor WhatsApp ini sudah terdaftar. Silakan masuk.' }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        fullName: parsed.data.fullName,
        phone,
        passwordHash: await hashPassword(parsed.data.password),
        role: 'USER'
      },
      select: { id: true, fullName: true, phone: true, role: true }
    });

    return NextResponse.json({ success: true, message: 'Pendaftaran berhasil!', user }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: 'Nomor WhatsApp ini sudah terdaftar. Silakan masuk.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Pendaftaran tidak berhasil. Silakan coba kembali.' }, { status: 500 });
  }
}
