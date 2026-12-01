import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dataUrlPattern = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
const maxImageBytes = 4 * 1024 * 1024;

function uploadsDirectory() {
  const configured = process.env.UPLOADS_DIR;
  if (process.env.NODE_ENV === 'production' && !configured) {
    throw new Error('UPLOADS_DIR harus diatur ke direktori persisten di luar build.');
  }
  return path.resolve(configured || path.join(process.cwd(), '.data', 'uploads'));
}

function extensionForMime(mime: string) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return null;
}

function hasValidImageSignature(mime: string, buffer: Buffer) {
  if (mime === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
  if (mime === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export async function saveImageBuffer(buffer: Buffer, mime: string) {
  const extension = extensionForMime(mime);
  if (!extension || !hasValidImageSignature(mime, buffer)) throw new Error('Format gambar harus PNG, JPEG, atau WebP yang valid.');
  if (!buffer.length || buffer.length > maxImageBytes) throw new Error('Ukuran gambar maksimal 4 MB.');
  const directory = uploadsDirectory();
  await mkdir(directory, { recursive: true });
  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, filename), buffer, { flag: 'wx', mode: 0o640 });
  return `/api/uploads/${filename}`;
}

export async function persistImageReference(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith('/api/uploads/')) return value;
  const dataUrl = dataUrlPattern.exec(value);
  if (dataUrl) return saveImageBuffer(Buffer.from(dataUrl[2], 'base64'), dataUrl[1]);
  let parsed: URL;
  try { parsed = new URL(value); } catch { throw new Error('URL gambar tidak valid.'); }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error('URL gambar harus menggunakan HTTP atau HTTPS.');
  return value;
}

export const UPLOAD_MAX_BYTES = maxImageBytes;
