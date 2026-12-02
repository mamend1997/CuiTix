import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { readImageFromR2 } from '@/lib/uploads';
export const runtime = 'nodejs';

const mimeTypes: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const maxImageBytes = 4 * 1024 * 1024;

export async function GET(_request: NextRequest, { params }: { params: { path: string[] } }) {
  const segments = params.path;
  if (!segments?.length || segments.length !== 1 || !/^[a-f0-9-]+\.(?:png|jpg|webp)$/i.test(segments[0])) {
    return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 });
  }
  const uploadRoot = path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), '.data', 'uploads'));
  const filePath = path.resolve(uploadRoot, segments[0]);
  if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) return NextResponse.json({ error: 'Path tidak valid.' }, { status: 400 });
  try {
    let image = await readImageFromR2(segments[0]);
    if (!image) {
      const info = await stat(filePath);
      if (!info.isFile() || info.size > maxImageBytes) return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 });
      image = await readFile(filePath);
    }
    if (!image.length || image.length > maxImageBytes) return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 });
    const extension = path.extname(segments[0]).slice(1).toLowerCase();
    return new NextResponse(image, { headers: {
      'Content-Type': mimeTypes[extension],
      'Content-Length': String(image.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox"
    } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      return NextResponse.json({ error: 'Gambar tidak dapat dimuat.' }, { status: 500 });
    }
    return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 });
  }
}
