import { NextRequest, NextResponse } from 'next/server';

type JwtPayload = {
  role?: string;
  exp?: number;
};

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function isAdminTokenValid(token: string, secret: string): Promise<boolean> {
  try {
    const [encodedHeader, encodedPayload, encodedSignature] = token.split('.');
    if (!encodedHeader || !encodedPayload || !encodedSignature) return false;

    const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(encodedHeader))) as {
      alg?: string;
    };
    const payload = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(encodedPayload))
    ) as JwtPayload;
    if (header.alg !== 'HS256' || payload.role !== 'admin') return false;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return false;

    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    return crypto.subtle.verify(
      'HMAC',
      key,
      decodeBase64Url(encodedSignature),
      new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`)
    );
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === '/api/complaints/track') {
    return NextResponse.next();
  }
  if (pathname === '/api/complaints' && request.method === 'POST') {
    return NextResponse.next();
  }

  const token = request.cookies.get('admin-token')?.value;
  const secret = process.env.JWT_SECRET;
  const authorized = token && secret ? await isAdminTokenValid(token, secret) : false;

  if (authorized) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  return NextResponse.redirect(new URL('/admin', request.url));
}

export const config = {
  matcher: [
    '/admin/dashboard/:path*',
    '/api/complaints',
    '/api/complaints/:path*',
    '/api/analytics',
    '/api/auth/logout',
  ],
};
