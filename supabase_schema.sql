-- CẢNH BÁO: CÁC LỆNH DROP NÀY SẼ XÓA TOÀN BỘ DỮ LIỆU CŨ TRONG BẢNG.
-- Giúp làm sạch môi trường để tránh lỗi xung đột cấu trúc.
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS helper_stats CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS helpers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Table: users (Khách hàng)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  points INTEGER DEFAULT 0,
  charity_amount INTEGER DEFAULT 0,
  jobs_created INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own data" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own data" ON users FOR UPDATE USING (auth.uid() = id);

-- 2. Table: helpers (Đối tác giúp việc)
CREATE TABLE helpers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  rating FLOAT DEFAULT 5.0,
  jobs_completed INTEGER DEFAULT 0,
  avatar_url TEXT,
  is_online BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE helpers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read helpers" ON helpers FOR SELECT USING (true);
CREATE POLICY "Helpers can update own data" ON helpers FOR UPDATE USING (auth.uid() = id);

-- 3. Table: bookings (Đơn đặt dịch vụ)
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  helper_id UUID REFERENCES helpers(id),
  category_name TEXT NOT NULL,
  package_name TEXT NOT NULL,
  package_price INTEGER NOT NULL,
  address TEXT,
  date TEXT,
  start_time BIGINT,
  end_time BIGINT,
  duration TEXT NOT NULL,
  status TEXT DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE', 'COMPLETED', 'PAID', 'CANCELED')),
  scheduled_time TIMESTAMP WITH TIME ZONE,
  calculated_hours FLOAT,
  final_price INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users and helpers can read bookings" ON bookings FOR SELECT USING (auth.uid() = user_id OR auth.uid() = helper_id);
CREATE POLICY "Users can create bookings" ON bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users and helpers can update bookings" ON bookings FOR UPDATE USING (auth.uid() = user_id OR auth.uid() = helper_id);

-- 4. Table: notifications (Thông báo)
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);

-- 5. Table: messages (Tin nhắn Chat)
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES bookings(id),
  sender TEXT NOT NULL CHECK (sender IN ('CLIENT', 'HELPER')),
  text TEXT NOT NULL,
  time TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read messages of their bookings" ON messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM bookings 
    WHERE bookings.id = messages.booking_id 
    AND (bookings.user_id = auth.uid() OR bookings.helper_id = auth.uid())
  )
);
CREATE POLICY "Users can insert messages" ON messages FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM bookings 
    WHERE bookings.id = booking_id 
    AND (bookings.user_id = auth.uid() OR bookings.helper_id = auth.uid())
  )
);

-- 6. Table: helper_stats
CREATE TABLE helper_stats (
  id UUID PRIMARY KEY REFERENCES helpers(id),
  today_earnings INTEGER DEFAULT 0,
  total_earnings INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE helper_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Helpers can read own stats" ON helper_stats FOR SELECT USING (auth.uid() = id);

-- 7. Bật realtime cho bảng bookings, messages, helper_stats
-- Lệnh dưới đây có thể lỗi nếu bảng đã tồn tại trong publication, bạn có thể bỏ qua dòng này nếu nó bị lỗi màu đỏ.
-- alter publication supabase_realtime add table bookings, messages, helper_stats;
