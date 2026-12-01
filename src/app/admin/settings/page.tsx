import { prisma } from '@/lib/prisma';
import { AdminManager } from '@/components/AdminManager';
export const dynamic = 'force-dynamic';
export default async function SettingsAdminPage() {
  const [settings, gateway] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 'main' } }),
    prisma.paymentGatewaySettings.findUnique({ where: { id: 'main' }, select: { provider: true, mode: true, encryptedApiKey: true, encryptedServerKey: true } })
  ]);
  return <AdminManager kind="settings" initial={{ settings, gateway: { provider: gateway?.provider, mode: gateway?.mode, hasApiKey: Boolean(gateway?.encryptedApiKey), hasServerKey: Boolean(gateway?.encryptedServerKey) } }} />;
}
