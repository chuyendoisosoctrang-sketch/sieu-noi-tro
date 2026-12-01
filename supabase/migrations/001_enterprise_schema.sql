-- ============================================================================
-- SIÊU NỘI TRỢ - ENTERPRISE PRODUCTION SCHEMA (bTaskee-Grade Operations)
-- Idempotent migration for Supabase PostgreSQL + PostGIS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. USERS (Khách hàng)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  firebase_uid TEXT UNIQUE,
  name TEXT NOT NULL DEFAULT 'Khách hàng',
  phone TEXT NOT NULL,
  gender TEXT DEFAULT '',
  avatar_url TEXT,
  points INTEGER DEFAULT 0,
  charity_amount INTEGER DEFAULT 0,
  jobs_created INTEGER DEFAULT 0,
  referrals_count INTEGER DEFAULT 0,
  referred_by TEXT,
  vouchers_used INTEGER DEFAULT 0,
  total_spent INTEGER DEFAULT 0,
  reputation_score INTEGER DEFAULT 100,
  is_banned BOOLEAN DEFAULT false,
  default_address TEXT,
  default_lat DOUBLE PRECISION,
  default_lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT,
  ADD COLUMN IF NOT EXISTS gender TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS charity_amount INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS jobs_created INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS referrals_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS referred_by TEXT,
  ADD COLUMN IF NOT EXISTS vouchers_used INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_spent INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reputation_score INTEGER DEFAULT 100,
  ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS default_address TEXT,
  ADD COLUMN IF NOT EXISTS default_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS default_lng DOUBLE PRECISION;

-- 2. HELPERS (Đối tác / Tasker)
CREATE TABLE IF NOT EXISTS helpers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT,
  rating DOUBLE PRECISION DEFAULT 5.0,
  rating_count INTEGER DEFAULT 0,
  jobs_completed INTEGER DEFAULT 0,
  avatar_url TEXT DEFAULT '👩',
  is_online BOOLEAN DEFAULT true,
  auto_accept BOOLEAN DEFAULT true,
  is_banned BOOLEAN DEFAULT false,
  is_priority BOOLEAN DEFAULT false,
  skills JSONB DEFAULT '[]'::jsonb,
  service_radius_km DOUBLE PRECISION DEFAULT 10.0,
  current_lat DOUBLE PRECISION,
  current_lng DOUBLE PRECISION,
  location_updated_at TIMESTAMPTZ,
  level TEXT DEFAULT 'STANDARD',
  reward_points INTEGER DEFAULT 0,
  training_passed BOOLEAN DEFAULT false,
  insurance_active BOOLEAN DEFAULT true,
  insurance_policy_no TEXT,
  identity_card_front TEXT,
  identity_card_back TEXT,
  bank_name TEXT,
  bank_account_number TEXT,
  bank_account_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE helpers
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS auto_accept BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_priority BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS service_radius_km DOUBLE PRECISION DEFAULT 10.0,
  ADD COLUMN IF NOT EXISTS current_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS current_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS level TEXT DEFAULT 'STANDARD',
  ADD COLUMN IF NOT EXISTS reward_points INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS training_passed BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS insurance_active BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS insurance_policy_no TEXT,
  ADD COLUMN IF NOT EXISTS identity_card_front TEXT,
  ADD COLUMN IF NOT EXISTS identity_card_back TEXT,
  ADD COLUMN IF NOT EXISTS bank_name TEXT,
  ADD COLUMN IF NOT EXISTS bank_account_number TEXT,
  ADD COLUMN IF NOT EXISTS bank_account_name TEXT;

