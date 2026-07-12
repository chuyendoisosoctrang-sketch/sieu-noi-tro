import fs from 'fs';

const filePath = 'd:\\Project\\sieu-noi-tro\\src\\app\\page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Ensure useSharedState is imported (it might already be)
if (!content.includes('import { useSharedState }')) {
  content = content.replace(
    "import { useState, useEffect } from 'react';",
    "import { useState, useEffect } from 'react';\nimport { useSharedState } from '@/hooks/useSharedState';"
  );
}

// Update Booking type
content = content.replace(
  `type Booking = {`,
  `export type Booking = {\n  startTime?: number;\n  endTime?: number;\n  calculatedHours?: number;\n  finalPrice?: number;`
);

// Update state definitions
content = content.replace(
  `const [chatMessages, setChatMessages] = useState([`,
  `const [chatMessages, setChatMessages] = useSharedState('shared_chat', [`
);

content = content.replace(
  `const [bookings, setBookings] = useState<Booking[]>([]);`,
  `const [bookings, setBookings] = useSharedState<Booking[]>('shared_bookings', []);`
);

// We need to sync stats for charity and jobs too? Yes, let's use shared state for stats
content = content.replace(
  `const [stats, setStats] = useState<RewardStats>({ points: 2450, charity: 0, jobs: 0 });`,
  `const [stats, setStats] = useSharedState<RewardStats>('shared_user_stats', { points: 2450, charity: 0, jobs: 0 });\n  const [helperEarnings, setHelperEarnings] = useSharedState<any>('shared_helper_earnings', { today: 450000, total: 4500000, daily: {} });`
);

// Modify the Payment logic (when user pays with QR)
// Search for QR payment success logic
const paymentLogicStr = `setBookings(bookings.map(x => x.id === selectedBookingId ? {...x, status: 'COMPLETED'} : x));
                  addNotification('Thanh toán thành công', 'Cảm ơn bạn đã sử dụng dịch vụ. Điểm thưởng và đóng góp từ thiện đã được cập nhật.');`;

const newPaymentLogicStr = `setBookings(bookings.map(x => x.id === selectedBookingId ? {...x, status: 'COMPLETED'} : x));
                  addNotification('Thanh toán thành công', 'Cảm ơn bạn đã sử dụng dịch vụ. Điểm thưởng và đóng góp từ thiện đã được cập nhật.');
                  
                  // Tự động cập nhật tiền vào ví đối tác
                  if (selectedPackage && selectedPackage.price) {
                    const price = selectedPackage.price;
                    const todayStr = new Date().toLocaleDateString('vi-VN');
                    setHelperEarnings(prev => ({
                      ...prev,
                      today: prev.today + price,
                      total: prev.total + price,
                      daily: {
                        ...prev.daily,
                        [todayStr]: (prev.daily[todayStr] || 0) + price
                      }
                    }));
                  }`;

content = content.replace(paymentLogicStr, newPaymentLogicStr);

fs.writeFileSync(filePath, content, 'utf8');
console.log('page.tsx updated with shared state');
