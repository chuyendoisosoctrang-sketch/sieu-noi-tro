import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const supabaseSecret = process.env.SUPABASE_JWT_SECRET;
    if (!supabaseSecret) throw new Error('Missing Supabase Secret');

    try {
      const decoded: any = jwt.verify(token, supabaseSecret);
      if (decoded.role !== 'admin') throw new Error('Not admin');
    } catch (e) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const serviceRoleToken = jwt.sign({ role: 'service_role' }, supabaseSecret, { expiresIn: '1m' });
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${serviceRoleToken}` } } }
    );

    const { data, error } = await supabaseAdmin
      .from('helpers')
      .select(`
        id, name, avatar_url, rating, jobs_completed, is_online, created_at, is_banned, is_priority,
        identity_card_front, identity_card_back, bank_name, bank_account_number, bank_account_name,
        helper_credentials ( phone )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ helpers: data });
  } catch (error: any) {
    console.error('Admin fetch helpers error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}
