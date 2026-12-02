export function normalizePhoneNumber(phone: string): string {
  let normalized = phone.replace(/[^0-9]/g, '');
  if (normalized.startsWith('08')) normalized = `62${normalized.slice(1)}`;
  else if (!normalized.startsWith('62')) normalized = `62${normalized}`;
  return normalized;
}
