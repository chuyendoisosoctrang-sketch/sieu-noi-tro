import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { payload, supabaseAdmin } = auth;
    const col = payload.actorType === 'helper' ? 'helper_id' : 'user_id';

    const { data, error } = await supabaseAdmin
      .from('notifications')
      .select('*')
      .eq(col, payload.sub)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) throw error;
    return NextResponse.json({ notifications: data || [] });
  } catch (error) {
    console.error('Notifications GET error:', error);
    return NextResponse.json({ error: 'Không thể tải thông báo' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await req.json();
    const { payload, supabaseAdmin } = auth;
    const col = payload.actorType === 'helper' ? 'helper_id' : 'user_id';

    if (id === 'ALL') {
      await supabaseAdmin.from('notifications').update({ is_read: true }).eq(col, payload.sub);
    } else if (id) {
      await supabaseAdmin
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq(col, payload.sub);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notifications PATCH error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật thông báo' }, { status: 500 });
  }
}
