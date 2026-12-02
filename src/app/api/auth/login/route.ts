import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/password';
import { normalizePhoneNumber } from '@/lib/phone';

const loginSchema = z.object({
  phone: z.string().trim().min(1, 'Nomor WhatsApp wajib diisi.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.')
});

export async function POST(request: NextRequest) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Data login tidak valid.' }, { status: 400 });

  const phone = normalizePhoneNumber(parsed.data.phone);
  const user = await prisma.user.findUnique({
    where: { phone },
    include: { eventOrganizer: true }
  });

  if (!user || !user.isActive || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return NextResponse.json({ error: 'Nomor WhatsApp atau kata sandi tidak sesuai.' }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    user: { id: user.id, fullName: user.fullName, phone: user.phone, role: user.role }
  });
}
