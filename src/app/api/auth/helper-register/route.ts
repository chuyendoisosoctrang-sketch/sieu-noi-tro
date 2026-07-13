import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';

const ACCOUNTS_FILE = path.join(process.cwd(), 'helper_accounts.json');

const registerSchema = z.object({
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  name: z.string().min(2, 'Tên phải có ít nhất 2 ký tự'),
  idNumber: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = registerSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const { phone, password, name, idNumber } = parseResult.data;

    const formattedPhone = phone.startsWith('0') 
        ? '+84' + phone.slice(1) 
        : phone.startsWith('+') ? phone : '+84' + phone;

    // Load existing accounts
    let accounts: any = {};
    if (fs.existsSync(ACCOUNTS_FILE)) {
      accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf-8'));
    }

    if (accounts[formattedPhone]) {
      return NextResponse.json({ error: 'Số điện thoại này đã được đăng ký' }, { status: 400 });
    }

    const hash = crypto.createHash('md5').update(formattedPhone).digest('hex');
    const uid = `${hash.substring(0,8)}-${hash.substring(8,12)}-4${hash.substring(13,16)}-8${hash.substring(17,20)}-${hash.substring(20,32)}`;

    // Save to local json
    accounts[formattedPhone] = {
      uid,
      password,
      idNumber,
      // In real app, this should be hashed
      name,
      isApproved: true, // Auto approve for demo purposes
      createdAt: new Date().toISOString()
    };
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2));

    // Create in Supabase helpers table using service role
    const supabaseSecret = process.env.SUPABASE_JWT_SECRET;
    if (supabaseSecret) {
      const jwt = require('jsonwebtoken');
      const serviceRoleToken = jwt.sign({ role: 'service_role' }, supabaseSecret, { expiresIn: '1m' });
      const { createClient } = require('@supabase/supabase-js');
      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { global: { headers: { Authorization: `Bearer ${serviceRoleToken}` } } }
      );
      
      const { data: existingHelper } = await supabaseAdmin.from('helpers').select('id').eq('id', uid).single();
      if (!existingHelper) {
        await supabaseAdmin.from('helpers').insert({
          id: uid,
          name: name,
          avatar_url: '👩',
          is_online: true
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ nội bộ' }, { status: 500 });
  }
}
