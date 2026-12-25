import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(
  process.env.JWT_ACCESS_SECRET || 'dev-only-jwt-access-secret-change-in-production'
);

function isSafeRelativePath(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//');
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const isBuyerRoute = pathname.startsWith('/dashboard/buyer') || pathname === '/rfq/new';
  const isSellerRoute = pathname.startsWith('/dashboard/seller');
  const isAdminRoute = pathname.startsWith('/admin');

  if (!isBuyerRoute && !isSellerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  const token = req.cookies.get('ab_access')?.value;
  const nextPath = isSafeRelativePath(`${pathname}${search}`) ? `${pathname}${search}` : '/';

  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, secret);
    const role = String(payload.role || '');

    if (isAdminRoute && role !== 'admin') {
      return NextResponse.redirect(new URL('/login?error=admin_required', req.url));
    }
    if (isSellerRoute && role !== 'seller') {
      return NextResponse.redirect(new URL('/login?error=seller_required', req.url));
    }
    if (isBuyerRoute && role !== 'buyer') {
      return NextResponse.redirect(new URL('/login?error=buyer_required', req.url));
    }

    return NextResponse.next();
  } catch {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/rfq/new'],
};
