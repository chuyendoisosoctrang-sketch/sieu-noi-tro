import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { adminAuth } from '@/lib/firebase-admin';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

// Define the validation schema using Zod
const loginSchema = z.object({
  idToken: z.string().min(1, 'Missing Firebase ID Token'),
  role: z.enum(['user', 'helper']).default('user'),
  name: z.string().optional().default(''),
  gender: z.string().optional().default(''),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Validate input data
    const body = await req.json();
    const parseResult = loginSchema.safeParse(body);
    
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parseResult.error.issues },
        { status: 400 }
      );
    }

    const { idToken, role, name, gender } = parseResult.data;

    // 2. Verify Firebase ID Token
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (error) {
      console.error('Firebase token verification failed:', error);
      return NextResponse.json({ error: 'Invalid or expired authentication token' }, { status: 401 });
    }

    const phone = decodedToken.phone_number;
    if (!phone) {
      return NextResponse.json({ error: 'Phone number not found in token' }, { status: 400 });
    }

    const uid = decodedToken.uid; // Firebase UID

    // 3. Connect to Supabase
    const supabaseSecret = process.env.SUPABASE_JWT_SECRET;
    if (!supabaseSecret) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    // Generate Service Role token to bypass RLS for insertion
    const serviceRoleToken = jwt.sign({ role: 'service_role' }, supabaseSecret, { expiresIn: '1m' });
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: { Authorization: `Bearer ${serviceRoleToken}` }
        }
      }
    );

    let isNewUser = false;

    // 4. Upsert User/Helper in Database
    if (role === 'helper') {
      const { data: existingHelper } = await supabaseAdmin.from('helpers').select('id, name').eq('id', uid).single();
      if (!existingHelper) {
        isNewUser = true;
        await supabaseAdmin.from('helpers').insert({
          id: uid,
          name: name || phone,
          avatar_url: '👩',
          is_online: true
        });
      } else if (name && existingHelper.name !== name) {
        await supabaseAdmin.from('helpers').update({ name }).eq('id', uid);
      }
    } else {
      const { data: existingUser } = await supabaseAdmin.from('users').select('id, name').eq('id', uid).single();
      if (!existingUser) {
        isNewUser = true;
        await supabaseAdmin.from('users').insert({
          id: uid,
          firebase_uid: uid,
          name: name || 'Khách hàng',
          phone: phone
        });
      } else if (name && existingUser.name !== name) {
        await supabaseAdmin.from('users').update({ name }).eq('id', uid);
      }
    }

    // 5. Generate Supabase JWT
    const payload = {
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30, // 30 days expiration
      sub: uid,
      email: `${phone.replace('+', '')}@sieu-noi-tro.local`,
      phone: phone,
      role: 'authenticated',
      app_metadata: {
        provider: 'firebase',
      },
      user_metadata: {
        gender: gender
      },
    };

    const supabaseToken = jwt.sign(payload, supabaseSecret);

    return NextResponse.json({ supabaseToken, isNewUser });
  } catch (error: any) {
    console.error('Firebase login error:', error);
    // Don't leak stack traces in production
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
