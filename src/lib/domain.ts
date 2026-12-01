export type BookingStatus =
  | 'NEW'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'WAITING_ACCEPTANCE'
  | 'COMPLETED'
  | 'PAID'
  | 'CANCELED';

export type PaymentMethod = 'VIETQR' | 'CASH' | 'WALLET';
export type PaymentStatus = 'UNPAID' | 'PAID';

export interface ServiceCategory {
  id: string;
  name: string;
  desc: string;
  subServices: string[];
}

export interface ServicePricingItem {
  id: string;
  category_id: string;
  category_name: string;
  package_id: string;
  package_name: string;
  duration_hours: number;
  base_price: number;
  commission_rate: number;
  is_active?: boolean;
}

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'COOKING_DINING',
    name: 'Bếp nút & nấu ăn',
    desc: 'Lên thực đơn, Đi chợ, Nấu ăn, Vệ sinh bếp ăn',
    subServices: ['Lên thực đơn', 'Đi chợ', 'Nấu ăn', 'Vệ sinh bếp ăn'],
  },
  {
    id: 'CLEANING_GENERAL',
    name: 'Dọn dẹp & Vệ sinh Tổng thể',
    desc: '• Quét dọn, Lau sàn, Hút bụi, Dọn dẹp các phòng\n• Làm sạch chuyên sâu sofa, thảm, rèm, cửa kính\n• Giặt sấy quần áo, ủi đồ và sắp xếp ngăn nắp',
    subServices: [
      'Quét dọn, Lau sàn, Hút bụi cho toàn bộ ngôi nhà',
      'Dọn dẹp phòng khách, phòng ngủ',
      'Vệ sinh ghế sofa, thảm, rèm cửa',
      'Làm sạch cửa kính, ban công, bề mặt khó sạch',
      'Giặt sấy quần áo, Ủi đồ và gấp gọn',
      'Cất đồ vào tủ ngăn nắp',
    ],
  },
  {
    id: 'FAMILY_CARE',
    name: 'Chăm sóc con cái và người thân',
    desc: 'Trông trẻ, chăm sóc người lớn tuổi',
    subServices: ['Trông trẻ', 'Chăm sóc người lớn tuổi'],
  },
];

export const DEFAULT_SERVICE_PRICING: ServicePricingItem[] = [
  {
    id: 'CLEANING_GENERAL_HOURLY',
    category_id: 'CLEANING_GENERAL',
    category_name: 'Dọn dẹp & Vệ sinh Tổng thể',
    package_id: 'HOURLY',
    package_name: 'Theo giờ (2h)',
    duration_hours: 2,
    base_price: 140000,
    commission_rate: 0.2,
  },
  {
    id: 'CLEANING_GENERAL_HALF_DAY',
    category_id: 'CLEANING_GENERAL',
    category_name: 'Dọn dẹp & Vệ sinh Tổng thể',
    package_id: 'HALF_DAY',
    package_name: 'Theo buổi (4h)',
    duration_hours: 4,
    base_price: 260000,
    commission_rate: 0.2,
  },
  {
    id: 'CLEANING_GENERAL_FULL_DAY',
    category_id: 'CLEANING_GENERAL',
    category_name: 'Dọn dẹp & Vệ sinh Tổng thể',
    package_id: 'FULL_DAY',
    package_name: 'Theo ngày (8h)',
    duration_hours: 8,
    base_price: 480000,
    commission_rate: 0.18,
  },
  {
    id: 'COOKING_DINING_HOURLY',
    category_id: 'COOKING_DINING',
    category_name: 'Bếp nút & nấu ăn',
    package_id: 'HOURLY',
    package_name: 'Bữa cơm gia đình (2h)',
    duration_hours: 2,
    base_price: 160000,
    commission_rate: 0.2,
  },
  {
    id: 'COOKING_DINING_HALF_DAY',
    category_id: 'COOKING_DINING',
    category_name: 'Bếp nút & nấu ăn',
    package_id: 'HALF_DAY',
    package_name: 'Đi chợ + Nấu ăn (4h)',
    duration_hours: 4,
    base_price: 290000,
    commission_rate: 0.2,
  },
  {
    id: 'FAMILY_CARE_HALF_DAY',
    category_id: 'FAMILY_CARE',
    category_name: 'Chăm sóc con cái và người thân',
    package_id: 'HALF_DAY',
    package_name: 'Theo buổi (4h)',
    duration_hours: 4,
    base_price: 300000,
    commission_rate: 0.18,
  },
  {
    id: 'FAMILY_CARE_FULL_DAY',
    category_id: 'FAMILY_CARE',
    category_name: 'Chăm sóc con cái và người thân',
    package_id: 'FULL_DAY',
    package_name: 'Cả ngày (8h)',
    duration_hours: 8,
    base_price: 550000,
    commission_rate: 0.18,
  },
];

