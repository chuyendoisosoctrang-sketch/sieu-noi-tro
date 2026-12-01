import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSupabaseAdmin,
  hashPassword,
  normalizePhoneVN,
  signAppJwt,
  verifyPassword,
} from '@/lib/server-auth';

const loginSchema = z.object({
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = loginSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const phone = normalizePhoneVN(parseResult.data.phone);
    const { password } = parseResult.data;
    const supabaseAdmin = getSupabaseAdmin();

    const { data: credential } = await supabaseAdmin
      .from('helper_credentials')
      .select('helper_id, password_hash')
      .eq('phone', phone)
      .maybeSingle();

    if (!credential || !verifyPassword(password, credential.password_hash)) {
      return NextResponse.json({ error: 'Số điện thoại hoặc mật khẩu không chính xác' }, { status: 401 });
    }

    // Transparently upgrade legacy unhashed credentials to scrypt on valid login
    if (!credential.password_hash.startsWith('scrypt$')) {
      await supabaseAdmin
        .from('helper_credentials')
        .update({ password_hash: hashPassword(password), updated_at: new Date().toISOString() })
        .eq('helper_id', credential.helper_id);
    }

    const uid = credential.helper_id;
    const { data: helper } = await supabaseAdmin
      .from('helpers')
      .select('id, name, is_banned')
      .eq('id', uid)
      .maybeSingle();

    if (!helper) {
      return NextResponse.json({ error: 'Tài khoản chưa được kích hoạt hoàn toàn' }, { status: 403 });
    }

    if (helper.is_banned) {
      return NextResponse.json(
        { error: 'Tài khoản Đối tác của bạn đã bị tạm khóa. Vui lòng liên hệ Tổng đài.' },
        { status: 403 }
      );
    }

    const supabaseToken = signAppJwt({
      uid,
      actorType: 'helper',
      phone,
      provider: 'password',
    });

    const res = NextResponse.json({ supabaseToken, isNewUser: false, helperId: uid });
    res.cookies.set('snt_session', supabaseToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error) {
    console.error('Password login error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ nội bộ' }, { status: 500 });
  }
}
