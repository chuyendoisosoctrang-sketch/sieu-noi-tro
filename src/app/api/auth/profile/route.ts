import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizePhoneVN, requireAuth } from '@/lib/server-auth';

const profileSchema = z.object({
  name: z.string().min(2, 'Tên phải có ít nhất 2 ký tự').max(100),
  gender: z.enum(['NAM', 'NỮ', '']).optional(),
  defaultAddress: z.string().max(300).optional(),
  defaultLat: z.number().optional(),
  defaultLng: z.number().optional(),
  referralCode: z.string().max(30).optional(),
});

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ['user']);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Thông tin không hợp lệ', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { name, gender, defaultAddress, defaultLat, defaultLng, referralCode } = parsed.data;
    const { supabaseAdmin, payload } = auth;

    const updateFields: Record<string, any> = { name };
    if (gender !== undefined) updateFields.gender = gender;
    if (defaultAddress !== undefined) updateFields.default_address = defaultAddress;
    if (defaultLat !== undefined) updateFields.default_lat = defaultLat;
    if (defaultLng !== undefined) updateFields.default_lng = defaultLng;

    if (referralCode && referralCode.trim()) {
      const normalizedRef = normalizePhoneVN(referralCode.trim());
      const { data: currentUser } = await supabaseAdmin
        .from('users')
        .select('phone, referred_by')
        .eq('id', payload.sub)
        .single();

      if (currentUser && !currentUser.referred_by && normalizedRef !== normalizePhoneVN(currentUser.phone)) {
        const { data: referrer } = await supabaseAdmin
          .from('users')
          .select('id, referrals_count, charity_amount, points')
          .eq('phone', normalizedRef)
          .maybeSingle();

        if (referrer) {
          updateFields.referred_by = normalizedRef;
          await supabaseAdmin
            .from('users')
            .update({
              referrals_count: (referrer.referrals_count || 0) + 1,
              charity_amount: (referrer.charity_amount || 0) + 2000,
              points: (referrer.points || 0) + 30,
            })
            .eq('id', referrer.id);
        }
      }
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .update(updateFields)
      .eq('id', payload.sub)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ user: data });
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật hồ sơ' }, { status: 500 });
  }
}
