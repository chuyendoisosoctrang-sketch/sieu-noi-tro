import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const ACCOUNTS_FILE = path.join(process.cwd(), 'helper_accounts.json');

export async function POST(req: NextRequest) {
  try {
    const { phone, idNumber, newPassword } = await req.json();

    if (!phone || !idNumber || !newPassword) {
      return NextResponse.json({ error: 'Vui lòng nhập đầy đủ Số điện thoại, Số CCCD và Mật khẩu mới' }, { status: 400 });
    }

    const formattedPhone = phone.startsWith('0') 
        ? '+84' + phone.slice(1) 
        : phone.startsWith('+') ? phone : '+84' + phone;

    let accounts: any = {};
    if (fs.existsSync(ACCOUNTS_FILE)) {
      accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf-8'));
    }

    const account = accounts[formattedPhone];
    if (!account) {
      return NextResponse.json({ error: 'Tài khoản không tồn tại' }, { status: 404 });
    }

    if (account.idNumber !== idNumber) {
      return NextResponse.json({ error: 'Số CCCD không khớp với thông tin đã đăng ký' }, { status: 401 });
    }

    // Update password
    account.password = newPassword;
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2));

    return NextResponse.json({ success: true, message: 'Cập nhật mật khẩu thành công' });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
