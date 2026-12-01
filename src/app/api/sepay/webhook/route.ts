import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/server-auth';
import { applyWalletMutation, settleBookingCompletion } from '@/lib/wallet-service';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    const sepayApiKey = process.env.SEPAY_API_KEY;

    if (!sepayApiKey || authHeader !== `Bearer ${sepayApiKey}`) {
      return NextResponse.json({ success: false, message: 'Unauthorized webhook request' }, { status: 401 });
    }

    const body = await request.json();
    const amountIn = Number(body.amountIn || 0);
    const transactionContent = String(body.transactionContent || '');
    const referenceNumber = String(body.referenceNumber || body.id || '');

    if (!amountIn || amountIn <= 0) {
      return NextResponse.json({ success: false, message: 'No money in' }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();

    // Case 1: Partner Wallet Top-up ("SNT TOPUP <8-char-prefix>")
    const topupMatch = transactionContent.match(/SNT\s+TOPUP\s+([A-Za-z0-9]+)/i);
    if (topupMatch && topupMatch[1]) {
      const prefix = topupMatch[1].toLowerCase();
      const { data: helpers } = await supabaseAdmin.from('helpers').select('id, name');
      const matchedHelper = (helpers || []).find((h) =>
        h.id.replace(/-/g, '').toLowerCase().startsWith(prefix)
      );

      if (matchedHelper) {
        if (referenceNumber) {
          const { data: dup } = await supabaseAdmin
            .from('wallet_transactions')
            .select('id')
            .eq('reference_code', referenceNumber)
            .maybeSingle();
          if (dup) {
            return NextResponse.json({ success: true, message: 'Duplicate topup ignored' });
          }
        }

        await applyWalletMutation({
          supabaseAdmin,
          helperId: matchedHelper.id,
          deltaBalance: amountIn,
          type: 'TOPUP',
          amount: amountIn,
          referenceCode: referenceNumber || `TOPUP_${Date.now()}`,
          note: `Nạp tiền qua VietQR SePay (${transactionContent})`,
        });

        await supabaseAdmin.from('notifications').insert([
          {
            helper_id: matchedHelper.id,
            target_role: 'HELPER',
            title: 'Nạp tiền vào ví thành công!',
            message: `Ví Đối tác đã được cộng +${amountIn.toLocaleString('vi-VN')}đ qua SePay.`,
            type: 'FINANCE',
          },
          {
            target_role: 'ADMIN',
            title: 'ADMIN_PAYMENT_ALERT',
            message: `Đối tác ${matchedHelper.name} vừa nạp +${amountIn.toLocaleString('vi-VN')}đ vào ví qua SePay.`,
            type: 'FINANCE',
          },
        ]);

        return NextResponse.json({ success: true, message: 'Wallet topup processed' });
      }
    }

    // Case 2: Customer Booking Payment ("SNT <BookingCode or UUID>")
    const match = transactionContent.match(/SNT\s*([A-Za-z0-9\-]+)/i);
    if (match && match[1]) {
      const codeOrId = match[1].trim();

      const { data: booking } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .or(`booking_code.eq.${codeOrId.toUpperCase()},booking_code.eq.SNT${codeOrId.toUpperCase()},id.eq.${codeOrId}`)
        .maybeSingle();

      if (booking && booking.payment_status !== 'PAID' && booking.status !== 'PAID') {
        const expectedAmount = Number(booking.final_price || booking.package_price || 0);
        if (amountIn < expectedAmount) {
          await supabaseAdmin.from('notifications').insert({
            target_role: 'ADMIN',
            title: 'ADMIN_PAYMENT_ALERT',
            message: `Cảnh báo chuyển thiếu tiền đơn ${booking.booking_code || booking.id}: nhận ${amountIn.toLocaleString('vi-VN')}đ / cần ${expectedAmount.toLocaleString('vi-VN')}đ.`,
            type: 'WARNING',
          });
          return NextResponse.json(
            { success: false, message: 'Amount insufficient for booking' },
            { status: 400 }
          );
        }

        await supabaseAdmin
          .from('bookings')
          .update({
            status: 'PAID',
            payment_status: 'PAID',
            payment_method: 'VIETQR',
            updated_at: new Date().toISOString(),
          })
          .eq('id', booking.id);

        await settleBookingCompletion({
          supabaseAdmin,
          booking,
          paidOnline: true,
        });

        await supabaseAdmin.from('notifications').insert([
          ...(booking.user_id
            ? [
                {
                  user_id: booking.user_id,
                  target_role: 'CLIENT',
                  title: 'Thanh toán thành công!',
                  message: `Hệ thống đã nhận ${amountIn.toLocaleString('vi-VN')}đ cho đơn ${booking.booking_code || booking.category_name}. Cảm ơn bạn!`,
                  type: 'PAYMENT',
                },
              ]
            : []),
          ...(booking.helper_id
            ? [
                {
                  helper_id: booking.helper_id,
                  target_role: 'HELPER',
                  title: 'Khách đã thanh toán VietQR!',
                  message: `Thu nhập ca ${booking.booking_code || ''} đã được cộng vào Ví Đối tác.`,
                  type: 'FINANCE',
                },
              ]
            : []),
          {
            target_role: 'ADMIN',
            title: 'ADMIN_PAYMENT_ALERT',
            message: `Khách hàng vừa thanh toán ${amountIn.toLocaleString('vi-VN')}đ qua SePay. Mã đơn: ${booking.booking_code || booking.id}`,
            type: 'FINANCE',
          },
        ]);

        return NextResponse.json({ success: true, message: 'Payment processed successfully' });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Webhook received but ignored (no matching booking/topup)',
    });
  } catch (error) {
    console.error('SePay Webhook Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
