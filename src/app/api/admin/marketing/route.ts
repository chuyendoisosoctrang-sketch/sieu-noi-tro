import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

export async function GET(req: NextRequest) {
  return handleRequest(req, async (supabaseAdmin) => {
    const { data, error } = await supabaseAdmin
      .from('app_settings')
      .select('value')
      .eq('id', 'marketing')
      .single();

    if (error && error.code !== 'PGRST116') throw error; // Ignore not found
    return NextResponse.json({ settings: data?.value || {} });
  });
}

export async function POST(req: NextRequest) {
  return handleRequest(req, async (supabaseAdmin) => {
    const body = await req.json();
    
    const { error } = await supabaseAdmin
      .from('app_settings')
      .upsert({ id: 'marketing', value: body });

    if (error) throw error;
    return NextResponse.json({ success: true });
  });
}

async function handleRequest(req: NextRequest, callback: (supabase: any) => Promise<NextResponse>) {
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

    return await callback(supabaseAdmin);
  } catch (error: any) {
    console.error('Admin marketing error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}
