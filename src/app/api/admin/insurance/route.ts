import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';
import { applyWalletMutation } from '@/lib/wallet-service';

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { supabaseAdmin } = auth;
    const [{ data: claims }, { data: policies }] = await Promise.all([
      supabaseAdmin
        .from('insurance_claims')
        .select('*, helpers(name, phone), users(name, phone), bookings(booking_code, category_name)')
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('insurance_policies')
        .select('*, helpers(name, phone)')
        .order('created_at', { ascending: false }),
    ]);

    return NextResponse.json({ claims: claims || [], policies: policies || [] });
  } catch (error) {
    console.error('Admin insurance GET error:', error);
    return NextResponse.json({ error: 'Không thể tải danh sách bảo hiểm' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { claimId, status, approvedAmount, adminNote } = await req.json();
    if (!claimId || !['REVIEWING', 'APPROVED', 'REJECTED', 'PAID'].includes(status)) {
      return NextResponse.json({ error: 'Dữ liệu xử lý bảo hiểm không hợp lệ' }, { status: 400 });
    }

    const { supabaseAdmin } = auth;
    const { data: claim } = await supabaseAdmin
      .from('insurance_claims')
      .select('*')
      .eq('id', claimId)
      .maybeSingle();

    if (!claim) {
      return NextResponse.json({ error: 'Không tìm thấy hồ sơ bảo hiểm' }, { status: 404 });
    }

    const payoutAmount = Math.max(0, Math.round(Number(approvedAmount ?? claim.claim_amount ?? 0)));

    const { data: updated, error } = await supabaseAdmin
      .from('insurance_claims')
      .update({
        status,
        approved_amount: payoutAmount,
        admin_note: adminNote || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', claimId)
      .select()
      .single();

    if (error) throw error;

    // Auto-credit partner wallet if claim is marked PAID and reporter is HELPER
    if (status === 'PAID' && claim.status !== 'PAID' && claim.reporter_role === 'HELPER' && claim.helper_id && payoutAmount > 0) {
      await applyWalletMutation({
        supabaseAdmin,
        helperId: claim.helper_id,
        deltaBalance: payoutAmount,
        type: 'BONUS',
        amount: payoutAmount,
        referenceCode: claim.claim_code,
        note: `Chi trả bồi thường bảo hiểm SNT Care (${claim.claim_code})`,
      });
    }

    if (claim.helper_id) {
      await supabaseAdmin.from('notifications').insert({
        helper_id: claim.helper_id,
        target_role: 'HELPER',
        title: `Cập nhật hồ sơ bảo hiểm ${claim.claim_code}`,
        message: `Trạng thái: ${status}${payoutAmount > 0 ? ` – Mức duyệt: ${payoutAmount.toLocaleString('vi-VN')}đ` : ''}. ${adminNote || ''}`,
        type: 'INSURANCE',
      });
    }

    if (claim.user_id) {
      await supabaseAdmin.from('notifications').insert({
        user_id: claim.user_id,
        target_role: 'CLIENT',
        title: `Cập nhật hồ sơ bảo hiểm ${claim.claim_code}`,
        message: `Trạng thái: ${status}${payoutAmount > 0 ? ` – Mức bồi thường: ${payoutAmount.toLocaleString('vi-VN')}đ` : ''}. ${adminNote || ''}`,
        type: 'INSURANCE',
      });
    }

    return NextResponse.json({ claim: updated });
  } catch (error) {
    console.error('Admin insurance PATCH error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật hồ sơ bảo hiểm' }, { status: 500 });
  }
}
