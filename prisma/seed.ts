import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding Database...');

  // 1. Create a Client User
  const clientId = 'c0000000-0000-0000-0000-000000000001';
  await prisma.$executeRaw`
    INSERT INTO "User" (id, firebase_uid, name, phone, email, role, rating)
    VALUES (${clientId}, 'firebase-client-1', 'Nguyễn Văn Khách', '0901234567', 'khach@example.com', 'CLIENT', 5.0)
    ON CONFLICT (id) DO NOTHING;
  `;

  // 2. Create a Helper User
  const helperId = 'h0000000-0000-0000-0000-000000000001';
  await prisma.$executeRaw`
    INSERT INTO "User" (id, firebase_uid, name, phone, email, role, rating)
    VALUES (${helperId}, 'firebase-helper-1', 'Trần Thị Giúp Việc', '0912345678', 'giupviec@example.com', 'HELPER', 4.9)
    ON CONFLICT (id) DO NOTHING;
  `;

  // 3. Create Helper Profile with Geography Point
  // Landmark 81 is approx (Lng: 106.721, Lat: 10.795)
  // Let's place the helper nearby: (Lng: 106.73, Lat: 10.80)
  await prisma.$executeRaw`
    INSERT INTO "HelperProfile" (id, user_id, verification_status, services_offered, bio, current_location, balance)
    VALUES (
      gen_random_uuid(),
      ${helperId},
      'VERIFIED',
      ARRAY['CLEANING', 'COOKING'],
      'Tôi có 5 năm kinh nghiệm dọn dẹp nhà cửa và nấu ăn.',
      ST_SetSRID(ST_MakePoint(106.73, 10.80), 4326),
      0
    )
    ON CONFLICT (user_id) DO NOTHING;
  `;

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
