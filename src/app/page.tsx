"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSharedState } from "@/hooks/useSharedState";
import {
  ChevronLeftIcon,
  CheckCircleIcon,
  QrCodeIcon,
  UserGroupIcon,
  HomeIcon,
  BriefcaseIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  CalendarDaysIcon,
  MapPinIcon,
  ChatBubbleLeftRightIcon,
  PhoneIcon,
  BellIcon,
  UserIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  ArchiveBoxIcon,
} from "@heroicons/react/24/outline";
import { StarIcon as SolidStarIcon } from "@heroicons/react/24/solid";
const CATEGORIES = [
  {
    id: "COOKING_DINING",
    name: "Bếp nút & nấu ăn",
    icon: <BriefcaseIcon className="w-7 h-7 text-green-600" />,
    desc: "Lên thực đơn, Đi chợ, Nấu ăn, Vệ sinh bếp ăn",
  },
  {
    id: "CLEANING_GENERAL",
    name: "Dọn dẹp & Vệ sinh Tổng thể",
    icon: <HomeIcon className="w-7 h-7 text-green-600" />,
    desc: "• Quét dọn, Lau sàn, Hút bụi, Dọn dẹp các phòng\n• Làm sạch chuyên sâu sofa, thảm, rèm, cửa kính\n• Giặt sấy quần áo, ủi đồ và sắp xếp ngăn nắp",
  },
  {
    id: "FAMILY_CARE",
    name: "Chăm sóc con cái và người thân",
    icon: <HeartIcon className="w-7 h-7 text-green-600" />,
    desc: "Trông trẻ, chăm sóc người lớn tuổi",
  },
];
const SUB_SERVICES: Record<string, string[]> = {
  COOKING_DINING: ["Lên thực đơn", "Đi chợ", "Nấu ăn", "Vệ sinh bếp ăn"],
  CLEANING_GENERAL: [
    "Quét dọn, Lau sàn, Hút bụi cho toàn bộ ngôi nhà",
    "Dọn dẹp phòng khách, phòng ngủ",
    "Vệ sinh ghế sofa, thảm, rèm cửa",
    "Làm sạch cửa kính, ban công, bề mặt khó sạch",
    "Giặt sấy quần áo, Ủi đồ và gấp gọn",
    "Cất đồ vào tủ ngăn nắp",
  ],
  FAMILY_CARE: ["Trông trẻ", "chăm sóc người lớn tuổi"],
};
const PACKAGES = [
  { id: "HOURLY", name: "Theo giờ", duration: "1 giờ", price: 60000 },
  { id: "HALF_DAY", name: "Theo buổi", duration: "4 giờ", price: 220000 },
  { id: "FULL_DAY", name: "Theo ngày", duration: "8 giờ", price: 420000 },
];
const MOCK_HELPERS = [
  {
    id: "1",
    name: "Nguyễn Thị Hoa",
    rating: 5.0,
    jobs: 340,
    isNew: false,
    avatar: "👩",
    isOnline: true,
  },
  {
    id: "2",
    name: "Lê Văn Nam",
    rating: 5.0,
    jobs: 12,
    isNew: true,
    avatar: "👨",
    badge: "Người mới nổi bật",
    isOnline: true,
  },
  {
    id: "3",
    name: "Trần Thị Hạnh",
    rating: 4.9,
    jobs: 89,
    isNew: false,
    avatar: "👩",
    isOnline: false,
  },
];

export const formatVietnameseDateTime = (dateString: string) => {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  let hour = d.getHours();
  const minute = d.getMinutes().toString().padStart(2, '0');
  const period = hour >= 12 ? 'Chiều' : 'Sáng';
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  return `${day}/${month}/${year} ${hour}:${minute} ${period}`;
};

export type Booking = {
  startTime?: number;
  endTime?: number;
  calculatedHours?: number;
  finalPrice?: number;
  id: string;
  categoryName: string;
  packageName: string;
  packagePrice: number;
  duration: string;
  helper: any;
  status:
    | "SCHEDULED"
    | "IN_PROGRESS"
    | "WAITING_ACCEPTANCE"
    | "COMPLETED"
    | "PAID"
    | "CANCELED";
  date: string;
  calculatedHours?: number;
  finalPrice?: number;
};
type NotificationItem = {
  id: string;
  title: string;
  message: string;
  time: string;
  isRead: boolean;
};
type RewardStats = {
  points: number;
  charity: number;
  jobs: number;
};
const getGreeting = (name?: string, gender?: string) => {
  const hour = new Date().getHours();
  let timeOfDay = "Chào buổi tối";
  if (hour >= 5 && hour < 11) timeOfDay = "Chào buổi sáng";
  else if (hour >= 11 && hour < 14) timeOfDay = "Chào buổi trưa";
  else if (hour >= 14 && hour < 18) timeOfDay = "Chào buổi chiều";
  
  const title = gender === 'NAM' ? 'anh' : gender === 'NỮ' ? 'chị' : 'bạn';
  const shortName = name ? name.split(' ').pop() : '';
  return `${timeOfDay} ${title} ${shortName}!`.replace(' !', '!');
}

