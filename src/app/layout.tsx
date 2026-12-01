import type { Metadata } from 'next';
import './globals.css';
import { prisma } from '@/lib/prisma';
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 'main' } }).catch(() => null);
  return {
    title: `${settings?.brandName || 'CuiTix'} - Tiket Lomba Kicau Burung`,
    description: settings?.metaDescription || settings?.tagline || 'Temukan dan beli tiket lomba kicau burung, kelas, serta kejuaraan nasional.',
    icons: settings?.faviconUrl ? { icon: settings.faviconUrl } : undefined
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 'main' } }).catch(() => null);
  return (
    <html lang="id">
      <body style={{ '--brand-primary': settings?.primaryColor || '#0038A8' } as React.CSSProperties}>{children}</body>
    </html>
  );
}
