import { NextRequest, NextResponse } from 'next/server';
import { SHIFT_SLOTS, haversineDistanceKm, hourToShiftSlot } from '@/lib/domain';
import { getSupabaseAdmin } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categoryName = searchParams.get('categoryName') || '';
    const scheduledTime = searchParams.get('scheduledTime') || '';
    const lat = parseFloat(searchParams.get('lat') || '');
    const lng = parseFloat(searchParams.get('lng') || '');
    const hasCoords = !Number.isNaN(lat) && !Number.isNaN(lng);

    const supabaseAdmin = getSupabaseAdmin();

    const { data: allHelpers, error } = await supabaseAdmin
      .from('helpers')
      .select(
        'id, name, avatar_url, rating, rating_count, jobs_completed, is_online, is_banned, is_priority, skills, current_lat, current_lng, service_radius_km, training_passed, insurance_active, level'
      )
      .eq('is_online', true)
      .eq('is_banned', false);

    if (error) throw error;

    // Filter by skill if categoryName provided
    const skillFiltered = (allHelpers || []).filter((h) => {
      if (!categoryName) return true;
      const skills: string[] = Array.isArray(h.skills) ? h.skills : [];
      if (skills.length === 0) return true; // General helpers
      return skills.some(
        (s) => s === categoryName || s.toLowerCase().includes(categoryName.toLowerCase().slice(0, 6))
      );
    });

    // Determine date & target shift using local timestamp string (YYYY-MM-DDTHH:mm)
    let dateOnly = '';
    let targetShift = '9h-11h';
    if (scheduledTime) {
      const [dPart, tPart] = scheduledTime.split('T');
      dateOnly = dPart || '';
      if (tPart) {
        const hour = parseInt(tPart.split(':')[0] || '9', 10);
        targetShift = hourToShiftSlot(hour);
      }
    }

    const [{ data: schedules }, { data: activeBookings }] = await Promise.all([
      dateOnly
        ? supabaseAdmin.from('helper_schedules').select('helper_id, busy_shifts').eq('work_date', dateOnly)
        : Promise.resolve({ data: [] as any[] }),
      dateOnly
        ? supabaseAdmin
            .from('bookings')
            .select('helper_id, scheduled_time, status')
            .not('helper_id', 'is', null)
            .in('status', ['SCHEDULED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE'])
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const busyMap: Record<string, string[]> = {};
    for (const s of schedules || []) {
      busyMap[s.helper_id] = Array.isArray(s.busy_shifts) ? s.busy_shifts : [];
    }

    const bookedMap: Record<string, Set<string>> = {};
    for (const b of activeBookings || []) {
      if (!b.helper_id || !b.scheduled_time) continue;
      const dObj = new Date(b.scheduled_time);
      const bDate = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(
        dObj.getDate()
      ).padStart(2, '0')}`;
      if (dateOnly && bDate !== dateOnly) continue;
      if (!bookedMap[b.helper_id]) bookedMap[b.helper_id] = new Set();
      bookedMap[b.helper_id].add(hourToShiftSlot(dObj.getHours()));
    }

    const enriched = skillFiltered.map((h) => {
      const distanceKm =
        hasCoords && h.current_lat != null && h.current_lng != null
          ? haversineDistanceKm(lat, lng, h.current_lat, h.current_lng)
          : null;
      const busyShifts = busyMap[h.id] || [];
      const bookedShifts = bookedMap[h.id] || new Set<string>();
      const availableShifts = SHIFT_SLOTS.filter(
        (slot) => !busyShifts.includes(slot) && !bookedShifts.has(slot)
      );
      const isAvailableAtTarget = !dateOnly || availableShifts.includes(targetShift as any);
      const withinRadius =
        distanceKm === null || distanceKm <= Number(h.service_radius_km || 15);

      return {
        ...h,
        distanceKm,
        availableShifts,
        isAvailableAtTarget,
        withinRadius,
      };
    });

    const sortHelpers = (list: typeof enriched) =>
      list.sort((a, b) => {
        if (Boolean(a.is_priority) !== Boolean(b.is_priority)) return a.is_priority ? -1 : 1;
        if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
          return a.distanceKm - b.distanceKm;
        }
        return Number(b.rating || 5) - Number(a.rating || 5);
      });

    const matchedHelpers = sortHelpers(enriched.filter((h) => h.isAvailableAtTarget && h.withinRadius));
    const suggestedHelpers =
      matchedHelpers.length === 0
        ? sortHelpers(enriched.filter((h) => h.availableShifts.length > 0)).slice(0, 5)
        : [];

    return NextResponse.json({
      helpers: matchedHelpers,
      suggestedHelpers,
      targetShift,
    });
  } catch (error) {
    console.error('Nearby helpers GET error:', error);
    return NextResponse.json({ error: 'Không thể tìm đối tác khả dụng' }, { status: 500 });
  }
}
