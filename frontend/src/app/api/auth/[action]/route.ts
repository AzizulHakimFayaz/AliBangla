import { NextRequest, NextResponse } from 'next/server';

const API_URL = process.env.API_URL || 'http://localhost:4000';
const BFF_SECRET = process.env.BFF_SHARED_SECRET || '';

function attachCookies(res: NextResponse, accessToken: string, refreshToken: string) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookies.set('ab_access', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 15,
  });
  res.cookies.set('ab_refresh', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  if (action !== 'me') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  let accessToken = req.cookies.get('ab_access')?.value;
  const refreshToken = req.cookies.get('ab_refresh')?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ user: null, sellerProfile: null });
  }

  const fetchMe = (token: string) =>
    fetch(`${API_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-bff-secret': BFF_SECRET,
        'x-client-ip': clientIp,
      },
      cache: 'no-store',
    });

  try {
    let upstream = accessToken ? await fetchMe(accessToken) : null;
    let rotated: { accessToken: string; refreshToken: string } | null = null;

    if ((!upstream || upstream.status === 401) && refreshToken) {
      const refRes = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-bff-secret': BFF_SECRET,
          'x-client-ip': clientIp,
        },
        body: JSON.stringify({ refreshToken }),
      });
      if (refRes.ok) {
        const refData = await refRes.json();
        rotated = { accessToken: refData.accessToken, refreshToken: refData.refreshToken };
        accessToken = refData.accessToken;
        upstream = await fetchMe(accessToken!);
      }
    }

    if (!upstream || !upstream.ok) {
      return NextResponse.json({ user: null, sellerProfile: null });
    }

    const data = await upstream.json();
    const res = NextResponse.json({
      user: data.user ?? null,
      sellerProfile: data.sellerProfile ?? null,
    });
    if (rotated) attachCookies(res, rotated.accessToken, rotated.refreshToken);
    return res;
  } catch {
    return NextResponse.json({ user: null, sellerProfile: null });
  }
}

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
      attachCookies(res, data.accessToken, data.refreshToken);
    } else if (action === 'logout') {
      res.cookies.delete('ab_access');
      res.cookies.delete('ab_refresh');
    }

    return res;
  } catch {
    return NextResponse.json({ error: 'Backend API unreachable' }, { status: 503 });
  }
}