export default function BookingWizard() {
  const router = useRouter();
  const [bookings, setBookings] = useSharedState<Booking[]>(
    "shared_bookings",
    [],
  );
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [dbHelpers, setDbHelpers] = useState<any[]>([]);

  useEffect(() => {
    const initData = async () => {
      const token = localStorage.getItem('supabase_custom_token');
      if (token) {
        await setSupabaseToken(token);
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: existing } = await supabase.from('users').select('*').eq('id', user.id).single();
          if (existing) {
            setCurrentUser({ ...user, ...existing });
          } else {
            setCurrentUser(user);
          }
        } else {
          router.push('/login');
        }
      } else {
        router.push('/login');
      }
      
      const { data: helpersData } = await supabase.from('helpers').select('*').eq('is_online', true);
      if (helpersData) {
        setDbHelpers(helpersData);
      }
    };
    initData();
  }, [router]);

  useEffect(() => {
    if (!currentUser) return;
    
    // Fetch initial bookings
    const fetchBookings = async () => {
      const { data } = await supabase.from('bookings').select('*, helper:helpers(*)').eq('user_id', currentUser.id).order('created_at', { ascending: false });
      if (data) {
        setBookings(data as any);
      }
    };
    fetchBookings();

    const channel = supabase.channel('client_bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings', filter: `user_id=eq.${currentUser.id}` }, (payload) => {
        console.log('Booking update:', payload);
        fetchBookings(); // Refresh bookings on any change
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, setBookings]);

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState("");
  const [selectedSubServices, setSelectedSubServices] = useState<string[]>([]);
  const [selectedPackage, setSelectedPackage] = useState(PACKAGES[0]);
  const [scheduledTime, setScheduledTime] = useState("");
  const [locationAddress, setLocationAddress] = useState("");
  const [availableHelpers, setAvailableHelpers] = useState<any[]>(MOCK_HELPERS);
  const [suggestedHelpers, setSuggestedHelpers] = useState<any[]>([]);
  const [selectedHelper, setSelectedHelper] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState("HOME");
  const [selectedPromo, setSelectedPromo] = useState<any>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [contactAction, setContactAction] = useState<string | null>(null);
  const [showFeatureModal, setShowFeatureModal] = useState<string | null>(null);
  // Chat states
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useSharedState("shared_chat", [
    {
      sender: "helper",
      text: "Chào gia đình, mình sẽ đến đúng giờ ạ!",
      time: "10:00",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  // Progress states
  const [isScanning, setIsScanning] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "1",
      title: "🎁 Giảm 50K cho dịch vụ Vệ sinh",
      message: "Hết hạn vào 15/07. Nhấn để sử dụng ngay!",
      time: "Hôm qua",
      isRead: false,
    },
    {
      id: "2",
      title: "Cập nhật ứng dụng",
      message: "Phiên bản mới với giao diện đẹp hơn vừa ra mắt.",
      time: "2 ngày trước",
      isRead: true,
    },
  ]);
  const [stats, setStats] = useSharedState<RewardStats>("shared_user_stats", {
    points: 2450,
    charity: 0,
    jobs: 0,
  });
  const [helperEarnings, setHelperEarnings] = useSharedState<any>(
    "shared_helper_earnings",
    { today: 450000, total: 4500000, daily: {} },
  );
  const [showMockTimeModal, setShowMockTimeModal] = useState<string | null>(
    null,
  );
  const [mockHours, setMockHours] = useState("");
  const [mockMinutes, setMockMinutes] = useState("");
  const [rating, setRating] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState(0);
  const [showCancelModal, setShowCancelModal] = useState<string | null>(null);
  const addNotification = (title: string, message: string) => {
    setNotifications((prev) => [
      {
        id: Date.now().toString(),
        title,
        message,
        time: "Vừa xong",
        isRead: false,
      },
      ...prev,
    ]);
  };
  const toggleSubService = (service: string) => {
    setSelectedSubServices((prev) =>
      prev.includes(service)
        ? prev.filter((s) => s !== service)
        : [...prev, service],
    );
  };
  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };
  const handleProceedToStep3 = async () => {
    setStep(3);
    setIsScanning(true);
    setSuggestedHelpers([]);
    
    if (scheduledTime) {
      const dateOnly = scheduledTime.split('T')[0];
      const timeOnly = scheduledTime.split('T')[1];
      const hour = parseInt(timeOnly.split(':')[0], 10);
      let targetShift = "9h-11h";
      if (hour >= 7 && hour < 9) targetShift = "7h-9h";
      else if (hour >= 9 && hour < 11) targetShift = "9h-11h";
      else if (hour >= 11 && hour < 13) targetShift = "11h-13h";
      else if (hour >= 13 && hour < 15) targetShift = "13h-15h";
      else if (hour >= 15 && hour < 17) targetShift = "15h-17h";
      else if (hour >= 17 && hour < 19) targetShift = "17h-19h";
      else if (hour >= 19 && hour <= 21) targetShift = "19h-21h";
      
      try {
        const res = await fetch('/api/helpers/schedule?date=' + dateOnly);
        if (res.ok) {
          const data = await res.json();
          const busyHelpers = data.availableHelpers || {}; // In the new logic, shifts array stores busy shifts
          
          const { data: allHelpers } = await supabase.from('helpers').select('*').eq('is_online', true);
          const { data: allBookings } = await supabase.from('bookings').select('*');
          
          if (allHelpers) {
            const filtered = allHelpers.filter(h => {
              const isBusy = busyHelpers[h.id] && busyHelpers[h.id].includes(targetShift);
              if (isBusy) return false;
              
              const hasBooking = allBookings?.some(b => {
                 if (['CANCELED', 'COMPLETED', 'PAID'].includes(b.status)) return false;
                 // Assuming helper_id is how bookings link to helper (actually it's inside helper json but let's check b.helper_id)
                 // Note: bookings structure has helper column which is JSON. Let's use b.helper?.id
                 if (b.helper?.id !== h.id && b.helper_id !== h.id) return false;
                 
                 const bDateObj = new Date(b.scheduled_time || b.created_at);
                 const bDateOnly = bDateObj.toISOString().split('T')[0];
                 if (bDateOnly !== dateOnly) return false;
                 
                 const bHour = bDateObj.getHours();
                 let bShift = "9h-11h";
                 if (bHour >= 7 && bHour < 9) bShift = "7h-9h";
                 else if (bHour >= 9 && bHour < 11) bShift = "9h-11h";
                 else if (bHour >= 11 && bHour < 13) bShift = "11h-13h";
                 else if (bHour >= 13 && bHour < 15) bShift = "13h-15h";
                 else if (bHour >= 15 && bHour < 17) bShift = "15h-17h";
                 else if (bHour >= 17 && bHour < 19) bShift = "17h-19h";
                 else if (bHour >= 19 && bHour <= 21) bShift = "19h-21h";
                 
                 return bShift === targetShift;
              });
              
              return !hasBooking;
            });
            
            setDbHelpers(filtered);
            
            if (filtered.length === 0) {
              const timeSlots = ["7h-9h", "9h-11h", "11h-13h", "13h-15h", "15h-17h", "17h-19h", "19h-21h"];
              const suggested = allHelpers.slice(0, 3).map(h => {
                  const hBusy = busyHelpers[h.id] || [];
                  const hBookings = allBookings?.filter(b => 
                    (b.helper?.id === h.id || b.helper_id === h.id) && 
                    new Date(b.scheduled_time || b.created_at).toISOString().split('T')[0] === dateOnly && 
                    !['CANCELED', 'COMPLETED', 'PAID'].includes(b.status)
                  ) || [];
                  
                  const availableShifts = timeSlots.filter(slot => {
                      if (hBusy.includes(slot)) return false;
                      const hasBooking = hBookings.some(b => {
                         const bHour = new Date(b.scheduled_time || b.created_at).getHours();
                         let bShift = "9h-11h";
                         if (bHour >= 7 && bHour < 9) bShift = "7h-9h";
                         else if (bHour >= 9 && bHour < 11) bShift = "9h-11h";
                         else if (bHour >= 11 && bHour < 13) bShift = "11h-13h";
                         else if (bHour >= 13 && bHour < 15) bShift = "13h-15h";
                         else if (bHour >= 15 && bHour < 17) bShift = "15h-17h";
                         else if (bHour >= 17 && bHour < 19) bShift = "17h-19h";
                         else if (bHour >= 19 && bHour <= 21) bShift = "19h-21h";
                         return bShift === slot;
                      });
                      return !hasBooking;
                  });
                  
                  return { ...h, availableShifts };
              }).filter(h => h.availableShifts.length > 0);
              
              setSuggestedHelpers(suggested);
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    
    setTimeout(() => setIsScanning(false), 2500); // Simulate scanning delay
  };
  const resetFlow = () => {
    setStep(1);
    setActiveTab("HOME");
    setCategory("");
    setSelectedSubServices([]);
    setScheduledTime("");
    setLocationAddress("");
    setSelectedHelper(null);
    setRating(0);
  };
  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans max-w-md mx-auto sm:border-x sm:border-gray-200 shadow-xl overflow-hidden relative z-0">
      {/* High-tech Depth Background (Persistent across all steps) */}
      <div className="absolute inset-0 bg-gray-50 overflow-hidden -z-20 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-72 h-72 bg-green-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-60"></div>
        <div className="absolute top-[20%] left-[-20%] w-72 h-72 bg-emerald-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-60"></div>
        <div className="absolute bottom-[-10%] right-[10%] w-64 h-64 bg-cyan-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-50"></div>
      </div>
      {/* Gradient Header Overlay */}
      <div className="absolute top-0 inset-x-0 h-[35%] bg-gradient-to-b from-green-900 via-green-700 to-transparent -z-10" />
      {/* Persistent Header for Steps 2-5 */}
      {step > 1 && (
        <header className="flex items-center px-4 pt-6 pb-2 shrink-0">
          <button
            onClick={handleBack}
            className="p-2 -ml-2 text-white hover:bg-white/20 transition bg-white/10 rounded-full backdrop-blur-md shadow-sm border border-white/20"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
          <h1 className="mx-auto text-lg font-bold text-white pr-8 tracking-tight">
            {step === 2 && "Chi tiết dịch vụ"}
            {step === 3 && "Chọn đối tác"}
            {step === 4 && "Đang thực hiện"}
            {step === 5 && "Nghiệm thu & Thanh toán"}
          </h1>
        </header>
      )}
      {/* Main Content Area - Flexible height to prevent scrolling */}
      <main className="flex-1 flex flex-col px-5 pt-3 pb-6 min-h-0 relative">
        {/* STEP 1: HOME SCREEN */}
        {step === 1 && (
          <div className="h-full flex flex-col overflow-y-auto hide-scrollbar pb-28">
            {/* Top Bar - Compact */}
            <div className="pt-3 pb-2 shrink-0">
              <div className="flex justify-between items-center mb-1">
                <div
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => setShowCompanyModal(true)}
                >
                  <div className="w-16 h-16 bg-white shadow-lg border-2 border-white/40 rounded-full flex items-center justify-center group-hover:scale-105 transition overflow-hidden p-0">
                    <img
                      src="/snt-logo.png"
                      alt="Logo"
                      className="w-full h-full object-cover scale-[1.02]"
                    />
                  </div>
                  <div>
                    <p className="text-[15px] text-green-100/90 uppercase tracking-widest font-bold mb-0.5">
                      Siêu Nội Trợ
                    </p>
                    <p className="font-black text-lg text-white leading-none tracking-tight group-hover:text-green-100 transition">
                      {currentUser ? getGreeting(currentUser.name, currentUser.user_metadata?.gender) : "xin chào bạn!"}
                    </p>
                  </div>
                </div>
                <div
                  className="bg-white/10 backdrop-blur-md p-2 rounded-xl cursor-pointer hover:bg-white/20 transition shadow-lg border border-white/20"
                  onClick={() => setShowReferralModal(true)}
                >
                  <svg
                    className="w-5 h-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.5"
                      d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                    />
                  </svg>
                </div>
              </div>
            </div>
            {activeTab === "HOME" && (
              <div className="animate-in fade-in zoom-in-95 duration-300">
                {/* Services Grid - Stacked Compact */}
                <div className="mt-2 shrink-0">
                  <h2 className="font-extrabold text-gray-800 mb-3 text-base tracking-tight">
                    Dịch vụ của chúng tôi
                  </h2>
                  <div className="flex flex-col gap-2.5 justify-center">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setCategory(cat.id);
                          setStep(2);
                        }}
                        className="flex items-center gap-4 p-3.5 bg-white/70 backdrop-blur-lg rounded-2xl shadow-sm border border-white/60 hover:border-green-300 hover:shadow-md hover:-translate-y-0.5 transition-all text-left group"
                      >
                        <div className="bg-gradient-to-br from-green-50 to-emerald-100 p-2.5 rounded-xl group-hover:scale-110 transition-transform shadow-sm shrink-0 border border-white">
                          {cat.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-800 text-base group-hover:text-green-700 transition">
                            {cat.name}
                          </h3>
                          <p className="text-[12px] text-gray-500 mt-1 whitespace-pre-line leading-relaxed">
                            {cat.desc}
                          </p>
                        </div>
                        <ChevronLeftIcon className="w-5 h-5 text-gray-300 rotate-180 shrink-0 group-hover:text-green-500 transition-colors" />
                      </button>
                    ))}
                  </div>
                </div>
                {/* Video Promo Space */}
                <div className="mt-6 shrink-0">
                  <div className="relative w-full h-40 bg-gray-900 rounded-2xl overflow-hidden shadow-lg group cursor-pointer border border-white/20">
                    <div className="absolute inset-0 bg-gradient-to-tr from-green-900 to-emerald-700 opacity-90 transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 flex flex-col justify-center p-4 bg-gradient-to-r from-black/60 to-transparent">
                      <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded w-max mb-1 uppercase tracking-wider shadow-sm flex items-center gap-1">
                        <svg
                          className="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Video
                      </span>
                      <h3 className="text-white font-bold text-sm leading-tight max-w-[70%]">
                        Giới thiệu dịch vụ chuẩn 5 sao của Siêu Nội Trợ
                      </h3>
                    </div>
                  </div>
                </div>
                {/* Promo Carousel - Full Width */}
                <div className="mt-5 shrink-0 -mx-5 relative">
                  <div className="overflow-x-auto pb-4 pt-2 px-5 snap-x snap-mandatory hide-scrollbar">
                    <div className="flex gap-4 w-max">
                      {/* Promo 1 */}
                      <div
                        className="snap-center w-[320px] h-40 bg-gradient-to-tr from-green-500 to-emerald-400 rounded-3xl p-5 text-white shadow-xl relative overflow-hidden flex flex-col justify-center cursor-pointer hover:scale-[1.02] transition"
                        onClick={() =>
                          setSelectedPromo({
                            title: "Giảm 50K",
                            subtitle: "Cho lần đầu đặt dịch vụ",
                            type: "Khuyến mãi",
                          })
                        }
                      >
                        <div className="absolute right-[-10%] top-[-10%] opacity-20 text-9xl">
                          🎁
                        </div>
                        <span className="bg-white/20 text-xs font-bold px-2 py-0.5 rounded w-max mb-2 uppercase tracking-wider backdrop-blur-md">
                          Khuyến mãi
                        </span>
                        <h3 className="font-black text-2xl leading-tight mb-1">
                          Giảm 50K
                        </h3>
                        <p className="text-sm font-medium opacity-90">
                          Cho lần đầu đặt dịch vụ
                        </p>
                      </div>
                      {/* Promo 2 */}
                      <div
                        className="snap-center w-[320px] h-40 bg-gradient-to-tr from-orange-400 to-amber-400 rounded-3xl p-5 text-white shadow-xl relative overflow-hidden flex flex-col justify-center cursor-pointer hover:scale-[1.02] transition"
                        onClick={() =>
                          setSelectedPromo({
                            title: "Đồng giá 50K/giờ",
                            subtitle: "Khung giờ 13:00 - 16:00",
                            type: "Giờ vàng",
                          })
                        }
                      >
                        <div className="absolute right-[-10%] top-[-10%] opacity-20 text-9xl">
                          ⏰
                        </div>
                        <span className="bg-white/20 text-xs font-bold px-2 py-0.5 rounded w-max mb-2 uppercase tracking-wider backdrop-blur-md">
                          Giờ vàng
                        </span>
                        <h3 className="font-black text-2xl leading-tight mb-1">
                          Đồng giá 50K/giờ
                        </h3>
                        <p className="text-sm font-medium opacity-90">
                          Khung giờ 13:00 - 16:00
                        </p>
                      </div>
                      {/* Promo 3 */}
                      <div
                        className="snap-center w-[320px] h-40 bg-gradient-to-tr from-cyan-500 to-blue-500 rounded-3xl p-5 text-white shadow-xl relative overflow-hidden flex flex-col justify-center cursor-pointer hover:scale-[1.02] transition"
                        onClick={() =>
                          setSelectedPromo({
                            title: "Hoàn 10%",
                            subtitle: "Khi quét mã QR ngân hàng",
                            type: "Thanh toán",
                          })
                        }
                      >
                        <div className="absolute right-[-5%] top-[-10%] opacity-20 text-9xl">
                          💳
                        </div>
                        <span className="bg-white/20 text-xs font-bold px-2 py-0.5 rounded w-max mb-2 uppercase tracking-wider backdrop-blur-md">
                          Thanh toán
                        </span>
                        <h3 className="font-black text-2xl leading-tight mb-1">
                          Hoàn 10%
                        </h3>
                        <p className="text-sm font-medium opacity-90">
                          Khi quét mã QR ngân hàng
                        </p>
                      </div>
                    </div>
                  </div>
                  {/* Pagination Dots */}
                  <div className="flex justify-center gap-2 mt-1 mb-6">
                    <div className="w-5 h-1.5 bg-green-500 rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
                    <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === "HISTORY" && (
              <div className="animate-in fade-in zoom-in-95 duration-300 pt-4 px-1 pb-28">
                <h2 className="font-extrabold text-gray-800 mb-3 text-base tracking-tight">
                  Lịch sử giao dịch
                </h2>
                <div className="flex flex-col gap-4">
                  {bookings.length === 0 ? (
                    <div className="text-center text-gray-400 py-10">
                      Chưa có lịch sử giao dịch
                    </div>
                  ) : (
                    bookings.map((b) => (
                      <div
                        key={b.id}
                        className="bg-white/90 backdrop-blur-lg rounded-3xl p-5 shadow-sm border border-white/60"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-black text-gray-800 text-base">
                              {b.categoryName}
                            </h3>
                            <p className="text-xs text-gray-500 font-medium mt-0.5">
                              {b.date} • {b.packageName}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${b.status === "SCHEDULED" ? "bg-amber-100 text-amber-700" : b.status === "IN_PROGRESS" ? "bg-blue-100 text-blue-700" : b.status === "WAITING_ACCEPTANCE" ? "bg-purple-100 text-purple-700" : b.status === "CANCELED" ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}
                          >
                            {b.status === "SCHEDULED"
                              ? "Chờ đến"
                              : b.status === "IN_PROGRESS"
                                ? "Đang làm"
                                : b.status === "WAITING_ACCEPTANCE"
                                  ? "Chờ nghiệm thu"
                                  : b.status === "CANCELED"
                                    ? "Đã hủy"
                                    : "Hoàn thành"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 bg-gray-50/50 p-3 rounded-2xl mb-4 border border-gray-100">
                          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-xl shadow-sm">
                            {b.helper.avatar}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold text-gray-800">
                              {b.helper.name}
                            </p>
                            <p className="text-[10px] text-green-600 font-bold uppercase tracking-widest">
                              {b.status === "SCHEDULED"
                                ? "Đối tác sẽ đến"
                                : "Đối tác phụ trách"}
                            </p>
                          </div>
                          {(b.status === "SCHEDULED" || b.status === "IN_PROGRESS") && (
                            <button
                              onClick={() => router.push('/call/' + b.id)}
                              className="bg-green-100 hover:bg-green-200 text-green-700 p-2.5 rounded-full transition shadow-sm border border-green-200"
                            >
                              <PhoneIcon className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                        {b.status === "SCHEDULED" && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => setShowCancelModal(b.id)}
                              className="flex-1 py-3 bg-red-50 text-red-600 border border-red-100 rounded-xl font-bold hover:bg-red-100 transition text-xs uppercase tracking-wider"
                            >
                              Hủy đơn
                            </button>
                            <button
                              onClick={() => {
                                setBookings(
                                  bookings.map((x) =>
                                    x.id === b.id
                                      ? { ...x, status: "IN_PROGRESS" }
                                      : x,
                                  ),
                                );
                                addNotification(
                                  "Bắt đầu công việc",
                                  `Đối tác ${b.helper.name} đã bắt đầu công việc. Thời gian đang được tính.`,
                                );
                              }}
                              className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition text-xs uppercase tracking-wider"
                            >
                              (MOCK: Bắt đầu làm)
                            </button>
                          </div>
                        )}
                        {b.status === "IN_PROGRESS" && (
                          <button
                            onClick={() => setShowMockTimeModal(b.id)}
                            className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-xl font-bold hover:shadow-lg transition text-xs uppercase tracking-wider"
                          >
                            (Giả lập: Đối tác bấm "Hoàn thành")
                          </button>
                        )}
                        {b.status === "WAITING_ACCEPTANCE" && (
                          <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-4 text-center">
                            <p className="text-sm text-gray-600 font-medium mb-1">
                              Thời gian thực tế:{" "}
                              <span className="font-bold text-gray-800">
                                {b.calculatedHours} giờ
                              </span>
                            </p>
                            <p className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">
                              {b.finalPrice?.toLocaleString("vi-VN")}đ
                            </p>
                          </div>
                        )}
                        {b.status === "WAITING_ACCEPTANCE" && (
                          <button
                            onClick={() => {
                              setStep(5);
                              setSelectedPackage({
                                ...(PACKAGES.find(
                                  (p) => p.name === b.packageName,
                                ) || PACKAGES[0]),
                                price: b.finalPrice || b.packagePrice,
                                duration: `${b.calculatedHours} giờ`,
                              });
                              setSelectedHelper(b.helper);
                              setBookings(
                                bookings.map((x) =>
                                  x.id === b.id
                                    ? { ...x, status: "COMPLETED" }
                                    : x,
                                ),
                              );
                            }}
                            className="w-full py-3.5 bg-gradient-to-r from-orange-400 to-amber-500 text-white rounded-xl font-black hover:shadow-lg transition text-sm animate-bounce"
                          >
                            Nghiệm thu & Thanh toán
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
            {activeTab === "NOTIFICATIONS" && (
              <div className="animate-in fade-in zoom-in-95 duration-300 pt-4 px-1 pb-28">
                <h2 className="font-extrabold text-gray-800 mb-3 text-base tracking-tight">
                  Thông báo
                </h2>
                <div className="flex flex-col gap-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`${n.isRead ? "bg-white/70" : "bg-orange-50/90"} backdrop-blur-lg rounded-2xl p-4 shadow-sm border ${n.isRead ? "border-white/60 hover:border-green-300" : "border-orange-200/60 hover:border-orange-300"} cursor-pointer hover:shadow-md transition-all`}
                      onClick={() =>
                        setNotifications(
                          notifications.map((x) =>
                            x.id === n.id ? { ...x, isRead: true } : x,
                          ),
                        )
                      }
                    >
                      <h3
                        className={`font-bold ${n.isRead ? "text-gray-800" : "text-orange-800"} text-sm flex justify-between`}
                      >
                        {n.title}{" "}
                        <span className="text-[10px] text-gray-400 font-normal">
                          {n.time}
                        </span>
                      </h3>
                      <p
                        className={`text-xs ${n.isRead ? "text-gray-500" : "text-orange-600"} mt-1 leading-relaxed`}
                      >
                        {n.message}
                      </p>
                      {n.title.includes("Giảm 50K") &&
                        !n.isRead &&
                        appliedPromo === 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setAppliedPromo(50000);
                              addNotification(
                                "Áp dụng mã thành công",
                                "Bạn đã áp dụng voucher giảm 50.000đ cho lần đặt dịch vụ tiếp theo.",
                              );
                              setNotifications((prev) =>
                                prev.map((x) =>
                                  x.id === n.id ? { ...x, isRead: true } : x,
                                ),
                              );
                            }}
                            className="mt-2 bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-orange-200 transition-colors"
                          >
                            Sử dụng ngay!
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {activeTab === "PROFILE" && (
              <div className="animate-in fade-in zoom-in-95 duration-300 pt-2 flex flex-col gap-4">
                {/* Header Row */}
                <div className="flex items-center gap-3 px-1 mt-2 cursor-pointer group">
                  <div className="relative">
                    <div className="w-14 h-14 bg-gradient-to-tr from-cyan-400 to-green-400 rounded-full flex items-center justify-center text-white text-2xl shadow-md border-2 border-white">
                      👨
                    </div>
                    <div className="absolute bottom-0 right-0 w-4 h-4 bg-orange-400 border-2 border-white rounded-full flex items-center justify-center">
                      <span className="text-[8px] text-white font-bold">i</span>
                    </div>
                  </div>
                  <div className="flex-1 text-white">
                    <h2 className="font-bold text-white text-lg flex items-center gap-1 drop-shadow-md">
                      Phạm Lâm Hào121212{" "}
                      <ChevronLeftIcon className="w-4 h-4 rotate-180 text-white/70" />
                    </h2>
                    <p className="text-sm text-green-100 font-medium drop-shadow-sm">
                      +84939698893
                    </p>
                  </div>
                </div>
                {/* Identity Verification */}
                <div className="bg-white/90 backdrop-blur-xl rounded-2xl p-4 shadow-lg border border-white/60 flex items-center gap-4 cursor-pointer hover:bg-white transition mt-2">
                  <div className="w-12 h-10 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0 border border-indigo-100">
                    <div className="w-8 h-6 bg-gradient-to-r from-indigo-200 to-indigo-300 rounded overflow-hidden relative">
                      <div className="absolute top-1 left-1 w-2 h-2 bg-white rounded-full"></div>
                      <div className="absolute bottom-1 right-1 w-3 h-1 bg-white rounded-full"></div>
                      <div className="absolute top-0 right-0 w-3 h-3 bg-green-400 rounded-bl-full flex items-center justify-center">
                        <CheckCircleIcon className="w-2 h-2 text-white" />
                      </div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800 text-sm">
                      Xác thực danh tính
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">
                      Vui lòng hoàn tất xác minh danh tính bằng cách quét mặt
                      hoặc giấy tờ tùy thân ngay hôm nay
                    </p>
                  </div>
                </div>
                <div className="flex justify-center -mt-1 -mb-2">
                  <div className="w-6 h-1 bg-green-400/50 rounded-full"></div>
                </div>
                {/* Green Race Card */}
                <div className="bg-gradient-to-br from-cyan-50 via-green-50 to-green-50 rounded-3xl p-4 shadow-sm border border-green-100/50 overflow-hidden relative mt-1">
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="bg-green-200/50 text-green-800 text-xs font-black px-3 py-1 -ml-4 -mt-4 rounded-br-2xl tracking-widest">
                      GREEN RACE
                    </div>

                  </div>
                  <div className="flex justify-between items-center relative z-10">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-16 h-16 bg-gradient-to-br from-orange-200 to-orange-400 rounded-full flex items-center justify-center p-1 shadow-md">
                        <div className="w-full h-full bg-white rounded-full flex items-center justify-center">
                          <svg
                            className="w-8 h-8 text-green-500"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-1-11.414V14h2v-3.414l2.293 2.293 1.414-1.414L12 6.757l-4.707 4.708 1.414 1.414L11 10.586z"
                              style={{
                                transform: "scaleY(-1)",
                                transformOrigin: "center",
                              }}
                            />
                          </svg>
                        </div>
                      </div>
                      <span className="bg-green-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm">
                        Người Ươm Mầm
                      </span>
                    </div>
                    <div className="flex flex-col items-end text-right">
                      <p className="text-green-900 font-bold text-[11px] mb-1">
                        Số tiền đóng góp từ thiện của bạn:
                      </p>
                      <div className="bg-gradient-to-r from-orange-200 to-orange-100 rounded-full px-6 py-1 mb-1 shadow-inner border border-orange-200/50 min-w-[6rem] text-center">
                        <span className="text-orange-800 font-black text-lg">
                          {stats.charity.toLocaleString("vi-VN")} VNĐ
                        </span>
                      </div>
                      <p className="text-green-800 text-[10px] font-bold leading-tight mt-1">
                        Mỗi lượt dùng: 5.000 đ<br />
                        Mỗi lượt giới thiệu: 2.000 đ
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-green-800 font-bold text-center mt-4 px-1 relative z-10 leading-relaxed bg-green-100/50 rounded-xl p-3">
                    Cám ơn bạn, mỗi lượt sử dụng dịch vụ là bạn đã tạo việc làm
                    cho người giúp việc và đóng góp học bổng cho trẻ em nghèo
                    hiếu học
                  </p>
                  <div className="flex justify-around mt-4 pt-4 border-t border-green-200/50 relative z-10">
                    <div className="flex flex-col items-center w-1/2">
                      <p className="text-[10px] text-green-800 font-bold text-center h-6 leading-tight">
                        Tạo việc làm cho
                      </p>
                      <p className="font-black text-green-900 text-base mt-1">
                        {stats.jobs}
                      </p>
                    </div>
                    <div className="flex flex-col items-center w-1/2 border-l border-green-200/50">
                      <p className="text-[10px] text-green-800 font-bold text-center h-6 leading-tight">
                        Bạn bè giới thiệu
                        <br />
                        sử dụng
                      </p>
                      <p className="font-black text-green-900 text-base mt-1">
                        0
                      </p>
                    </div>
                  </div>
                  {/* Decorative background circle */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full blur-2xl pointer-events-none"></div>
                </div>
                {/* Main Menu List */}
                <div className="mt-4 mb-6 flex-1 flex flex-col gap-3">

                  <a
                    href="tel:0939149966"
                    className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 shadow-sm border border-white/60 flex items-center gap-4 cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-50 to-red-100 rounded-xl flex items-center justify-center text-2xl drop-shadow-sm border border-white">
                      📞
                    </div>
                    <span className="font-bold text-gray-800 text-sm flex-1">
                      Hotline:{" "}
                      <span className="text-orange-600 ml-1">0939149966</span>
                    </span>
                    <ChevronLeftIcon className="w-5 h-5 text-gray-400 rotate-180" />
                  </a>
                  <div
                    onClick={() => setShowFeatureModal("Thẻ Quà Tặng")}
                    className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 shadow-sm border border-white/60 flex items-center gap-4 cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-cyan-50 to-blue-100 rounded-xl flex items-center justify-center text-2xl drop-shadow-sm border border-white">
                      🎁
                    </div>
                    <span className="font-bold text-gray-800 text-sm flex-1">
                      Thẻ Quà Tặng
                    </span>
                    <ChevronLeftIcon className="w-5 h-5 text-gray-400 rotate-180" />
                  </div>
                  <div
                    onClick={() => setShowReferralModal(true)}
                    className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 shadow-sm border border-white/60 flex items-center gap-4 cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-50 to-pink-100 rounded-xl flex items-center justify-center text-2xl drop-shadow-sm border border-white">
                      👥
                    </div>
                    <span className="font-bold text-gray-800 text-sm flex-1">
                      Giới thiệu bạn bè
                    </span>
                    <ChevronLeftIcon className="w-5 h-5 text-gray-400 rotate-180" />
                  </div>
                </div>
              </div>
            )}
            {activeTab === "REWARDS" && (
              <div className="animate-in fade-in zoom-in-95 duration-300 pt-4 flex flex-col items-center px-1">
                <div className="text-6xl mb-3">🏆</div>
                <h2 className="font-extrabold text-gray-800 text-base tracking-tight mb-2">
                  Phần thưởng của bạn
                </h2>
                <div className="bg-gradient-to-r from-orange-400 to-amber-500 text-white p-6 rounded-3xl w-full mt-6 shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-20 text-6xl">
                    ✨
                  </div>
                  <p className="text-sm font-medium opacity-90">
                    Điểm tích lũy
                  </p>
                  <p className="text-4xl font-black mt-1">
                    {stats.points.toLocaleString("vi-VN")}
                  </p>
                  <button className="mt-4 bg-white text-orange-600 font-bold px-4 py-2 rounded-xl text-sm hover:shadow-md transition cursor-pointer">
                    Đổi quà ngay
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        {/* STEP 2: SUB-SERVICES, PACKAGES, TIME & LOCATION */}
        {step === 2 && (
          <div className="h-full flex flex-col pt-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex-1 flex flex-col gap-4 min-h-0 overflow-y-auto hide-scrollbar pb-4">
              {/* Sub-services */}
              <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-4 shadow-sm border border-white/60 shrink-0">
                <h2 className="text-[11px] font-bold text-green-600 uppercase tracking-widest mb-3">
                  Chi tiết công việc
                </h2>
                <div className="flex flex-col gap-2">
                  {SUB_SERVICES[category].map((sub) => (
                    <label
                      key={sub}
                      className="flex items-start gap-2 p-2.5 rounded-xl border border-green-100/50 bg-white hover:bg-green-50 cursor-pointer transition shadow-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSubServices.includes(sub)}
                        onChange={() => toggleSubService(sub)}
                        className="w-4 h-4 mt-0.5 text-green-600 rounded focus:ring-green-500 border-green-200 shrink-0"
                      />
                      <span className="text-[13px] text-gray-700 font-medium leading-normal">
                        {sub}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              {/* Packages */}
              <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-4 shadow-sm border border-white/60 shrink-0">
                <h2 className="text-[11px] font-bold text-green-600 uppercase tracking-widest mb-3">
                  Gói dịch vụ
                </h2>
                <div className="flex flex-col gap-2.5">
                  {PACKAGES.map((pkg) => (
                    <button
                      key={pkg.id}
                      onClick={() => setSelectedPackage(pkg)}
                      className={`flex justify-between items-center p-3.5 rounded-2xl border-2 transition-all shadow-sm ${selectedPackage.id === pkg.id ? "border-green-500 bg-gradient-to-r from-green-50 to-emerald-50 scale-[1.02]" : "border-white bg-white hover:border-green-200"}`}
                    >
                      <div className="text-left">
                        <h3
                          className={`font-bold text-sm ${selectedPackage.id === pkg.id ? "text-green-700" : "text-gray-800"}`}
                        >
                          {pkg.name}
                        </h3>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {pkg.duration}
                        </p>
                      </div>
                      <span
                        className={`font-black ${selectedPackage.id === pkg.id ? "text-green-600 text-lg" : "text-gray-600 text-base"}`}
                      >
                        {pkg.price.toLocaleString("vi-VN")}đ
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              {/* Date & Location Pickers */}
              <div className="bg-white/70 backdrop-blur-lg rounded-2xl p-4 shadow-sm border border-white/60 shrink-0">
                <h2 className="text-[11px] font-bold text-green-600 uppercase tracking-widest mb-3">
                  Thời gian & Địa điểm
                </h2>
                <div className="flex flex-col gap-3">
                  <div className="relative">
                    <CalendarDaysIcon className="w-5 h-5 absolute left-3 top-3.5 text-green-600" />
                    <input
                      type="datetime-local"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full bg-white border border-green-100 rounded-xl pl-10 pr-3 py-3 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 text-gray-700"
                    />
                  </div>
                  <div className="relative">
                    <MapPinIcon className="w-5 h-5 absolute left-3 top-3.5 text-green-600" />
                    <input
                      type="text"
                      placeholder="Nhập địa chỉ (VD: 123 Lê Lợi, Q1)"
                      value={locationAddress}
                      onChange={(e) => setLocationAddress(e.target.value)}
                      className="w-full bg-white border border-green-100 rounded-xl pl-10 pr-3 py-3 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 text-gray-700 placeholder-gray-400"
                    />
                  </div>
                </div>
              </div>
            </div>
            <button
              disabled={
                selectedSubServices.length === 0 ||
                !scheduledTime ||
                !locationAddress
              }
              onClick={handleProceedToStep3}
              className="mt-2 shrink-0 w-full py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed hover:from-green-700 hover:to-emerald-600 text-white rounded-2xl font-bold text-base shadow-xl shadow-green-500/30 transition-all active:scale-[0.98]"
            >
              Tiếp tục tìm người
            </button>
          </div>
        )}
        {/* STEP 3: HELPER SELECTION */}
        {step === 3 && (
          <div className="h-full flex flex-col pt-2 animate-in fade-in duration-500">
            {isScanning ? (
              <div className="flex-1 flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
                <div className="relative w-32 h-32 mb-8">
                  <div className="absolute inset-0 border-2 border-green-300 rounded-full animate-ping opacity-30"></div>
                  <div className="absolute inset-4 border-2 border-green-400 rounded-full animate-[ping_1.5s_infinite] opacity-40"></div>
                  <div className="absolute inset-8 border-2 border-green-500 rounded-full animate-pulse opacity-50"></div>
                  <div className="absolute inset-0 bg-green-50/50 rounded-full blur-md"></div>
                  <div className="absolute inset-1/2 w-full h-1 bg-gradient-to-r from-transparent to-green-500 origin-left animate-[spin_2s_linear_infinite] opacity-60 mix-blend-multiply"></div>
                  <MapPinIcon className="w-8 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-green-600" />
                </div>
                <h3 className="text-xl font-black text-green-900 mb-2">
                  Đang quét khu vực
                </h3>
                <p className="text-sm text-green-700/80 text-center max-w-[280px]">
                  Đang tìm kiếm người giúp việc phù hợp, đang hoạt động quanh{" "}
                  {locationAddress || "khu vực của bạn"}...
                </p>
              </div>
            ) : (
              <div className="h-full flex flex-col animate-in slide-in-from-bottom-4 duration-500">
                <div className="bg-green-900/40 backdrop-blur-md text-green-50 p-3.5 rounded-2xl text-[12px] leading-relaxed border border-green-400/20 shadow-inner mb-4 shrink-0 flex gap-3 items-center">
                  <span className="text-2xl shrink-0">🤖</span>
                  <p>
                    Hệ thống tự động đề xuất đối tác{" "}
                    <strong className="text-white">đang hoạt động</strong> &{" "}
                    <strong className="text-white">5 sao</strong> phù hợp với
                    yêu cầu của bạn.
                  </p>
                </div>
                <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto hide-scrollbar pb-2">
                  {dbHelpers.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                      <span className="text-4xl mb-3">{suggestedHelpers.length > 0 ? "🤔" : "😴"}</span>
                      <h3 className="font-bold text-gray-800">Không tìm thấy Đối tác đúng giờ</h3>
                      <p className="text-xs text-gray-500 mt-1 mb-4">
                        {suggestedHelpers.length > 0 
                          ? "Tuy nhiên, chúng tôi tìm thấy một số đối tác rảnh vào thời gian khác trong ngày hôm nay ở gần bạn:" 
                          : "Hiện không có đối tác nào rảnh trong khu vực của bạn. Vui lòng chọn ngày giờ khác!"}
                      </p>
                      
                      {suggestedHelpers.length > 0 ? (
                        <div className="w-full flex flex-col gap-3">
                          {suggestedHelpers.map(helper => (
                            <div key={helper.id} className="bg-white/80 p-3 rounded-2xl border border-gray-200 text-left flex justify-between items-center shadow-sm">
                              <div>
                                <h4 className="font-bold text-sm text-gray-800">{helper.name}</h4>
                                <div className="flex gap-1 mt-1">
                                  {helper.availableShifts?.map((shift: string) => (
                                    <span key={shift} className="bg-green-100 text-green-700 text-[9px] font-bold px-2 py-0.5 rounded-full">
                                      Ca {shift}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  // Auto-adjust time to match the shift (mock)
                                  setDbHelpers([helper]);
                                  setSuggestedHelpers([]);
                                }}
                                className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md hover:scale-105 transition"
                              >
                                Chọn & Đổi giờ
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <button onClick={() => setStep(2)} className="mt-2 bg-green-100 text-green-700 px-4 py-2 rounded-xl font-bold text-sm">
                          Quay lại chọn giờ khác
                        </button>
                      )}
                    </div>
                  )}
                  {dbHelpers.map((helper) => (
                    <div
                      key={helper.id}
                      onClick={() => setSelectedHelper(helper)}
                      className={`p-4 rounded-3xl border-2 transition-all cursor-pointer flex flex-col shadow-md ${selectedHelper?.id === helper.id ? "border-green-500 bg-white/95 backdrop-blur-xl scale-[1.02]" : "border-white/60 bg-white/60 backdrop-blur-lg hover:bg-white/80"}`}
                    >
                      <div className="flex gap-4">
                        <div className="relative shrink-0">
                          <div className="text-4xl bg-gradient-to-br from-gray-100 to-gray-200 w-14 h-14 rounded-full flex items-center justify-center shadow-inner border border-white">
                            {helper.avatar_url || helper.avatar}
                          </div>
                          {helper.isOnline && (
                            <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full z-10"></div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center mb-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-gray-800 text-base truncate">
                                {helper.name}
                              </h3>
                              {helper.isOnline && (
                                <span className="text-[9px] font-bold text-green-600 bg-green-100 px-1.5 py-0.5 rounded uppercase">
                                  Đang HĐ
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 bg-gradient-to-r from-amber-100 to-orange-100 text-orange-800 px-2 py-0.5 rounded-lg text-xs font-black shadow-sm border border-orange-200/50">
                              <SolidStarIcon className="w-3 h-3 text-orange-500" />
                              {helper.rating}
                            </div>
                          </div>
                          <p className="text-[11px] text-gray-500 font-medium">
                            {helper.jobs_completed || helper.jobs} chuyến đã phục vụ
                          </p>
                          {helper.badge && (
                            <span className="inline-block mt-2 text-[10px] font-black bg-gradient-to-r from-orange-500 to-red-500 text-white px-2 py-0.5 rounded-md shadow-sm uppercase tracking-wider">
                              {helper.badge}
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Direct Contact Actions */}
                      {selectedHelper?.id === helper.id && (
                        <div className="mt-4 pt-4 border-t border-green-100/50 flex gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowFeatureModal("Cuộc gọi an toàn");
                            }}
                            className="flex-1 flex items-center justify-center gap-2 bg-green-50 hover:bg-green-100 text-green-700 py-2.5 rounded-xl text-sm font-bold transition shadow-sm border border-green-100"
                          >
                            <PhoneIcon className="w-4 h-4" /> Gọi điện
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowChat(true);
                            }}
                            className="flex-1 flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-2.5 rounded-xl text-sm font-bold transition shadow-sm border border-emerald-100"
                          >
                            <ChatBubbleLeftRightIcon className="w-4 h-4" /> Nhắn
                            tin
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  disabled={!selectedHelper}
                  onClick={async () => {
                    if (!currentUser) {
                      alert('Vui lòng đăng nhập để đặt dịch vụ');
                      router.push('/login');
                      return;
                    }

                    const categoryName = CATEGORIES.find((c) => c.id === category)?.name || "Dịch vụ";
                    
                    const { data, error } = await supabase.from('bookings').insert({
                      user_id: currentUser.id,
                      helper_id: selectedHelper.id,
                      category_name: categoryName,
                      package_name: selectedPackage.name,
                      package_price: selectedPackage.price,
                      address: locationAddress,
                      date: scheduledTime ? formatVietnameseDateTime(scheduledTime) : "Hôm nay",
                      scheduled_time: new Date(scheduledTime || Date.now()).toISOString(),
                      duration: selectedPackage.duration,
                      status: "SCHEDULED"
                    }).select().single();

                    if (error) {
                      console.error(error);
                      alert('Có lỗi xảy ra khi tạo đơn');
                      return;
                    }

                    addNotification(
                      "Đã chốt lịch hẹn!",
                      `Lịch hẹn dịch vụ ${categoryName} với đối tác ${selectedHelper.name} đã được xác nhận. Chúng tôi sẽ nhắc bạn trước 1 giờ khi đối tác bắt đầu di chuyển.`,
                    );
                    resetFlow();
                    setActiveTab("HISTORY");
                  }}
                  className="mt-3 shrink-0 w-full py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 hover:from-green-700 hover:to-emerald-600 text-white rounded-2xl font-bold text-base shadow-xl shadow-green-500/30 transition-all active:scale-[0.98]"
                >
                  Chốt đơn ({selectedPackage.price.toLocaleString("vi-VN")}đ)
                </button>
              </div>
            )}
          </div>
        )}
        {/* STEP 5: CHECKOUT & RATING */}
        {step === 5 && (
          <div className="h-full flex flex-col items-center justify-center pt-2 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="bg-white/90 backdrop-blur-2xl p-6 rounded-[2rem] shadow-2xl border border-white w-full max-w-sm flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-600 text-white rounded-full flex items-center justify-center mb-3 shadow-lg shadow-green-500/40 -mt-12 border-4 border-white">
                <CheckCircleIcon className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-black text-gray-800 mb-1">
                Dịch vụ hoàn tất!
              </h2>
              <p className="text-xs text-gray-500 font-medium mb-5">
                Quét mã QR để thanh toán trực tiếp
              </p>
              {/* QR Code Graphic */}
              <div className="bg-white p-2 rounded-2xl shadow-inner border border-gray-100 w-56 h-auto flex items-center justify-center relative overflow-hidden group">
                <img
                  src="/payment-qr.jpg"
                  alt="Payment QR Code"
                  className="w-full h-full object-contain rounded-xl"
                />
                <div className="absolute top-0 left-0 w-full h-1 bg-green-400/50 blur-[2px] animate-[scan_2s_ease-in-out_infinite] z-20"></div>
              </div>
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600 mt-4 mb-2 drop-shadow-sm">
                {(selectedPackage.price - appliedPromo).toLocaleString("vi-VN")}
                đ
              </p>
              {appliedPromo > 0 && (
                <p className="text-xs text-orange-600 font-bold mb-4 bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
                  Đã áp dụng giảm giá -{appliedPromo.toLocaleString("vi-VN")}đ
                </p>
              )}
              <div className="w-full border-t border-gray-100 pt-5">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">
                  Đánh giá {selectedHelper.name}
                </p>
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className="focus:outline-none"
                    >
                      <SolidStarIcon
                        className={`w-9 h-9 transition-all duration-300 ${rating >= star ? "text-orange-400 scale-110 drop-shadow-md" : "text-gray-200 hover:text-gray-300"}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              disabled={rating === 0}
              onClick={() => {
                const finalAmount = selectedPackage.price - appliedPromo;
                const earnedPoints = Math.floor(finalAmount / 10000); // 1 point for every 10k
                const charityAmount = finalAmount * 0.02; // 2% to charity
                setStats((prev) => ({
                  points: prev.points + earnedPoints,
                  charity: prev.charity + charityAmount,
                  jobs: prev.jobs + 1,
                }));
                // Set the booking to paid
                setBookings(
                  bookings.map((b) =>
                    b.status === "COMPLETED" ? { ...b, status: "PAID" } : b,
                  ),
                );
                setAppliedPromo(0); // Reset promo after use
                resetFlow();
              }}
              className="mt-8 w-full max-w-sm py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 disabled:grayscale hover:from-green-700 hover:to-emerald-600 text-white rounded-2xl font-bold text-base shadow-xl shadow-green-500/30 transition-all active:scale-[0.98]"
            >
              Xác nhận Hoàn tất
            </button>
          </div>
        )}
      </main>
      {/* Floating Bottom Navigation */}
      {step === 1 && (
        <div className="absolute bottom-6 left-0 right-0 px-5 flex items-center justify-between gap-3 z-50 animate-in slide-in-from-bottom-8">
          {/* Main Nav Pill */}
          <div className="flex-1 bg-white/70 backdrop-blur-xl border border-white/60 rounded-full h-[60px] flex items-center justify-around px-2 shadow-2xl">
            <button
              onClick={() => setActiveTab("HOME")}
              className={`h-[48px] ${activeTab === "HOME" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <HomeIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab("HISTORY")}
              className={`h-[48px] ${activeTab === "HISTORY" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <ClockIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab("NOTIFICATIONS")}
              className={`h-[48px] ${activeTab === "NOTIFICATIONS" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <BellIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab("PROFILE")}
              className={`h-[48px] ${activeTab === "PROFILE" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <UserIcon className="w-6 h-6" />
            </button>
          </div>
          {/* Rewards/Trophy Button */}
          <button
            onClick={() => setActiveTab("REWARDS")}
            className={`w-[60px] h-[60px] backdrop-blur-xl border border-white/60 rounded-full flex items-center justify-center shadow-2xl transition relative shrink-0 ${activeTab === "REWARDS" ? "bg-gradient-to-r from-orange-400 to-amber-400 scale-110" : "bg-gradient-to-b from-blue-50 to-white hover:scale-105"}`}
          >
            {activeTab !== "REWARDS" && (
              <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></div>
            )}
            <span
              className={`text-2xl drop-shadow-md ${activeTab === "REWARDS" ? "scale-110" : ""}`}
            >
              🏆
            </span>
          </button>
        </div>
      )}
      {/* --- MODALS --- */}
      {/* Promo Modal */}
      {selectedPromo && (
        <div className="absolute inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-full duration-300">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="bg-orange-100 text-orange-600 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">
                  {selectedPromo.type}
                </span>
                <h2 className="font-black text-2xl text-gray-800 mt-2">
                  {selectedPromo.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedPromo(null)}
                className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition"
              >
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-gray-600 font-medium mb-6">
              {selectedPromo.subtitle}
            </p>
            <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
              <h4 className="font-bold text-gray-700 mb-2 text-sm">
                Điều kiện áp dụng:
              </h4>
              <ul className="text-sm text-gray-500 list-disc pl-5 space-y-1">
                <li>Áp dụng cho tất cả khách hàng.</li>
                <li>Không áp dụng chung với các chương trình khác.</li>
                <li>Số lượng có hạn, chương trình có thể kết thúc sớm.</li>
              </ul>
            </div>
            <button
              onClick={() => setSelectedPromo(null)}
              className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-2xl font-bold text-base shadow-lg shadow-green-500/30 hover:scale-[1.02] transition"
            >
              Lưu mã & Sử dụng ngay
            </button>
          </div>
        </div>
      )}
      {/* Referral Modal */}
      {showReferralModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center text-center relative">
            <button
              onClick={() => setShowReferralModal(false)}
              className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-purple-100 p-4 rounded-3xl mb-4">
              <UserGroupIcon className="w-16 h-16 text-purple-600" />
            </div>
            <h2 className="font-black text-2xl text-gray-800 mb-2">
              Giới thiệu bạn bè
            </h2>
            <p className="text-gray-500 text-sm mb-6">
              Mời bạn bè sử dụng ứng dụng Siêu Nội Trợ và nhận ngay quà tặng hấp dẫn!
            </p>
            
            <div className="bg-gradient-to-r from-orange-100 to-amber-100 w-full p-4 rounded-2xl border border-orange-200 mb-6">
              <p className="text-orange-800 font-bold mb-1">Mã giới thiệu của bạn</p>
              <div className="bg-white py-2 px-4 rounded-xl border border-orange-300 font-black text-2xl tracking-widest text-gray-800">
                {currentUser?.phone || "Đang tải..."}
              </div>
            </div>

            <div className="text-sm text-left bg-gray-50 p-4 rounded-2xl border border-gray-100 w-full">
              <p className="font-bold text-gray-800 mb-2">🎁 Thể lệ chương trình:</p>
              <ul className="list-disc pl-5 space-y-2 text-gray-600">
                <li>Người được giới thiệu cần nhập mã lúc đăng ký.</li>
                <li>Sau khi người bạn <b>hoàn thành đơn hàng đầu tiên</b>, cả hai sẽ nhận được 1 <b>Voucher 30.000đ</b> vào Thẻ Quà Tặng.</li>
                <li>Voucher không có giá trị quy đổi thành tiền mặt.</li>
              </ul>
            </div>
            
            <button 
              onClick={() => {
                navigator.clipboard.writeText(currentUser?.phone || "");
                alert("Đã sao chép mã giới thiệu!");
              }}
              className="w-full mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold py-4 rounded-2xl hover:shadow-lg transition-all active:scale-[0.98]"
            >
              Sao chép mã giới thiệu
            </button>
          </div>
        </div>
      )}
      {/* Company Info Modal */}
      {showCompanyModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center text-center relative">
            <button
              onClick={() => setShowCompanyModal(false)}
              className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition"
            >
              <XMarkIcon className="w-5 h-5 text-gray-600" />
            </button>
            <img src="/snt-logo.png" alt="Logo" className="w-24 h-24 rounded-2xl mb-4 shadow-md object-cover" />
            <h2 className="font-black text-xl text-blue-700 mb-2 uppercase">
              Công ty TNHH MTV Giải pháp thanh toán trực tuyến Sóc Trăng
            </h2>
            <div className="text-sm text-gray-600 space-y-2 mb-6 w-full text-left bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <p>📍 <strong>Địa chỉ:</strong> 470B đường 30/4, Phường Phú Lợi, Tp Cần Thơ</p>
              <p>📄 <strong>MST:</strong> 2200807482</p>
              <p>📞 <strong>Hotline:</strong> 0939 149 966</p>
            </div>
            <p className="text-gray-500 text-sm italic border-t pt-4 w-full">
              "Mang yêu thương vào từng ngôi nhà của bạn. Siêu Nội Trợ cam kết cung cấp dịch vụ tận tâm, chuyên nghiệp, tạo ra giá trị bền vững cho cộng đồng và góp phần cải thiện chất lượng cuộc sống."
            </p>
          </div>
        </div>
      )}
      {/* QR Modal */}
      {showQrModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center text-center">
            <div className="w-full flex justify-end -mt-4 -mr-4 mb-2">
              <button
                onClick={() => setShowQrModal(false)}
                className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition"
              >
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="bg-gray-100 p-6 rounded-3xl mb-6">
              <QrCodeIcon className="w-40 h-40 text-gray-800" />
            </div>
            <h2 className="font-black text-xl text-gray-800 mb-1">
              Mã QR Thanh Toán
            </h2>
            <p className="text-gray-500 text-sm mb-6">
              Đưa mã này cho nhân viên để thanh toán không tiền mặt hoặc tích
              điểm
            </p>
            <button
              onClick={() => setShowQrModal(false)}
              className="px-6 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 mx-auto bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 border-4 border-white shadow-inner">
              <span className="text-3xl font-black">!</span>
            </div>
            <h2 className="font-black text-xl text-gray-800 text-center mb-2">
              Bạn muốn hủy đơn?
            </h2>
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-6 text-sm text-gray-600 leading-relaxed text-center">
              Việc hủy đơn đột xuất có thể gây ảnh hưởng đến lịch trình của đối
              tác.
              <br />
              <br />
              <span className="font-bold text-red-600">Lưu ý:</span> Bạn có thể
              bị trừ <span className="font-black">5 điểm uy tín</span> hoặc mất
              phí nếu hủy khi đối tác đang trên đường đến.
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelModal(null)}
                className="flex-1 py-3.5 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition"
              >
                Không Hủy
              </button>
              <button
                onClick={() => {
                  setBookings(
                    bookings.map((b) =>
                      b.id === showCancelModal
                        ? { ...b, status: "CANCELED" }
                        : b,
                    ),
                  );
                  addNotification(
                    "Đã hủy đơn hàng",
                    "Đơn hàng của bạn đã được hủy thành công. Cảm ơn bạn đã sử dụng dịch vụ.",
                  );
                  setShowCancelModal(null);
                }}
                className="flex-1 py-3.5 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 shadow-lg shadow-red-500/30 transition"
              >
                Xác nhận Hủy
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Mock Time Input Modal */}
      {showMockTimeModal && (
        <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-300">
            <h2 className="font-black text-xl text-gray-800 mb-2">
              Giả lập thời gian làm việc
            </h2>
            <p className="text-gray-500 text-sm mb-6">
              Nhập thời gian thực tế mà đối tác đã làm việc để hệ thống tính
              tiền.
            </p>
            <div className="flex gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                  Giờ
                </label>
                <input
                  type="number"
                  value={mockHours}
                  onChange={(e) => setMockHours(e.target.value)}
                  placeholder="VD: 3"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-800 outline-none focus:border-green-400 transition"
                />
              </div>
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                  Phút
                </label>
                <input
                  type="number"
                  value={mockMinutes}
                  onChange={(e) => setMockMinutes(e.target.value)}
                  placeholder="VD: 45"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-800 outline-none focus:border-green-400 transition"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowMockTimeModal(null)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition"
              >
                Hủy
              </button>
              <button
                onClick={() => {
                  const h = parseInt(mockHours || "0");
                  const m = parseInt(mockMinutes || "0");
                  let roundedHours = h;
                  if (m > 0 && m <= 30) roundedHours += 0.5;
                  else if (m > 30) roundedHours += 1;
                  const bookingId = showMockTimeModal;
                  setBookings(
                    bookings.map((b) => {
                      if (b.id === bookingId) {
                        const pricePerHour = 60000;
                        const newBooking = {
                          ...b,
                          status: "WAITING_ACCEPTANCE" as const,
                          calculatedHours: roundedHours,
                          finalPrice: roundedHours * pricePerHour,
                        };
                        addNotification(
                          "Công việc hoàn thành",
                          `Đối tác đã hoàn thành công việc sau ${roundedHours} giờ. Vui lòng tiến hành nghiệm thu và thanh toán ${newBooking.finalPrice.toLocaleString("vi-VN")} VNĐ.`,
                        );
                        return newBooking;
                      }
                      return b;
                    }),
                  );
                  setShowMockTimeModal(null);
                  setMockHours("");
                  setMockMinutes("");
                }}
                className="flex-1 py-3 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-xl font-bold hover:shadow-lg transition"
              >
                Tính tiền
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Chat UI Modal */}
      {showChat && selectedHelper && (
        <div className="absolute inset-0 z-[70] bg-gray-50 flex flex-col animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="bg-white px-4 py-3 flex items-center justify-between shadow-sm border-b border-gray-200 z-10 shrink-0">
            <button
              onClick={() => setShowChat(false)}
              className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
            </button>
            <div className="flex-1 flex flex-col items-center justify-center">
              <span className="font-bold text-gray-900">
                {selectedHelper.name}
              </span>
              <span className="text-[10px] text-green-600 font-medium flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>{" "}
                Đang trực tuyến
              </span>
            </div>
            <button
              onClick={() => setShowFeatureModal("Cuộc gọi an toàn")}
              className="p-2 -mr-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <PhoneIcon className="w-5 h-5 text-green-600" />
            </button>
          </div>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[#F0F2F5] hide-scrollbar pb-6">
            <div className="text-center w-full my-2">
              <span className="text-[10px] bg-black/10 text-gray-600 px-3 py-1 rounded-full font-medium">
                Hôm nay
              </span>
            </div>
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${msg.sender === "user" ? "bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-br-none shadow-sm" : "bg-white border border-gray-100 text-gray-800 rounded-bl-none shadow-sm"}`}
                >
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                  <p
                    className={`text-[10px] mt-1 text-right ${msg.sender === "user" ? "text-green-100" : "text-gray-400"}`}
                  >
                    {msg.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {/* Input */}
          <div className="p-3 bg-white border-t border-gray-200 shrink-0">
            <div className="flex items-center gap-2 bg-gray-50 rounded-full px-4 py-2 border border-gray-200 focus-within:border-green-300 focus-within:ring-2 focus-within:ring-green-100 transition-all">
              <input
                type="text"
                placeholder="Nhắn tin..."
                className="flex-1 bg-transparent text-sm outline-none text-gray-800 placeholder-gray-400"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && chatInput.trim()) {
                    setChatMessages([
                      ...chatMessages,
                      {
                        sender: "user",
                        text: chatInput,
                        time: new Date().toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                      },
                    ]);
                    setChatInput("");
                  }
                }}
              />
              <button
                onClick={() => {
                  if (chatInput.trim()) {
                    setChatMessages([
                      ...chatMessages,
                      {
                        sender: "user",
                        text: chatInput,
                        time: new Date().toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                      },
                    ]);
                    setChatInput("");
                  }
                }}
                disabled={!chatInput.trim()}
                className={`p-1.5 rounded-full transition-colors ${chatInput.trim() ? "bg-green-500 text-white hover:bg-green-600 shadow-sm" : "bg-gray-200 text-gray-400"}`}
              >
                <svg
                  className="w-4 h-4 translate-x-[1px] translate-y-[1px]"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Feature Coming Soon Modal */}
      {showFeatureModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center text-center">
            <div className="w-full flex justify-end -mt-4 -mr-4 mb-2">
              <button
                onClick={() => setShowFeatureModal(null)}
                className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition"
              >
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="bg-green-50 p-6 rounded-full mb-4">
              <div className="text-4xl">🚀</div>
            </div>
            <h2 className="font-black text-xl text-gray-800 mb-2">
              Tính năng đang phát triển
            </h2>
            <p className="text-gray-500 text-sm mb-6 leading-relaxed">
              Tính năng{" "}
              <strong className="text-green-700">{showFeatureModal}</strong> sẽ
              sớm ra mắt trong phiên bản tiếp theo. Cảm ơn bạn đã đồng hành cùng
              Siêu Nội Trợ!
            </p>
            <button
              onClick={() => setShowFeatureModal(null)}
              className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-xl font-bold hover:shadow-lg transition"
            >
              Tuyệt vời
            </button>
          </div>
        </div>
      )}
      {/* CSS Utilities for hiding scrollbar and keyframes */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes scan {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
      `,
        }}
      />
    </div>
  );
}
