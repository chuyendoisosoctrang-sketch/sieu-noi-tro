import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { data: bookings, error } = await auth.supabaseAdmin
      .from('bookings')
      .select(`
        id, booking_code, category_name, status, created_at,
        users ( name, phone ),
        helpers ( name ),
        messages ( id, sender, text, time, created_at )
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const chatBookings = (bookings || [])
      .filter((b: any) => b.messages && b.messages.length > 0)
      .map((b: any) => ({
        ...b,
        messages: [...b.messages].sort(
          (m1: any, m2: any) =>
            new Date(m1.created_at).getTime() - new Date(m2.created_at).getTime()
        ),
      }));

    return NextResponse.json({ chats: chatBookings });
  } catch (error) {
    console.error('Admin fetch chats error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { booking_id, text } = await req.json();
    if (!booking_id || !text || !String(text).trim()) {
      return NextResponse.json({ error: 'Thiếu nội dung tin nhắn' }, { status: 400 });
    }

    const { data, error } = await auth.supabaseAdmin
      .from('messages')
      .insert({
        booking_id,
        sender: 'ADMIN',
        text: String(text).trim(),
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ message: data });
  } catch (error) {
    console.error('Admin send message error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}
