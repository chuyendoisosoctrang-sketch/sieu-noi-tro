import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { buildVietQrUrl } from '@/lib/domain';
import { requireAuth } from '@/lib/server-auth';
import { applyWalletMutation, ensureHelperWallet } from '@/lib/wallet-service';

const withdrawSchema = z.object({
  action: z.literal('WITHDRAW'),
  amount: z.number().int().min(50000, 'Số tiền rút tối thiểu là 50.000đ'),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ['helper', 'admin']);
  if (!auth.ok) return auth.response;

  try {
    const { payload, supabaseAdmin } = auth;
    const helperId = payload.sub;

    const [wallet, { data: helper }, { data: transactions }] = await Promise.all([
      ensureHelperWallet(supabaseAdmin, helperId),
      supabaseAdmin
        .from('helpers')
        .select('bank_name, bank_account_number, bank_account_name')
        .eq('id', helperId)
        .maybeSingle(),
      supabaseAdmin
        .from('wallet_transactions')
        .select('*')
        .eq('helper_id', helperId)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    const shortId = helperId.replace(/-/g, '').slice(0, 8).toUpperCase();
    const topupCode = `SNT TOPUP ${shortId}`;

    return NextResponse.json({
      wallet,
      bankInfo: helper || null,
      transactions: transactions || [],
      topupCode,
      topupQrUrl: buildVietQrUrl(200000, topupCode),
    });
  } catch (error) {
    console.error('Wallet GET error:', error);
    return NextResponse.json({ error: 'Không thể tải thông tin ví' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ['helper']);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const parsed = withdrawSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Yêu cầu rút tiền không hợp lệ' },
        { status: 400 }
      );
    }

    const { amount } = parsed.data;
    const { payload, supabaseAdmin } = auth;
    const helperId = payload.sub;

    const [{ data: helper }, wallet] = await Promise.all([
      supabaseAdmin
        .from('helpers')
        .select('bank_name, bank_account_number, bank_account_name')
        .eq('id', helperId)
        .single(),
      ensureHelperWallet(supabaseAdmin, helperId),
    ]);

    if (!helper?.bank_name || !helper?.bank_account_number || !helper?.bank_account_name) {
      return NextResponse.json(
        { error: 'Vui lòng cập nhật đầy đủ thông tin Ngân hàng trong Hồ sơ trước khi rút tiền.' },
        { status: 400 }
      );
    }

    const availableForWithdraw = Number(wallet.balance || 0);
    if (amount > availableForWithdraw) {
      return NextResponse.json({ error: 'Số dư ví không đủ để thực hiện lệnh rút này.' }, { status: 400 });
    }

    const refCode = `WD${Date.now().toString().slice(-6)}`;
    const result = await applyWalletMutation({
      supabaseAdmin,
      helperId,
      deltaBalance: -amount,
      type: 'WITHDRAWAL',
      amount: -amount,
      status: 'PENDING',
      referenceCode: refCode,
      note: `Yêu cầu rút về ${helper.bank_name} - ${helper.bank_account_number}`,
      bankInfo: {
        bank_name: helper.bank_name,
        bank_account_number: helper.bank_account_number,
        bank_account_name: helper.bank_account_name,
      },
    });

    await supabaseAdmin.from('notifications').insert({
      target_role: 'ADMIN',
      title: 'ADMIN_WITHDRAWAL_ALERT',
      message: `Đối tác yêu cầu rút ${amount.toLocaleString('vi-VN')}đ (${refCode}) về ${helper.bank_name} ${helper.bank_account_number}.`,
      type: 'FINANCE',
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('Wallet withdrawal POST error:', error);
    return NextResponse.json({ error: 'Không thể tạo lệnh rút tiền' }, { status: 500 });
  }
}
