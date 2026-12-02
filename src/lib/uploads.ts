import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const dataUrlPattern = /^data:(image\/(?:png|jpeg|webp|x-icon|vnd\.microsoft\.icon));base64,([A-Za-z0-9+/=]+)$/;
const maxImageBytes = 4 * 1024 * 1024;
let r2Client: S3Client | null = null;

function r2Storage() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
  const bucket = process.env.R2_BUCKET_NAME?.trim() || '';
  const values = [accountId, accessKeyId, secretAccessKey, bucket];
  if (!values.some(Boolean)) return null;
  if (values.some((value) => !value)) throw new Error('Konfigurasi Cloudflare R2 belum lengkap.');
  if (!r2Client) {
    r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey }
    });
  }
  return { client: r2Client, bucket };
}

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
  if (mime === 'image/x-icon' || mime === 'image/vnd.microsoft.icon') return 'ico';
  return null;
}

function hasValidImageSignature(mime: string, buffer: Buffer) {
  if (mime === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
  if (mime === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (mime === 'image/x-icon' || mime === 'image/vnd.microsoft.icon') return buffer.length >= 4 && buffer[0] === 0 && buffer[1] === 0 && buffer[2] === 1 && buffer[3] === 0;
  return false;
}

export async function saveImageBuffer(buffer: Buffer, mime: string) {
  const extension = extensionForMime(mime);
  if (!extension || !hasValidImageSignature(mime, buffer)) throw new Error('Format gambar harus PNG, JPEG, atau WebP yang valid.');
  if (!buffer.length || buffer.length > maxImageBytes) throw new Error('Ukuran gambar maksimal 4 MB.');
  const storage = r2Storage();
  if (process.env.NODE_ENV === 'production' && !storage && !process.env.UPLOADS_DIR) {
    throw new Error('Atur Cloudflare R2 atau UPLOADS_DIR ke direktori persisten di luar build.');
  }
  const filename = `${randomUUID()}.${extension}`;
  if (storage) {
    await storage.client.send(new PutObjectCommand({
      Bucket: storage.bucket,
      Key: filename,
      Body: buffer,
      ContentType: mime,
      CacheControl: 'public, max-age=31536000, immutable'
    }));
  } else {
    const directory = uploadsDirectory();
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), buffer, { flag: 'wx', mode: 0o640 });
  }
  return `/api/uploads/${filename}`;
}

export async function readImageFromR2(filename: string) {
  const storage = r2Storage();
  if (!storage) return null;
  try {
    const response = await storage.client.send(new GetObjectCommand({ Bucket: storage.bucket, Key: filename }));
    if (!response.Body) return null;
    return Buffer.from(await response.Body.transformToByteArray());
  } catch (error) {
    const r2Error = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (r2Error.name === 'NoSuchKey' || r2Error.name === 'NotFound' || r2Error.$metadata?.httpStatusCode === 404) return null;
    throw error;
  }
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
