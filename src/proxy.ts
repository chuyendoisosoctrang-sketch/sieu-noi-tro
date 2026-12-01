import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const protectedRoutes = ['/helper/feed'];
const authRoutes = ['/helper/login', '/helper/register', '/helper/forgot-password'];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  if (!isProtectedRoute && !isAuthRoute) {
    return NextResponse.next();
  }

  const token =
    req.cookies.get('snt_session')?.value || req.cookies.get('supabaseToken')?.value;

  if (isProtectedRoute && !token) {
    const loginUrl = new URL('/helper/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (token) {
    try {
      const secret = process.env.SUPABASE_JWT_SECRET;
      if (!secret) {
        return NextResponse.next();
      }
      const encodedSecret = new TextEncoder().encode(secret);
      await jwtVerify(token, encodedSecret);

      if (isAuthRoute) {
        return NextResponse.redirect(new URL('/helper', req.url));
      }
    } catch {
      const response = NextResponse.redirect(new URL('/helper/login', req.url));
      response.cookies.delete('snt_session');
      response.cookies.delete('supabaseToken');
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/helper/:path*'],
};
