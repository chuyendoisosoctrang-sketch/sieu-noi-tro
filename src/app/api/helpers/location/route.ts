import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server-auth';

const updateHelperStateSchema = z.object({
  isOnline: z.boolean().optional(),
  autoAccept: z.boolean().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  serviceRadiusKm: z.number().min(1).max(50).optional(),
  bankName: z.string().max(100).optional(),
  bankAccountNumber: z.string().max(50).optional(),
  bankAccountName: z.string().max(100).optional(),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ['helper', 'admin']);
  if (!auth.ok) return auth.response;

  const { payload, supabaseAdmin } = auth;
  const { data, error } = await supabaseAdmin
    .from('helpers')
    .select('*')
    .eq('id', payload.sub)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: 'Không tìm thấy hồ sơ đối tác' }, { status: 404 });
  }
  return NextResponse.json({ helper: data });
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ['helper']);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = updateHelperStateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 });
    }

    const input = parsed.data;
    const updates: Record<string, any> = {};
    if (typeof input.isOnline === 'boolean') updates.is_online = input.isOnline;
    if (typeof input.autoAccept === 'boolean') updates.auto_accept = input.autoAccept;
    if (typeof input.lat === 'number' && typeof input.lng === 'number') {
      updates.current_lat = input.lat;
      updates.current_lng = input.lng;
      updates.location_updated_at = new Date().toISOString();
    }
    if (typeof input.serviceRadiusKm === 'number') updates.service_radius_km = input.serviceRadiusKm;
    if (input.bankName !== undefined) updates.bank_name = input.bankName;
    if (input.bankAccountNumber !== undefined) updates.bank_account_number = input.bankAccountNumber;
    if (input.bankAccountName !== undefined) updates.bank_account_name = input.bankAccountName;

    const { data, error } = await auth.supabaseAdmin
      .from('helpers')
      .update(updates)
      .eq('id', auth.payload.sub)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ helper: data });
  } catch (error) {
    console.error('Helper location/profile update error:', error);
    return NextResponse.json({ error: 'Không thể cập nhật trạng thái đối tác' }, { status: 500 });
  }
}
