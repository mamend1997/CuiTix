import { NextResponse, type NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

type RateWindow = { startedAt: number; count: number };
const apiRateWindows = new Map<string, RateWindow>();
const rateWindowMs = 60_000;
const maxRateEntries = 5000;
let lastRateCleanup = 0;

async function exceedsBodyLimit(request: NextRequest, maxBytes: number) {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > maxBytes) return true;
  const body = request.clone().body;
  if (!body) return false;
  const reader = body.getReader();
  let bytesRead = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return false;
      bytesRead += value.byteLength;
      if (bytesRead > maxBytes) {
        await reader.cancel();
        return true;
      }
    }
  } catch {
    return true;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith('/api/')) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const limit = pathname === '/api/auth/callback/credentials' ? 12 : 120;
    const now = Date.now();
    const key = `${ip}:${pathname === '/api/auth/callback/credentials' ? 'auth' : 'api'}`;
    const current = apiRateWindows.get(key);
    if (!current || now - current.startedAt >= rateWindowMs) {
      if (!current && apiRateWindows.size >= maxRateEntries) {
        const oldestKey = apiRateWindows.keys().next().value;
        if (oldestKey) apiRateWindows.delete(oldestKey);
      }
      apiRateWindows.set(key, { startedAt: now, count: 1 });
    }
    else if (current.count >= limit) return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429, headers: { 'Retry-After': '60' } });
    else current.count += 1;

    if (apiRateWindows.size > 2000 && now - lastRateCleanup >= rateWindowMs) {
      lastRateCleanup = now;
      for (const [entryKey, window] of apiRateWindows) if (now - window.startedAt >= rateWindowMs) apiRateWindows.delete(entryKey);
    }

    if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
      const allowsImageUpload = ['/api/admin/events', '/api/admin/banners', '/api/admin/settings', '/api/eo/events', '/api/uploads'].includes(pathname);
      const maxBodyBytes = allowsImageUpload ? 6 * 1024 * 1024 : 1024 * 1024;
      if (await exceedsBodyLimit(request, maxBodyBytes)) return NextResponse.json({ error: 'Ukuran request terlalu besar.' }, { status: 413 });
    }
  }
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin');
  const isEoRegistration = pathname === '/eo/register' || pathname === '/api/eo/register';
  const isEoLogin = pathname === '/eo/login';
  const isEoPath = !isEoRegistration && !isEoLogin && (pathname === '/eo' || pathname.startsWith('/eo/') || pathname.startsWith('/api/eo/'));
  if (isAdminPath) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (token?.role !== 'ADMIN') {
      if (request.nextUrl.pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Akses admin diperlukan' }, { status: 401 });
      }
      const signInUrl = new URL('/admin-login', request.url);
      signInUrl.searchParams.set('callbackUrl', request.nextUrl.href);
      return NextResponse.redirect(signInUrl);
    }
  }
  if (isEoPath) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (token?.role !== 'EO' && token?.role !== 'ADMIN') {
      if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Login EO diperlukan' }, { status: 401 });
      const signInUrl = new URL('/eo/login', request.url);
      signInUrl.searchParams.set('callbackUrl', request.nextUrl.href);
      return NextResponse.redirect(signInUrl);
    }
  }

  const response = NextResponse.next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(self), geolocation=()');

  if (request.method === 'POST' && request.nextUrl.pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: 'Permintaan lintas origin ditolak' }, { status: 403 });
    }
  }
  return response;
}

export const config = { matcher: ['/api/:path*', '/((?!_next/static|_next/image|favicon.ico).*)'] };
