import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';
import { applyWalletMutation } from '@/lib/wallet-service';

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { supabaseAdmin } = auth;

    const [{ data: bookings, error }, { data: withdrawals }, { data: sepayAlerts }] =
      await Promise.all([
        supabaseAdmin
          .from('bookings')
          .select('final_price, package_price, commission_amount, helper_payout, status, payment_status, created_at, category_name')
          .in('status', ['COMPLETED', 'PAID']),
        supabaseAdmin
          .from('wallet_transactions')
          .select('*, helpers(name, phone)')
          .eq('type', 'WITHDRAWAL')
          .order('created_at', { ascending: false })
          .limit(50),
        supabaseAdmin
          .from('notifications')
          .select('*')
          .eq('title', 'ADMIN_PAYMENT_ALERT')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

    if (error) throw error;

    const todayStr = new Date().toISOString().slice(0, 10);
    let totalRevenue = 0;
    let todayRevenue = 0;
    let helperEarnings = 0;
    let platformProfit = 0;
    let pendingReconciliation = 0;
    const serviceStats: Record<string, number> = {};

    (bookings || []).forEach((b: any) => {
      const price = Number(b.final_price || b.package_price || 0);
      const commission = Number(b.commission_amount || Math.round(price * 0.2));
      const payout = Number(b.helper_payout || price - commission);

      totalRevenue += price;
      helperEarnings += payout;
      platformProfit += commission;

      if (String(b.created_at || '').startsWith(todayStr)) {
        todayRevenue += price;
      }
      if (b.payment_status !== 'PAID') {
        pendingReconciliation += price;
      }

      const cat = b.category_name || 'Khác';
      serviceStats[cat] = (serviceStats[cat] || 0) + 1;
    });

    return NextResponse.json({
      totalRevenue,
      todayRevenue,
      helperEarnings,
      platformProfit,
      pendingReconciliation,
      totalCompletedBookings: bookings?.length || 0,
      serviceStats,
      withdrawals: withdrawals || [],
      sepayAlerts: sepayAlerts || [],
    });
  } catch (error) {
    console.error('Admin fetch finance error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { transactionId, decision, note } = await req.json();
    if (!transactionId || !['APPROVE', 'REJECT'].includes(decision)) {
      return NextResponse.json({ error: 'Yêu cầu duyệt chi không hợp lệ' }, { status: 400 });
    }

    const { supabaseAdmin } = auth;
    const { data: tx } = await supabaseAdmin
      .from('wallet_transactions')
      .select('*')
      .eq('id', transactionId)
      .eq('type', 'WITHDRAWAL')
      .maybeSingle();

    if (!tx || tx.status !== 'PENDING') {
      return NextResponse.json({ error: 'Lệnh rút tiền không tồn tại hoặc đã được xử lý' }, { status: 400 });
    }

    if (decision === 'APPROVE') {
      await supabaseAdmin
        .from('wallet_transactions')
        .update({
          status: 'COMPLETED',
          note: note ? `${tx.note} | Admin: ${note}` : `${tx.note} | Đã giải ngân`,
        })
        .eq('id', transactionId);

      await supabaseAdmin.from('notifications').insert({
        helper_id: tx.helper_id,
        target_role: 'HELPER',
        title: 'Giải ngân rút tiền thành công!',
        message: `Lệnh rút ${Math.abs(tx.amount).toLocaleString('vi-VN')}đ (${tx.reference_code}) đã được chuyển về tài khoản ngân hàng của bạn.`,
        type: 'FINANCE',
      });
    } else {
      // Mark rejected and refund balance back to helper wallet
      await supabaseAdmin
        .from('wallet_transactions')
        .update({
          status: 'REJECTED',
          note: note ? `${tx.note} | Từ chối: ${note}` : `${tx.note} | Bị từ chối`,
        })
        .eq('id', transactionId);

      const refundAmount = Math.abs(Number(tx.amount));
      await applyWalletMutation({
        supabaseAdmin,
        helperId: tx.helper_id,
        deltaBalance: refundAmount,
        type: 'BONUS',
        amount: refundAmount,
        referenceCode: `RF_${tx.reference_code || ''}`,
        note: `Hoàn lại tiền do lệnh rút ${tx.reference_code} bị từ chối`,
      });

      await supabaseAdmin.from('notifications').insert({
        helper_id: tx.helper_id,
        target_role: 'HELPER',
        title: 'Lệnh rút tiền bị từ chối',
        message: `Số tiền ${refundAmount.toLocaleString('vi-VN')}đ đã được hoàn lại vào ví. Lý do: ${note || 'Thông tin ngân hàng chưa khớp'}.`,
        type: 'FINANCE',
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin withdrawal PATCH error:', error);
    return NextResponse.json({ error: 'Không thể xử lý lệnh rút tiền' }, { status: 500 });
  }
}
