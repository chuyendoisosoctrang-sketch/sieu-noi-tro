import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const ACCOUNTS_FILE = path.join(process.cwd(), 'helper_accounts.json');

const loginSchema = z.object({
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = loginSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const { phone, password } = parseResult.data;

    const formattedPhone = phone.startsWith('0') 
        ? '+84' + phone.slice(1) 
        : phone.startsWith('+') ? phone : '+84' + phone;

    let accounts: any = {};
    if (fs.existsSync(ACCOUNTS_FILE)) {
      accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf-8'));
    }

    const account = accounts[formattedPhone];
    if (!account || account.password !== password) {
      return NextResponse.json({ error: 'Tài khoản hoặc mật khẩu không chính xác' }, { status: 401 });
    }

    if (!account.isApproved) {
      return NextResponse.json({ error: 'Tài khoản của bạn đang chờ phê duyệt' }, { status: 403 });
    }

    const supabaseSecret = process.env.SUPABASE_JWT_SECRET;
    if (!supabaseSecret) {
      return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
    }

    const payload = {
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30, // 30 days
      sub: account.uid,
      email: `${formattedPhone.replace('+', '')}@sieu-noi-tro.local`,
      phone: formattedPhone,
      role: 'authenticated',
      app_metadata: {
        provider: 'phone',
      },
      user_metadata: {},
    };

    const supabaseToken = jwt.sign(payload, supabaseSecret);

    return NextResponse.json({ supabaseToken });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ nội bộ' }, { status: 500 });
  }
}
