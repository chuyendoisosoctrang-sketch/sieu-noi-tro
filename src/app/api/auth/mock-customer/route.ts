import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin, normalizePhoneVN, signAppJwt } from '@/lib/server-auth';

/**
 * Demo/QA Customer Login Endpoint.
 * Strictly disabled in production unless ALLOW_DEMO_AUTH=true is explicitly configured.
 */
export async function POST(req: NextRequest) {
  const isDemoAllowed =
    process.env.ALLOW_DEMO_AUTH === 'true' || process.env.NODE_ENV !== 'production';

  if (!isDemoAllowed) {
    return NextResponse.json(
      { error: 'Đăng nhập không cần OTP đã bị tắt trong môi trường Production.' },
      { status: 403 }
    );
  }

  try {
    const { phone, name, gender } = await req.json();
    if (!phone || typeof phone !== 'string' || phone.replace(/\D/g, '').length < 9) {
      return NextResponse.json({ error: 'Số điện thoại không hợp lệ' }, { status: 400 });
    }

    const normalizedPhone = normalizePhoneVN(phone);
    const supabaseAdmin = getSupabaseAdmin();

    const { data: existingUser } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('phone', normalizedPhone)
      .maybeSingle();

    if (existingUser?.is_banned) {
      return NextResponse.json({ error: 'Tài khoản đã bị khóa' }, { status: 403 });
    }

    let uid = existingUser?.id;

    if (!uid) {
      const { data: newUser, error: insertErr } = await supabaseAdmin
        .from('users')
        .insert({
          phone: normalizedPhone,
          name: name || 'Khách hàng mới',
          gender: gender || '',
        })
        .select('id')
        .single();

      if (insertErr) throw insertErr;
      uid = newUser.id;
    } else if (name || gender) {
      await supabaseAdmin
        .from('users')
        .update({
          ...(name ? { name } : {}),
          ...(gender ? { gender } : {}),
        })
        .eq('id', uid);
    }

    const supabaseToken = signAppJwt({
      uid,
      actorType: 'user',
      phone: normalizedPhone,
      provider: 'demo-phone',
      gender: gender || existingUser?.gender || '',
    });

    const res = NextResponse.json({ supabaseToken, isNewUser: !existingUser, uid });
    res.cookies.set('snt_session', supabaseToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error) {
    console.error('Demo customer login error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ nội bộ' }, { status: 500 });
  }
}
