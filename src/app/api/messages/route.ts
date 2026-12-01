import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const bookingId = searchParams.get('bookingId');
    if (!bookingId) {
      return NextResponse.json({ error: 'Thiếu bookingId' }, { status: 400 });
    }

    const { payload, supabaseAdmin } = auth;
    const { data: booking } = await supabaseAdmin
      .from('bookings')
      .select('user_id, helper_id')
      .eq('id', bookingId)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }

    if (
      payload.role !== 'admin' &&
      booking.user_id !== payload.sub &&
      booking.helper_id !== payload.sub
    ) {
      return NextResponse.json({ error: 'Không có quyền xem hội thoại này' }, { status: 403 });
    }

    const { data, error } = await supabaseAdmin
      .from('messages')
      .select('*')
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return NextResponse.json({ messages: data || [] });
  } catch (error) {
    console.error('Messages GET error:', error);
    return NextResponse.json({ error: 'Không thể tải tin nhắn' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { bookingId, text } = await req.json();
    if (!bookingId || !text || !String(text).trim()) {
      return NextResponse.json({ error: 'Nội dung tin nhắn không hợp lệ' }, { status: 400 });
    }

    const { payload, supabaseAdmin } = auth;
    const { data: booking } = await supabaseAdmin
      .from('bookings')
      .select('user_id, helper_id')
      .eq('id', bookingId)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }

    if (
      payload.role !== 'admin' &&
      booking.user_id !== payload.sub &&
      booking.helper_id !== payload.sub
    ) {
      return NextResponse.json({ error: 'Không có quyền nhắn tin vào đơn hàng này' }, { status: 403 });
    }

    const sender =
      payload.role === 'admin'
        ? 'ADMIN'
        : booking.helper_id === payload.sub
          ? 'HELPER'
          : 'CLIENT';

    const { data, error } = await supabaseAdmin
      .from('messages')
      .insert({
        booking_id: bookingId,
        sender,
        sender_id: payload.sub,
        text: String(text).trim(),
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ message: data }, { status: 201 });
  } catch (error) {
    console.error('Messages POST error:', error);
    return NextResponse.json({ error: 'Không thể gửi tin nhắn' }, { status: 500 });
  }
}