-- 3. HELPER VERIFICATIONS & CREDENTIALS (eKYC & Auth)
CREATE TABLE IF NOT EXISTS helper_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  helper_id UUID REFERENCES helpers(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  id_number VARCHAR(20) NOT NULL,
  skills JSONB DEFAULT '[]'::jsonb,
  id_front_url TEXT,
  id_back_url TEXT,
  status VARCHAR(20) DEFAULT 'PENDING',
  reject_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE helper_verifications
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS reject_reason TEXT;

CREATE TABLE IF NOT EXISTS helper_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  helper_id UUID UNIQUE REFERENCES helpers(id) ON DELETE CASCADE,
  phone TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS helper_credentials_helper_id_uidx ON helper_credentials (helper_id);
CREATE UNIQUE INDEX IF NOT EXISTS helper_credentials_phone_uidx ON helper_credentials (phone);

-- 4. HELPER SCHEDULES (Thay thế helper_schedules.json)
CREATE TABLE IF NOT EXISTS helper_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  helper_id UUID NOT NULL REFERENCES helpers(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  busy_shifts JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (helper_id, work_date)
);

-- 5. HELPER STATS & WALLETS (Tài chính khép kín)
CREATE TABLE IF NOT EXISTS helper_stats (
  id UUID PRIMARY KEY REFERENCES helpers(id) ON DELETE CASCADE,
  today_earnings INTEGER DEFAULT 0,
  total_earnings INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS helper_wallets (
  helper_id UUID PRIMARY KEY REFERENCES helpers(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0,
  escrow_balance INTEGER NOT NULL DEFAULT 0,
  min_required_balance INTEGER NOT NULL DEFAULT 100000,
  today_earnings INTEGER NOT NULL DEFAULT 0,
  month_earnings INTEGER NOT NULL DEFAULT 0,
  total_earnings INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SERVICE PRICING & MARKETING
CREATE TABLE IF NOT EXISTS service_pricing (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  category_name TEXT NOT NULL,
  package_id TEXT NOT NULL,
  package_name TEXT NOT NULL,
  duration_hours DOUBLE PRECISION NOT NULL,
  base_price INTEGER NOT NULL,
  commission_rate DOUBLE PRECISION NOT NULL DEFAULT 0.20,
  is_active BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  id TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_name TEXT NOT NULL,
  content TEXT,
  discount_code TEXT UNIQUE,
  discount_amount INTEGER DEFAULT 50000,
  min_order_amount INTEGER DEFAULT 0,
  target_audience TEXT DEFAULT 'ALL',
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE promotions
  ADD COLUMN IF NOT EXISTS discount_amount INTEGER DEFAULT 50000,
  ADD COLUMN IF NOT EXISTS min_order_amount INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'promotions' AND indexdef ILIKE '%(discount_code)%'
  ) THEN
    CREATE UNIQUE INDEX promotions_discount_code_uidx ON promotions (discount_code);
  END IF;
EXCEPTION WHEN others THEN
  RAISE NOTICE 'Skipped unique index on promotions.discount_code: %', SQLERRM;
END $$;

CREATE TABLE IF NOT EXISTS price_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  target_type TEXT NOT NULL,
  old_price INTEGER NOT NULL,
  new_price INTEGER NOT NULL,
  reason TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. BOOKINGS (Đơn hàng)
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_code TEXT UNIQUE,
  user_id UUID REFERENCES users(id),
  helper_id UUID REFERENCES helpers(id),
  category_id TEXT,
  category_name TEXT NOT NULL,
  sub_services JSONB DEFAULT '[]'::jsonb,
  package_id TEXT,
  package_name TEXT NOT NULL,
  package_price INTEGER NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  date TEXT,
  start_time BIGINT,
  end_time BIGINT,
  duration TEXT NOT NULL,
  status TEXT DEFAULT 'NEW',
  scheduled_time TIMESTAMPTZ,
  actual_minutes INTEGER,
  calculated_hours DOUBLE PRECISION,
  discount_amount INTEGER DEFAULT 0,
  promo_code TEXT,
  final_price INTEGER,
  commission_rate DOUBLE PRECISION DEFAULT 0.20,
  commission_amount INTEGER DEFAULT 0,
  helper_payout INTEGER DEFAULT 0,
  payment_method TEXT DEFAULT 'VIETQR',
  payment_status TEXT DEFAULT 'UNPAID',
  cancel_reason TEXT,
  canceled_by TEXT,
  checkin_lat DOUBLE PRECISION,
  checkin_lng DOUBLE PRECISION,
  before_photos JSONB DEFAULT '[]'::jsonb,
  after_photos JSONB DEFAULT '[]'::jsonb,
  rating_score INTEGER,
  rating_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS booking_code TEXT,
  ADD COLUMN IF NOT EXISTS category_id TEXT,
  ADD COLUMN IF NOT EXISTS sub_services JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS package_id TEXT,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS actual_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS discount_amount INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS promo_code TEXT,
  ADD COLUMN IF NOT EXISTS commission_rate DOUBLE PRECISION DEFAULT 0.20,
  ADD COLUMN IF NOT EXISTS commission_amount INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS helper_payout INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'VIETQR',
  ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'UNPAID',
  ADD COLUMN IF NOT EXISTS cancel_reason TEXT,
  ADD COLUMN IF NOT EXISTS canceled_by TEXT,
  ADD COLUMN IF NOT EXISTS checkin_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS checkin_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS before_photos JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS after_photos JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS rating_score INTEGER,
  ADD COLUMN IF NOT EXISTS rating_comment TEXT;

ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('NEW', 'SCHEDULED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE', 'COMPLETED', 'PAID', 'CANCELED'));
CREATE UNIQUE INDEX IF NOT EXISTS bookings_booking_code_uidx ON bookings (booking_code);

-- 8. WALLET TRANSACTIONS (Sổ cái tài chính)
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  helper_id UUID NOT NULL REFERENCES helpers(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('TOPUP', 'COMMISSION_FEE', 'BOOKING_PAYOUT', 'WITHDRAWAL', 'BONUS', 'PENALTY', 'INSURANCE_FEE')),
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('PENDING', 'COMPLETED', 'REJECTED')),
  reference_code TEXT,
  note TEXT,
  bank_info JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. MESSAGES & NOTIFICATIONS
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  sender_id TEXT,
  text TEXT NOT NULL,
  time TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_sender_check;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS sender_id TEXT;
ALTER TABLE messages ADD CONSTRAINT messages_sender_check
  CHECK (sender IN ('CLIENT', 'HELPER', 'ADMIN', 'user', 'helper', 'admin'));

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  helper_id UUID REFERENCES helpers(id) ON DELETE CASCADE,
  target_role TEXT DEFAULT 'CLIENT',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'INFO',
  is_read BOOLEAN DEFAULT false,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS helper_id UUID REFERENCES helpers(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS target_role TEXT DEFAULT 'CLIENT',
  ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'INFO',
  ADD COLUMN IF NOT EXISTS metadata JSONB;

-- 10. TRAINING & CERTIFICATION (Đào tạo chuẩn bTaskee Academy)
CREATE TABLE IF NOT EXISTS training_modules (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category_name TEXT NOT NULL,
  description TEXT,
  video_url TEXT,
  sop_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  quiz_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  passing_score INTEGER NOT NULL DEFAULT 80,
  reward_points INTEGER NOT NULL DEFAULT 50,
  is_required BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS helper_training_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  helper_id UUID NOT NULL REFERENCES helpers(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL REFERENCES training_modules(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (helper_id, module_id)
);

-- 11. INSURANCE POLICIES & CLAIMS (Bảo hiểm khép kín)
CREATE TABLE IF NOT EXISTS insurance_policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  helper_id UUID UNIQUE NOT NULL REFERENCES helpers(id) ON DELETE CASCADE,
  policy_number TEXT UNIQUE NOT NULL,
  provider_name TEXT NOT NULL DEFAULT 'Bảo hiểm Đối tác SNT Care',
  coverage_accident_vnd INTEGER NOT NULL DEFAULT 50000000,
  coverage_property_vnd INTEGER NOT NULL DEFAULT 20000000,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'EXPIRED')),
  valid_from TIMESTAMPTZ DEFAULT NOW(),
  valid_until TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 year'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS insurance_claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_code TEXT UNIQUE NOT NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  helper_id UUID REFERENCES helpers(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  reporter_role TEXT NOT NULL CHECK (reporter_role IN ('HELPER', 'CLIENT')),
  incident_type TEXT NOT NULL CHECK (incident_type IN ('ACCIDENT', 'PROPERTY_DAMAGE', 'DISPUTE', 'OTHER')),
  description TEXT NOT NULL,
  claim_amount INTEGER NOT NULL DEFAULT 0,
  approved_amount INTEGER DEFAULT 0,
  evidence_urls JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'REVIEWING', 'APPROVED', 'REJECTED', 'PAID')),
  admin_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. REWARD CATALOG & REDEMPTIONS (bReward)
CREATE TABLE IF NOT EXISTS reward_catalog (
  id TEXT PRIMARY KEY,
  target_role TEXT NOT NULL CHECK (target_role IN ('CLIENT', 'HELPER')),
  title TEXT NOT NULL,
  description TEXT,
  points_cost INTEGER NOT NULL,
  voucher_value INTEGER DEFAULT 0,
  badge_emoji TEXT DEFAULT '🎁',
  is_active BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS reward_redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reward_id TEXT NOT NULL REFERENCES reward_catalog(id),
  target_role TEXT NOT NULL CHECK (target_role IN ('CLIENT', 'HELPER')),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  helper_id UUID REFERENCES helpers(id) ON DELETE CASCADE,
  points_spent INTEGER NOT NULL,
  voucher_code TEXT,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SEED DEFAULT CONFIGURATION (Idempotent)
-- ============================================================================

INSERT INTO service_pricing (id, category_id, category_name, package_id, package_name, duration_hours, base_price, commission_rate)
VALUES
  ('CLEANING_GENERAL_HOURLY', 'CLEANING_GENERAL', 'Dọn dẹp & Vệ sinh Tổng thể', 'HOURLY', 'Theo giờ (2h)', 2, 140000, 0.20),
  ('CLEANING_GENERAL_HALF_DAY', 'CLEANING_GENERAL', 'Dọn dẹp & Vệ sinh Tổng thể', 'HALF_DAY', 'Theo buổi (4h)', 4, 260000, 0.20),
  ('CLEANING_GENERAL_FULL_DAY', 'CLEANING_GENERAL', 'Dọn dẹp & Vệ sinh Tổng thể', 'FULL_DAY', 'Theo ngày (8h)', 8, 480000, 0.18),
  ('COOKING_DINING_HOURLY', 'COOKING_DINING', 'Bếp nút & nấu ăn', 'HOURLY', 'Bữa cơm gia đình (2h)', 2, 160000, 0.20),
  ('COOKING_DINING_HALF_DAY', 'COOKING_DINING', 'Bếp nút & nấu ăn', 'HALF_DAY', 'Đi chợ + Nấu ăn (4h)', 4, 290000, 0.20),
  ('FAMILY_CARE_HALF_DAY', 'FAMILY_CARE', 'Chăm sóc con cái và người thân', 'HALF_DAY', 'Theo buổi (4h)', 4, 300000, 0.18),
  ('FAMILY_CARE_FULL_DAY', 'FAMILY_CARE', 'Chăm sóc con cái và người thân', 'FULL_DAY', 'Cả ngày (8h)', 8, 550000, 0.18)
ON CONFLICT (id) DO NOTHING;

INSERT INTO promotions (campaign_name, content, discount_code, discount_amount, min_order_amount, target_audience, is_active)
SELECT 'Chào bạn mới SNT50K', 'Giảm ngay 50.000đ cho đơn đầu tiên', 'SNT50K', 50000, 120000, 'CLIENT', true
WHERE NOT EXISTS (SELECT 1 FROM promotions WHERE discount_code = 'SNT50K');

INSERT INTO promotions (campaign_name, content, discount_code, discount_amount, min_order_amount, target_audience, is_active)
SELECT 'Giờ vàng nội trợ SNT30K', 'Giảm 30.000đ khi đặt dọn dẹp khung giờ 13h-16h', 'SNT30K', 30000, 100000, 'CLIENT', true
WHERE NOT EXISTS (SELECT 1 FROM promotions WHERE discount_code = 'SNT30K');

INSERT INTO training_modules (id, title, category_name, description, sop_steps, quiz_questions, passing_score, reward_points, is_required, sort_order)
VALUES
  (
    'MOD_SOP_CLEANING',
    'Quy trình Vệ sinh Nhà cửa Chuẩn 5 Sao',
    'Dọn dẹp & Vệ sinh Tổng thể',
    'Nắm vững quy tắc dọn từ trên xuống dưới, từ trong ra ngoài và phân loại khăn lau theo khu vực.',
    '["Bước 1: Chào hỏi khách, xác nhận phạm vi công việc & kiểm tra tài sản dễ vỡ.", "Bước 2: Thu gom rác, phân loại đồ đạc, dọn từ trên cao xuống mặt sàn.", "Bước 3: Dùng khăn riêng cho Bếp - Phòng ngủ - Nhà vệ sinh.", "Bước 4: Chụp ảnh nghiệm thu trước & sau khi làm, mời khách kiểm tra."]'::jsonb,
    '[
      {"q": "Nguyên tắc lau dọn chuẩn xác nhất là gì?", "options": ["Từ dưới lên trên", "Từ trên xuống dưới, từ trong ra ngoài", "Lau sàn trước rồi lau kính"], "answer": 1},
      {"q": "Có nên dùng chung khăn lau toilet cho bàn bếp không?", "options": ["Không bao giờ, phải tách riêng khăn theo màu/khu vực", "Có thể nếu giặt lại với nước"], "answer": 0},
      {"q": "Khi phát hiện đồ vật giá trị hoặc dễ vỡ bị nứt trước khi làm, đối tác cần làm gì?", "options": ["Im lặng dọn tiếp", "Chụp ảnh và báo ngay cho khách hàng/Tổng đài trước khi thao tác"], "answer": 1}
    ]'::jsonb,
    80, 100, true, 1
  ),
  (
    'MOD_SOP_COOKING',
    'An toàn Thực phẩm & Đi chợ Thông minh',
    'Bếp nút & nấu ăn',
    'Lựa chọn thực phẩm tươi sạch, sơ chế riêng thực phẩm sống - chín và vệ sinh bếp sau nấu.',
    '["Bước 1: Chốt thực đơn & ngân sách đi chợ với khách qua chat.", "Bước 2: Chụp hóa đơn đi chợ gửi khách minh bạch.", "Bước 3: Tách riêng thớt/dao đồ sống và đồ chín.", "Bước 4: Rửa chén bát, lau bếp gas/từ sạch sẽ trước khi kết thúc."]'::jsonb,
    '[
      {"q": "Khi đi chợ hộ khách hàng, đối tác cần đảm bảo điều gì?", "options": ["Giữ lại hóa đơn/chụp ảnh báo giá minh bạch", "Tự ước lượng không cần báo"], "answer": 0},
      {"q": "Thớt dùng cho thịt sống và rau ăn sống nên xử lý thế nào?", "options": ["Dùng chung một mặt", "Dùng 2 thớt riêng biệt hoặc rửa sạch khử trùng kỹ"], "answer": 1}
    ]'::jsonb,
    80, 100, false, 2
  ),
  (
    'MOD_SAFETY_INSURANCE',
    'An toàn Lao động, Giao tiếp & Bảo hiểm SNT Care',
    'Chăm sóc con cái và người thân',
    'Quy tắc ứng xử chuyên nghiệp, bảo mật thông tin khách hàng và quy trình xử lý sự cố bảo hiểm.',
    '["Tuyệt đối không tự ý nhận tiền ngoài hệ thống hoặc trao đổi lịch riêng trái quy định.", "Không sử dụng chất tẩy rửa mạnh không rõ nguồn gốc lên bề mặt đá/gỗ cao cấp.", "Khi có sự cố tai nạn/hư hỏng tài sản, giữ nguyên hiện trường, chụp ảnh và gửi yêu cầu Bảo hiểm ngay trên app."]'::jsonb,
    '[
      {"q": "Khi xảy ra sự cố vỡ đồ ngoài ý muốn tại nhà khách, bước đầu tiên là gì?", "options": ["Tự ý bỏ về", "Báo ngay cho khách, chụp ảnh hiện trường và gửi yêu cầu Bảo hiểm trên app"], "answer": 1},
      {"q": "Việc nhận khách ngoài (cắt cầu) ảnh hưởng thế nào?", "options": ["Mất quyền lợi bảo hiểm SNT Care và bị khóa tài khoản", "Không ảnh hưởng gì"], "answer": 0}
    ]'::jsonb,
    100, 150, true, 3
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO reward_catalog (id, target_role, title, description, points_cost, voucher_value, badge_emoji)
VALUES
  ('REW_CLIENT_50K', 'CLIENT', 'Voucher Giảm 50.000đ', 'Áp dụng cho mọi dịch vụ Siêu Nội Trợ', 500, 50000, '🎫'),
  ('REW_CLIENT_100K', 'CLIENT', 'Voucher Giảm 100.000đ', 'Áp dụng cho gói Theo buổi / Theo ngày', 900, 100000, '💎'),
  ('REW_HELPER_BONUS_50K', 'HELPER', 'Thưởng nóng +50.000đ vào Ví', 'Quy đổi điểm uy tín bReward thành tiền mặt vào ví', 300, 50000, '💰'),
  ('REW_HELPER_UNIFORM', 'HELPER', 'Bộ đồng phục & Dụng cụ SNT Pro', 'Áo đồng phục + Bộ khăn microfiber 4 màu', 500, 0, '👕')
