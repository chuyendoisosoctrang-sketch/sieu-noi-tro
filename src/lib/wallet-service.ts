import { SupabaseClient } from '@supabase/supabase-js';

export type WalletTxType =
  | 'TOPUP'
  | 'COMMISSION_FEE'
  | 'BOOKING_PAYOUT'
  | 'WITHDRAWAL'
  | 'BONUS'
  | 'PENALTY'
  | 'INSURANCE_FEE';

export async function ensureHelperWallet(supabaseAdmin: SupabaseClient, helperId: string) {
  const { data: existing } = await supabaseAdmin
    .from('helper_wallets')
    .select('*')
    .eq('helper_id', helperId)
    .maybeSingle();

  if (existing) return existing;

  const { data: created, error } = await supabaseAdmin
    .from('helper_wallets')
    .insert({
      helper_id: helperId,
      balance: 0,
      escrow_balance: 0,
      min_required_balance: 100000,
      today_earnings: 0,
      month_earnings: 0,
      total_earnings: 0,
    })
    .select()
    .single();

  if (error) throw error;
  return created;
}

export async function applyWalletMutation(params: {
  supabaseAdmin: SupabaseClient;
  helperId: string;
  deltaBalance: number;
  deltaTodayEarnings?: number;
  deltaTotalEarnings?: number;
  type: WalletTxType;
  amount: number;
  bookingId?: string | null;
  status?: 'PENDING' | 'COMPLETED' | 'REJECTED';
  referenceCode?: string;
  note?: string;
  bankInfo?: Record<string, unknown> | null;
}) {
  const {
    supabaseAdmin,
    helperId,
    deltaBalance,
    deltaTodayEarnings = 0,
    deltaTotalEarnings = 0,
    type,
    amount,
    bookingId = null,
    status = 'COMPLETED',
    referenceCode,
    note,
    bankInfo = null,
  } = params;

  const wallet = await ensureHelperWallet(supabaseAdmin, helperId);
  const newBalance = Number(wallet.balance || 0) + Math.round(deltaBalance);
  const newToday = Number(wallet.today_earnings || 0) + Math.round(deltaTodayEarnings);
  const newMonth = Number(wallet.month_earnings || 0) + Math.round(deltaTodayEarnings);
  const newTotal = Number(wallet.total_earnings || 0) + Math.round(deltaTotalEarnings);

  const { error: walletErr } = await supabaseAdmin
    .from('helper_wallets')
    .update({
      balance: newBalance,
      today_earnings: newToday,
      month_earnings: newMonth,
      total_earnings: newTotal,
      updated_at: new Date().toISOString(),
    })
    .eq('helper_id', helperId);

  if (walletErr) throw walletErr;

  // Keep legacy helper_stats synced for backward compatibility
  await supabaseAdmin.from('helper_stats').upsert({
    id: helperId,
    today_earnings: newToday,
    total_earnings: newTotal,
    updated_at: new Date().toISOString(),
  });

  const { data: tx, error: txErr } = await supabaseAdmin
    .from('wallet_transactions')
    .insert({
      helper_id: helperId,
      booking_id: bookingId,
      type,
      amount: Math.round(amount),
      balance_after: newBalance,
      status,
      reference_code: referenceCode || null,
      note: note || null,
      bank_info: bankInfo,
    })
    .select()
    .single();

  if (txErr) throw txErr;

  return { balance: newBalance, todayEarnings: newToday, totalEarnings: newTotal, transaction: tx };
}

export async function settleBookingCompletion(params: {
  supabaseAdmin: SupabaseClient;
  booking: {
    id: string;
    booking_code?: string | null;
    user_id?: string | null;
    helper_id?: string | null;
    category_name?: string | null;
    final_price?: number | null;
    package_price?: number | null;
    commission_rate?: number | null;
    commission_amount?: number | null;
    helper_payout?: number | null;
  };
  paidOnline: boolean;
}) {
  const { supabaseAdmin, booking, paidOnline } = params;
  const gross = Number(booking.final_price || booking.package_price || 0);
  const rate = Number(booking.commission_rate ?? 0.2);
  const commission = booking.commission_amount || Math.round(gross * rate);
  const helperPayout = booking.helper_payout || gross - commission;

  // 1. Update Customer stats & first-booking referral bonus
  if (booking.user_id) {
    const { data: user } = await supabaseAdmin
      .from('users')
      .select('id, points, charity_amount, jobs_created, total_spent, referred_by')
      .eq('id', booking.user_id)
      .maybeSingle();

    if (user) {
      const earnedPoints = Math.floor(gross / 10000);
      const charityAdd = Math.round(gross * 0.02);
      await supabaseAdmin
        .from('users')
        .update({
          points: (user.points || 0) + earnedPoints,
          charity_amount: (user.charity_amount || 0) + charityAdd,
          jobs_created: (user.jobs_created || 0) + 1,
          total_spent: (user.total_spent || 0) + gross,
        })
        .eq('id', user.id);

      // Reward referrer on customer's first completed job
      if ((user.jobs_created || 0) === 0 && user.referred_by) {
        const { data: refUser } = await supabaseAdmin
          .from('users')
          .select('id, points')
          .eq('phone', user.referred_by)
          .maybeSingle();
        if (refUser) {
          await supabaseAdmin
            .from('users')
            .update({ points: (refUser.points || 0) + 300 })
            .eq('id', refUser.id);
          await supabaseAdmin.from('notifications').insert({
            user_id: refUser.id,
            target_role: 'CLIENT',
            title: 'Nhận thưởng giới thiệu +300 điểm!',
            message: 'Bạn bè của bạn vừa hoàn thành đơn đầu tiên. Bạn nhận được 300 điểm bReward!',
            type: 'REWARD',
          });
        }
      }
    }
  }

  // 2. Settle Helper Wallet & Stats (idempotent check via existing booking tx)
  if (booking.helper_id) {
    const { data: existingTx } = await supabaseAdmin
      .from('wallet_transactions')
      .select('id')
      .eq('booking_id', booking.id)
      .in('type', ['BOOKING_PAYOUT', 'COMMISSION_FEE'])
      .limit(1);

    if (!existingTx || existingTx.length === 0) {
      if (paidOnline) {
        // Customer paid via VietQR -> company holds money -> credit helper net payout
        await applyWalletMutation({
          supabaseAdmin,
          helperId: booking.helper_id,
          deltaBalance: helperPayout,
          deltaTodayEarnings: helperPayout,
          deltaTotalEarnings: helperPayout,
          type: 'BOOKING_PAYOUT',
          amount: helperPayout,
          bookingId: booking.id,
          referenceCode: booking.booking_code ?? undefined,
          note: `Thu nhập ca ${booking.category_name} (đã trừ ${Math.round(rate * 100)}% phí nền tảng)`,
        });
      } else {
        // Customer paid cash directly to helper -> deduct platform commission from helper wallet
        await applyWalletMutation({
          supabaseAdmin,
          helperId: booking.helper_id,
          deltaBalance: -commission,
          deltaTodayEarnings: helperPayout,
          deltaTotalEarnings: helperPayout,
          type: 'COMMISSION_FEE',
          amount: -commission,
          bookingId: booking.id,
          referenceCode: booking.booking_code ?? undefined,
          note: `Phí nền tảng ${Math.round(rate * 100)}% cho ca thu tiền mặt ${booking.booking_code || ''}`,
        });
      }
    }
  }
}
