import assert from 'node:assert/strict';
import {
  buildVietQrUrl,
  computeBookingFinancials,
  haversineDistanceKm,
  hourToShiftSlot,
  normalizeBookingRow,
} from '../src/lib/domain';
import {
  deterministicUuidFromString,
  generateZegoToken04,
  hashPassword,
  normalizePhoneVN,
  signAdminJwt,
  signAppJwt,
  verifyPassword,
} from '../src/lib/server-auth';
import jwt from 'jsonwebtoken';

process.env.SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET || 'test-super-secret-jwt-key-32-chars!!';

// 1. Password hashing & verification
const pw = 'MatKhauDoiTac@2026';
const hashed = hashPassword(pw);
assert.ok(hashed.startsWith('scrypt$'), 'Hash must use scrypt prefix');
assert.equal(verifyPassword(pw, hashed), true, 'Valid password must verify');
assert.equal(verifyPassword('wrong-password', hashed), false, 'Wrong password must fail');
assert.equal(verifyPassword('legacy123', 'legacy123'), true, 'Legacy fallback must verify');

// 2. Phone normalization & deterministic UUID
assert.equal(normalizePhoneVN('+84 939 698 893'), '0939698893');
assert.equal(normalizePhoneVN('84939698893'), '0939698893');
assert.equal(normalizePhoneVN('939698893'), '0939698893');
const u1 = deterministicUuidFromString('firebase-uid-abc');
const u2 = deterministicUuidFromString('firebase-uid-abc');
assert.equal(u1, u2);
assert.match(u1, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);

// 3. JWT signing
const userJwt = signAppJwt({ uid: u1, actorType: 'user', phone: '0939698893' });
const decodedUser = jwt.verify(userJwt, process.env.SUPABASE_JWT_SECRET) as any;
assert.equal(decodedUser.sub, u1);
assert.equal(decodedUser.actorType, 'user');
assert.equal(decodedUser.role, 'authenticated');

const adminJwt = signAdminJwt();
const decodedAdmin = jwt.verify(adminJwt, process.env.SUPABASE_JWT_SECRET) as any;
assert.equal(decodedAdmin.role, 'admin');

// 4. Zego Token04 server-side generation
const secret32 = '12345678901234567890123456789012';
const zegoToken = generateZegoToken04(12345678, u1, secret32, 3600);
assert.ok(zegoToken.startsWith('04'), 'Zego Token04 must start with 04');
const rawBuf = Buffer.from(zegoToken.slice(2), 'base64');
assert.ok(rawBuf.length > 28, 'Token04 binary payload must exceed 28-byte header');

// 5. Financial math & VietQR
const fin = computeBookingFinancials(260000, 0.2);
assert.equal(fin.commissionAmount, 52000);
assert.equal(fin.helperPayout, 208000);
assert.equal(fin.charityAmount, 5200);
assert.equal(fin.pointsEarned, 26);

const qr = buildVietQrUrl(260000, 'SNT SNT123456');
assert.ok(qr.includes('amount=260000'));
assert.ok(qr.includes('SNT%20SNT123456'));

// 6. Geospatial & Shift matching
const dist = haversineDistanceKm(10.0452, 105.7469, 10.0552, 105.7569);
assert.ok(dist > 1.0 && dist < 2.0, `Expected ~1.56km, got ${dist}`);
assert.equal(hourToShiftSlot(7), '7h-9h');
assert.equal(hourToShiftSlot(14), '13h-15h');
assert.equal(hourToShiftSlot(20), '19h-21h');

// 7. Booking normalization (null-safe helper)
const normalized = normalizeBookingRow({
  id: '11111111-1111-4111-8111-111111111111',
  category_name: 'Dọn dẹp & Vệ sinh Tổng thể',
  package_name: 'Theo buổi (4h)',
  package_price: 260000,
  duration: '4 giờ',
  status: 'NEW',
  helper: null,
});
assert.ok(normalized);
assert.equal(normalized!.categoryName, 'Dọn dẹp & Vệ sinh Tổng thể');
assert.equal(normalized!.helper, null);
assert.equal(normalized!.bookingCode, 'SNT11111111');

console.log('ALL CORE DOMAIN & SECURITY ASSERTIONS PASSED!');
