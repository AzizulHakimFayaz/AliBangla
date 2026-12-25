import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.API_URL || 'http://localhost:4000';
const BFF_SECRET = process.env.BFF_SHARED_SECRET || '';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

async function proxyHandler(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const origin = req.headers.get('origin');
    if (origin && origin !== SITE_URL) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }
  }

  const { path } = await params;
  const targetUrl = `${API_URL}/api/${path.join('/')}${req.nextUrl.search}`;
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const rawBody = req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();

  const forward = async (token?: string) =>
    fetch(targetUrl, {
      method: req.method,
      headers: {
        'Content-Type': req.headers.get('content-type') || 'application/json',
        'x-bff-secret': BFF_SECRET,
        'x-client-ip': clientIp,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: rawBody,
    });

  try {
    let accessToken = req.cookies.get('ab_access')?.value;
    let upstream = await forward(accessToken);
    let rotated: { accessToken: string; refreshToken: string } | null = null;

    // Auto-refresh and retry once on 401
    if (upstream.status === 401) {
      const refreshToken = req.cookies.get('ab_refresh')?.value;
      if (refreshToken) {
        const refreshRes = await fetch(`${API_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-bff-secret': BFF_SECRET,
            'x-client-ip': clientIp,
          },
          body: JSON.stringify({ refreshToken }),
        });
        if (refreshRes.ok) {
          const data = await refreshRes.json();
          rotated = { accessToken: data.accessToken, refreshToken: data.refreshToken };
          accessToken = data.accessToken;
          upstream = await forward(accessToken);
        }
      }
    }

    const text = await upstream.text();
    const res = new NextResponse(text, {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('content-type') || 'application/json' },
    });

    if (rotated) {
      const isProd = process.env.NODE_ENV === 'production';
      res.cookies.set('ab_access', rotated.accessToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 15,
      });
      res.cookies.set('ab_refresh', rotated.refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return res;
  } catch {
    return NextResponse.json({ error: 'Backend API unreachable' }, { status: 503 });
  }
}

export const GET = proxyHandler;
export const POST = proxyHandler;
export const PUT = proxyHandler;
export const PATCH = proxyHandler;
export const DELETE = proxyHandler;
