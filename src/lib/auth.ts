import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/password';
import { normalizePhoneNumber } from '@/lib/phone';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  providers: [
    CredentialsProvider({
      name: 'CuiTix Admin',
      credentials: {
        email: { label: 'Email', type: 'email' },
        phone: { label: 'Nomor WhatsApp', type: 'text' },
        password: { label: 'Kata sandi', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.password) return null;
        const user = credentials.phone
          ? await prisma.user.findUnique({ where: { phone: normalizePhoneNumber(credentials.phone) }, include: { eventOrganizer: true } })
          : credentials.email
            ? await prisma.user.findUnique({ where: { email: credentials.email.trim().toLowerCase() }, include: { eventOrganizer: true } })
            : null;
        if (!user || !user.isActive || !(await verifyPassword(credentials.password, user.passwordHash))) return null;
        if (credentials.email && !['ADMIN', 'EO'].includes(user.role)) return null;
        if (user.role === 'EO' && !user.eventOrganizer) return null;
        return { id: user.id, name: user.fullName, email: user.email, phone: user.phone, role: user.role, eoId: user.eventOrganizer?.id, eoStatus: user.eventOrganizer?.status };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user && 'role' in user) {
        token.role = user.role;
        if ('phone' in user) token.phone = user.phone;
        if ('eoId' in user) token.eoId = user.eoId;
        if ('eoStatus' in user) token.eoStatus = user.eoStatus;
      }
      if (token.role === 'EO' && token.sub) {
        const organizer = await prisma.eventOrganizer.findUnique({ where: { userId: token.sub }, select: { id: true, status: true } });
        token.eoId = organizer?.id;
        token.eoStatus = organizer?.status;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) Object.assign(session.user, { id: token.sub, phone: token.phone, role: token.role, eoId: token.eoId, eoStatus: token.eoStatus });
      return session;
    }
  },
  pages: { signIn: '/admin-login' }
};
