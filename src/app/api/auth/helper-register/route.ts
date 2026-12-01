import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin, normalizePhoneVN } from '@/lib/server-auth';

const registerSchema = z.object({
  name: z.string().min(2, 'Tên phải có ít nhất 2 ký tự'),
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  idNumber: z.string().min(9, 'Số CCCD/CMND phải có ít nhất 9 ký tự').max(20),
  skills: z.array(z.string()).min(1, 'Vui lòng chọn ít nhất 1 chuyên môn'),
  idFrontBase64: z.string().min(1, 'Thiếu ảnh mặt trước'),
  idBackBase64: z.string().min(1, 'Thiếu ảnh mặt sau'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = registerSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.issues[0]?.message || 'Dữ liệu không hợp lệ', details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const { name, phone, idNumber, skills, idFrontBase64, idBackBase64 } = parseResult.data;
    const normalizedPhone = normalizePhoneVN(phone);
    const supabaseAdmin = getSupabaseAdmin();

    try {
      await supabaseAdmin.storage.createBucket('verifications', { public: false });
    } catch {
      // Bucket already exists
    }

    const timestamp = Date.now();
    const sanitizedPhone = normalizedPhone.replace(/[^0-9]/g, '');

    const frontBase64Payload = idFrontBase64.includes(',') ? idFrontBase64.split(',')[1] : idFrontBase64;
    const backBase64Payload = idBackBase64.includes(',') ? idBackBase64.split(',')[1] : idBackBase64;

    const frontBuffer = Buffer.from(frontBase64Payload, 'base64');
    const { data: frontData, error: frontError } = await supabaseAdmin.storage
      .from('verifications')
      .upload(`id_${sanitizedPhone}_${timestamp}_front.png`, frontBuffer, {
        contentType: 'image/png',
        upsert: true,
      });

    if (frontError) throw new Error('Lỗi upload ảnh mặt trước: ' + frontError.message);

    const backBuffer = Buffer.from(backBase64Payload, 'base64');
    const { data: backData, error: backError } = await supabaseAdmin.storage
      .from('verifications')
      .upload(`id_${sanitizedPhone}_${timestamp}_back.png`, backBuffer, {
        contentType: 'image/png',
        upsert: true,
      });

    if (backError) throw new Error('Lỗi upload ảnh mặt sau: ' + backError.message);

    const idFrontUrl = frontData?.path || `id_${sanitizedPhone}_${timestamp}_front.png`;
    const idBackUrl = backData?.path || `id_${sanitizedPhone}_${timestamp}_back.png`;

    const { data: existingVerification } = await supabaseAdmin
      .from('helper_verifications')
      .select('id')
      .eq('phone', normalizedPhone)
      .maybeSingle();

    if (existingVerification) {
      await supabaseAdmin
        .from('helper_verifications')
        .update({
          name,
          id_number: idNumber.trim(),
          skills,
          id_front_url: idFrontUrl,
          id_back_url: idBackUrl,
          status: 'PENDING',
          reject_reason: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingVerification.id);
    } else {
      await supabaseAdmin.from('helper_verifications').insert({
        name,
        phone: normalizedPhone,
        id_number: idNumber.trim(),
        skills,
        id_front_url: idFrontUrl,
        id_back_url: idBackUrl,
        status: 'PENDING',
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Register/Update error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ nội bộ' }, { status: 500 });
  }
}
