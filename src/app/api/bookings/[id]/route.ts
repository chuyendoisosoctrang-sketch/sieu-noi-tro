import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { computeBookingFinancials, normalizeBookingRow } from '@/lib/domain';
import { requireAuth } from '@/lib/server-auth';
import { ensureHelperWallet, settleBookingCompletion } from '@/lib/wallet-service';

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('ACCEPT'),
  }),
  z.object({
    action: z.literal('START'),
    checkinLat: z.number().optional(),
    checkinLng: z.number().optional(),
    beforePhotos: z.array(z.string()).optional(),
  }),
  z.object({
    action: z.literal('FINISH'),
    afterPhotos: z.array(z.string()).optional(),
  }),
  z.object({
    action: z.literal('CONFIRM_ACCEPTANCE'),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(500).optional(),
    payByCash: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('CANCEL'),
    reason: z.string().max(300).optional(),
  }),
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Yêu cầu không hợp lệ' },
        { status: 400 }
      );
    }

    const { payload, supabaseAdmin } = auth;
    const input = parsed.data;

    const { data: booking, error: fetchErr } = await supabaseAdmin
      .from('bookings')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !booking) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng' }, { status: 404 });
    }

    if (input.action === 'ACCEPT') {
      if (payload.actorType !== 'helper' && payload.role !== 'admin') {
        return NextResponse.json({ error: 'Chỉ Đối tác mới có thể nhận đơn' }, { status: 403 });
      }

      const { data: helper } = await supabaseAdmin
        .from('helpers')
        .select('id, name, is_banned')
        .eq('id', payload.sub)
        .single();

      if (!helper || helper.is_banned) {
        return NextResponse.json({ error: 'Tài khoản Đối tác không hợp lệ hoặc đang bị khóa' }, { status: 403 });
      }

      // Check minimum balance requirement for CASH bookings (like bTaskee Partner)
      if (booking.payment_method === 'CASH') {
        const wallet = await ensureHelperWallet(supabaseAdmin, payload.sub);
        if (Number(wallet.balance || 0) < Number(wallet.min_required_balance || 100000)) {
          return NextResponse.json(
            {
              error: `Ví đối tác cần tối thiểu ${(wallet.min_required_balance || 100000).toLocaleString('vi-VN')}đ để nhận đơn thu tiền mặt. Vui lòng nạp thêm vào ví.`,
            },
            { status: 400 }
          );
        }
      }

      // Atomic conditional update to prevent two helpers claiming the same NEW booking
      const { data: claimed, error: claimErr } = await supabaseAdmin
        .from('bookings')
        .update({
          helper_id: payload.sub,
          status: 'SCHEDULED',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('status', 'NEW')
        .select('*, helper:helpers(*), user:users(id, name, phone)')
        .maybeSingle();

      if (claimErr) throw claimErr;
      if (!claimed) {
        return NextResponse.json(
          { error: 'Rất tiếc, đơn hàng này vừa có đối tác khác nhận trước đó!' },
          { status: 409 }
        );
      }

      if (booking.user_id) {
        await supabaseAdmin.from('notifications').insert({
          user_id: booking.user_id,
          target_role: 'CLIENT',
          title: 'Đã tìm thấy Đối tác!',
          message: `Đối tác ${helper.name} đã nhận đơn ${booking.booking_code || ''} và sẽ đến đúng hẹn.`,
          type: 'BOOKING',
        });
      }

      return NextResponse.json({ booking: normalizeBookingRow(claimed) });
    }

    if (input.action === 'START') {
      if (booking.helper_id !== payload.sub && payload.role !== 'admin') {
        return NextResponse.json({ error: 'Bạn không phụ trách đơn này' }, { status: 403 });
      }
      if (booking.status !== 'SCHEDULED') {
        return NextResponse.json({ error: 'Đơn hàng không ở trạng thái chờ thực hiện' }, { status: 400 });
      }

      const { data: updated, error: startErr } = await supabaseAdmin
        .from('bookings')
        .update({
          status: 'IN_PROGRESS',
          start_time: Date.now(),
          checkin_lat: input.checkinLat ?? null,
          checkin_lng: input.checkinLng ?? null,
          before_photos: input.beforePhotos || [],
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*, helper:helpers(*), user:users(id, name, phone)')
        .single();

      if (startErr) throw startErr;

      if (booking.user_id) {
        await supabaseAdmin.from('notifications').insert({
          user_id: booking.user_id,
          target_role: 'CLIENT',
          title: 'Đối tác đã bắt đầu công việc',
          message: `Đơn ${booking.booking_code || ''} đang được thực hiện. Bạn có thể theo dõi tiến độ trực tiếp.`,
          type: 'BOOKING',
        });
      }

      return NextResponse.json({ booking: normalizeBookingRow(updated) });
    }

    if (input.action === 'FINISH') {
      if (booking.helper_id !== payload.sub && payload.role !== 'admin') {
        return NextResponse.json({ error: 'Bạn không phụ trách đơn này' }, { status: 403 });
      }
      if (booking.status !== 'IN_PROGRESS') {
        return NextResponse.json({ error: 'Đơn hàng chưa được bắt đầu' }, { status: 400 });
      }

      const endTime = Date.now();
      const startTime = Number(booking.start_time || endTime);
      const elapsedMinutes = Math.max(1, Math.round((endTime - startTime) / 60000));
      const bookedHours = Number(booking.calculated_hours || 2);
      // Use booked package price as baseline; if overtime > 30 mins, adjust proportionally
      const actualHours = Math.max(bookedHours, Math.ceil((elapsedMinutes / 60) * 2) / 2);
      const baseHourlyRate = bookedHours > 0 ? Number(booking.package_price) / bookedHours : 70000;
      const computedGross =
        actualHours > bookedHours
          ? Math.round(actualHours * baseHourlyRate) - Number(booking.discount_amount || 0)
          : Number(booking.final_price || booking.package_price);

      const finalPrice = Math.max(20000, computedGross);
      const financials = computeBookingFinancials(finalPrice, Number(booking.commission_rate ?? 0.2));

      const { data: updated, error: finishErr } = await supabaseAdmin
        .from('bookings')
        .update({
          status: 'WAITING_ACCEPTANCE',
          end_time: endTime,
          actual_minutes: elapsedMinutes,
          calculated_hours: actualHours,
          final_price: finalPrice,
          commission_amount: financials.commissionAmount,
          helper_payout: financials.helperPayout,
          after_photos: input.afterPhotos || [],
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*, helper:helpers(*), user:users(id, name, phone)')
        .single();

      if (finishErr) throw finishErr;

      if (booking.user_id) {
        await supabaseAdmin.from('notifications').insert({
          user_id: booking.user_id,
          target_role: 'CLIENT',
          title: 'Công việc đã hoàn thành – Mời nghiệm thu!',
          message: `Đơn ${booking.booking_code || ''} đã xong. Vui lòng kiểm tra kết quả và thanh toán ${finalPrice.toLocaleString('vi-VN')}đ.`,
          type: 'PAYMENT',
        });
      }

      return NextResponse.json({ booking: normalizeBookingRow(updated) });
    }

    if (input.action === 'CONFIRM_ACCEPTANCE') {
      if (booking.user_id !== payload.sub && payload.role !== 'admin') {
        return NextResponse.json({ error: 'Bạn không phải chủ đơn hàng này' }, { status: 403 });
      }
      if (!['WAITING_ACCEPTANCE', 'COMPLETED', 'PAID'].includes(booking.status)) {
        return NextResponse.json({ error: 'Đơn hàng chưa sẵn sàng để nghiệm thu' }, { status: 400 });
      }

      const isAlreadyPaid = booking.payment_status === 'PAID' || booking.status === 'PAID';
      const isCashSettlement = Boolean(input.payByCash || booking.payment_method === 'CASH');

      const nextStatus = isAlreadyPaid || isCashSettlement ? 'PAID' : 'COMPLETED';
      const nextPaymentStatus = isAlreadyPaid || isCashSettlement ? 'PAID' : booking.payment_status;

      const { data: updated, error: confirmErr } = await supabaseAdmin
        .from('bookings')
        .update({
          status: nextStatus,
          payment_status: nextPaymentStatus,
          ...(isCashSettlement && !isAlreadyPaid ? { payment_method: 'CASH' } : {}),
          rating_score: input.rating,
          rating_comment: input.comment || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*, helper:helpers(*), user:users(id, name, phone)')
        .single();

      if (confirmErr) throw confirmErr;

      // Update helper's average rating & jobs_completed (only once per booking)
      if (booking.helper_id && !booking.rating_score) {
        const { data: helper } = await supabaseAdmin
          .from('helpers')
          .select('rating, rating_count, jobs_completed, reward_points')
          .eq('id', booking.helper_id)
          .maybeSingle();

        if (helper) {
          const prevCount = Number(helper.rating_count || 0);
          const prevRating = Number(helper.rating || 5.0);
          const newCount = prevCount + 1;
          const newRating = Math.round(((prevRating * prevCount + input.rating) / newCount) * 100) / 100;
          const bonusPoints = input.rating === 5 ? 20 : 10;

          await supabaseAdmin
            .from('helpers')
            .update({
              rating: newRating,
              rating_count: newCount,
              jobs_completed: Number(helper.jobs_completed || 0) + 1,
              reward_points: Number(helper.reward_points || 0) + bonusPoints,
            })
            .eq('id', booking.helper_id);
        }
      }

      // Settle cash payment immediately if cash; VietQR is settled via SePay webhook (or if already PAID)
      if (isCashSettlement && !isAlreadyPaid) {
        await settleBookingCompletion({
          supabaseAdmin,
          booking: updated,
          paidOnline: false,
        });
      }

      return NextResponse.json({ booking: normalizeBookingRow(updated) });
    }

    if (input.action === 'CANCEL') {
      const isParticipant =
        booking.user_id === payload.sub || booking.helper_id === payload.sub || payload.role === 'admin';
      if (!isParticipant) {
        return NextResponse.json({ error: 'Không có quyền hủy đơn này' }, { status: 403 });
      }
      if (!['NEW', 'SCHEDULED'].includes(booking.status)) {
        return NextResponse.json({ error: 'Không thể hủy đơn khi đã bắt đầu hoặc hoàn tất' }, { status: 400 });
      }

      const canceledBy =
        payload.role === 'admin' ? 'ADMIN' : booking.helper_id === payload.sub ? 'HELPER' : 'CLIENT';

      const { data: canceled, error: cancelErr } = await supabaseAdmin
        .from('bookings')
        .update({
          status: 'CANCELED',
          cancel_reason: input.reason || 'Hủy theo yêu cầu',
          canceled_by: canceledBy,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*, helper:helpers(*), user:users(id, name, phone)')
        .single();

      if (cancelErr) throw cancelErr;

      // Apply minor reputation penalty if customer cancels within 2 hours of scheduled_time
      if (canceledBy === 'CLIENT' && booking.scheduled_time && booking.user_id) {
        const msUntilStart = new Date(booking.scheduled_time).getTime() - Date.now();
        if (msUntilStart < 2 * 60 * 60 * 1000) {
          const { data: user } = await supabaseAdmin
            .from('users')
            .select('reputation_score')
            .eq('id', booking.user_id)
            .maybeSingle();
          if (user) {
            await supabaseAdmin
              .from('users')
              .update({ reputation_score: Math.max(0, Number(user.reputation_score ?? 100) - 5) })
              .eq('id', booking.user_id);
          }
        }
      }

      if (booking.helper_id && canceledBy === 'CLIENT') {
        await supabaseAdmin.from('notifications').insert({
          helper_id: booking.helper_id,
          target_role: 'HELPER',
          title: 'Khách hàng đã hủy lịch hẹn',
          message: `Đơn ${booking.booking_code || ''} đã được hủy (${input.reason || 'Thay đổi lịch'}).`,
          type: 'BOOKING',
        });
      }

      return NextResponse.json({ booking: normalizeBookingRow(canceled) });
    }

    return NextResponse.json({ error: 'Hành động không được hỗ trợ' }, { status: 400 });
  } catch (error) {
    console.error('Booking PATCH error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật đơn hàng' }, { status: 500 });
  }
}
