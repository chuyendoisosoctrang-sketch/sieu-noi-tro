import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// SePay Webhook Endpoint
export async function POST(request: Request) {
  try {
    // Basic auth/token check if configured in SePay
    // const authHeader = request.headers.get('Authorization');
    
    const body = await request.json();
    
    // SePay Payload Structure
    // {
    //   id: 12345,
    //   gateway: "MBBank",
    //   transactionDate: "2026-07-11 15:30:00",
    //   accountNumber: "066969996666",
    //   subAccount: null,
    //   amountIn: 240000,
    //   amountOut: 0,
    //   accumulated: 1000000,
    //   code: null,
    //   transactionContent: "Thanh toan SNT 987654",
    //   referenceNumber: "MB123456789",
    //   body: "..."
    // }

    const { amountIn, transactionContent } = body;

    if (!amountIn || amountIn <= 0) {
      return NextResponse.json({ success: false, message: 'No money in' }, { status: 400 });
    }

    // Logic: Extract Booking ID from transactionContent (e.g., SNT <BookingID>)
    // For demo purposes, we look for a regex match or assume the user inputs it correctly.
    const match = transactionContent.match(/SNT\s*([A-Za-z0-9\-]+)/i);
    
    if (match && match[1]) {
      const bookingId = match[1];

      // 1. Fetch booking
      const { data: booking, error: fetchError } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (booking && booking.status !== 'PAID') {
        // 2. Update booking status to PAID
        await supabase
          .from('bookings')
          .update({ status: 'PAID' })
          .eq('id', bookingId);
        
        // 3. Update User Stats (Points & Charity)
        const earnedPoints = Math.floor(amountIn / 10000);
        const charityAmount = amountIn * 0.02;

        // Fetch user
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('id', booking.user_id)
          .single();

        if (user) {
          await supabase
            .from('users')
            .update({
              points: user.points + earnedPoints,
              charity_amount: user.charity_amount + charityAmount,
              jobs_created: user.jobs_created + 1
            })
            .eq('id', user.id);
        }

        // 4. Send Notification
        await supabase
          .from('notifications')
          .insert({
            user_id: booking.user_id,
            title: 'Thanh toán thành công!',
            message: `Hệ thống đã nhận được ${amountIn.toLocaleString('vi-VN')} VNĐ cho đơn dịch vụ ${booking.category_name}. Cám ơn bạn!`
          });

        return NextResponse.json({ success: true, message: 'Payment processed successfully' });
      }
    }

    return NextResponse.json({ success: true, message: 'Webhook received but ignored (no matching booking)' });

  } catch (error) {
    console.error('SePay Webhook Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
