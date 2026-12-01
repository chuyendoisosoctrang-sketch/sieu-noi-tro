import { NextRequest, NextResponse } from 'next/server';
import { generateZegoToken04, requireAuth } from '@/lib/server-auth';

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { roomID } = await req.json();
    if (!roomID || typeof roomID !== 'string') {
      return NextResponse.json({ error: 'Thiếu mã phòng cuộc gọi (roomID)' }, { status: 400 });
    }

    const { payload, supabaseAdmin } = auth;

    // Verify caller belongs to this booking unless admin
    if (payload.role !== 'admin') {
      const { data: booking } = await supabaseAdmin
        .from('bookings')
        .select('id, user_id, helper_id, status')
        .eq('id', roomID)
        .maybeSingle();

      if (!booking) {
        return NextResponse.json({ error: 'Không tìm thấy đơn hàng cho cuộc gọi này' }, { status: 404 });
      }

      if (booking.user_id !== payload.sub && booking.helper_id !== payload.sub) {
        return NextResponse.json(
          { error: 'Bạn không có quyền tham gia cuộc gọi của đơn hàng này' },
          { status: 403 }
        );
      }
    }

    const appID = parseInt(process.env.NEXT_PUBLIC_ZEGO_APP_ID || '0', 10);
    const serverSecret = process.env.ZEGO_SERVER_SECRET || process.env.NEXT_PUBLIC_ZEGO_SERVER_SECRET;

    if (!appID || !serverSecret) {
      return NextResponse.json({ error: 'Chưa cấu hình máy chủ cuộc gọi ZegoCloud' }, { status: 500 });
    }

    const userID = payload.sub;
    const userName = payload.phone || `SNT_${userID.slice(0, 6)}`;
    const token = generateZegoToken04(appID, userID, serverSecret, 3600);

    return NextResponse.json({ appID, token, userID, userName });
  } catch (error) {
    console.error('Call token generation error:', error);
    return NextResponse.json({ error: 'Không thể khởi tạo phiên gọi' }, { status: 500 });
  }
}
