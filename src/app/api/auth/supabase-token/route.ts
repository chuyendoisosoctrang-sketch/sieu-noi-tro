import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import * as admin from 'firebase-admin';

// Khởi tạo Firebase Admin SDK nếu chưa có
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replace escaped newlines with actual newlines
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    console.error('Firebase Admin initialization error', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { firebaseToken, role = 'user' } = await req.json();

    if (!firebaseToken) {
      return NextResponse.json({ error: 'Missing firebaseToken' }, { status: 400 });
    }

    // Xác thực token với Firebase
    const decodedToken = await admin.auth().verifyIdToken(firebaseToken);
    const firebaseUid = decodedToken.uid;
    
    // Convert Firebase UID to a valid PostgreSQL UUID deterministically
    const crypto = require('crypto');
    const hash = crypto.createHash('md5').update(firebaseUid).digest('hex');
    const uid = `${hash.substring(0,8)}-${hash.substring(8,12)}-4${hash.substring(13,16)}-8${hash.substring(17,20)}-${hash.substring(20,32)}`;

    // Lấy secret của Supabase (lấy từ dashboard)
    const supabaseSecret = process.env.SUPABASE_JWT_SECRET;

    if (!supabaseSecret) {
      console.error('SUPABASE_JWT_SECRET is missing');
      return NextResponse.json({ error: 'Server misconfiguration: SUPABASE_JWT_SECRET missing' }, { status: 500 });
    }

    // Generate Service Role token to bypass RLS for insertion
    const serviceRoleToken = jwt.sign({ role: 'service_role' }, supabaseSecret, { expiresIn: '1m' });
    
    // Import createClient dynamically or use fetch
    const { createClient } = require('@supabase/supabase-js');
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: {
          headers: { Authorization: `Bearer ${serviceRoleToken}` }
        }
      }
    );

    // Auto-register user/helper based on role
    if (role === 'helper') {
      const { data: existingHelper } = await supabaseAdmin.from('helpers').select('id').eq('id', uid).single();
      if (!existingHelper) {
        await supabaseAdmin.from('helpers').insert({
          id: uid,
          name: decodedToken.phone_number || 'Đối tác mới',
          avatar_url: '👩',
          is_online: true
        });
      }
    } else {
      const { data: existingUser } = await supabaseAdmin.from('users').select('id').eq('id', uid).single();
      if (!existingUser) {
        await supabaseAdmin.from('users').insert({
          id: uid,
          name: decodedToken.phone_number || 'Khách hàng',
          phone: decodedToken.phone_number || ''
        });
      }
    }

    const payload = {
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour expiration
      sub: uid,
      email: decodedToken.email,
      phone: decodedToken.phone_number,
      role: 'authenticated',
      app_metadata: {
        provider: 'firebase',
      },
      user_metadata: {},
    };

    const supabaseToken = jwt.sign(payload, supabaseSecret);

    return NextResponse.json({ supabaseToken });
  } catch (error: any) {
    console.error('Token exchange error:', error);
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
}
