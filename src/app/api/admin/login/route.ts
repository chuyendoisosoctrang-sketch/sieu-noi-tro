import { NextRequest, NextResponse } from 'next/server';
import { signAdminJwt } from '@/lib/server-auth';

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();
    const envPassword = process.env.ADMIN_PASSWORD;
    const ADMIN_PASSWORD =
      envPassword || (process.env.NODE_ENV !== 'production' ? 'snt@admin2026' : '');

    if (!ADMIN_PASSWORD) {
      return NextResponse.json(
        { error: 'Hệ thống chưa cấu hình ADMIN_PASSWORD trên máy chủ' },
        { status: 500 }
      );
    }

    if (!password || password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: 'Mã bảo mật không hợp lệ' }, { status: 401 });
    }

    const token = signAdminJwt();
    const res = NextResponse.json({ token });
    res.cookies.set('snt_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}
