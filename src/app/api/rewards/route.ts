import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/server-auth';
import { applyWalletMutation } from '@/lib/wallet-service';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { payload, supabaseAdmin } = auth;
    const role = payload.actorType === 'helper' ? 'HELPER' : 'CLIENT';

    const [{ data: catalog }, { data: redemptions }] = await Promise.all([
      supabaseAdmin
        .from('reward_catalog')
        .select('*')
        .eq('target_role', role)
        .eq('is_active', true),
      supabaseAdmin
        .from('reward_redemptions')
        .select('*, reward_catalog(title, voucher_value, badge_emoji)')
        .eq(role === 'HELPER' ? 'helper_id' : 'user_id', payload.sub)
        .order('created_at', { ascending: false }),
    ]);

    return NextResponse.json({
      catalog: catalog || [],
      redemptions: redemptions || [],
    });
  } catch (error) {
    console.error('Rewards GET error:', error);
    return NextResponse.json({ error: 'Không thể tải danh mục đổi thưởng' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;

  try {
    const { rewardId } = await req.json();
    if (!rewardId) {
      return NextResponse.json({ error: 'Thiếu mã phần thưởng' }, { status: 400 });
    }

    const { payload, supabaseAdmin } = auth;
    const role = payload.actorType === 'helper' ? 'HELPER' : 'CLIENT';

    const { data: reward } = await supabaseAdmin
      .from('reward_catalog')
      .select('*')
      .eq('id', rewardId)
      .eq('target_role', role)
      .eq('is_active', true)
      .maybeSingle();

    if (!reward) {
      return NextResponse.json({ error: 'Phần thưởng không tồn tại' }, { status: 404 });
    }

    if (role === 'HELPER') {
      const { data: helper } = await supabaseAdmin
        .from('helpers')
        .select('reward_points')
        .eq('id', payload.sub)
        .single();

      const currentPts = Number(helper?.reward_points || 0);
      if (currentPts < reward.points_cost) {
        return NextResponse.json({ error: 'Điểm bReward chưa đủ để đổi quà này' }, { status: 400 });
      }

      await supabaseAdmin
        .from('helpers')
        .update({ reward_points: currentPts - reward.points_cost })
        .eq('id', payload.sub);

      if (reward.voucher_value > 0) {
        await applyWalletMutation({
          supabaseAdmin,
          helperId: payload.sub,
          deltaBalance: reward.voucher_value,
          type: 'BONUS',
          amount: reward.voucher_value,
          referenceCode: `REW${Date.now().toString().slice(-6)}`,
          note: `Đổi thưởng bReward: ${reward.title}`,
        });
      }

      const voucherCode = `SNTP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const { data: redemption } = await supabaseAdmin
        .from('reward_redemptions')
        .insert({
          reward_id: reward.id,
          target_role: 'HELPER',
          helper_id: payload.sub,
          points_spent: reward.points_cost,
          voucher_code: voucherCode,
        })
        .select()
        .single();

      return NextResponse.json({
        success: true,
        redemption,
        remainingPoints: currentPts - reward.points_cost,
      });
    } else {
      const { data: user } = await supabaseAdmin
        .from('users')
        .select('points')
        .eq('id', payload.sub)
        .single();

      const currentPts = Number(user?.points || 0);
      if (currentPts < reward.points_cost) {
        return NextResponse.json({ error: 'Điểm tích lũy chưa đủ để đổi ưu đãi này' }, { status: 400 });
      }

      await supabaseAdmin
        .from('users')
        .update({ points: currentPts - reward.points_cost })
        .eq('id', payload.sub);

      const voucherCode = `SNT${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      if (reward.voucher_value > 0) {
        await supabaseAdmin.from('promotions').insert({
          campaign_name: `Đổi điểm bReward - ${reward.title}`,
          content: `Voucher cá nhân từ đổi ${reward.points_cost} điểm`,
          discount_code: voucherCode,
          discount_amount: reward.voucher_value,
          min_order_amount: reward.voucher_value,
          target_audience: 'CLIENT',
          is_active: true,
        });
      }

      const { data: redemption } = await supabaseAdmin
        .from('reward_redemptions')
        .insert({
          reward_id: reward.id,
          target_role: 'CLIENT',
          user_id: payload.sub,
          points_spent: reward.points_cost,
          voucher_code: voucherCode,
        })
        .select()
        .single();

      return NextResponse.json({
        success: true,
        redemption,
        voucherCode,
        remainingPoints: currentPts - reward.points_cost,
      });
    }
  } catch (error) {
    console.error('Rewards POST error:', error);
    return NextResponse.json({ error: 'Không thể đổi thưởng lúc này' }, { status: 500 });
  }
}
