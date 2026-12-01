import { NextResponse } from 'next/server';
import { signAppJwt } from '@/lib/server-auth';

export async function POST(req: Request) {
  const isDemoAllowed =
    process.env.ALLOW_DEMO_AUTH === 'true' || process.env.NODE_ENV !== 'production';

  if (!isDemoAllowed) {
    return NextResponse.json(
      { error: 'Mock helper endpoint is disabled in production' },
      { status: 403 }
    );
  }

  try {
    const { helperId } = await req.json();
    if (!helperId) {
      return NextResponse.json({ error: 'Helper ID is required' }, { status: 400 });
    }

    const token = signAppJwt({
      uid: helperId,
      actorType: 'helper',
      provider: 'demo-helper',
      expiresInSeconds: 60 * 60 * 24,
    });

    return NextResponse.json({ token });
  } catch (error) {
    console.error('Mock Helper Token Error:', error);
    return NextResponse.json({ error: 'Failed to generate token' }, { status: 500 });
  }
}
