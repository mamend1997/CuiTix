import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true });
  const secure = request.nextUrl.protocol === 'https:';
  for (const name of ['next-auth.session-token', '__Secure-next-auth.session-token', 'next-auth.csrf-token', '__Host-next-auth.csrf-token']) {
    response.cookies.set(name, '', { path: '/', httpOnly: true, secure, expires: new Date(0), sameSite: 'lax' });
  }
  return response;
}
