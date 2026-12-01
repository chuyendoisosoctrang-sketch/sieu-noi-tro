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
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    
    let query = supabaseAdmin.from('price_history').select('*').order('changed_at', { ascending: false });
    if (type) {
        query = query.eq('target_type', type);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    return NextResponse.json({ history: data });
  } catch (error: any) {
    console.error('Fetch price history error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabaseAdmin = getAdminSupabase(req);
    const body = await req.json();
    
    const { target_type, old_price, new_price, reason } = body;
    if (!target_type || old_price === undefined || new_price === undefined) {
        return NextResponse.json({ error: 'Thiếu dữ liệu' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('price_history')
      .insert([{ target_type, old_price, new_price, reason }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ record: data });
  } catch (error: any) {
    console.error('Create price history error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
