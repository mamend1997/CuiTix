import { NextRequest, NextResponse } from 'next/server';
import { getEoIdentity, isEoApproved } from '@/lib/eo-auth';
import { saveImageBuffer } from '@/lib/uploads';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const identity = await getEoIdentity();
  if (!identity || (identity.role === 'EO' && !isEoApproved(identity))) {
    return NextResponse.json({ error: 'Login admin atau EO terverifikasi diperlukan.' }, { status: 403 });
  }
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'File gambar tidak ditemukan.' }, { status: 400 });
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: 'Ukuran gambar maksimal 4 MB.' }, { status: 413 });
    let mime = file.type;
    if (!mime && file.name.toLowerCase().endsWith('.ico')) mime = 'image/x-icon';
    if (file.name.toLowerCase().endsWith('.ico') && (mime === 'application/octet-stream' || !mime)) mime = 'image/x-icon';
    const url = await saveImageBuffer(Buffer.from(await file.arrayBuffer()), mime);
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload gambar gagal.' }, { status: 400 });
  }
}
