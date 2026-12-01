import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

export interface AuthPayload {
  sub: string;
  role: 'authenticated' | 'admin' | 'service_role';
  actorType?: 'user' | 'helper' | 'admin';
  phone?: string;
  aud?: string;
  exp?: number;
}

export function getJwtSecret(): string {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) {
    throw new Error('Server configuration error: missing SUPABASE_JWT_SECRET');
  }
  return secret;
}

export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || (!serviceKey && !anonKey)) {
    throw new Error('Missing Supabase environment configuration');
  }

  if (serviceKey) {
    return createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  const secret = getJwtSecret();
  const serviceRoleToken = jwt.sign({ role: 'service_role' }, secret, { expiresIn: '2m' });
  return createClient(url, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${serviceRoleToken}` } },
  });
}

export function normalizePhoneVN(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length >= 10) {
    return `0${digits.slice(2)}`;
  }
  if (!digits.startsWith('0') && digits.length === 9) {
    return `0${digits}`;
  }
  return digits;
}

export function toE164PhoneVN(phone: string): string {
  const local = normalizePhoneVN(phone);
  if (local.startsWith('0')) {
    return `+84${local.slice(1)}`;
  }
  return `+${local}`;
}

export function deterministicUuidFromString(input: string): string {
  const hash = crypto.createHash('sha256').update(input).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const [, salt, originalHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  }
  // Legacy fallback comparison for unhashed seed records created prior to scrypt migration
  const a = Buffer.from(password);
  const b = Buffer.from(storedHash);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signAppJwt(params: {
  uid: string;
  actorType: 'user' | 'helper';
  phone?: string;
  provider?: string;
  gender?: string;
  expiresInSeconds?: number;
}): string {
  const secret = getJwtSecret();
  const exp = Math.floor(Date.now() / 1000) + (params.expiresInSeconds ?? 60 * 60 * 24 * 30);
  const cleanPhone = (params.phone || '').replace(/[^0-9]/g, '');
  return jwt.sign(
    {
      aud: 'authenticated',
      exp,
      sub: params.uid,
      email: cleanPhone ? `${cleanPhone}@sieu-noi-tro.local` : undefined,
      phone: params.phone || '',
      role: 'authenticated',
      actorType: params.actorType,
      app_metadata: { provider: params.provider || 'firebase', actorType: params.actorType },
      user_metadata: { gender: params.gender || '' },
    },
    secret
  );
}

export function signAdminJwt(): string {
  const secret = getJwtSecret();
  return jwt.sign({ role: 'admin', actorType: 'admin', aud: 'authenticated' }, secret, {
    expiresIn: '1d',
  });
}

export function extractBearerOrCookieToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return req.cookies.get('snt_session')?.value || req.cookies.get('supabaseToken')?.value || null;
}

export function verifyRequestToken(req: NextRequest): AuthPayload | null {
  try {
    const token = extractBearerOrCookieToken(req);
    if (!token) return null;
    const secret = getJwtSecret();
    return jwt.verify(token, secret) as AuthPayload;
  } catch {
    return null;
  }
}

export function requireAdmin(
  req: NextRequest
): { ok: true; payload: AuthPayload; supabaseAdmin: SupabaseClient } | { ok: false; response: NextResponse } {
  const payload = verifyRequestToken(req);
  if (!payload || payload.role !== 'admin') {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Không có quyền quản trị (Unauthorized)' }, { status: 401 }),
    };
  }
  return { ok: true, payload, supabaseAdmin: getSupabaseAdmin() };
}

export function requireAuth(
  req: NextRequest,
  allowedActors?: Array<'user' | 'helper' | 'admin'>
): { ok: true; payload: AuthPayload; supabaseAdmin: SupabaseClient } | { ok: false; response: NextResponse } {
  const payload = verifyRequestToken(req);
  if (!payload || !payload.sub) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Vui lòng đăng nhập để tiếp tục' }, { status: 401 }),
    };
  }
  if (allowedActors && payload.role !== 'admin') {
    const appMeta = (payload as unknown as { app_metadata?: { actorType?: 'user' | 'helper' | 'admin' } })
      ?.app_metadata;
    const actor = payload.actorType || appMeta?.actorType;
    if (actor && !allowedActors.includes(actor)) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Vai trò không hợp lệ cho thao tác này' }, { status: 403 }),
      };
    }
  }
  return { ok: true, payload, supabaseAdmin: getSupabaseAdmin() };
}

/**
 * Generates a ZegoCloud Token04 on the server using AES-128-CBC so ZEGO_SERVER_SECRET
 * never leaves the server. Compatible with ZegoUIKitPrebuilt.generateKitTokenForProduction.
 */
export function generateZegoToken04(
  appId: number,
  userId: string,
  secret: string,
  effectiveTimeInSeconds: number,
  payload = ''
): string {
  const secretBuf = Buffer.from(secret || '', 'utf8');
  const algoMap: Record<number, string> = {
    16: 'aes-128-cbc',
    24: 'aes-192-cbc',
    32: 'aes-256-cbc',
  };
  const algorithm = algoMap[secretBuf.length];
  if (!appId || !userId || !algorithm) {
    throw new Error('Invalid Zego configuration (secret must be 16, 24, or 32 bytes)');
  }

  const createTime = Math.floor(Date.now() / 1000);
  const tokenInfo = {
    app_id: appId,
    user_id: userId,
    nonce: crypto.randomInt(-2147483648, 2147483647),
    ctime: createTime,
    expire: createTime + effectiveTimeInSeconds,
    payload,
  };

  const ivBytes = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, secretBuf, ivBytes);
  cipher.setAutoPadding(true);

  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokenInfo), 'utf8'), cipher.final()]);

  const b1 = Buffer.alloc(8);
  b1.writeBigInt64BE(BigInt(tokenInfo.expire), 0);
  const b2 = Buffer.alloc(2);
  b2.writeUInt16BE(ivBytes.length, 0);
  const b3 = Buffer.alloc(2);
  b3.writeUInt16BE(encrypted.length, 0);

  const binary = Buffer.concat([b1, b2, ivBytes, b3, encrypted]);
  return '04' + binary.toString('base64');
}
