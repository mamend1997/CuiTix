import bcrypt from 'bcryptjs';
import { createHash, scrypt, timingSafeEqual } from 'crypto';

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key as Buffer));
  });
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, stored: string) {
  if (!stored.startsWith('$scrypt$') && !stored.startsWith('$2')) {
    const candidate = createHash('sha256').update(password).digest();
    const legacy = createHash('sha256').update(stored).digest();
    return timingSafeEqual(candidate, legacy);
  }
  if (stored.startsWith('$2')) return bcrypt.compare(password, stored);
  const parts = stored.split('$');
  if (parts[1] !== 'scrypt' || !parts[2] || !parts[3]) return false;
  const salt = Buffer.from(parts[2], 'hex');
  const expected = Buffer.from(parts[3], 'hex');
  if (expected.length !== 64) return false;
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, expected);
}
