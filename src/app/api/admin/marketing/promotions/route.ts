import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabaseSecret = process.env.SUPABASE_JWT_SECRET;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getAdminSupabase(req: NextRequest) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Unauthorized');
  }

  const token = authHeader.split(' ')[1];
  if (!supabaseSecret) throw new Error('Missing Supabase Secret');

  const decoded: any = jwt.verify(token, supabaseSecret);
  if (decoded.role !== 'admin') throw new Error('Not admin');

  const serviceRoleToken = jwt.sign({ role: 'service_role' }, supabaseSecret, { expiresIn: '1m' });
  return createClient(supabaseUrl!, supabaseKey!, {
    global: { headers: { Authorization: `Bearer ${serviceRoleToken}` } }
  });
}

export async function GET(req: NextRequest) {
  try {
    const supabaseAdmin = getAdminSupabase(req);
    const { data, error } = await supabaseAdmin
      .from('promotions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ promotions: data });
  } catch (error: any) {
    console.error('Fetch promotions error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabaseAdmin = getAdminSupabase(req);
    const body = await req.json();
    
    const { campaign_name, content, discount_code, target_audience } = body;
    if (!campaign_name) return NextResponse.json({ error: 'Thiếu tên chiến dịch' }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from('promotions')
      .insert([{ campaign_name, content, discount_code, target_audience }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ promotion: data });
  } catch (error: any) {
    console.error('Create promotion error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
