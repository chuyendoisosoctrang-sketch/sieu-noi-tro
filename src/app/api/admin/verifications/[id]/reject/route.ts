import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { id: verificationId } = await context.params;
    const { reason } = await req.json();

    const { error } = await auth.supabaseAdmin
      .from('helper_verifications')
      .update({
        status: 'REJECTED',
        reject_reason: reason || 'Hồ sơ chưa đạt yêu cầu, vui lòng chụp lại CCCD rõ nét.',
        updated_at: new Date().toISOString(),
      })
      .eq('id', verificationId);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Admin reject verification error:', error);
    return NextResponse.json({ error: 'Không thể từ chối hồ sơ' }, { status: 500 });
  }
}
