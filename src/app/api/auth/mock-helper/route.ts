import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const SUPABASE_JWT_SECRET = 'sBIpLOgXhMx9XswPxMw39UFP6vU/99vMw/11DLMgdquSpI1Mao2HxqjAeiFJI7XiQCpbryVah7UK9QkRjtrbvA==';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { helperId, role = 'authenticated' } = body;

    if (!helperId) {
      return NextResponse.json({ error: 'Helper ID is required' }, { status: 400 });
    }

    const payload = {
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24), // 24 hours
      sub: helperId,
      email: `helper_${helperId}@mock.com`,
      phone: '',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      role: role
    };

    const token = jwt.sign(payload, SUPABASE_JWT_SECRET);
    
    return NextResponse.json({ token });
  } catch (error) {
    console.error('Mock Helper Token Error:', error);
    return NextResponse.json({ error: 'Failed to generate token' }, { status: 500 });
  }
}
