import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, normalizePhoneVN, requireAdmin } from '@/lib/server-auth';
import { ensureHelperWallet } from '@/lib/wallet-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { id: verificationId } = await context.params;
    const { password } = await req.json();

    if (!password || String(password).length < 6) {
      return NextResponse.json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' }, { status: 400 });
    }

    const { supabaseAdmin } = auth;
    const { data: verification, error: fetchErr } = await supabaseAdmin
      .from('helper_verifications')
      .select('*')
      .eq('id', verificationId)
      .maybeSingle();

    if (fetchErr || !verification) {
      return NextResponse.json({ error: 'Không tìm thấy hồ sơ' }, { status: 404 });
    }

    if (verification.status === 'APPROVED') {
      return NextResponse.json({ error: 'Hồ sơ này đã được duyệt' }, { status: 400 });
    }

    const normalizedPhone = normalizePhoneVN(verification.phone);
    let helperId = verification.helper_id;

    if (!helperId) {
      const policyNo = `SNTCARE-${Date.now().toString().slice(-6)}`;
      const { data: newHelper, error: insertHelperErr } = await supabaseAdmin
        .from('helpers')
        .insert({
          name: verification.name || normalizedPhone,
          phone: normalizedPhone,
          avatar_url: '👩',
          is_online: true,
          auto_accept: true,
          rating: 5.0,
          rating_count: 0,
          jobs_completed: 0,
          skills: verification.skills || [],
          identity_card_front: verification.id_front_url,
          identity_card_back: verification.id_back_url,
          insurance_active: true,
          insurance_policy_no: policyNo,
          current_lat: 10.0452,
          current_lng: 105.7469,
        })
        .select('id')
        .single();

      if (insertHelperErr) throw insertHelperErr;
      helperId = newHelper.id;
    }

    const hashed = hashPassword(String(password));
    const { error: credErr } = await supabaseAdmin
      .from('helper_credentials')
      .upsert(
        {
          helper_id: helperId,
          phone: normalizedPhone,
          password_hash: hashed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'helper_id' }
      );

    if (credErr) throw credErr;

    await ensureHelperWallet(supabaseAdmin, helperId);

    const policyNo = `SNTCARE-${String(helperId).replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    await supabaseAdmin.from('insurance_policies').upsert(
      {
        helper_id: helperId,
        policy_number: policyNo,
        provider_name: 'Bảo hiểm Đối tác SNT Care',
        coverage_accident_vnd: 50000000,
        coverage_property_vnd: 20000000,
        status: 'ACTIVE',
      },
      { onConflict: 'helper_id' }
    );

    await supabaseAdmin
      .from('helper_verifications')
      .update({
        status: 'APPROVED',
        helper_id: helperId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', verificationId);

    return NextResponse.json({ success: true, helperId, password });
  } catch (error: any) {
    console.error('Admin approve verification error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
