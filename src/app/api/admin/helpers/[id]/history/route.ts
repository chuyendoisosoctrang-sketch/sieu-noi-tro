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

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabaseAdmin = getAdminSupabase(req);
    const { id } = await params;

    const { data, error } = await supabaseAdmin
      .from('bookings')
      .select('id, category_name, package_name, final_price, status, created_at, users(name)')
      .eq('helper_id', id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    // Giả định thù lao đối tác = final_price * 0.8 (Hoặc lấy từ app_settings)
    // Ở đây ta cứ trả về final_price và helper_price (80%) để admin dễ xem.
    const history = data?.map(b => ({
        ...b,
        helper_income: b.final_price ? Math.round(b.final_price * 0.8) : 0
    }));

    return NextResponse.json({ history });
  } catch (error: any) {
    console.error('Fetch helper history error:', error);
    return NextResponse.json({ error: error.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