ON CONFLICT (id) DO NOTHING;

-- Enable RLS safely (Backend service_role bypasses; Client policies protect user rows)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE helpers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE helper_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE helper_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own profile" ON users;
CREATE POLICY "Users read own profile" ON users FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Anyone reads active helpers" ON helpers;
CREATE POLICY "Anyone reads active helpers" ON helpers FOR SELECT USING (is_banned = false);
DROP POLICY IF EXISTS "Users and helpers read own bookings" ON bookings;
CREATE POLICY "Users and helpers read own bookings" ON bookings FOR SELECT USING (auth.uid() = user_id OR auth.uid() = helper_id OR status = 'NEW');
DROP POLICY IF EXISTS "Participants read booking messages" ON messages;
CREATE POLICY "Participants read booking messages" ON messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM bookings WHERE bookings.id = messages.booking_id AND (bookings.user_id = auth.uid() OR bookings.helper_id = auth.uid()))
);
DROP POLICY IF EXISTS "Users read own notifications" ON notifications;
CREATE POLICY "Users read own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id OR auth.uid() = helper_id);
DROP POLICY IF EXISTS "Helpers read own wallet" ON helper_wallets;
CREATE POLICY "Helpers read own wallet" ON helper_wallets FOR SELECT USING (auth.uid() = helper_id);
DROP POLICY IF EXISTS "Helpers read own transactions" ON wallet_transactions;
CREATE POLICY "Helpers read own transactions" ON wallet_transactions FOR SELECT USING (auth.uid() = helper_id);
