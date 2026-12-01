import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '@/lib/prisma';
import { hashPassword, verifyPassword } from '@/lib/password';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  providers: [
    CredentialsProvider({
      name: 'CuiTix Admin',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Kata sandi', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        const email = credentials.email.trim().toLowerCase();
        const user = await prisma.user.findUnique({ where: { email }, include: { eventOrganizer: true } });
        if (!user || !['ADMIN', 'EO'].includes(user.role) || !(await verifyPassword(credentials.password, user.password))) return null;
        if (user.role === 'EO' && !user.eventOrganizer) return null;
        if (!user.password.startsWith('$scrypt$')) {
          await prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(credentials.password) } });
        }
        return { id: user.id, name: user.name, email: user.email, role: user.role, eoId: user.eventOrganizer?.id, eoStatus: user.eventOrganizer?.status };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user && 'role' in user) {
        token.role = user.role;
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
      if (session.user) Object.assign(session.user, { id: token.sub, role: token.role, eoId: token.eoId, eoStatus: token.eoStatus });
      return session;
    }
  },
  pages: { signIn: '/admin-login' }
};
