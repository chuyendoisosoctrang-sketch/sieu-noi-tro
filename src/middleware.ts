import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Define protected routes that require authentication
const protectedRoutes = ['/helper/feed'];

// Define auth routes (should not be accessible if already logged in)
const authRoutes = ['/helper/login', '/helper/register', '/helper/forgot-password'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  
  // Check if the current route is protected or auth route
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));

  if (!isProtectedRoute && !isAuthRoute) {
    return NextResponse.next();
  }

  // Get token from cookies
  const token = req.cookies.get('supabaseToken')?.value;

  // If trying to access protected route without token
  if (isProtectedRoute && !token) {
    const loginUrl = new URL('/helper/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (token) {
    try {
      // Verify token
      const secret = process.env.SUPABASE_JWT_SECRET;
      if (!secret) {
        console.error('Missing SUPABASE_JWT_SECRET');
        return NextResponse.next(); // Skip verification if secret missing in dev
      }

      const encodedSecret = new TextEncoder().encode(secret);
      await jwtVerify(token, encodedSecret);

      // If token is valid and user is on auth page, redirect to feed
      if (isAuthRoute) {
        return NextResponse.redirect(new URL('/helper/feed', req.url));
      }
    } catch (error) {
      console.error('Invalid token in middleware:', error);
      // Clear invalid token
      const response = NextResponse.redirect(new URL('/helper/login', req.url));
      response.cookies.delete('supabaseToken');
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/helper/:path*'],
};
