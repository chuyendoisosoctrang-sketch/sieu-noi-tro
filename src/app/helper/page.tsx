'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, setSupabaseToken } from '@/lib/supabase';
import { authFetch, clearAuthSession, decodeJwtPayload, getAuthToken } from '@/lib/client-auth';
import {
  AppHelper,
  AppNotification,
  BookingView,
  InsuranceClaimView,
  InsurancePolicyView,
  MarketingSettings,
  RewardCatalogItem,
  RewardRedemptionItem,
  SHIFT_SLOTS,
  TrainingModuleView,
  WalletDataView,
  formatVnd,
  haversineDistanceKm,
} from '@/lib/domain';
import BookingChatModal from '@/components/BookingChatModal';
import HelperWalletTab from '@/components/helper/HelperWalletTab';
import HelperAcademyAndInsurance from '@/components/helper/HelperAcademyAndInsurance';
import {
  HomeIcon,
  BriefcaseIcon,
  CalendarDaysIcon,
  WalletIcon,
  UserIcon,
  BellIcon,
  MapPinIcon,
  PhoneIcon,
  ChatBubbleLeftRightIcon,
  AcademicCapIcon,
  ShieldCheckIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/solid';

type HelperTab =
  | 'HOME'
  | 'JOBS'
  | 'SCHEDULE'
  | 'WALLET'
  | 'ACADEMY'
  | 'NOTIFICATIONS'
  | 'REWARDS'
  | 'PROFILE';

export default function HelperApp() {
  const router = useRouter();
  const [helperProfile, setHelperProfile] = useState<AppHelper | null>(null);
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [walletData, setWalletData] = useState<WalletDataView | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [trainingModules, setTrainingModules] = useState<TrainingModuleView[]>([]);
  const [insuranceData, setInsuranceData] = useState<{
    policy: InsurancePolicyView | null;
    claims: InsuranceClaimView[];
  }>({ policy: null, claims: [] });
  const [rewardCatalog, setRewardCatalog] = useState<RewardCatalogItem[]>([]);
  const [redemptions, setRedemptions] = useState<RewardRedemptionItem[]>([]);
  const [appSettings, setAppSettings] = useState<MarketingSettings>({});

  const [activeTab, setActiveTab] = useState<HelperTab>('HOME');
  const [scheduleMap, setScheduleMap] = useState<Record<string, string[]>>({});
  const [chatBooking, setChatBooking] = useState<BookingView | null>(null);
  const [bankForm, setBankForm] = useState({ bankName: '', bankAccountNumber: '', bankAccountName: '' });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(0);
  const [upcomingDates, setUpcomingDates] = useState<Array<{ dateStr: string; label: string }>>([]);
  const [todayDateStr, setTodayDateStr] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadAllHelperData = useCallback(async () => {
    const [profileRes, bookingsRes, walletRes, notiRes, trainRes, insRes, rewRes, pricingRes] =
      await Promise.all([
        authFetch('/api/helpers/location'),
        authFetch('/api/bookings'),
        authFetch('/api/wallet'),
        authFetch('/api/notifications'),
        authFetch('/api/training'),
        authFetch('/api/insurance'),
        authFetch('/api/rewards'),
        fetch('/api/pricing'),
      ]);

    if (profileRes.ok) {
      const p = await profileRes.json();
      setHelperProfile(p.helper);
      setBankForm({
        bankName: p.helper?.bank_name || '',
        bankAccountNumber: p.helper?.bank_account_number || '',
        bankAccountName: p.helper?.bank_account_name || '',
      });
      if (p.helper?.id) {
        const schedRes = await fetch(`/api/helpers/schedule?helperId=${p.helper.id}`);
        if (schedRes.ok) {
          const sData = await schedRes.json();
          setScheduleMap(sData.schedule || {});
        }
      }
    }
    if (bookingsRes.ok) {
      const b = await bookingsRes.json();
      setBookings(b.bookings || []);
    }
    if (walletRes.ok) {
      setWalletData(await walletRes.json());
    }
    if (notiRes.ok) {
      const n = await notiRes.json();
      setNotifications(n.notifications || []);
    }
    if (trainRes.ok) {
      const t = await trainRes.json();
      setTrainingModules(t.modules || []);
    }
    if (insRes.ok) {
      const ins = await insRes.json();
      setInsuranceData({ policy: ins.policy || null, claims: ins.claims || [] });
    }
    if (rewRes.ok) {
      const r = await rewRes.json();
      setRewardCatalog(r.catalog || []);
      setRedemptions(r.redemptions || []);
    }
    if (pricingRes.ok) {
      const pr = await pricingRes.json();
      setAppSettings(pr.marketing || {});
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        router.replace('/helper/login');
        return;
      }

      const payload = decodeJwtPayload(token);
      if (!payload?.sub || (payload.actorType && payload.actorType !== 'helper')) {
        await clearAuthSession();
        router.replace('/helper/login');
        return;
      }

      await setSupabaseToken(token);
      await loadAllHelperData();
    };

    initAuth();
  }, [router, loadAllHelperData]);

  useEffect(() => {
    if (!helperProfile?.id) return;

    const channel = supabase
      .channel(`helper_realtime_${helperProfile.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        loadAllHelperData();
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'helper_wallets', filter: `helper_id=eq.${helperProfile.id}` },
        () => {
          loadAllHelperData();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `helper_id=eq.${helperProfile.id}` },
        () => {
          loadAllHelperData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [helperProfile?.id, loadAllHelperData]);

  // Initialize client-side date/time references cleanly outside render
  useEffect(() => {
    const initTimer = setTimeout(() => {
      const now = Date.now();
      setNowTick(now);
      setTodayDateStr(new Date(now).toISOString().slice(0, 10));
      setUpcomingDates(
        Array.from({ length: 14 }, (_, idx) => {
          const d = new Date(now + idx * 86400000);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          return { dateStr: `${yyyy}-${mm}-${dd}`, label: `${dd}/${mm}` };
        })
      );
    }, 0);
    return () => clearTimeout(initTimer);
  }, []);

  // Live timer for IN_PROGRESS jobs
  useEffect(() => {
    const hasActive = bookings.some((b) => b.status === 'IN_PROGRESS');
    if (!hasActive) return;
    const t = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(t);
  }, [bookings]);

  const handleToggleOnline = async () => {
    if (!helperProfile) return;
    const nextOnline = !helperProfile.is_online;
    const res = await authFetch('/api/helpers/location', {
      method: 'POST',
      body: JSON.stringify({ isOnline: nextOnline }),
    });
    if (res.ok) {
      const d = await res.json();
      setHelperProfile(d.helper);
      showToast(nextOnline ? 'Bạn đã Sẵn sàng nhận việc!' : 'Bạn đã chuyển sang Tạm nghỉ.');
    }
  };

  const handleSyncGps = () => {
    if (!navigator.geolocation) {
      showToast('Thiết bị không hỗ trợ GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await authFetch('/api/helpers/location', {
          method: 'POST',
          body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        });
        if (res.ok) {
          const d = await res.json();
          setHelperProfile(d.helper);
          showToast('Đã cập nhật vị trí GPS để nhận đơn gần nhất!');
        }
      },
      () => showToast('Vui lòng cấp quyền vị trí GPS trên trình duyệt/điện thoại.')
    );
  };

  const handleJobAction = async (bookingId: string, action: 'ACCEPT' | 'START' | 'FINISH') => {
    const res = await authFetch(`/api/bookings/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        action,
        ...(action === 'START' && helperProfile?.current_lat
          ? { checkinLat: helperProfile.current_lat, checkinLng: helperProfile.current_lng }
          : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Thao tác thất bại');
      return;
    }
    await loadAllHelperData();
    if (action === 'ACCEPT') {
      showToast('Nhận đơn thành công! Xem chi tiết tại tab Ca làm.');
      setActiveTab('JOBS');
    } else if (action === 'START') {
      showToast('Đã Check-in bắt đầu ca làm!');
    } else {
      showToast('Đã hoàn thành ca làm! Chờ khách nghiệm thu.');
    }
  };

  const handleToggleBusySlot = async (dateStr: string, slot: string) => {
    const current = scheduleMap[dateStr] || [];
    const next = current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot];
    setScheduleMap((prev) => ({ ...prev, [dateStr]: next }));
    await authFetch('/api/helpers/schedule', {
      method: 'POST',
      body: JSON.stringify({ date: dateStr, shifts: next }),
    });
  };

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/helpers/location', {
      method: 'POST',
      body: JSON.stringify(bankForm),
    });
    if (res.ok) {
      const d = await res.json();
      setHelperProfile(d.helper);
      showToast('Đã lưu thông tin tài khoản Ngân hàng!');
    }
  };

  const handleLogout = async () => {
    await clearAuthSession();
    router.replace('/helper/login');
  };

  const newJobs = bookings.filter((b) => b.status === 'NEW');
  const myJobs = bookings.filter((b) => b.helperId === helperProfile?.id && b.status !== 'NEW');
  const activeCount = myJobs.filter((b) => ['SCHEDULED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE'].includes(b.status)).length;
  const completedTodayCount = myJobs.filter(
    (b) =>
      (b.status === 'COMPLETED' || b.status === 'PAID') &&
      Boolean(todayDateStr) &&
      String(b.createdAt || '').slice(0, 10) === todayDateStr
  ).length;
  const unreadNotiCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[100dvh] sm:h-[90vh] sm:max-h-[860px] bg-gray-50 sm:rounded-[2.5rem] shadow-2xl relative overflow-hidden sm:border-[6px] sm:border-gray-800 flex flex-col">
        {toastMsg && (
          <div className="absolute top-4 inset-x-4 z-[90] bg-gray-900 text-white px-4 py-3 rounded-2xl text-xs font-semibold shadow-2xl flex justify-between items-center">
            <span>{toastMsg}</span>
            <button onClick={() => setToastMsg(null)} className="text-gray-400">
              ✕
            </button>
          </div>
        )}

        {/* Header */}
        <header className="bg-gradient-to-r from-green-600 to-emerald-800 pt-7 pb-5 px-5 text-white shrink-0 rounded-b-3xl shadow-md">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-white rounded-full overflow-hidden border-2 border-white/40 shrink-0">
                <img src="/snt-logo.png" alt="Logo" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-xs text-green-100 uppercase font-bold tracking-wider">Đối tác SNT</p>
                <h1 className="text-base font-black leading-tight">
                  {helperProfile?.name || 'Đang tải...'}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('NOTIFICATIONS')}
                className="relative p-2 bg-white/15 rounded-full hover:bg-white/25"
              >
                <BellIcon className="w-5 h-5" />
                {unreadNotiCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white" />
                )}
              </button>
              <button
                onClick={() => setActiveTab('ACADEMY')}
                className="p-2 bg-white/15 rounded-full hover:bg-white/25"
                title="Đào tạo & Bảo hiểm"
              >
                <AcademicCapIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-3.5 flex justify-between items-center border border-white/20">
            <div>
              <p className="text-green-100 text-[10px] uppercase font-bold">Số dư Ví • Hôm nay</p>
              <p className="text-xl font-black">
                {formatVnd(walletData?.wallet?.balance || 0)}
                <span className="text-xs font-semibold text-green-200 ml-1.5">
                  (+{formatVnd(walletData?.wallet?.today_earnings || 0)})
                </span>
              </p>
            </div>
            <button
              onClick={handleToggleOnline}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow ${
                helperProfile?.is_online ? 'bg-green-400 text-green-950' : 'bg-gray-200 text-gray-700'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  helperProfile?.is_online ? 'bg-green-900 animate-pulse' : 'bg-gray-500'
                }`}
              />
              {helperProfile?.is_online ? 'Đang bật nhận việc' : 'Tạm nghỉ'}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 pb-24 space-y-4">
          {activeTab === 'HOME' && (
            <div className="space-y-4">
              <div
                onClick={() => setActiveTab('ACADEMY')}
                className="relative h-28 rounded-3xl overflow-hidden shadow-sm border border-green-100 cursor-pointer group"
              >
                <img
                  src="/images/service-kitchen.jpg"
                  alt="Tiêu chuẩn gian bếp sạch"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/85 via-emerald-900/50 to-transparent flex flex-col justify-center p-4 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-green-200">
                    Tiêu chuẩn SNT Academy
                  </span>
                  <p className="font-black text-sm mt-0.5">Ngăn nắp – Sạch sẽ – An toàn tuyệt đối</p>
                  <p className="text-[11px] text-green-100 mt-0.5">
                    {helperProfile?.training_passed ? '✓ Đã đạt chứng nhận chuẩn 5 sao' : 'Chạm để học SOP & nhận thưởng →'}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleSyncGps}
                  className="flex-1 bg-white border border-gray-200 rounded-xl py-2.5 px-3 text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <MapPinIcon className="w-4 h-4 text-green-600" />
                  Cập nhật GPS ({helperProfile?.current_lat ? 'Đã có vị trí' : 'Chưa định vị'})
                </button>
                <button
                  onClick={() => setActiveTab('ACADEMY')}
                  className="bg-blue-50 border border-blue-200 rounded-xl py-2.5 px-3 text-xs font-bold text-blue-700 flex items-center gap-1"
                >
                  <ShieldCheckIcon className="w-4 h-4" />
                  {helperProfile?.training_passed ? 'Đã chuẩn hóa' : 'Học & Thi'}
                </button>
              </div>

              {appSettings?.helper_promo_msg && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs font-bold text-amber-800">
                  ✨ {appSettings.helper_promo_msg}
                </div>
              )}

              <div className="flex justify-between items-center">
                <h2 className="font-extrabold text-gray-800 text-base">Việc mới quanh bạn ({newJobs.length})</h2>
                <button onClick={loadAllHelperData} className="text-xs font-bold text-green-700">
                  Làm mới
                </button>
              </div>

              {!helperProfile?.is_online ? (
                <div className="bg-white rounded-3xl p-8 text-center text-gray-500 text-sm border border-gray-100">
                  Bạn đang ở chế độ Tạm nghỉ. Hãy bật <b>Đang bật nhận việc</b> ở trên để nhận đơn mới!
                </div>
              ) : newJobs.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center text-gray-400 text-sm border border-gray-100">
                  Hiện chưa có đơn mới nào đang phát tín hiệu.
                </div>
              ) : (
                newJobs.map((job) => {
                  const dist =
                    helperProfile?.current_lat &&
                    helperProfile?.current_lng &&
                    job.latitude &&
                    job.longitude
                      ? haversineDistanceKm(
                          helperProfile.current_lat,
                          helperProfile.current_lng,
                          job.latitude,
                          job.longitude
                        )
                      : null;
                  const netPayout = job.helperPayout || Math.round(job.finalPrice * 0.8);

                  return (
                    <div key={job.id} className="bg-white rounded-3xl p-4 shadow-sm border-l-4 border-green-600 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-gray-400">{job.bookingCode}</span>
                          <h3 className="font-black text-base text-gray-800">{job.categoryName}</h3>
                          <p className="text-xs text-gray-500">
                            {job.date} • {job.packageName}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="block font-black text-lg text-green-700">+{formatVnd(netPayout)}</span>
                          <span className="text-[10px] text-gray-400">
                            {job.paymentMethod === 'CASH' ? 'Thu tiền mặt' : 'Ví / VietQR'}
                          </span>
                        </div>
                      </div>

                      <div className="bg-gray-50 p-2.5 rounded-xl text-xs text-gray-600 flex items-start gap-2">
                        <MapPinIcon className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                        <div>
                          {dist !== null && <p className="font-bold text-gray-800">Cách bạn {dist} km</p>}
                          <p>{job.address}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleJobAction(job.id, 'ACCEPT')}
                        className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold text-sm shadow hover:from-green-700"
                      >
                        Nhận đơn ngay
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* JOBS / HISTORY TAB (Fixed & reachable!) */}
          {activeTab === 'JOBS' && (
            <div className="space-y-4">
              <h2 className="font-extrabold text-gray-800 text-base">Ca làm của bạn ({myJobs.length})</h2>
              {myJobs.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center text-gray-400 text-sm">
                  Bạn chưa nhận ca làm nào.
                </div>
              ) : (
                myJobs.map((job) => {
                  const elapsedMins =
                    job.status === 'IN_PROGRESS' && job.startTime
                      ? Math.max(1, Math.round((nowTick - job.startTime) / 60000))
                      : null;

                  return (
                    <div key={job.id} className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-gray-400">{job.bookingCode}</span>
                          <h3 className="font-black text-base text-gray-800">{job.categoryName}</h3>
                          <p className="text-xs text-gray-500">
                            {job.date} • {job.packageName}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase ${
                            job.status === 'SCHEDULED'
                              ? 'bg-blue-100 text-blue-700'
                              : job.status === 'IN_PROGRESS'
                                ? 'bg-purple-100 text-purple-700'
                                : job.status === 'WAITING_ACCEPTANCE'
                                  ? 'bg-orange-100 text-orange-700'
                                  : job.status === 'CANCELED'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between bg-gray-50 p-2.5 rounded-xl text-xs">
                        <div>
                          <p className="font-bold text-gray-800">Khách: {job.user?.name || 'Khách hàng'}</p>
                          <p className="text-gray-500">{job.address}</p>
                        </div>
                        {['SCHEDULED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE'].includes(job.status) && (
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              onClick={() => setChatBooking(job)}
                              className="p-2 bg-white border border-green-200 text-green-700 rounded-full"
                              title="Nhắn tin"
                            >
                              <ChatBubbleLeftRightIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => router.push(`/call/${job.id}`)}
                              className="p-2 bg-green-600 text-white rounded-full"
                              title="Gọi điện"
                            >
                              <PhoneIcon className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {job.address && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.address)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-center text-xs font-bold text-blue-600 bg-blue-50 py-2 rounded-xl"
                        >
                          🗺️ Mở Google Maps chỉ đường
                        </a>
                      )}

                      {elapsedMins !== null && (
                        <div className="bg-purple-50 text-purple-800 text-xs font-bold px-3 py-2 rounded-xl text-center">
                          ⏱️ Đang làm việc: {Math.floor(elapsedMins / 60)} giờ {elapsedMins % 60} phút
                        </div>
                      )}

                      {job.status === 'SCHEDULED' && (
                        <button
                          onClick={() => handleJobAction(job.id, 'START')}
                          className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-sm"
                        >
                          Check-in & Bắt đầu làm việc
                        </button>
                      )}

                      {job.status === 'IN_PROGRESS' && (
                        <button
                          onClick={() => handleJobAction(job.id, 'FINISH')}
                          className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-sm"
                        >
                          Hoàn thành & Gửi nghiệm thu
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* SCHEDULE TAB */}
          {activeTab === 'SCHEDULE' && (
            <div className="space-y-4">
              <h2 className="font-extrabold text-gray-800 text-base">Lịch làm việc 14 ngày tới</h2>
              <div className="flex gap-3 text-[11px] font-bold">
                <span className="flex items-center gap-1">
                  <span className="w-3.5 h-3.5 bg-green-200 rounded" /> R: Rảnh
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3.5 h-3.5 bg-red-400 rounded" /> B: Bận
                </span>
              </div>

              <div className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm overflow-x-auto">
                <table className="w-full text-center border-collapse min-w-[680px]">
                  <thead>
                    <tr>
                      <th className="p-1.5 text-left text-xs text-gray-600 sticky left-0 bg-white">Ca \ Ngày</th>
                      {upcomingDates.map((d) => (
                        <th key={d.dateStr} className="p-1.5 text-[11px] text-gray-600">
                          {d.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {SHIFT_SLOTS.map((slot) => (
                      <tr key={slot}>
                        <td className="p-1.5 text-left text-[11px] font-bold text-gray-700 sticky left-0 bg-white whitespace-nowrap">
                          {slot}
                        </td>
                        {upcomingDates.map((d) => {
                          const isBusy = (scheduleMap[d.dateStr] || []).includes(slot);
                          return (
                            <td key={d.dateStr} className="p-0.5">
                              <button
                                onClick={() => handleToggleBusySlot(d.dateStr, slot)}
                                className={`w-9 h-8 rounded font-bold text-xs ${
                                  isBusy ? 'bg-red-400 text-white' : 'bg-green-200 text-green-900'
                                }`}
                              >
                                {isBusy ? 'B' : 'R'}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* WALLET TAB */}
          {activeTab === 'WALLET' && (
            <HelperWalletTab
              wallet={walletData?.wallet}
              bankInfo={walletData?.bankInfo}
              transactions={walletData?.transactions || []}
              topupCode={walletData?.topupCode || 'SNT TOPUP'}
              onRefresh={loadAllHelperData}
              onToast={showToast}
            />
          )}

          {/* ACADEMY & INSURANCE TAB */}
          {activeTab === 'ACADEMY' && (
            <HelperAcademyAndInsurance
              modules={trainingModules}
              policy={insuranceData.policy}
              claims={insuranceData.claims}
              bookings={myJobs}
              onRefresh={loadAllHelperData}
              onToast={showToast}
            />
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'NOTIFICATIONS' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="font-extrabold text-gray-800 text-base">Thông báo</h2>
                {unreadNotiCount > 0 && (
                  <button
                    onClick={async () => {
                      await authFetch('/api/notifications', {
                        method: 'PATCH',
                        body: JSON.stringify({ id: 'ALL' }),
                      });
                      loadAllHelperData();
                    }}
                    className="text-xs font-bold text-green-700"
                  >
                    Đọc tất cả
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm">
                  Chưa có thông báo mới.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-2xl border ${
                      n.is_read ? 'bg-white border-gray-100' : 'bg-green-50 border-green-200'
                    }`}
                  >
                    <h4 className="font-bold text-sm text-gray-800">{n.title}</h4>
                    <p className="text-xs text-gray-600 mt-1">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* REWARDS TAB */}
          {activeTab === 'REWARDS' && (
            <div className="space-y-4">
              <div className="bg-gradient-to-br from-orange-400 to-amber-500 rounded-3xl p-5 text-white shadow-lg">
                <p className="text-xs font-bold uppercase opacity-90">Thưởng năng suất hôm nay</p>
                <h3 className="font-black text-xl mt-1">
                  {completedTodayCount} / 5 Ca hoàn thành
                </h3>
                <div className="w-full bg-black/20 h-3 rounded-full overflow-hidden mt-3">
                  <div
                    className="bg-white h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, (completedTodayCount / 5) * 100)}%` }}
                  />
                </div>
                <p className="text-xs mt-2 opacity-90">
                  Điểm bReward hiện có: <b>{helperProfile?.reward_points || 0} điểm</b>
                </p>
              </div>

              <h3 className="font-bold text-sm text-gray-800">Đổi quà bReward Đối tác</h3>
              {rewardCatalog.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl p-4 border border-gray-100 flex justify-between items-center gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-gray-800">
                      {r.badge_emoji} {r.title}
                    </h4>
                    <p className="text-xs text-gray-500">{r.description}</p>
                    <p className="text-xs font-bold text-orange-600 mt-0.5">{r.points_cost} điểm</p>
                  </div>
                  <button
                    onClick={async () => {
                      const res = await authFetch('/api/rewards', {
                        method: 'POST',
                        body: JSON.stringify({ rewardId: r.id }),
                      });
                      const d = await res.json();
                      if (!res.ok) return showToast(d.error || 'Đổi thưởng thất bại');
                      showToast('Đổi quà bReward thành công!');
                      loadAllHelperData();
                    }}
                    className="px-3.5 py-2 bg-orange-500 text-white rounded-xl text-xs font-bold shrink-0"
                  >
                    Đổi ngay
                  </button>
                </div>
              ))}
              {redemptions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-gray-600">Lịch sử đổi quà</p>
                  {redemptions.map((x) => (
                    <div key={x.id} className="bg-green-50 p-2.5 rounded-xl text-xs flex justify-between">
                      <span>{x.reward_catalog?.title}</span>
                      <span className="font-mono font-bold text-green-700">{x.voucher_code}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'PROFILE' && (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm text-center space-y-3">
                <div className="w-20 h-20 bg-green-100 text-4xl mx-auto rounded-full flex items-center justify-center">
                  {helperProfile?.avatar_url || '👩'}
                </div>
                <div>
                  <h3 className="font-black text-xl text-gray-800">{helperProfile?.name}</h3>
                  <p className="text-xs text-gray-500">
                    {helperProfile?.level || 'STANDARD'} • Đánh giá ★ {helperProfile?.rating || 5.0} •{' '}
                    {helperProfile?.jobs_completed || 0} ca hoàn thành
                  </p>
                </div>

                <div className="flex items-center justify-between bg-gray-50 p-3 rounded-2xl text-left">
                  <div>
                    <p className="font-bold text-xs text-gray-800">Tự động nhận đơn phù hợp</p>
                    <p className="text-[11px] text-gray-500">Tự chốt ca khi khách chọn trực tiếp bạn</p>
                  </div>
                  <button
                    onClick={async () => {
                      const next = !helperProfile?.auto_accept;
                      const res = await authFetch('/api/helpers/location', {
                        method: 'POST',
                        body: JSON.stringify({ autoAccept: next }),
                      });
                      if (res.ok) {
                        const d = await res.json();
                        setHelperProfile(d.helper);
                      }
                    }}
                    className={`w-12 h-6 rounded-full relative transition ${
                      helperProfile?.auto_accept ? 'bg-green-500' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition ${
                        helperProfile?.auto_accept ? 'left-6' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveBank} className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-3">
                <h4 className="font-bold text-sm text-gray-800">🏦 Tài khoản Ngân hàng nhận tiền</h4>
                <input
                  type="text"
                  placeholder="Tên ngân hàng (VD: MB Bank, Vietcombank)"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Số tài khoản"
                  value={bankForm.bankAccountNumber}
                  onChange={(e) => setBankForm({ ...bankForm, bankAccountNumber: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Tên chủ tài khoản (VIẾT HOA KHÔNG DẤU)"
                  value={bankForm.bankAccountName}
                  onChange={(e) => setBankForm({ ...bankForm, bankAccountName: e.target.value.toUpperCase() })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs uppercase"
                />
                <button type="submit" className="w-full py-2.5 bg-green-600 text-white rounded-xl font-bold text-xs">
                  Lưu tài khoản ngân hàng
                </button>
              </form>

              <button
                onClick={() => setActiveTab('ACADEMY')}
                className="w-full bg-blue-50 text-blue-800 rounded-2xl p-4 font-bold text-sm flex items-center justify-center gap-2 border border-blue-200"
              >
                <AcademicCapIcon className="w-5 h-5" />
                Học viện Đào tạo & Bảo hiểm SNT Care
              </button>

              <button
                onClick={handleLogout}
                className="w-full bg-red-50 text-red-600 rounded-2xl p-4 font-bold text-sm flex items-center justify-center gap-2 border border-red-100"
              >
                <ArrowRightOnRectangleIcon className="w-5 h-5" />
                Đăng xuất
              </button>
            </div>
          )}
        </main>

        {/* Bottom Nav (Includes JOBS / Ca làm + WALLET + REWARDS!) */}
        <div className="absolute bottom-4 left-0 right-0 px-4 flex items-center justify-between gap-2 z-50">
          <div className="flex-1 bg-white/90 backdrop-blur-xl border border-gray-200 rounded-full h-[58px] flex items-center justify-around px-1 shadow-2xl">
            {(
              [
                { id: 'HOME', Icon: HomeIcon, label: 'Việc mới' },
                { id: 'JOBS', Icon: BriefcaseIcon, label: 'Ca làm', badge: activeCount },
                { id: 'SCHEDULE', Icon: CalendarDaysIcon, label: 'Lịch' },
                { id: 'WALLET', Icon: WalletIcon, label: 'Ví' },
                { id: 'PROFILE', Icon: UserIcon, label: 'Cá nhân' },
              ] as const
            ).map(({ id, Icon, label, ...rest }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center justify-center h-[46px] px-2.5 rounded-full transition ${
                  activeTab === id ? 'bg-green-600 text-white shadow' : 'text-gray-500 hover:text-green-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[9px] font-bold leading-none mt-0.5">{label}</span>
                {'badge' in rest && (rest.badge || 0) > 0 && (
                  <span className="absolute top-0.5 right-1 bg-orange-500 text-white text-[9px] font-black px-1 rounded-full">
                    {rest.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <button
            onClick={() => setActiveTab('REWARDS')}
            className={`w-[54px] h-[54px] rounded-full flex items-center justify-center shadow-2xl border border-gray-200 shrink-0 ${
              activeTab === 'REWARDS' ? 'bg-amber-400 scale-105' : 'bg-white'
            }`}
            title="Thưởng & bReward"
          >
            <span className="text-xl">🏆</span>
          </button>
        </div>

        {chatBooking && (
          <BookingChatModal
            bookingId={chatBooking.id}
            peerName={chatBooking.user?.name || 'Khách hàng'}
            myRole="HELPER"
            onClose={() => setChatBooking(null)}
            onCall={() => router.push(`/call/${chatBooking.id}`)}
          />
        )}
      </div>
    </div>
  );
}
