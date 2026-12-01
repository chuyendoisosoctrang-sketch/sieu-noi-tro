import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminAuth } from '@/lib/firebase-admin';
import { getSupabaseAdmin, hashPassword, normalizePhoneVN } from '@/lib/server-auth';

const forgotSchema = z.object({
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  idNumber: z.string().min(9, 'Số CCCD không hợp lệ'),
  newPassword: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự'),
  firebaseIdToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ' },
        { status: 400 }
      );
    }

    const { idNumber, newPassword, firebaseIdToken } = parsed.data;
    const phone = normalizePhoneVN(parsed.data.phone);

    // Require Firebase OTP verification in production
    const allowNoOtpDev =
      process.env.ALLOW_DEMO_AUTH === 'true' || process.env.NODE_ENV !== 'production';

    if (firebaseIdToken) {
      const decoded = await adminAuth.verifyIdToken(firebaseIdToken);
      const tokenPhone = normalizePhoneVN(decoded.phone_number || '');
      if (tokenPhone !== phone) {
        return NextResponse.json({ error: 'Số điện thoại OTP không khớp' }, { status: 403 });
      }
    } else if (!allowNoOtpDev) {
      return NextResponse.json(
        { error: 'Vui lòng xác thực OTP SMS trước khi đặt lại mật khẩu' },
        { status: 401 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: verification, error: verifyErr } = await supabaseAdmin
      .from('helper_verifications')
      .select('helper_id, id_number')
      .eq('phone', phone)
      .maybeSingle();

    if (verifyErr || !verification) {
      return NextResponse.json({ error: 'Không tìm thấy hồ sơ Đối tác với số điện thoại này' }, { status: 404 });
    }

    if (verification.id_number !== idNumber.trim()) {
      return NextResponse.json({ error: 'Số CCCD không khớp với hồ sơ đã đăng ký' }, { status: 401 });
    }

    if (!verification.helper_id) {
      return NextResponse.json(
        { error: 'Tài khoản của bạn chưa được duyệt, vui lòng liên hệ Admin' },
        { status: 403 }
      );
    }

    const { error: updateErr } = await supabaseAdmin
      .from('helper_credentials')
      .update({
        password_hash: hashPassword(newPassword),
        updated_at: new Date().toISOString(),
      })
      .eq('helper_id', verification.helper_id);

    if (updateErr) {
      console.error(updateErr);
      return NextResponse.json({ error: 'Lỗi cập nhật mật khẩu' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Đặt lại mật khẩu thành công' });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
