import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import {
  DEFAULT_SERVICE_PRICING,
  computeBookingFinancials,
  formatVietnameseDateTime,
  normalizeBookingRow,
} from '@/lib/domain';
import { requireAuth } from '@/lib/server-auth';

const createBookingSchema = z.object({
  categoryId: z.string().min(1),
  categoryName: z.string().min(1),
  subServices: z.array(z.string()).min(1, 'Vui lòng chọn ít nhất 1 công việc'),
  packageId: z.string().min(1),
  packageName: z.string().min(1),
  scheduledTime: z.string().min(1, 'Vui lòng chọn thời gian'),
  address: z.string().min(3, 'Vui lòng nhập địa chỉ cụ thể'),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  helperId: z.string().uuid().optional().nullable(),
  promoCode: z.string().optional().nullable(),
  paymentMethod: z.enum(['VIETQR', 'CASH', 'WALLET']).default('VIETQR'),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { payload, supabaseAdmin } = auth;
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope'); // 'feed' for helpers viewing NEW jobs

    let query = supabaseAdmin
      .from('bookings')
      .select('*, helper:helpers(*), user:users(id, name, phone)')
      .order('created_at', { ascending: false });

    if (payload.role === 'admin') {
      query = query.limit(100);
    } else if (payload.actorType === 'helper') {
      if (scope === 'feed') {
        query = query.eq('status', 'NEW');
      } else {
        query = query.or(`helper_id.eq.${payload.sub},status.eq.NEW`);
      }
    } else {
      query = query.eq('user_id', payload.sub);
    }

    const { data, error } = await query;
    if (error) throw error;

    const bookings = (data || []).map(normalizeBookingRow).filter(Boolean);
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Bookings GET error:', error);
    return NextResponse.json({ error: 'Không thể tải danh sách đơn hàng' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ['user', 'admin']);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dữ liệu đặt đơn không hợp lệ' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { payload, supabaseAdmin } = auth;

    const schedDate = new Date(input.scheduledTime);
    if (Number.isNaN(schedDate.getTime()) || schedDate.getTime() < Date.now() - 10 * 60 * 1000) {
      return NextResponse.json(
        { error: 'Thời gian đặt lịch không được ở quá khứ' },
        { status: 400 }
      );
    }

    // Look up authoritative base price & commission from service_pricing
    const pricingKey = `${input.categoryId}_${input.packageId}`;
    const { data: pricingRow } = await supabaseAdmin
      .from('service_pricing')
      .select('*')
      .eq('id', pricingKey)
      .maybeSingle();

    const fallbackPricing =
      DEFAULT_SERVICE_PRICING.find((p) => p.id === pricingKey) || DEFAULT_SERVICE_PRICING[0];

    const basePrice = pricingRow?.base_price ?? fallbackPricing.base_price;
    const commissionRate = pricingRow?.commission_rate ?? fallbackPricing.commission_rate;
    const durationHours = pricingRow?.duration_hours ?? fallbackPricing.duration_hours;

    // Validate promotion code if supplied
    let discountAmount = 0;
    let appliedPromoCode: string | null = null;
    if (input.promoCode && input.promoCode.trim()) {
      const code = input.promoCode.trim().toUpperCase();
      const { data: promo } = await supabaseAdmin
        .from('promotions')
        .select('*')
        .eq('discount_code', code)
        .eq('is_active', true)
        .maybeSingle();

      if (promo && basePrice >= (promo.min_order_amount || 0)) {
        discountAmount = Math.min(basePrice - 20000, promo.discount_amount || 50000);
        appliedPromoCode = code;
      } else if (code === 'SNT50K') {
        discountAmount = 50000;
        appliedPromoCode = code;
      } else {
        return NextResponse.json({ error: 'Mã khuyến mãi không hợp lệ hoặc chưa đủ điều kiện' }, { status: 400 });
      }
    }

    const finalPrice = Math.max(20000, basePrice - discountAmount);
    const financials = computeBookingFinancials(finalPrice, commissionRate);

    // If helperId specified, verify helper is eligible and not banned
    let initialStatus: 'NEW' | 'SCHEDULED' = 'NEW';
    if (input.helperId) {
      const { data: chosenHelper } = await supabaseAdmin
        .from('helpers')
        .select('id, is_banned, is_online, auto_accept, name')
        .eq('id', input.helperId)
        .maybeSingle();

      if (!chosenHelper || chosenHelper.is_banned) {
        return NextResponse.json({ error: 'Đối tác được chọn hiện không khả dụng' }, { status: 400 });
      }
      initialStatus = chosenHelper.auto_accept !== false ? 'SCHEDULED' : 'NEW';
    }

    const bookingId = crypto.randomUUID();
    const bookingCode = `SNT${bookingId.replace(/-/g, '').slice(0, 6).toUpperCase()}`;

    const { data: created, error: insertErr } = await supabaseAdmin
      .from('bookings')
      .insert({
        id: bookingId,
        booking_code: bookingCode,
        user_id: payload.sub,
        helper_id: input.helperId || null,
        category_id: input.categoryId,
        category_name: input.categoryName,
        sub_services: input.subServices,
        package_id: input.packageId,
        package_name: input.packageName,
        package_price: basePrice,
        address: input.address,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        date: formatVietnameseDateTime(input.scheduledTime),
        scheduled_time: schedDate.toISOString(),
        duration: `${durationHours} giờ`,
        calculated_hours: durationHours,
        discount_amount: discountAmount,
        promo_code: appliedPromoCode,
        final_price: finalPrice,
        commission_rate: commissionRate,
        commission_amount: financials.commissionAmount,
        helper_payout: financials.helperPayout,
        payment_method: input.paymentMethod,
        payment_status: 'UNPAID',
        status: initialStatus,
      })
      .select('*, helper:helpers(*), user:users(id, name, phone)')
      .single();

    if (insertErr) throw insertErr;

    // Notify customer
    await supabaseAdmin.from('notifications').insert({
      user_id: payload.sub,
      target_role: 'CLIENT',
      title: initialStatus === 'SCHEDULED' ? 'Đã chốt lịch hẹn!' : 'Đơn hàng đang tìm đối tác!',
      message:
        initialStatus === 'SCHEDULED'
          ? `Mã đơn ${bookingCode}: Đối tác sẽ đến vào ${formatVietnameseDateTime(input.scheduledTime)}.`
          : `Mã đơn ${bookingCode}: Hệ thống đang phát tín hiệu đến các đối tác gần ${input.address}.`,
      type: 'BOOKING',
    });

    if (input.helperId) {
      await supabaseAdmin.from('notifications').insert({
        helper_id: input.helperId,
        target_role: 'HELPER',
        title: 'Bạn có lịch làm việc mới!',
        message: `Đơn ${bookingCode} - ${input.categoryName} tại ${input.address}`,
        type: 'BOOKING',
      });
    }

    return NextResponse.json({ booking: normalizeBookingRow(created) }, { status: 201 });
  } catch (error) {
    console.error('Bookings POST error:', error);
    return NextResponse.json({ error: 'Không thể tạo đơn dịch vụ' }, { status: 500 });
  }
}
