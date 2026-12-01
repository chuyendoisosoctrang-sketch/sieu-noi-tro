import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server-auth';

const claimSchema = z.object({
  bookingId: z.string().uuid().optional().nullable(),
  incidentType: z.enum(['ACCIDENT', 'PROPERTY_DAMAGE', 'DISPUTE', 'OTHER']),
  description: z.string().min(10, 'Vui lòng mô tả sự cố chi tiết (ít nhất 10 ký tự)'),
  claimAmount: z.number().int().min(0).max(50000000),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { payload, supabaseAdmin } = auth;

    if (payload.role === 'admin') {
      const [{ data: claims }, { data: policies }] = await Promise.all([
        supabaseAdmin
          .from('insurance_claims')
          .select('*, helpers(name, phone), users(name, phone), bookings(booking_code, category_name)')
          .order('created_at', { ascending: false }),
        supabaseAdmin.from('insurance_policies').select('*, helpers(name, phone)').order('created_at', { ascending: false }),
      ]);
      return NextResponse.json({ claims: claims || [], policies: policies || [] });
    }

    if (payload.actorType === 'helper') {
      let { data: policy } = await supabaseAdmin
        .from('insurance_policies')
        .select('*')
        .eq('helper_id', payload.sub)
        .maybeSingle();

      // Auto-provision SNT Care policy for approved partners if missing
      if (!policy) {
        const policyNo = `SNTCARE-${payload.sub.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
        const { data: created } = await supabaseAdmin
          .from('insurance_policies')
          .insert({
            helper_id: payload.sub,
            policy_number: policyNo,
            provider_name: 'Bảo hiểm Đối tác SNT Care',
            coverage_accident_vnd: 50000000,
            coverage_property_vnd: 20000000,
            status: 'ACTIVE',
          })
          .select()
          .single();
        policy = created;
      }

      const { data: claims } = await supabaseAdmin
        .from('insurance_claims')
        .select('*, bookings(booking_code, category_name)')
        .eq('helper_id', payload.sub)
        .order('created_at', { ascending: false });

      return NextResponse.json({ policy, claims: claims || [] });
    }

    const { data: claims } = await supabaseAdmin
      .from('insurance_claims')
      .select('*, bookings(booking_code, category_name)')
      .eq('user_id', payload.sub)
      .order('created_at', { ascending: false });

    return NextResponse.json({ claims: claims || [] });
  } catch (error) {
    console.error('Insurance GET error:', error);
    return NextResponse.json({ error: 'Không thể tải thông tin bảo hiểm' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dữ liệu khai báo không hợp lệ' },
        { status: 400 }
      );
    }

    const { payload, supabaseAdmin } = auth;
    const input = parsed.data;
    const claimCode = `CLM${Date.now().toString().slice(-6)}`;

    let bookingUserId: string | null = payload.actorType === 'user' ? payload.sub : null;
    let bookingHelperId: string | null = payload.actorType === 'helper' ? payload.sub : null;

    if (input.bookingId) {
      const { data: b } = await supabaseAdmin
        .from('bookings')
        .select('user_id, helper_id')
        .eq('id', input.bookingId)
        .maybeSingle();
      if (b) {
        bookingUserId = b.user_id || bookingUserId;
        bookingHelperId = b.helper_id || bookingHelperId;
      }
    }

    const { data: claim, error } = await supabaseAdmin
      .from('insurance_claims')
      .insert({
        claim_code: claimCode,
        booking_id: input.bookingId || null,
        helper_id: bookingHelperId,
        user_id: bookingUserId,
        reporter_role: payload.actorType === 'helper' ? 'HELPER' : 'CLIENT',
        incident_type: input.incidentType,
        description: input.description,
        claim_amount: input.claimAmount,
        status: 'PENDING',
      })
      .select()
      .single();

    if (error) throw error;

    await supabaseAdmin.from('notifications').insert({
      target_role: 'ADMIN',
      title: 'ADMIN_INSURANCE_ALERT',
      message: `Hồ sơ yêu cầu bảo hiểm mới ${claimCode} (${input.incidentType}) - Mức đề xuất ${input.claimAmount.toLocaleString('vi-VN')}đ.`,
      type: 'INSURANCE',
    });

    return NextResponse.json({ claim }, { status: 201 });
  } catch (error) {
    console.error('Insurance POST error:', error);
    return NextResponse.json({ error: 'Không thể gửi yêu cầu bảo hiểm' }, { status: 500 });
  }
}
