import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminAuth } from '@/lib/firebase-admin';
import {
  deterministicUuidFromString,
  getSupabaseAdmin,
  normalizePhoneVN,
  signAppJwt,
} from '@/lib/server-auth';

const loginSchema = z.object({
  idToken: z.string().min(1, 'Thiếu Firebase ID Token'),
  role: z.enum(['user', 'helper']).default('user'),
  name: z.string().optional().default(''),
  gender: z.string().optional().default(''),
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

    const { idToken, role, name, gender } = parseResult.data;

    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (error) {
      console.error('Firebase token verification failed:', error);
      return NextResponse.json({ error: 'Phiên xác thực OTP không hợp lệ hoặc đã hết hạn' }, { status: 401 });
    }

    const rawPhone = decodedToken.phone_number;
    if (!rawPhone) {
      return NextResponse.json({ error: 'Không tìm thấy số điện thoại trong token' }, { status: 400 });
    }

    const phone = normalizePhoneVN(rawPhone);
    const uid = deterministicUuidFromString(decodedToken.uid);
    const supabaseAdmin = getSupabaseAdmin();

    let isNewUser = false;

    if (role === 'helper') {
      const { data: existingHelper } = await supabaseAdmin
        .from('helpers')
        .select('id, name, is_banned')
        .eq('id', uid)
        .maybeSingle();

      if (existingHelper?.is_banned) {
        return NextResponse.json({ error: 'Tài khoản đối tác đã bị khóa' }, { status: 403 });
      }

      if (!existingHelper) {
        return NextResponse.json(
          { error: 'Số điện thoại này chưa được duyệt làm Đối tác. Vui lòng đăng ký hồ sơ trước.' },
          { status: 403 }
        );
      }
    } else {
      const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('id, name, is_banned')
        .or(`id.eq.${uid},phone.eq.${phone},phone.eq.${rawPhone}`)
        .maybeSingle();

      if (existingUser?.is_banned) {
        return NextResponse.json({ error: 'Tài khoản khách hàng đã bị tạm khóa' }, { status: 403 });
      }

      const finalUid = existingUser?.id || uid;

      if (!existingUser) {
        isNewUser = true;
        const { error: insertErr } = await supabaseAdmin.from('users').insert({
          id: finalUid,
          firebase_uid: decodedToken.uid,
          name: name || 'Khách hàng mới',
          phone,
          gender,
        });
        if (insertErr) throw insertErr;
      } else if (name && existingUser.name !== name) {
        await supabaseAdmin
          .from('users')
          .update({ name, ...(gender ? { gender } : {}) })
          .eq('id', finalUid);
      }

      const supabaseToken = signAppJwt({
        uid: finalUid,
        actorType: 'user',
        phone,
        provider: 'firebase',
        gender,
      });

      const res = NextResponse.json({ supabaseToken, isNewUser, uid: finalUid });
      res.cookies.set('snt_session', supabaseToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    const supabaseToken = signAppJwt({
      uid,
      actorType: 'helper',
      phone,
      provider: 'firebase',
    });

    const res = NextResponse.json({ supabaseToken, isNewUser, uid });
    res.cookies.set('snt_session', supabaseToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error) {
    console.error('Firebase login error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ nội bộ' }, { status: 500 });
  }
}