export const SHIFT_SLOTS = [
  '7h-9h',
  '9h-11h',
  '11h-13h',
  '13h-15h',
  '15h-17h',
  '17h-19h',
  '19h-21h',
] as const;

export const VIETNAM_CITIES_PRESETS = [
  { label: 'TP. Cần Thơ (Trung tâm Ninh Kiều)', lat: 10.0452, lng: 105.7469 },
  { label: 'TP. Sóc Trăng', lat: 9.6037, lng: 105.9800 },
  { label: 'TP. Hồ Chí Minh (Quận 1)', lat: 10.7769, lng: 106.7009 },
  { label: 'TP. Hà Nội (Hoàn Kiếm)', lat: 21.0285, lng: 105.8542 },
];

export const SEPAY_BANK_CONFIG = {
  bankBin: 'MB',
  accountNumber: '066969996666',
  accountName: 'CONG TY TNHH MTV GPTT TRUC TUYEN SOC TRANG',
};

export function buildVietQrUrl(amount: number, transferContent: string): string {
  const safeAmount = Math.max(0, Math.round(amount));
  const encodedInfo = encodeURIComponent(transferContent);
  const encodedName = encodeURIComponent(SEPAY_BANK_CONFIG.accountName);
  return `https://img.vietqr.io/image/${SEPAY_BANK_CONFIG.bankBin}-${SEPAY_BANK_CONFIG.accountNumber}-compact2.png?amount=${safeAmount}&addInfo=${encodedInfo}&accountName=${encodedName}`;
}

export function hourToShiftSlot(hour: number): string {
  if (hour >= 7 && hour < 9) return '7h-9h';
  if (hour >= 9 && hour < 11) return '9h-11h';
  if (hour >= 11 && hour < 13) return '11h-13h';
  if (hour >= 13 && hour < 15) return '13h-15h';
  if (hour >= 15 && hour < 17) return '15h-17h';
  if (hour >= 17 && hour < 19) return '17h-19h';
  if (hour >= 19 && hour <= 22) return '19h-21h';
  return '9h-11h';
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatVietnameseDateTime(dateString: string): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  let hour = d.getHours();
  const minute = d.getMinutes().toString().padStart(2, '0');
  const period = hour >= 12 ? 'Chiều' : 'Sáng';
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  return `${day}/${month}/${year} ${hour}:${minute} ${period}`;
}

export function formatVnd(amount: number | null | undefined): string {
  return `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')}đ`;
}

export function computeBookingFinancials(
  grossAmount: number,
  commissionRate = 0.2
): {
  grossAmount: number;
  commissionAmount: number;
  helperPayout: number;
  charityAmount: number;
  pointsEarned: number;
} {
  const safeGross = Math.max(0, Math.round(grossAmount));
  const safeRate = Math.min(0.5, Math.max(0, commissionRate));
  const commissionAmount = Math.round(safeGross * safeRate);
  const helperPayout = safeGross - commissionAmount;
  const charityAmount = Math.round(safeGross * 0.02);
  const pointsEarned = Math.floor(safeGross / 10000);
  return {
    grossAmount: safeGross,
    commissionAmount,
    helperPayout,
    charityAmount,
    pointsEarned,
  };
}

export interface AppUser {
  id: string;
  name: string;
  phone: string;
  gender?: string;
  points?: number;
  charity_amount?: number;
  jobs_created?: number;
  referrals_count?: number;
  reputation_score?: number;
  default_address?: string;
  default_lat?: number;
  default_lng?: number;
}

export interface AppHelper {
  id: string;
  name: string;
  phone?: string;
  avatar_url?: string;
  rating?: number;
  jobs_completed?: number;
  is_online?: boolean;
  auto_accept?: boolean;
  is_priority?: boolean;
  skills?: string[];
  current_lat?: number;
  current_lng?: number;
  distanceKm?: number | null;
  availableShifts?: string[];
  training_passed?: boolean;
  insurance_active?: boolean;
  level?: string;
  reward_points?: number;
  bank_name?: string;
  bank_account_number?: string;
  bank_account_name?: string;
}

export interface BookingView {
  id: string;
  bookingCode: string;
  userId?: string | null;
  helperId?: string | null;
  categoryId: string;
  categoryName: string;
  subServices: string[];
  packageId: string;
  packageName: string;
  packagePrice: number;
  address: string;
  latitude: number | null;
  longitude: number | null;
  date: string;
  duration: string;
  status: BookingStatus;
  scheduledTime: string | null;
  startTime?: number;
  endTime?: number;
  actualMinutes?: number;
  calculatedHours?: number;
  discountAmount: number;
  promoCode: string | null;
  finalPrice: number;
  commissionRate: number;
  commissionAmount: number;
  helperPayout: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cancelReason: string | null;
  ratingScore: number | null;
  ratingComment: string | null;
  beforePhotos: string[];
  afterPhotos: string[];
  createdAt?: string;
  helper: {
    id: string;
    name: string;
    avatar: string;
    rating: number;
    jobs: number;
    phone: string;
    trainingPassed: boolean;
    insuranceActive: boolean;
  } | null;
  user: {
    id: string;
    name: string;
    phone: string;
  } | null;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  is_read?: boolean;
  created_at?: string;
}

