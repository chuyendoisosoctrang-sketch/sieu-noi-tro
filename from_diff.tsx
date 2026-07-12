'use client';
import { useState, useEffect } from 'react';
import { useSharedState } from '@/hooks/useSharedState';
import { 
  ChevronLeftIcon, CheckCircleIcon, QrCodeIcon, UserGroupIcon, 
  HomeIcon, BriefcaseIcon, HeartIcon, MagnifyingGlassIcon,
  ClockIcon, CalendarDaysIcon, MapPinIcon, ChatBubbleLeftRightIcon, PhoneIcon,
  BellIcon, UserIcon, XMarkIcon, ExclamationTriangleIcon, SparklesIcon, ArchiveBoxIcon
} from '@heroicons/react/24/outline';
import { StarIcon as SolidStarIcon } from '@heroicons/react/24/solid';

const CATEGORIES = [
  { id: 'COOKING_DINING', name: 'Bß║┐p n├║t & nß║Ñu ─ân', icon: <BriefcaseIcon className="w-7 h-7 text-green-600" />, desc: 'L├¬n thß╗▒c ─æ╞ín, ─Éi chß╗ú, Nß║Ñu ─ân, Vß╗ç sinh bß║┐p ─ân' },
  { id: 'CLEANING_GENERAL', name: 'Dß╗ìn dß║╣p & Vß╗ç sinh Tß╗òng thß╗â', icon: <HomeIcon className="w-7 h-7 text-green-600" />, desc: 'ΓÇó Qu├⌐t dß╗ìn, Lau s├án, H├║t bß╗Ñi, Dß╗ìn dß║╣p c├íc ph├▓ng\nΓÇó L├ám sß║ích chuy├¬n s├óu sofa, thß║úm, r├¿m, cß╗¡a k├¡nh\nΓÇó Giß║╖t sß║Ñy quß║ºn ├ío, ß╗ºi ─æß╗ô v├á sß║»p xß║┐p ng─ân nß║»p' },
  { id: 'FAMILY_CARE', name: 'Ch─âm s├│c con c├íi v├á ng╞░ß╗¥i th├ón', icon: <HeartIcon className="w-7 h-7 text-green-600" />, desc: 'Tr├┤ng trß║╗, ch─âm s├│c ng╞░ß╗¥i lß╗¢n tuß╗òi' },
];

const SUB_SERVICES: Record<string, string[]> = {
  COOKING_DINING: ['L├¬n thß╗▒c ─æ╞ín', '─Éi chß╗ú', 'Nß║Ñu ─ân', 'Vß╗ç sinh bß║┐p ─ân'],
  CLEANING_GENERAL: [
    'Qu├⌐t dß╗ìn, Lau s├án, H├║t bß╗Ñi cho to├án bß╗Ö ng├┤i nh├á', 
    'Dß╗ìn dß║╣p ph├▓ng kh├ích, ph├▓ng ngß╗º',
    'Vß╗ç sinh ghß║┐ sofa, thß║úm, r├¿m cß╗¡a', 
    'L├ám sß║ích cß╗¡a k├¡nh, ban c├┤ng, bß╗ü mß║╖t kh├│ sß║ích',
    'Giß║╖t sß║Ñy quß║ºn ├ío, ß╗ªi ─æß╗ô v├á gß║Ñp gß╗ìn', 
    'Cß║Ñt ─æß╗ô v├áo tß╗º ng─ân nß║»p'
  ],
  FAMILY_CARE: ['Tr├┤ng trß║╗', 'ch─âm s├│c ng╞░ß╗¥i lß╗¢n tuß╗òi'],
};

const PACKAGES = [
  { id: 'HOURLY', name: 'Theo giß╗¥', duration: '1 giß╗¥', price: 60000 },
  { id: 'HALF_DAY', name: 'Theo buß╗òi', duration: '4 giß╗¥', price: 220000 },
  { id: 'FULL_DAY', name: 'Theo ng├áy', duration: '8 giß╗¥', price: 420000 },
];

