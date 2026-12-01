import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { supabaseAdmin } = auth;

    const [
      { count: pendingVerifications },
      { count: activeHelpers },
      { count: totalUsers },
      { data: bookings },
      { count: pendingWithdrawals },
      { count: openClaims },
    ] = await Promise.all([
      supabaseAdmin
        .from('helper_verifications')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING'),
      supabaseAdmin
        .from('helpers')
        .select('*', { count: 'exact', head: true })
        .eq('is_banned', false),
      supabaseAdmin.from('users').select('*', { count: 'exact', head: true }),
      supabaseAdmin
        .from('bookings')
        .select('id, booking_code, category_name, status, payment_status, final_price, package_price, commission_amount, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
      supabaseAdmin
        .from('wallet_transactions')
        .select('*', { count: 'exact', head: true })
        .eq('type', 'WITHDRAWAL')
        .eq('status', 'PENDING'),
      supabaseAdmin
        .from('insurance_claims')
        .select('*', { count: 'exact', head: true })
        .in('status', ['PENDING', 'REVIEWING']),
    ]);

    const allBookings = bookings || [];
    let totalGmv = 0;
    let totalPlatformProfit = 0;

    // Last 7 days revenue breakdown
    const dailyMap: Record<string, { date: string; revenue: number; orders: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      dailyMap[key] = {
        date: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        revenue: 0,
        orders: 0,
      };
    }

    for (const b of allBookings) {
      const price = Number(b.final_price || b.package_price || 0);
      if (b.status === 'COMPLETED' || b.status === 'PAID') {
        totalGmv += price;
        totalPlatformProfit += Number(b.commission_amount || Math.round(price * 0.2));
        const dayKey = String(b.created_at || '').slice(0, 10);
        if (dailyMap[dayKey]) {
          dailyMap[dayKey].revenue += price;
          dailyMap[dayKey].orders += 1;
        }
      }
    }

    return NextResponse.json({
      pendingVerifications: pendingVerifications || 0,
      activeHelpers: activeHelpers || 0,
      totalUsers: totalUsers || 0,
      totalBookings: allBookings.length,
      pendingWithdrawals: pendingWithdrawals || 0,
      openClaims: openClaims || 0,
      totalGmv,
      totalPlatformProfit,
      recentBookings: allBookings.slice(0, 8),
      dailyRevenue: Object.values(dailyMap),
    });
  } catch (error) {
    console.error('Admin stats GET error:', error);
    return NextResponse.json({ error: 'Không thể tải thống kê hệ thống' }, { status: 500 });
  }
}