export interface PromotionItem {
  id?: string;
  campaign_name: string;
  content?: string;
  discount_code?: string;
}

export interface MarketingSettings {
  promo_video_url?: string;
  promo_banner?: string;
  promo_image_url?: string;
  helper_promo_msg?: string;
}

export interface RewardCatalogItem {
  id: string;
  title: string;
  description?: string;
  points_cost: number;
  voucher_value?: number;
  badge_emoji?: string;
}

export interface RewardRedemptionItem {
  id: string;
  voucher_code?: string;
  reward_catalog?: { title?: string } | null;
}

export interface InsuranceClaimView {
  id: string;
  claim_code: string;
  incident_type: string;
  description: string;
  status: string;
  approved_amount: number;
}

export interface InsurancePolicyView {
  policy_number?: string;
  status?: string;
  coverage_accident_vnd?: number;
  coverage_property_vnd?: number;
}

export interface TrainingModuleView {
  id: string;
  title: string;
  category_name: string;
  description?: string;
  sop_steps?: string[];
  quiz_questions?: Array<{ q: string; options: string[]; answer?: number }>;
  passing_score: number;
  reward_points: number;
  progress?: { score: number; passed: boolean } | null;
}

export interface WalletDataView {
  wallet?: {
    balance?: number;
    today_earnings?: number;
    total_earnings?: number;
    min_required_balance?: number;
  };
  bankInfo?: {
    bank_name?: string;
    bank_account_number?: string;
    bank_account_name?: string;
  } | null;
  transactions?: Array<{
    id: string;
    type: string;
    amount: number;
    balance_after: number;
    status: string;
    reference_code?: string | null;
    note?: string | null;
    created_at: string;
  }>;
  topupCode?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeBookingRow(row: any): BookingView | null {
  if (!row) return null;
  const helperObj = row.helper || row.helpers || null;
  const userObj = row.user || row.users || null;
  return {
    id: row.id,
    bookingCode: row.booking_code || `SNT${String(row.id).replace(/-/g, '').slice(0, 8).toUpperCase()}`,
    userId: row.user_id,
    helperId: row.helper_id,
    categoryId: row.category_id || '',
    categoryName: row.category_name || 'Dịch vụ',
    subServices: Array.isArray(row.sub_services) ? row.sub_services : [],
    packageId: row.package_id || '',
    packageName: row.package_name || '',
    packagePrice: Number(row.package_price || 0),
    address: row.address || '',
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    date: row.date || '',
    duration: row.duration || '',
    status: (row.status || 'NEW') as BookingStatus,
    scheduledTime: row.scheduled_time || null,
    startTime: row.start_time ? Number(row.start_time) : undefined,
    endTime: row.end_time ? Number(row.end_time) : undefined,
    actualMinutes: row.actual_minutes ?? undefined,
    calculatedHours: row.calculated_hours ?? undefined,
    discountAmount: Number(row.discount_amount || 0),
    promoCode: row.promo_code || null,
    finalPrice: row.final_price ?? row.package_price ?? 0,
    commissionRate: Number(row.commission_rate ?? 0.2),
    commissionAmount: Number(row.commission_amount ?? 0),
    helperPayout: Number(row.helper_payout ?? 0),
    paymentMethod: (row.payment_method || 'VIETQR') as PaymentMethod,
    paymentStatus: (row.payment_status || 'UNPAID') as PaymentStatus,
    cancelReason: row.cancel_reason || null,
    ratingScore: row.rating_score ?? null,
    ratingComment: row.rating_comment || null,
    beforePhotos: Array.isArray(row.before_photos) ? row.before_photos : [],
    afterPhotos: Array.isArray(row.after_photos) ? row.after_photos : [],
    createdAt: row.created_at,
    helper: helperObj
      ? {
          id: helperObj.id,
          name: helperObj.name || 'Đối tác',
          avatar: helperObj.avatar_url || '👩',
          rating: helperObj.rating ?? 5.0,
          jobs: helperObj.jobs_completed ?? 0,
          phone: helperObj.phone || '',
          trainingPassed: Boolean(helperObj.training_passed),
          insuranceActive: helperObj.insurance_active !== false,
        }
      : null,
    user: userObj
      ? {
          id: userObj.id,
          name: userObj.name || 'Khách hàng',
          phone: userObj.phone || '',
        }
      : null,
  };
}
