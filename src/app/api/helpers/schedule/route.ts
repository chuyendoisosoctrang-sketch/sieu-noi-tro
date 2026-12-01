import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin, requireAuth } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const helperId = searchParams.get('helperId');
    const date = searchParams.get('date'); // YYYY-MM-DD
    const supabaseAdmin = getSupabaseAdmin();

    if (helperId && date) {
      const { data } = await supabaseAdmin
        .from('helper_schedules')
        .select('busy_shifts')
        .eq('helper_id', helperId)
        .eq('work_date', date)
        .maybeSingle();

      return NextResponse.json({ shifts: data?.busy_shifts || [] });
    }

    if (helperId) {
      const { data } = await supabaseAdmin
        .from('helper_schedules')
        .select('work_date, busy_shifts')
        .eq('helper_id', helperId);

      const schedule: Record<string, string[]> = {};
      for (const row of data || []) {
        schedule[String(row.work_date).slice(0, 10)] = Array.isArray(row.busy_shifts)
          ? row.busy_shifts
          : [];
      }
      return NextResponse.json({ schedule });
    }

    if (date) {
      const { data } = await supabaseAdmin
        .from('helper_schedules')
        .select('helper_id, busy_shifts')
        .eq('work_date', date);

      const availableHelpers: Record<string, string[]> = {};
      for (const row of data || []) {
        if (Array.isArray(row.busy_shifts) && row.busy_shifts.length > 0) {
          availableHelpers[row.helper_id] = row.busy_shifts;
        }
      }
      return NextResponse.json({ availableHelpers });
    }

    return NextResponse.json({ schedule: {} });
  } catch (error: any) {
    console.error('Schedule GET error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi tải lịch làm việc' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ['helper', 'admin']);
  if (!auth.ok) return auth.response;

  try {
    const { helperId, date, shifts } = await req.json();
    const targetHelperId = auth.payload.role === 'admin' && helperId ? helperId : auth.payload.sub;

    if (!targetHelperId || !date || !Array.isArray(shifts)) {
      return NextResponse.json({ error: 'Thiếu dữ liệu lịch làm việc' }, { status: 400 });
    }

    const { error } = await auth.supabaseAdmin.from('helper_schedules').upsert(
      {
        helper_id: targetHelperId,
        work_date: date,
        busy_shifts: shifts,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'helper_id,work_date' }
    );

    if (error) throw error;
    return NextResponse.json({ success: true, date, shifts });
  } catch (error: any) {
    console.error('Schedule POST error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi lưu lịch làm việc' }, { status: 500 });
  }
}
