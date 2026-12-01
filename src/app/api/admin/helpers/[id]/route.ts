import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

export async function PATCH(req: NextRequest, { params }: any) {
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

    const { id: helperId } = await params;
    const body = await req.json();

    const serviceRoleToken = jwt.sign({ role: 'service_role' }, supabaseSecret, { expiresIn: '1m' });
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${serviceRoleToken}` } } }
    );

    const updateData: any = {};
    if (typeof body.is_banned === 'boolean') updateData.is_banned = body.is_banned;
    if (typeof body.is_priority === 'boolean') updateData.is_priority = body.is_priority;

    const { error } = await supabaseAdmin
      .from('helpers')
      .update(updateData)
      .eq('id', helperId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Admin update helper error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}
