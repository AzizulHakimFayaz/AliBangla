import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.API_URL || 'http://localhost:4000';
const BFF_SECRET = process.env.BFF_SHARED_SECRET || '';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  if (!['login', 'signup', 'refresh', 'logout'].includes(action)) {
    return NextResponse.json({ error: 'Unknown auth action' }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';

  try {
    const upstream = await fetch(`${API_URL}/api/auth/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-bff-secret': BFF_SECRET,
        'x-client-ip': clientIp,
      },
      body: JSON.stringify(
        action === 'refresh' || action === 'logout'
          ? { refreshToken: req.cookies.get('ab_refresh')?.value || body.refreshToken }
          : body
      ),
    });

    const data = await upstream.json().catch(() => ({}));
    const res = NextResponse.json(
      action === 'logout' ? { ok: true } : { user: data.user, error: data.error },
      { status: upstream.status }
    );

    if (upstream.ok && data.accessToken && data.refreshToken) {
      const isProd = process.env.NODE_ENV === 'production';
      res.cookies.set('ab_access', data.accessToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 15,
      });
      res.cookies.set('ab_refresh', data.refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    } else if (action === 'logout') {
      res.cookies.delete('ab_access');
      res.cookies.delete('ab_refresh');
    }

    return res;
  } catch {
    return NextResponse.json({ error: 'Backend API unreachable' }, { status: 503 });
  }
}
