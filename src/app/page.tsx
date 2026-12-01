'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, setSupabaseToken } from '@/lib/supabase';
import { authFetch, clearAuthSession, decodeJwtPayload, getAuthToken } from '@/lib/client-auth';
import {
  AppHelper,
  AppNotification,
  AppUser,
  BookingView,
  DEFAULT_SERVICE_PRICING,
  InsuranceClaimView,
  MarketingSettings,
  PromotionItem,
  RewardCatalogItem,
  RewardRedemptionItem,
  SERVICE_CATEGORIES,
  ServicePricingItem,
  VIETNAM_CITIES_PRESETS,
  buildVietQrUrl,
  formatVnd,
} from '@/lib/domain';
import BookingChatModal from '@/components/BookingChatModal';
import {
  ChevronLeftIcon,
  CheckCircleIcon,
  UserGroupIcon,
  HomeIcon,
  BriefcaseIcon,
  HeartIcon,
  ClockIcon,
  CalendarDaysIcon,
  MapPinIcon,
  ChatBubbleLeftRightIcon,
  PhoneIcon,
  BellIcon,
  UserIcon,
  XMarkIcon,
  SparklesIcon,
  ShieldCheckIcon,
  ArrowRightOnRectangleIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';

export { formatVietnameseDateTime } from '@/lib/domain';

const getCategoryImage = (id: string) => {
  if (id === 'COOKING_DINING') return '/images/service-kitchen.jpg';
  if (id === 'FAMILY_CARE') return '/images/service-bedroom-care.jpg';
  return '/images/hero-clean-home.jpg';
};

const getCategoryIcon = (id: string) => {
  if (id === 'COOKING_DINING') return <BriefcaseIcon className="w-7 h-7 text-green-600" />;
  if (id === 'FAMILY_CARE') return <HeartIcon className="w-7 h-7 text-green-600" />;
  return <HomeIcon className="w-7 h-7 text-green-600" />;
};

const getGreeting = (name?: string, gender?: string) => {
  const hour = new Date().getHours();
  let timeOfDay = 'Chào buổi tối';
  if (hour >= 5 && hour < 11) timeOfDay = 'Chào buổi sáng';
  else if (hour >= 11 && hour < 14) timeOfDay = 'Chào buổi trưa';
  else if (hour >= 14 && hour < 18) timeOfDay = 'Chào buổi chiều';
  const title = gender === 'NAM' ? 'anh' : gender === 'NỮ' ? 'chị' : 'bạn';
  const shortName = name ? name.split(' ').pop() : '';
  return `${timeOfDay} ${title} ${shortName}!`.replace(' !', '!');
};

export default function CustomerApp() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pricingList, setPricingList] = useState<ServicePricingItem[]>(DEFAULT_SERVICE_PRICING);
  const [promotions, setPromotions] = useState<PromotionItem[]>([]);
  const [appSettings, setAppSettings] = useState<MarketingSettings>({});
  const [rewardCatalog, setRewardCatalog] = useState<RewardCatalogItem[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemptionItem[]>([]);
  const [claims, setClaims] = useState<InsuranceClaimView[]>([]);

  // Navigation & booking wizard states
  const [activeTab, setActiveTab] = useState<'HOME' | 'HISTORY' | 'NOTIFICATIONS' | 'PROFILE' | 'REWARDS'>('HOME');
  const [step, setStep] = useState<1 | 2 | 3 | 5>(1);
  const [category, setCategory] = useState('');
  const [selectedSubServices, setSelectedSubServices] = useState<string[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<ServicePricingItem | null>(null);
  const [scheduledTime, setScheduledTime] = useState('');
  const [minDateTime, setMinDateTime] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'VIETQR' | 'CASH'>('VIETQR');

  // Matching states
  const [isScanning, setIsScanning] = useState(false);
  const [dispatchMode, setDispatchMode] = useState<'AUTO' | 'PICK'>('AUTO');
  const [nearbyHelpers, setNearbyHelpers] = useState<AppHelper[]>([]);
  const [suggestedHelpers, setSuggestedHelpers] = useState<AppHelper[]>([]);
  const [selectedHelper, setSelectedHelper] = useState<AppHelper | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Checkout & modals
  const [checkoutBookingId, setCheckoutBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [chatBooking, setChatBooking] = useState<BookingView | null>(null);
  const [showCancelModal, setShowCancelModal] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('Thay đổi lịch cá nhân');
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showInsuranceModal, setShowInsuranceModal] = useState(false);
  const [claimForm, setClaimForm] = useState({
    bookingId: '',
    incidentType: 'PROPERTY_DAMAGE',
    description: '',
    claimAmount: '500000',
  });
  const [editProfileModal, setEditProfileModal] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadBookings = useCallback(async () => {
    const res = await authFetch('/api/bookings');
    if (res.ok) {
      const data = await res.json();
      setBookings(data.bookings || []);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    const res = await authFetch('/api/notifications');
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications || []);
    }
  }, []);

  const loadRewardsAndInsurance = useCallback(async () => {
    const [rewRes, insRes] = await Promise.all([
      authFetch('/api/rewards'),
      authFetch('/api/insurance'),
    ]);
    if (rewRes.ok) {
      const rData = await rewRes.json();
      setRewardCatalog(rData.catalog || []);
      setRedemptions(rData.redemptions || []);
    }
    if (insRes.ok) {
      const iData = await insRes.json();
      setClaims(iData.claims || []);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const token = getAuthToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      const payload = decodeJwtPayload<{ sub?: string; phone?: string; actorType?: string }>(token);
      if (!payload?.sub) {
        await clearAuthSession();
        router.replace('/login');
        return;
      }

      if (payload.actorType === 'helper') {
        router.replace('/helper');
        return;
      }

      await setSupabaseToken(token);

      const { data: userRow } = await supabase
        .from('users')
        .select('*')
        .eq('id', payload.sub)
        .maybeSingle();

      if (userRow) {
        setCurrentUser(userRow);
        setProfileNameInput(userRow.name || '');
        if (userRow.default_address) setLocationAddress(userRow.default_address);
        if (userRow.default_lat && userRow.default_lng) {
          setCoords({ lat: userRow.default_lat, lng: userRow.default_lng });
        }
      } else {
        setCurrentUser({ id: payload.sub, name: 'Khách hàng', phone: payload.phone || '', points: 0, charity_amount: 0, jobs_created: 0 });
      }

      const pricingRes = await fetch('/api/pricing');
      if (pricingRes.ok) {
        const pData = await pricingRes.json();
        setPricingList(pData.pricing || DEFAULT_SERVICE_PRICING);
        setPromotions(pData.promotions || []);
        setAppSettings(pData.marketing || {});
      }

      await Promise.all([loadBookings(), loadNotifications(), loadRewardsAndInsurance()]);
    };

    init();
  }, [router, loadBookings, loadNotifications, loadRewardsAndInsurance]);

  useEffect(() => {
    if (!currentUser?.id) return;

    const channel = supabase
      .channel(`client_realtime_${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings', filter: `user_id=eq.${currentUser.id}` },
        () => {
          loadBookings();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${currentUser.id}` },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id, loadBookings, loadNotifications]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinDateTime(
        new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      );
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const checkoutBooking = bookings.find((b) => b.id === checkoutBookingId) || null;

  const categoryPackages = pricingList.filter((p) => p.category_id === category);
  const activePackage = selectedPackage || categoryPackages[0] || DEFAULT_SERVICE_PRICING[0];

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showToast('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        if (!locationAddress.trim()) {
          setLocationAddress(
            `Vị trí GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
          );
        }
        showToast('Đã cập nhật tọa độ GPS hiện tại!');
      },
      () => {
        showToast('Không thể lấy GPS. Bạn có thể chọn khu vực hoặc nhập địa chỉ.');
      }
    );
  };

  const handleProceedToStep3 = async () => {
    setStep(3);
    setIsScanning(true);
    setSelectedHelper(null);
    setSuggestedHelpers([]);

    try {
      const catName = SERVICE_CATEGORIES.find((c) => c.id === category)?.name || '';
      const params = new URLSearchParams({
        categoryName: catName,
        scheduledTime,
      });
      if (coords) {
        params.set('lat', String(coords.lat));
        params.set('lng', String(coords.lng));
      }

      const res = await fetch(`/api/helpers/nearby?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setNearbyHelpers(data.helpers || []);
        setSuggestedHelpers(data.suggestedHelpers || []);
        if ((data.helpers || []).length > 0) {
          setDispatchMode('PICK');
        } else {
          setDispatchMode('AUTO');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setIsScanning(false), 900);
    }
  };

  const handleCreateBooking = async () => {
    if (bookingSubmitting) return;
    setBookingSubmitting(true);
    try {
      const catObj = SERVICE_CATEGORIES.find((c) => c.id === category);
      const res = await authFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: category,
          categoryName: catObj?.name || 'Dịch vụ',
          subServices: selectedSubServices,
          packageId: activePackage.package_id,
          packageName: activePackage.package_name,
          scheduledTime,
          address: locationAddress.trim(),
          latitude: coords?.lat ?? null,
          longitude: coords?.lng ?? null,
          helperId: dispatchMode === 'PICK' && selectedHelper ? selectedHelper.id : null,
          promoCode: promoCodeInput.trim() || null,
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Không thể đặt đơn');
        return;
      }

      await Promise.all([loadBookings(), loadNotifications()]);
      showToast(`Đã tạo đơn ${data.booking.bookingCode} thành công!`);
      setStep(1);
      setActiveTab('HISTORY');
      setSelectedSubServices([]);
      setPromoCodeInput('');
      setSelectedHelper(null);
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleConfirmAcceptance = async () => {
    if (!checkoutBooking) return;
    const res = await authFetch(`/api/bookings/${checkoutBooking.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        action: 'CONFIRM_ACCEPTANCE',
        rating,
        comment: ratingComment,
        payByCash: checkoutBooking.paymentMethod === 'CASH',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Không thể nghiệm thu');
      return;
    }

    await Promise.all([loadBookings(), loadNotifications()]);
    // Reload user stats
    if (currentUser?.id) {
      const { data: refreshed } = await supabase.from('users').select('*').eq('id', currentUser.id).maybeSingle();
      if (refreshed) setCurrentUser(refreshed);
    }

    showToast('Cảm ơn bạn đã nghiệm thu và đánh giá Đối tác!');
    setCheckoutBookingId(null);
    setStep(1);
    setActiveTab('HISTORY');
    setRating(5);
    setRatingComment('');
  };

  const handleCancelBooking = async () => {
    if (!showCancelModal) return;
    const res = await authFetch(`/api/bookings/${showCancelModal}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'CANCEL', reason: cancelReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Không thể hủy đơn');
      return;
    }
    setShowCancelModal(null);
    await Promise.all([loadBookings(), loadNotifications()]);
    showToast('Đã hủy đơn thành công.');
  };

  const handleRedeemReward = async (rewardId: string) => {
    const res = await authFetch('/api/rewards', {
      method: 'POST',
      body: JSON.stringify({ rewardId }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Không thể đổi quà');
      return;
    }
    setCurrentUser((prev) => (prev ? { ...prev, points: data.remainingPoints } : prev));
    await loadRewardsAndInsurance();
    showToast(
      data.voucherCode
        ? `Đổi thành công! Mã voucher của bạn: ${data.voucherCode}`
        : 'Đổi phần thưởng thành công!'
    );
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/insurance', {
      method: 'POST',
      body: JSON.stringify({
        bookingId: claimForm.bookingId || null,
        incidentType: claimForm.incidentType,
        description: claimForm.description,
        claimAmount: parseInt(claimForm.claimAmount || '0', 10) || 0,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Không thể gửi yêu cầu');
      return;
    }
    showToast(`Đã tiếp nhận hồ sơ bảo hiểm ${data.claim.claim_code}`);
    setClaimForm({ bookingId: '', incidentType: 'PROPERTY_DAMAGE', description: '', claimAmount: '500000' });
    await loadRewardsAndInsurance();
  };

  const handleLogout = async () => {
    await clearAuthSession();
    router.replace('/login');
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const statusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return { label: 'Đang tìm đối tác', cls: 'bg-sky-100 text-sky-700' };
      case 'SCHEDULED':
        return { label: 'Đã có đối tác', cls: 'bg-amber-100 text-amber-700' };
      case 'IN_PROGRESS':
        return { label: 'Đang làm việc', cls: 'bg-blue-100 text-blue-700' };
      case 'WAITING_ACCEPTANCE':
        return { label: 'Chờ nghiệm thu', cls: 'bg-purple-100 text-purple-700' };
      case 'CANCELED':
        return { label: 'Đã hủy', cls: 'bg-red-100 text-red-700' };
      default:
        return { label: 'Hoàn tất & Đã TT', cls: 'bg-emerald-100 text-emerald-700' };
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-gray-50 font-sans max-w-md mx-auto sm:border-x sm:border-gray-200 shadow-xl overflow-hidden relative z-0">
      <div className="absolute inset-0 bg-gray-50 overflow-hidden -z-20 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-72 h-72 bg-green-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-50" />
        <div className="absolute top-[20%] left-[-20%] w-72 h-72 bg-emerald-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-50" />
      </div>
      <div className="absolute top-0 inset-x-0 h-[34%] bg-gradient-to-b from-green-900 via-green-700 to-transparent -z-10" />

      {toastMsg && (
        <div className="absolute top-4 inset-x-4 z-[90] bg-gray-900/95 text-white px-4 py-3 rounded-2xl text-xs font-semibold shadow-2xl flex items-center justify-between gap-2">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="text-gray-400 hover:text-white">
            ✕
          </button>
        </div>
      )}

      {step > 1 && (
        <header className="flex items-center px-4 pt-5 pb-2 shrink-0">
          <button
            onClick={() => {
              if (step === 5) {
                setStep(1);
                setCheckoutBookingId(null);
              } else {
                setStep((prev) => (prev === 3 ? 2 : 1));
              }
            }}
            className="p-2 -ml-2 text-white hover:bg-white/20 transition bg-white/10 rounded-full backdrop-blur-md border border-white/20"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
          <h1 className="mx-auto text-lg font-bold text-white pr-8 tracking-tight">
            {step === 2 && 'Chi tiết dịch vụ'}
            {step === 3 && 'Điều phối đối tác'}
            {step === 5 && 'Nghiệm thu & Thanh toán'}
          </h1>
        </header>
      )}

      <main className="flex-1 flex flex-col px-5 pt-3 pb-6 min-h-0 relative">
        {/* STEP 1 */}
        {step === 1 && (
          <div className="h-full flex flex-col overflow-y-auto hide-scrollbar pb-28">
            <div className="pt-2 pb-3 shrink-0 flex justify-between items-center">
              <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowCompanyModal(true)}>
                <div className="w-14 h-14 bg-white shadow-lg border-2 border-white/40 rounded-full overflow-hidden">
                  <img src="/snt-logo.png" alt="Logo" className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-xs text-green-100 uppercase tracking-widest font-bold">Siêu Nội Trợ</p>
                  <p className="font-black text-lg text-white leading-tight">
                    {getGreeting(currentUser?.name, currentUser?.gender)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowInsuranceModal(true)}
                className="bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-xl text-white text-[11px] font-bold flex items-center gap-1 border border-white/25 hover:bg-white/25 transition"
              >
                <ShieldCheckIcon className="w-4 h-4 text-green-200" />
                SNT Care
              </button>
            </div>

            {activeTab === 'HOME' && (
              <div className="space-y-5">
                {/* Clean-Home Hero Showcase */}
                <div className="relative h-40 rounded-3xl overflow-hidden shadow-lg border border-white/40 group">
                  <img
                    src="/images/hero-clean-home.jpg"
                    alt="Không gian sống gọn gàng sạch sẽ chuẩn 5 sao"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/85 via-emerald-900/35 to-transparent flex flex-col justify-end p-4 text-white">
                    <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500/80 backdrop-blur-sm px-2.5 py-0.5 rounded-full w-max mb-1.5">
                      Chuẩn Ngăn Nắp 5 Sao
                    </span>
                    <h2 className="font-black text-base leading-snug">
                      Tổ ấm tinh tươm, an tâm từng phút giây
                    </h2>
                    <p className="text-[11px] text-emerald-100 mt-0.5">
                      Đối tác xác minh CCCD • Bảo hiểm SNT Care 20 triệu
                    </p>
                  </div>
                </div>

                <div>
                  <h2 className="font-extrabold text-gray-800 mb-2.5 text-sm uppercase tracking-wider">
                    Chọn dịch vụ chuẩn 5 sao
                  </h2>
                  <div className="flex flex-col gap-3">
                    {SERVICE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setCategory(cat.id);
                          setSelectedSubServices([]);
                          const firstPkg = pricingList.find((p) => p.category_id === cat.id) || null;
                          setSelectedPackage(firstPkg);
                          setStep(2);
                        }}
                        className="flex items-center gap-3.5 p-3 bg-white/95 backdrop-blur-lg rounded-2xl shadow-sm border border-white hover:border-green-400 hover:shadow-md transition-all text-left group"
                      >
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 shadow-sm border border-green-100">
                          <img
                            src={getCategoryImage(cat.id)}
                            alt={cat.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <div className="absolute bottom-1 right-1 bg-white/90 rounded-lg p-1 shadow">
                            {getCategoryIcon(cat.id)}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-800 text-base group-hover:text-green-700">{cat.name}</h3>
                          <p className="text-[11px] text-gray-500 mt-0.5 whitespace-pre-line line-clamp-2">{cat.desc}</p>
                        </div>
                        <ChevronLeftIcon className="w-5 h-5 text-gray-300 rotate-180 shrink-0 group-hover:text-green-600 transition" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clean Home Quality Standards Gallery */}
                <div>
                  <h3 className="font-extrabold text-gray-800 mb-2 text-sm">Tiêu chuẩn Ngôi nhà Ngăn nắp</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { img: '/images/hero-clean-home.jpg', label: 'Phòng khách' },
                      { img: '/images/service-kitchen.jpg', label: 'Gian bếp sạch' },
                      { img: '/images/service-bedroom-care.jpg', label: 'Phòng ngủ gọn' },
                    ].map((card) => (
                      <div key={card.label} className="relative h-24 rounded-2xl overflow-hidden shadow-sm border border-white">
                        <img src={card.img} alt={card.label} className="w-full h-full object-cover" />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-1.5">
                          <p className="text-[10px] font-bold text-white text-center">{card.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {appSettings?.promo_banner && (
                  <div className="p-3.5 bg-gradient-to-r from-orange-100 to-amber-100 border border-orange-200 rounded-2xl flex items-center gap-3 shadow-sm">
                    <SparklesIcon className="w-6 h-6 text-orange-500 shrink-0" />
                    <p className="text-xs font-bold text-orange-900">{appSettings.promo_banner}</p>
                  </div>
                )}

                {appSettings?.promo_video_url && (
                  <div className="relative w-full h-44 rounded-2xl overflow-hidden shadow-md border border-white">
                    <iframe
                      src={appSettings.promo_video_url}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                <div>
                  <h3 className="font-extrabold text-gray-800 mb-2 text-sm">Ưu đãi đang áp dụng</h3>
                  <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
                    {(promotions.length > 0
                      ? promotions
                      : [
                          { id: '1', campaign_name: 'Giảm 50K đơn đầu', discount_code: 'SNT50K', content: 'Áp dụng đơn từ 120K' },
                          { id: '2', campaign_name: 'Giờ vàng Nội trợ', discount_code: 'SNT30K', content: 'Giảm 30K khung 13h-16h' },
                        ]
                    ).map((promo: PromotionItem, idx: number) => (
                      <div
                        key={promo.id || idx}
                        onClick={() => {
                          if (promo.discount_code) {
                            setPromoCodeInput(promo.discount_code);
                            navigator.clipboard?.writeText(promo.discount_code);
                            showToast(`Đã sao chép & lưu mã ${promo.discount_code}!`);
                          }
                        }}
                        className="min-w-[240px] bg-gradient-to-tr from-green-600 to-emerald-500 rounded-2xl p-4 text-white shadow cursor-pointer shrink-0"
                      >
                        <span className="bg-white/20 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                          Mã: {promo.discount_code || 'SNT'}
                        </span>
                        <h4 className="font-black text-base mt-2">{promo.campaign_name}</h4>
                        <p className="text-xs text-green-50 mt-1">{promo.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'HISTORY' && (
              <div className="pt-2 space-y-4">
                <h2 className="font-extrabold text-white text-base">Đơn hàng của bạn</h2>
                {bookings.length === 0 ? (
                  <div className="bg-white/90 rounded-3xl p-8 text-center text-gray-500 text-sm">
                    Bạn chưa có đơn dịch vụ nào.
                  </div>
                ) : (
                  bookings.map((b) => {
                    const badge = statusBadge(b.status);
                    return (
                      <div key={b.id} className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-mono font-bold text-gray-400">{b.bookingCode}</span>
                            <h3 className="font-black text-gray-800 text-base">{b.categoryName}</h3>
                            <p className="text-xs text-gray-500">
                              {b.date} • {b.packageName}
                            </p>
                          </div>
                          <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>

                        <div className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl flex items-center gap-2">
                          <MapPinIcon className="w-4 h-4 text-green-600 shrink-0" />
                          <span className="truncate">{b.address}</span>
                        </div>

                        {b.helper ? (
                          <div className="flex items-center gap-3 bg-green-50/70 p-2.5 rounded-2xl border border-green-100">
                            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-xl shadow-sm">
                              {b.helper.avatar}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-gray-800 truncate">{b.helper.name}</p>
                              <p className="text-[10px] text-green-700 font-semibold">
                                ★ {b.helper.rating} • {b.helper.jobs} ca •{' '}
                                {b.helper.insuranceActive ? 'Có bảo hiểm SNT Care' : ''}
                              </p>
                            </div>
                            {['SCHEDULED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE'].includes(b.status) && (
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => setChatBooking(b)}
                                  className="p-2 bg-white text-green-700 rounded-full shadow-sm border border-green-200"
                                  title="Nhắn tin"
                                >
                                  <ChatBubbleLeftRightIcon className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => router.push(`/call/${b.id}`)}
                                  className="p-2 bg-green-600 text-white rounded-full shadow-sm"
                                  title="Gọi điện bảo mật"
                                >
                                  <PhoneIcon className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-sky-700 bg-sky-50 p-2.5 rounded-xl font-medium">
                            Hệ thống đang kết nối với Đối tác gần khu vực của bạn...
                          </div>
                        )}

                        <div className="flex justify-between items-center text-xs pt-1 border-t border-gray-100">
                          <span className="text-gray-500">
                            Thanh toán: <b>{b.paymentMethod === 'CASH' ? 'Tiền mặt' : 'VietQR SePay'}</b>
                          </span>
                          <span className="font-black text-green-700 text-sm">{formatVnd(b.finalPrice)}</span>
                        </div>

                        {['NEW', 'SCHEDULED'].includes(b.status) && (
                          <button
                            onClick={() => setShowCancelModal(b.id)}
                            className="w-full py-2.5 bg-red-50 text-red-600 rounded-xl font-bold text-xs hover:bg-red-100 transition"
                          >
                            Hủy đơn
                          </button>
                        )}

                        {b.status === 'WAITING_ACCEPTANCE' && (
                          <button
                            onClick={() => {
                              setCheckoutBookingId(b.id);
                              setStep(5);
                            }}
                            className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-black text-sm shadow-md"
                          >
                            Nghiệm thu & Thanh toán ({formatVnd(b.finalPrice)})
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'NOTIFICATIONS' && (
              <div className="pt-2 space-y-3">
                <div className="flex justify-between items-center">
                  <h2 className="font-extrabold text-white text-base">Thông báo</h2>
                  {unreadCount > 0 && (
                    <button
                      onClick={async () => {
                        await authFetch('/api/notifications', {
                          method: 'PATCH',
                          body: JSON.stringify({ id: 'ALL' }),
                        });
                        loadNotifications();
                      }}
                      className="text-xs text-green-100 underline"
                    >
                      Đọc tất cả
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div className="bg-white/90 rounded-2xl p-8 text-center text-gray-500 text-sm">
                    Chưa có thông báo mới.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={async () => {
                        if (!n.is_read) {
                          await authFetch('/api/notifications', {
                            method: 'PATCH',
                            body: JSON.stringify({ id: n.id }),
                          });
                          loadNotifications();
                        }
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer transition ${
                        n.is_read ? 'bg-white border-gray-100' : 'bg-orange-50 border-orange-200'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-sm text-gray-800">{n.title}</h3>
                        {!n.is_read && <span className="w-2 h-2 bg-orange-500 rounded-full shrink-0 mt-1.5" />}
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'PROFILE' && (
              <div className="pt-2 space-y-4">
                <div className="flex items-center justify-between px-1 text-white">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center text-2xl border-2 border-white">
                      {currentUser?.gender === 'NỮ' ? '👩' : '👨'}
                    </div>
                    <div>
                      <h2 className="font-bold text-lg">{currentUser?.name || 'Khách hàng'}</h2>
                      <p className="text-xs text-green-100">{currentUser?.phone || ''}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setEditProfileModal(true)}
                    className="bg-white/20 px-3 py-1.5 rounded-xl text-xs font-bold"
                  >
                    Sửa hồ sơ
                  </button>
                </div>

                {/* Green Race Card */}
                <div className="bg-gradient-to-br from-cyan-50 via-green-50 to-emerald-50 rounded-3xl p-4 shadow-sm border border-green-100">
                  <div className="flex justify-between items-center mb-3">
                    <span className="bg-green-200 text-green-900 text-[10px] font-black px-3 py-1 rounded-full tracking-widest">
                      GREEN RACE • VÌ CỘNG ĐỒNG
                    </span>
                    <span className="text-xs font-bold text-green-700">Điểm uy tín: {currentUser?.reputation_score ?? 100}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs text-green-800 font-semibold">Đóng góp học bổng (2%/đơn)</p>
                      <p className="text-2xl font-black text-orange-700 mt-0.5">
                        {formatVnd(currentUser?.charity_amount || 0)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-green-800">Việc đã tạo: <b>{currentUser?.jobs_created || 0}</b></p>
                      <p className="text-xs text-green-800">Giới thiệu: <b>{currentUser?.referrals_count || 0}</b></p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    onClick={() => setShowReferralModal(true)}
                    className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3 text-left"
                  >
                    <UserGroupIcon className="w-6 h-6 text-purple-600" />
                    <div className="flex-1">
                      <p className="font-bold text-sm text-gray-800">Giới thiệu bạn bè</p>
                      <p className="text-xs text-gray-500">Nhận +300 điểm bReward cho mỗi bạn hoàn thành đơn đầu</p>
                    </div>
                  </button>

                  <button
                    onClick={() => setShowInsuranceModal(true)}
                    className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3 text-left"
                  >
                    <ShieldCheckIcon className="w-6 h-6 text-green-600" />
                    <div className="flex-1">
                      <p className="font-bold text-sm text-gray-800">Bảo hiểm SNT Care & Khiếu nại</p>
                      <p className="text-xs text-gray-500">Báo cáo sự cố hư hỏng tài sản, bảo vệ lên tới 20 triệu</p>
                    </div>
                  </button>

                  <a
                    href="tel:0939149966"
                    className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3 text-left"
                  >
                    <PhoneIcon className="w-6 h-6 text-orange-600" />
                    <div className="flex-1">
                      <p className="font-bold text-sm text-gray-800">Tổng đài hỗ trợ: 0939 149 966</p>
                      <p className="text-xs text-gray-500">Hỗ trợ khẩn cấp 24/7</p>
                    </div>
                  </a>

                  <button
                    onClick={handleLogout}
                    className="w-full bg-red-50 text-red-600 rounded-2xl p-4 font-bold text-sm flex items-center justify-center gap-2 border border-red-100"
                  >
                    <ArrowRightOnRectangleIcon className="w-5 h-5" />
                    Đăng xuất tài khoản
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'REWARDS' && (
              <div className="pt-2 space-y-4">
                <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white p-5 rounded-3xl shadow-lg">
                  <p className="text-xs font-bold uppercase opacity-90">Điểm tích lũy bReward</p>
                  <p className="text-4xl font-black mt-1">{(currentUser?.points || 0).toLocaleString('vi-VN')} điểm</p>
                  <p className="text-xs mt-1 opacity-90">Tích lũy +1 điểm cho mỗi 10.000đ thanh toán</p>
                </div>

                <h3 className="font-bold text-gray-800 text-sm">Đổi điểm nhận Voucher</h3>
                <div className="space-y-2.5">
                  {rewardCatalog.map((item) => (
                    <div key={item.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{item.badge_emoji || '🎁'}</span>
                        <div>
                          <h4 className="font-bold text-sm text-gray-800">{item.title}</h4>
                          <p className="text-xs text-gray-500">{item.description}</p>
                          <p className="text-xs font-bold text-orange-600 mt-0.5">{item.points_cost} điểm</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRedeemReward(item.id)}
                        className="px-3.5 py-2 bg-orange-500 text-white rounded-xl text-xs font-bold hover:bg-orange-600 shrink-0"
                      >
                        Đổi ngay
                      </button>
                    </div>
                  ))}
                </div>

                {redemptions.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-bold text-gray-800 text-sm">Voucher đã đổi của bạn</h3>
                    {redemptions.map((r) => (
                      <div key={r.id} className="bg-green-50 border border-green-200 rounded-xl p-3 flex justify-between items-center text-xs">
                        <span className="font-bold text-green-900">{r.reward_catalog?.title || 'Voucher'}</span>
                        <span className="font-mono font-black bg-white px-2.5 py-1 rounded border border-green-300 text-green-700">
                          {r.voucher_code}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 2: DETAILS */}
        {step === 2 && (
          <div className="h-full flex flex-col pt-2">
            <div className="flex-1 overflow-y-auto hide-scrollbar space-y-4 pb-4">
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <h2 className="text-[11px] font-bold text-green-600 uppercase tracking-widest mb-2.5">
                  Công việc cần làm
                </h2>
                <div className="space-y-2">
                  {(SERVICE_CATEGORIES.find((c) => c.id === category)?.subServices || []).map((sub) => (
                    <label key={sub} className="flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-100 hover:bg-green-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSubServices.includes(sub)}
                        onChange={() =>
                          setSelectedSubServices((prev) =>
                            prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
                          )
                        }
                        className="w-4 h-4 mt-0.5 text-green-600 rounded"
                      />
                      <span className="text-xs font-medium text-gray-700">{sub}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <h2 className="text-[11px] font-bold text-green-600 uppercase tracking-widest mb-2.5">
                  Chọn gói thời lượng
                </h2>
                <div className="space-y-2">
                  {categoryPackages.map((pkg) => (
                    <button
                      key={pkg.id}
                      onClick={() => setSelectedPackage(pkg)}
                      className={`w-full flex justify-between items-center p-3.5 rounded-2xl border-2 transition ${
                        activePackage.id === pkg.id ? 'border-green-500 bg-green-50' : 'border-gray-100 bg-white'
                      }`}
                    >
                      <div className="text-left">
                        <p className="font-bold text-sm text-gray-800">{pkg.package_name}</p>
                        <p className="text-[11px] text-gray-500">{pkg.duration_hours} giờ làm việc</p>
                      </div>
                      <span className="font-black text-base text-green-700">{formatVnd(pkg.base_price)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
                <h2 className="text-[11px] font-bold text-green-600 uppercase tracking-widest">
                  Thời gian, Địa điểm & Thanh toán
                </h2>
                <div className="relative">
                  <CalendarDaysIcon className="w-5 h-5 absolute left-3 top-3 text-green-600" />
                  <input
                    type="datetime-local"
                    min={minDateTime}
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-green-500"
                  />
                </div>

                <div className="relative">
                  <MapPinIcon className="w-5 h-5 absolute left-3 top-3 text-green-600" />
                  <input
                    type="text"
                    placeholder="Số nhà, tên đường, phường/xã..."
                    value={locationAddress}
                    onChange={(e) => setLocationAddress(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-green-500"
                  />
                </div>

                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className="text-[11px] font-bold bg-green-100 text-green-800 px-3 py-1.5 rounded-lg"
                  >
                    📍 Định vị GPS hiện tại
                  </button>
                  {VIETNAM_CITIES_PRESETS.slice(0, 2).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setCoords({ lat: preset.lat, lng: preset.lng })}
                      className="text-[11px] font-medium bg-gray-100 text-gray-700 px-2.5 py-1.5 rounded-lg"
                    >
                      {preset.label.split(' (')[0]}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <TagIcon className="w-5 h-5 absolute left-3 top-3 text-orange-500" />
                  <input
                    type="text"
                    placeholder="Mã khuyến mãi (VD: SNT50K)"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-green-500 uppercase"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('VIETQR')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border-2 ${
                      paymentMethod === 'VIETQR' ? 'border-green-600 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    🏦 Chuyển khoản VietQR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border-2 ${
                      paymentMethod === 'CASH' ? 'border-green-600 bg-green-50 text-green-800' : 'border-gray-200 text-gray-600'
                    }`}
                  >
                    💵 Tiền mặt sau ca
                  </button>
                </div>
              </div>
            </div>

            <button
              disabled={selectedSubServices.length === 0 || !scheduledTime || !locationAddress.trim()}
              onClick={handleProceedToStep3}
              className="mt-2 shrink-0 w-full py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 text-white rounded-2xl font-bold text-base shadow-xl"
            >
              Tìm Đối tác phù hợp
            </button>
          </div>
        )}

        {/* STEP 3: MATCHING */}
        {step === 3 && (
          <div className="h-full flex flex-col pt-2">
            {isScanning ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center animate-pulse mb-4">
                  <MapPinIcon className="w-10 h-10 text-green-600" />
                </div>
                <h3 className="text-lg font-black text-green-900">Đang quét Đối tác quanh bạn...</h3>
                <p className="text-xs text-gray-500 mt-1">Kiểm tra lịch rảnh, chứng chỉ đào tạo & khoảng cách GPS</p>
              </div>
            ) : (
              <div className="h-full flex flex-col">
                <div className="flex gap-2 mb-3 shrink-0">
                  <button
                    onClick={() => setDispatchMode('AUTO')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border-2 ${
                      dispatchMode === 'AUTO' ? 'border-green-600 bg-green-50 text-green-800' : 'border-gray-200 bg-white text-gray-600'
                    }`}
                  >
                    🤖 Hệ thống tự điều phối
                  </button>
                  <button
                    onClick={() => setDispatchMode('PICK')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold border-2 ${
                      dispatchMode === 'PICK' ? 'border-green-600 bg-green-50 text-green-800' : 'border-gray-200 bg-white text-gray-600'
                    }`}
                  >
                    👩‍🔧 Tự chọn Đối tác ({nearbyHelpers.length})
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto hide-scrollbar space-y-3 pb-2">
                  {dispatchMode === 'AUTO' ? (
                    <div className="bg-white rounded-3xl p-5 border border-green-200 shadow-sm space-y-2">
                      <h4 className="font-bold text-gray-800">Điều phối thông minh (chuẩn bTaskee)</h4>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        Đơn hàng sẽ được phát tức thì tới các Đối tác đã vượt qua đào tạo và ở gần{' '}
                        <b>{locationAddress}</b> nhất. Đối tác đầu tiên nhận đơn sẽ phụ trách ca làm của bạn.
                      </p>
                    </div>
                  ) : nearbyHelpers.length > 0 ? (
                    nearbyHelpers.map((h) => (
                      <div
                        key={h.id}
                        onClick={() => setSelectedHelper(h)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition bg-white ${
                          selectedHelper?.id === h.id ? 'border-green-600 ring-2 ring-green-200' : 'border-gray-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-2xl shrink-0">
                            {h.avatar_url || '👩'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center">
                              <h4 className="font-bold text-gray-800 truncate">{h.name}</h4>
                              <span className="text-xs font-black text-amber-600 flex items-center gap-0.5">
                                <SolidStarIcon className="w-3.5 h-3.5" /> {h.rating || 5.0}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500">
                              {h.jobs_completed || 0} chuyến •{' '}
                              {h.distanceKm !== null ? `Cách ${h.distanceKm} km` : 'Đang trực tuyến'}
                            </p>
                            <div className="flex gap-1.5 mt-1.5 flex-wrap">
                              {h.training_passed && (
                                <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                  ✓ Chuẩn SNT Academy
                                </span>
                              )}
                              {h.insurance_active !== false && (
                                <span className="text-[9px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                  🛡️ Bảo hiểm SNT Care
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white rounded-2xl p-5 text-center space-y-2 border border-gray-100">
                      <p className="font-bold text-sm text-gray-800">Không có đối tác rảnh đúng khung giờ này</p>
                      <p className="text-xs text-gray-500">
                        Bạn có thể chuyển sang chế độ <b>Hệ thống tự điều phối</b> hoặc chọn lại giờ.
                      </p>
                      {suggestedHelpers.length > 0 && (
                        <div className="text-left pt-2 space-y-1.5">
                          <p className="text-[11px] font-bold text-green-700">Gợi ý ca rảnh khác trong ngày:</p>
                          {suggestedHelpers.map((sh) => (
                            <div key={sh.id} className="text-xs bg-gray-50 p-2 rounded-lg flex justify-between">
                              <span className="font-semibold">{sh.name}</span>
                              <span className="text-green-700">{(sh.availableShifts || []).slice(0, 3).join(', ')}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  disabled={bookingSubmitting || (dispatchMode === 'PICK' && !selectedHelper)}
                  onClick={handleCreateBooking}
                  className="mt-2 shrink-0 w-full py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 text-white rounded-2xl font-bold text-base shadow-xl"
                >
                  {bookingSubmitting ? 'Đang tạo đơn...' : `Xác nhận đặt đơn (${formatVnd(activePackage.base_price)})`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 5: CHECKOUT & VIETQR */}
        {step === 5 && checkoutBooking && (
          <div className="h-full flex flex-col items-center justify-center overflow-y-auto py-2">
            <div className="bg-white p-5 rounded-3xl shadow-xl border border-gray-100 w-full max-w-sm text-center space-y-3">
              <div className="w-14 h-14 mx-auto bg-green-100 text-green-700 rounded-full flex items-center justify-center">
                <CheckCircleIcon className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-black text-gray-800">Nghiệm thu đơn {checkoutBooking.bookingCode}</h2>
              <p className="text-2xl font-black text-green-700">{formatVnd(checkoutBooking.finalPrice)}</p>

              {checkoutBooking.paymentMethod === 'VIETQR' && checkoutBooking.paymentStatus !== 'PAID' && (
                <div className="space-y-2 bg-gray-50 p-3 rounded-2xl border border-gray-200">
                  <img
                    src={buildVietQrUrl(checkoutBooking.finalPrice, `SNT ${checkoutBooking.bookingCode}`)}
                    alt="VietQR Payment"
                    className="w-52 h-52 mx-auto object-contain rounded-xl bg-white"
                  />
                  <p className="text-[11px] text-gray-600">
                    Nội dung CK: <b className="text-green-700">SNT {checkoutBooking.bookingCode}</b> (Tự động duyệt qua SePay)
                  </p>
                </div>
              )}

              {checkoutBooking.paymentStatus === 'PAID' && (
                <div className="bg-emerald-50 text-emerald-700 text-xs font-bold py-2 px-3 rounded-xl border border-emerald-200">
                  ✓ Hệ thống đã nhận thanh toán VietQR thành công!
                </div>
              )}

              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs font-bold text-gray-500 uppercase mb-2">
                  Đánh giá Đối tác {checkoutBooking.helper?.name || ''}
                </p>
                <div className="flex justify-center gap-1.5 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} onClick={() => setRating(star)}>
                      <SolidStarIcon
                        className={`w-8 h-8 ${rating >= star ? 'text-orange-400' : 'text-gray-200'}`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Nhận xét thêm (không bắt buộc)..."
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  className="w-full text-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <button
                onClick={handleConfirmAcceptance}
                className="w-full py-3.5 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-2xl font-bold text-sm shadow-lg"
              >
                {checkoutBooking.paymentMethod === 'CASH'
                  ? 'Xác nhận Đã trả tiền mặt & Hoàn tất'
                  : 'Xác nhận Nghiệm thu & Hoàn tất'}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      {step === 1 && (
        <div className="absolute bottom-5 left-0 right-0 px-5 flex items-center justify-between gap-3 z-50">
          <div className="flex-1 bg-white/85 backdrop-blur-xl border border-white rounded-full h-[60px] flex items-center justify-around px-2 shadow-2xl">
            {(
              [
                { id: 'HOME', Icon: HomeIcon },
                { id: 'HISTORY', Icon: ClockIcon },
                { id: 'NOTIFICATIONS', Icon: BellIcon, badge: unreadCount },
                { id: 'PROFILE', Icon: UserIcon },
              ] as const
            ).map(({ id, Icon, ...rest }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`h-[46px] relative ${
                  activeTab === id
                    ? 'w-[58px] bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md'
                    : 'w-12 text-gray-400 hover:text-green-600'
                } rounded-full flex items-center justify-center transition-all`}
              >
                <Icon className="w-6 h-6" />
                {'badge' in rest && (rest.badge || 0) > 0 && (
                  <span className="absolute top-1.5 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border border-white" />
                )}
              </button>
            ))}
          </div>
          <button
            onClick={() => setActiveTab('REWARDS')}
            className={`w-[58px] h-[58px] rounded-full flex items-center justify-center shadow-2xl border border-white shrink-0 ${
              activeTab === 'REWARDS'
                ? 'bg-gradient-to-r from-orange-400 to-amber-400 scale-105'
                : 'bg-white'
            }`}
          >
            <span className="text-2xl">🏆</span>
          </button>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="absolute inset-0 z-[80] bg-black/60 flex items-center justify-center p-5">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 space-y-4">
            <h3 className="font-black text-lg text-gray-800 text-center">Xác nhận hủy đơn?</h3>
            <p className="text-xs text-gray-500 text-center">
              Hủy đơn sát giờ làm (dưới 2 giờ) có thể bị trừ 5 điểm uy tín.
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm"
              placeholder="Lý do hủy đơn..."
            />
            <div className="flex gap-2">
              <button onClick={() => setShowCancelModal(null)} className="flex-1 py-3 bg-gray-100 rounded-xl font-bold text-sm">
                Đóng
              </button>
              <button onClick={handleCancelBooking} className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold text-sm">
                Hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Referral Modal */}
      {showReferralModal && (
        <div className="absolute inset-0 z-[80] bg-black/60 flex items-center justify-center p-5">
          <div className="bg-white w-full rounded-3xl p-6 text-center space-y-4 relative">
            <button onClick={() => setShowReferralModal(false)} className="absolute top-4 right-4 p-1.5 bg-gray-100 rounded-full">
              <XMarkIcon className="w-5 h-5" />
            </button>
            <h3 className="font-black text-xl text-gray-800">Mã giới thiệu của bạn</h3>
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 font-mono font-black text-2xl text-orange-700">
              {currentUser?.phone || '...'}
            </div>
            <p className="text-xs text-gray-500">
              Bạn bè nhập SĐT này khi đăng ký và hoàn thành đơn đầu tiên, bạn nhận ngay +300 điểm bReward và đóng góp +2.000đ quỹ học bổng!
            </p>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(currentUser?.phone || '');
                showToast('Đã sao chép mã giới thiệu!');
              }}
              className="w-full py-3 bg-green-600 text-white rounded-xl font-bold text-sm"
            >
              Sao chép mã
            </button>
          </div>
        </div>
      )}

      {/* Insurance Modal */}
      {showInsuranceModal && (
        <div className="absolute inset-0 z-[80] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white w-full rounded-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto relative">
            <button onClick={() => setShowInsuranceModal(false)} className="absolute top-4 right-4 p-1.5 bg-gray-100 rounded-full">
              <XMarkIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="w-6 h-6 text-green-600" />
              <h3 className="font-black text-lg text-gray-800">Bảo hiểm SNT Care</h3>
            </div>
            <p className="text-xs text-gray-600 bg-green-50 p-3 rounded-xl border border-green-100">
              Mọi đơn đặt qua Siêu Nội Trợ được bảo vệ rủi ro hư hỏng tài sản lên đến <b>20.000.000đ</b>.
            </p>
            <form onSubmit={handleSubmitClaim} className="space-y-3">
              <select
                value={claimForm.bookingId}
                onChange={(e) => setClaimForm({ ...claimForm, bookingId: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs"
              >
                <option value="">-- Chọn đơn liên quan (tùy chọn) --</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookingCode} - {b.categoryName}
                  </option>
                ))}
              </select>
              <select
                value={claimForm.incidentType}
                onChange={(e) => setClaimForm({ ...claimForm, incidentType: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs"
              >
                <option value="PROPERTY_DAMAGE">Hư hỏng / Đổ vỡ tài sản</option>
                <option value="DISPUTE">Khiếu nại chất lượng ca làm</option>
                <option value="OTHER">Sự cố khác</option>
              </select>
              <input
                type="number"
                placeholder="Mức đề xuất bồi thường (VNĐ)"
                value={claimForm.claimAmount}
                onChange={(e) => setClaimForm({ ...claimForm, claimAmount: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                required
                placeholder="Mô tả chi tiết sự cố..."
                value={claimForm.description}
                onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs"
              />
              <button type="submit" className="w-full py-3 bg-green-600 text-white rounded-xl font-bold text-xs">
                Gửi hồ sơ yêu cầu bảo hiểm
              </button>
            </form>
            {claims.length > 0 && (
              <div className="space-y-2 pt-2 border-t">
                <p className="text-xs font-bold text-gray-700">Hồ sơ đã gửi</p>
                {claims.map((c) => (
                  <div key={c.id} className="bg-gray-50 p-2.5 rounded-xl text-xs flex justify-between">
                    <span>
                      <b>{c.claim_code}</b> • {c.incident_type}
                    </span>
                    <span className="font-bold text-green-700">{c.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Company Modal */}
      {showCompanyModal && (
        <div className="absolute inset-0 z-[80] bg-black/60 flex items-center justify-center p-5">
          <div className="bg-white w-full rounded-3xl p-6 text-center space-y-3 relative">
            <button onClick={() => setShowCompanyModal(false)} className="absolute top-4 right-4 p-1.5 bg-gray-100 rounded-full">
              <XMarkIcon className="w-5 h-5" />
            </button>
            <img src="/snt-logo.png" alt="Logo" className="w-20 h-20 rounded-2xl mx-auto shadow object-cover" />
            <h3 className="font-black text-base text-green-800 uppercase">
              Công ty TNHH MTV Giải pháp thanh toán trực tuyến Sóc Trăng
            </h3>
            <div className="text-xs text-gray-600 text-left bg-gray-50 p-3 rounded-xl space-y-1">
              <p>📍 470B đường 30/4, Phường Phú Lợi, Tp Cần Thơ</p>
              <p>📄 MST: 2200807482</p>
              <p>📞 Hotline: 0939 149 966</p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editProfileModal && (
        <div className="absolute inset-0 z-[80] bg-black/60 flex items-center justify-center p-5">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 space-y-4">
            <h3 className="font-black text-lg text-gray-800">Cập nhật hồ sơ</h3>
            <input
              type="text"
              value={profileNameInput}
              onChange={(e) => setProfileNameInput(e.target.value)}
              placeholder="Họ và tên"
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm"
            />
            <div className="flex gap-2">
              <button onClick={() => setEditProfileModal(false)} className="flex-1 py-2.5 bg-gray-100 rounded-xl font-bold text-sm">
                Hủy
              </button>
              <button
                onClick={async () => {
                  const res = await authFetch('/api/auth/profile', {
                    method: 'POST',
                    body: JSON.stringify({ name: profileNameInput }),
                  });
                  if (res.ok) {
                    const d = await res.json();
                    setCurrentUser(d.user);
                    setEditProfileModal(false);
                    showToast('Đã cập nhật hồ sơ!');
                  }
                }}
                className="flex-1 py-2.5 bg-green-600 text-white rounded-xl font-bold text-sm"
              >
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unified Realtime Chat Modal */}
      {chatBooking && (
        <BookingChatModal
          bookingId={chatBooking.id}
          peerName={chatBooking.helper?.name || 'Đối tác'}
          myRole="CLIENT"
          onClose={() => setChatBooking(null)}
          onCall={() => router.push(`/call/${chatBooking.id}`)}
        />
      )}

      <style
        dangerouslySetInnerHTML={{
          __html: `.hide-scrollbar::-webkit-scrollbar{display:none}.hide-scrollbar{-ms-overflow-style:none;scrollbar-width:none}`,
        }}
      />
    </div>
  );
}
