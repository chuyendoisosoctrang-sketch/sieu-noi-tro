import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_SERVICE_PRICING, SERVICE_CATEGORIES } from '@/lib/domain';
import { getSupabaseAdmin, requireAdmin } from '@/lib/server-auth';

export async function GET() {
  try {
    const supabaseAdmin = getSupabaseAdmin();

    const [{ data: pricingRows }, { data: promoRows }, { data: settingsRow }] = await Promise.all([
      supabaseAdmin.from('service_pricing').select('*').eq('is_active', true).order('base_price', { ascending: true }),
      supabaseAdmin
        .from('promotions')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabaseAdmin.from('app_settings').select('value').eq('id', 'marketing').maybeSingle(),
    ]);

    return NextResponse.json({
      categories: SERVICE_CATEGORIES,
      pricing: pricingRows && pricingRows.length > 0 ? pricingRows : DEFAULT_SERVICE_PRICING,
      promotions: promoRows || [],
      marketing: settingsRow?.value || {},
    });
  } catch (error) {
    console.error('Pricing GET fallback:', error);
    return NextResponse.json({
      categories: SERVICE_CATEGORIES,
      pricing: DEFAULT_SERVICE_PRICING,
      promotions: [],
      marketing: {},
    });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { id, base_price, commission_rate, reason } = await req.json();
    if (!id || typeof base_price !== 'number' || base_price < 10000) {
      return NextResponse.json({ error: 'Dữ liệu giá không hợp lệ' }, { status: 400 });
    }

    const { supabaseAdmin } = auth;
    const { data: existing } = await supabaseAdmin
      .from('service_pricing')
      .select('base_price')
      .eq('id', id)
      .maybeSingle();

    const oldPrice = existing?.base_price ?? base_price;

    const { data, error } = await supabaseAdmin
      .from('service_pricing')
      .update({
        base_price: Math.round(base_price),
        ...(typeof commission_rate === 'number' ? { commission_rate } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (oldPrice !== base_price) {
      await supabaseAdmin.from('price_history').insert({
        target_type: 'CUSTOMER',
        old_price: oldPrice,
        new_price: Math.round(base_price),
        reason: reason || `Cập nhật giá gói ${id}`,
      });
    }

    return NextResponse.json({ item: data });
  } catch (error) {
    console.error('Pricing PATCH error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật bảng giá' }, { status: 500 });
  }
}