const MOCK_HELPERS = [
  { id: '1', name: 'Nguyß╗àn Thß╗ï Hoa', rating: 5.0, jobs: 340, isNew: false, avatar: '≡ƒæ⌐', isOnline: true },
  { id: '2', name: 'L├¬ V─ân Nam', rating: 5.0, jobs: 12, isNew: true, avatar: '≡ƒæ¿', badge: 'Ng╞░ß╗¥i mß╗¢i nß╗òi bß║¡t', isOnline: true },
  { id: '3', name: 'Trß║ºn Thß╗ï Hß║ính', rating: 4.9, jobs: 89, isNew: false, avatar: '≡ƒæ⌐', isOnline: false },
];

type Booking = {
  id: string;
  categoryName: string;
  packageName: string;
  packagePrice: number;
  duration: string;
  helper: any;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'WAITING_ACCEPTANCE' | 'COMPLETED' | 'PAID' | 'CANCELED';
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

export default function BookingWizard() {
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState('');
  const [selectedSubServices, setSelectedSubServices] = useState<string[]>([]);
  const [selectedPackage, setSelectedPackage] = useState(PACKAGES[0]);
  const [scheduledTime, setScheduledTime] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [selectedHelper, setSelectedHelper] = useState<any>(null);
  
                    addNotification('─É├ú chß╗æt lß╗ïch hß║╣n!', `Lß╗ïch hß║╣n dß╗ïch vß╗Ñ ${newBooking.categoryName} vß╗¢i ─æß╗æi t├íc ${selectedHelper.name} ─æ├ú ─æ╞░ß╗úc x├íc nhß║¡n. Ch├║ng t├┤i sß║╜ nhß║»c bß║ín tr╞░ß╗¢c 1 giß╗¥ khi ─æß╗æi t├íc bß║»t ─æß║ºu di chuyß╗ân.`);
                    resetFlow();
                    setActiveTab('HISTORY');
                  }}
                  className="mt-3 shrink-0 w-full py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 hover:from-green-700 hover:to-emerald-600 text-white rounded-2xl font-bold text-base shadow-xl shadow-green-500/30 transition-all active:scale-[0.98]"
                >
                  Chß╗æt ─æ╞ín ({selectedPackage.price.toLocaleString('vi-VN')}─æ)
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
              
              <h2 className="text-xl font-black text-gray-800 mb-1">Dß╗ïch vß╗Ñ ho├án tß║Ñt!</h2>
              <p className="text-xs text-gray-500 font-medium mb-5">Qu├⌐t m├ú QR ─æß╗â thanh to├ín trß╗▒c tiß║┐p</p>

              {/* QR Code Graphic */}
              <div className="bg-white p-2 rounded-2xl shadow-inner border border-gray-100 w-56 h-auto flex items-center justify-center relative overflow-hidden group">
                <img src="/payment-qr.jpg" alt="Payment QR Code" className="w-full h-full object-contain rounded-xl" />
                <div className="absolute top-0 left-0 w-full h-1 bg-green-400/50 blur-[2px] animate-[scan_2s_ease-in-out_infinite] z-20"></div>
              </div>
              
              <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600 mt-4 mb-2 drop-shadow-sm">
                {(selectedPackage.price - appliedPromo).toLocaleString('vi-VN')}─æ
              </p>
              
              {appliedPromo > 0 && (
                <p className="text-xs text-orange-600 font-bold mb-4 bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
                  ─É├ú ├íp dß╗Ñng giß║úm gi├í -{appliedPromo.toLocaleString('vi-VN')}─æ
                </p>
              )}

              <div className="w-full border-t border-gray-100 pt-5">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">─É├ính gi├í {selectedHelper.name}</p>
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button key={star} onClick={() => setRating(star)} className="focus:outline-none">
                      <SolidStarIcon className={`w-9 h-9 transition-all duration-300 ${rating >= star ? 'text-orange-400 scale-110 drop-shadow-md' : 'text-gray-200 hover:text-gray-300'}`} />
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
                
                setStats(prev => ({
                  points: prev.points + earnedPoints,
                  charity: prev.charity + charityAmount,
                  jobs: prev.jobs + 1
                }));
                
                // Set the booking to paid
                setBookings(bookings.map(b => b.status === 'COMPLETED' ? {...b, status: 'PAID'} : b));
                
                setAppliedPromo(0); // Reset promo after use
                resetFlow();
              }}
              className="mt-8 w-full max-w-sm py-4 bg-gradient-to-r from-green-600 to-emerald-500 disabled:opacity-50 disabled:grayscale hover:from-green-700 hover:to-emerald-600 text-white rounded-2xl font-bold text-base shadow-xl shadow-green-500/30 transition-all active:scale-[0.98]"
            >
              X├íc nhß║¡n Ho├án tß║Ñt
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
              onClick={() => setActiveTab('HOME')}
              className={`h-[48px] ${activeTab === 'HOME' ? 'w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md' : 'w-12 text-gray-400 hover:text-green-600'} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <HomeIcon className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setActiveTab('HISTORY')}
              className={`h-[48px] ${activeTab === 'HISTORY' ? 'w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md' : 'w-12 text-gray-400 hover:text-green-600'} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <ClockIcon className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setActiveTab('NOTIFICATIONS')}
              className={`h-[48px] ${activeTab === 'NOTIFICATIONS' ? 'w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md' : 'w-12 text-gray-400 hover:text-green-600'} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <BellIcon className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setActiveTab('PROFILE')}
              className={`h-[48px] ${activeTab === 'PROFILE' ? 'w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md' : 'w-12 text-gray-400 hover:text-green-600'} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <UserIcon className="w-6 h-6" />
            </button>
          </div>
          {/* Rewards/Trophy Button */}
          <button 
            onClick={() => setActiveTab('REWARDS')}
            className={`w-[60px] h-[60px] backdrop-blur-xl border border-white/60 rounded-full flex items-center justify-center shadow-2xl transition relative shrink-0 ${activeTab === 'REWARDS' ? 'bg-gradient-to-r from-orange-400 to-amber-400 scale-110' : 'bg-gradient-to-b from-blue-50 to-white hover:scale-105'}`}
          >
            {activeTab !== 'REWARDS' && <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></div>}
            <span className={`text-2xl drop-shadow-md ${activeTab === 'REWARDS' ? 'scale-110' : ''}`}>≡ƒÅå</span>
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
                <span className="bg-orange-100 text-orange-600 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">{selectedPromo.type}</span>
                <h2 className="font-black text-2xl text-gray-800 mt-2">{selectedPromo.title}</h2>
              </div>
              <button onClick={() => setSelectedPromo(null)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition">
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <p className="text-gray-600 font-medium mb-6">{selectedPromo.subtitle}</p>
            <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
              <h4 className="font-bold text-gray-700 mb-2 text-sm">─Éiß╗üu kiß╗çn ├íp dß╗Ñng:</h4>
              <ul className="text-sm text-gray-500 list-disc pl-5 space-y-1">
                <li>├üp dß╗Ñng cho tß║Ñt cß║ú kh├ích h├áng.</li>
                <li>Kh├┤ng ├íp dß╗Ñng chung vß╗¢i c├íc ch╞░╞íng tr├¼nh kh├íc.</li>
                <li>Sß╗æ l╞░ß╗úng c├│ hß║ín, ch╞░╞íng tr├¼nh c├│ thß╗â kß║┐t th├║c sß╗¢m.</li>
              </ul>
            </div>
            <button 
              onClick={() => setSelectedPromo(null)} 
              className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-2xl font-bold text-base shadow-lg shadow-green-500/30 hover:scale-[1.02] transition"
            >
              L╞░u m├ú & Sß╗¡ dß╗Ñng ngay
            </button>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {showQrModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col items-center text-center">
            <div className="w-full flex justify-end -mt-4 -mr-4 mb-2">
              <button onClick={() => setShowQrModal(false)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition">
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="bg-gray-100 p-6 rounded-3xl mb-6">
              <QrCodeIcon className="w-40 h-40 text-gray-800" />
            </div>
            <h2 className="font-black text-xl text-gray-800 mb-1">M├ú QR Thanh To├ín</h2>
            <p className="text-gray-500 text-sm mb-6">─É╞░a m├ú n├áy cho nh├ón vi├¬n ─æß╗â thanh to├ín kh├┤ng tiß╗ün mß║╖t hoß║╖c t├¡ch ─æiß╗âm</p>
            <button onClick={() => setShowQrModal(false)} className="px-6 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition">
              ─É├│ng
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
            <h2 className="font-black text-xl text-gray-800 text-center mb-2">Bß║ín muß╗æn hß╗ºy ─æ╞ín?</h2>
            
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-6 text-sm text-gray-600 leading-relaxed text-center">
              Viß╗çc hß╗ºy ─æ╞ín ─æß╗Öt xuß║Ñt c├│ thß╗â g├óy ß║únh h╞░ß╗ƒng ─æß║┐n lß╗ïch tr├¼nh cß╗ºa ─æß╗æi t├íc. 
              <br/><br/>
              <span className="font-bold text-red-600">L╞░u ├╜:</span> Bß║ín c├│ thß╗â bß╗ï trß╗½ <span className="font-black">5 ─æiß╗âm uy t├¡n</span> hoß║╖c mß║Ñt ph├¡ nß║┐u hß╗ºy khi ─æß╗æi t├íc ─æang tr├¬n ─æ╞░ß╗¥ng ─æß║┐n.
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowCancelModal(null)} className="flex-1 py-3.5 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition">Kh├┤ng Hß╗ºy</button>
              <button 
                onClick={() => {
                  setBookings(bookings.map(b => b.id === showCancelModal ? { ...b, status: 'CANCELED' } : b));
                  addNotification('─É├ú hß╗ºy ─æ╞ín h├áng', '─É╞ín h├áng cß╗ºa bß║ín ─æ├ú ─æ╞░ß╗úc hß╗ºy th├ánh c├┤ng. Cß║úm ╞ín bß║ín ─æ├ú sß╗¡ dß╗Ñng dß╗ïch vß╗Ñ.');
                  setShowCancelModal(null);
                }}
                className="flex-1 py-3.5 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 shadow-lg shadow-red-500/30 transition"
              >
                X├íc nhß║¡n Hß╗ºy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mock Time Input Modal */}
      {showMockTimeModal && (
        <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in p-5">
          <div className="bg-white w-full rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-300">
            <h2 className="font-black text-xl text-gray-800 mb-2">Giß║ú lß║¡p thß╗¥i gian l├ám viß╗çc</h2>
            <p className="text-gray-500 text-sm mb-6">Nhß║¡p thß╗¥i gian thß╗▒c tß║┐ m├á ─æß╗æi t├íc ─æ├ú l├ám viß╗çc ─æß╗â hß╗ç thß╗æng t├¡nh tiß╗ün.</p>
            
            <div className="flex gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Giß╗¥</label>
                <input type="number" value={mockHours} onChange={e => setMockHours(e.target.value)} placeholder="VD: 3" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-800 outline-none focus:border-green-400 transition" />
              </div>
              <div className="flex-1">
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Ph├║t</label>
                <input type="number" value={mockMinutes} onChange={e => setMockMinutes(e.target.value)} placeholder="VD: 45" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 font-bold text-gray-800 outline-none focus:border-green-400 transition" />
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowMockTimeModal(null)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition">Hß╗ºy</button>
              <button 
                onClick={() => {
                  const h = parseInt(mockHours || '0');
                  const m = parseInt(mockMinutes || '0');
                  let roundedHours = h;
                  if (m > 0 && m <= 30) roundedHours += 0.5;
                  else if (m > 30) roundedHours += 1;
                  
                  const bookingId = showMockTimeModal;
                  setBookings(bookings.map(b => {
                    if (b.id === bookingId) {
                      const pricePerHour = 60000;
                      const newBooking = {
                        ...b,
                        status: 'WAITING_ACCEPTANCE' as const,
                        calculatedHours: roundedHours,
                        finalPrice: roundedHours * pricePerHour
                      };
                      addNotification('C├┤ng viß╗çc ho├án th├ánh', `─Éß╗æi t├íc ─æ├ú ho├án th├ánh c├┤ng viß╗çc sau ${roundedHours} giß╗¥. Vui l├▓ng tiß║┐n h├ánh nghiß╗çm thu v├á thanh to├ín ${newBooking.finalPrice.toLocaleString('vi-VN')} VN─É.`);
                      return newBooking;
                    }
                    return b;
                  }));
                  setShowMockTimeModal(null);
                  setMockHours('');
                  setMockMinutes('');
                }}
                className="flex-1 py-3 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-xl font-bold hover:shadow-lg transition"
              >
                T├¡nh tiß╗ün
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
             <button onClick={() => setShowChat(false)} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
               <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
             </button>
             <div className="flex-1 flex flex-col items-center justify-center">
               <span className="font-bold text-gray-900">{selectedHelper.name}</span>
               <span className="text-[10px] text-green-600 font-medium flex items-center gap-1">
                 <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div> ─Éang trß╗▒c tuyß║┐n
               </span>
             </div>
             <button onClick={() => setShowFeatureModal('Cuß╗Öc gß╗ìi an to├án')} className="p-2 -mr-2 rounded-full hover:bg-gray-100 transition-colors">
               <PhoneIcon className="w-5 h-5 text-green-600" />
             </button>
           </div>
           
           {/* Messages */}
           <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[#F0F2F5] hide-scrollbar pb-6">
             <div className="text-center w-full my-2">
               <span className="text-[10px] bg-black/10 text-gray-600 px-3 py-1 rounded-full font-medium">H├┤m nay</span>
             </div>
             {chatMessages.map((msg, idx) => (
               <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                 <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${msg.sender === 'user' ? 'bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-br-none shadow-sm' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none shadow-sm'}`}>
                   <p className="text-sm leading-relaxed">{msg.text}</p>
                   <p className={`text-[10px] mt-1 text-right ${msg.sender === 'user' ? 'text-green-100' : 'text-gray-400'}`}>{msg.time}</p>
                 </div>
               </div>
             ))}
           </div>
           
           {/* Input */}
           <div className="p-3 bg-white border-t border-gray-200 shrink-0">
             <div className="flex items-center gap-2 bg-gray-50 rounded-full px-4 py-2 border border-gray-200 focus-within:border-green-300 focus-within:ring-2 focus-within:ring-green-100 transition-all">
               <input 
                 type="text" 
                 placeholder="Nhß║»n tin..." 
                 className="flex-1 bg-transparent text-sm outline-none text-gray-800 placeholder-gray-400"
                 value={chatInput}
                 onChange={(e) => setChatInput(e.target.value)}
                 onKeyDown={(e) => {
                   if (e.key === 'Enter' && chatInput.trim()) {
                     setChatMessages([...chatMessages, { sender: 'user', text: chatInput, time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) }]);
                     setChatInput('');
                   }
                 }}
               />
               <button 
                 onClick={() => {
                   if (chatInput.trim()) {
                     setChatMessages([...chatMessages, { sender: 'user', text: chatInput, time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) }]);
                     setChatInput('');
                   }
                 }}
                 disabled={!chatInput.trim()}
                 className={`p-1.5 rounded-full transition-colors ${chatInput.trim() ? 'bg-green-500 text-white hover:bg-green-600 shadow-sm' : 'bg-gray-200 text-gray-400'}`}
               >
                 <svg className="w-4 h-4 translate-x-[1px] translate-y-[1px]" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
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
              <button onClick={() => setShowFeatureModal(null)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition">
                <XMarkIcon className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="bg-green-50 p-6 rounded-full mb-4">
              <div className="text-4xl">≡ƒÜÇ</div>
            </div>
            <h2 className="font-black text-xl text-gray-800 mb-2">T├¡nh n─âng ─æang ph├ít triß╗ân</h2>
            <p className="text-gray-500 text-sm mb-6 leading-relaxed">T├¡nh n─âng <strong className="text-green-700">{showFeatureModal}</strong> sß║╜ sß╗¢m ra mß║»t trong phi├¬n bß║ún tiß║┐p theo. Cß║úm ╞ín bß║ín ─æ├ú ─æß╗ông h├ánh c├╣ng Si├¬u Nß╗Öi Trß╗ú!</p>
            <button onClick={() => setShowFeatureModal(null)} className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-400 text-white rounded-xl font-bold hover:shadow-lg transition">
              Tuyß╗çt vß╗¥i
            </button>
          </div>
        </div>
      )}

      {/* CSS Utilities for hiding scrollbar and keyframes */}
      <style dangerouslySetInnerHTML={{__html: `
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
      `}} />
    </div>
  );
}
