import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import {
  deterministicUuidFromString,
  getSupabaseAdmin,
  normalizePhoneVN,
  signAppJwt,
} from '@/lib/server-auth';

export async function POST(req: NextRequest) {
  try {
    const { firebaseToken, role = 'user' } = await req.json();

    if (!firebaseToken) {
      return NextResponse.json({ error: 'Missing firebaseToken' }, { status: 400 });
    }

    const decodedToken = await adminAuth.verifyIdToken(firebaseToken);
    const uid = deterministicUuidFromString(decodedToken.uid);
    const phone = normalizePhoneVN(decodedToken.phone_number || '');
    const supabaseAdmin = getSupabaseAdmin();

    if (role === 'helper') {
      const { data: existingHelper } = await supabaseAdmin
        .from('helpers')
        .select('id, is_banned')
        .eq('id', uid)
        .maybeSingle();

      if (!existingHelper) {
        return NextResponse.json({ error: 'Đối tác chưa được duyệt' }, { status: 403 });
      }
      if (existingHelper.is_banned) {
        return NextResponse.json({ error: 'Tài khoản đối tác đã bị khóa' }, { status: 403 });
      }
    } else {
      const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('id, is_banned')
        .eq('id', uid)
        .maybeSingle();

      if (existingUser?.is_banned) {
        return NextResponse.json({ error: 'Tài khoản đã bị khóa' }, { status: 403 });
      }
      if (!existingUser) {
        await supabaseAdmin.from('users').insert({
          id: uid,
          firebase_uid: decodedToken.uid,
          name: decodedToken.phone_number || 'Khách hàng',
          phone,
        });
      }
    }

    const supabaseToken = signAppJwt({
      uid,
      actorType: role === 'helper' ? 'helper' : 'user',
      phone,
      provider: 'firebase',
      expiresInSeconds: 60 * 60 * 24,
    });

    const res = NextResponse.json({ supabaseToken });
    res.cookies.set('snt_session', supabaseToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch (error: any) {
    console.error('Token exchange error:', error);
    return NextResponse.json({ error: error.message || 'Unauthorized' }, { status: 401 });
  }
}
