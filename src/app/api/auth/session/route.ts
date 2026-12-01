import { NextRequest, NextResponse } from 'next/server';
import { verifyRequestToken } from '@/lib/server-auth';

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Missing token' }, { status: 400 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set('snt_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function GET(req: NextRequest) {
  const payload = verifyRequestToken(req);
  if (!payload) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, user: payload });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete('snt_session');
  res.cookies.delete('supabaseToken');
  return res;
}
