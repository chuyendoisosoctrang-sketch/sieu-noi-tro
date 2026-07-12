Created At: 2026-07-12T02:34:14Z
Completed At: 2026-07-12T02:34:14Z
File Path: `file:///d:/Project/sieu-noi-tro/src/app/page.tsx`
Total Lines: 110
Total Bytes: 5969
Showing lines 1 to 110
The following code has been modified to include a line number before every line, in the format: <line_number>: <original_line>. Please note that any changes targeting the original code should remove the line number, colon, and leading space.
1: 'use client';
2: import { useState } from 'react';
3: import { MapPinIcon, ClockIcon, CalendarIcon, MinusIcon, PlusIcon, ChevronLeftIcon } from '@heroicons/react/24/outline';
4: import { MapPinIcon as SolidMapPinIcon } from '@heroicons/react/24/solid';
5: 
6: export default function BookingScreen() {
7:   const [duration, setDuration] = useState(2);
8: 
9:   return (
10:     <div className="flex flex-col h-screen bg-gray-50 font-sans max-w-md mx-auto sm:border-x sm:border-gray-200">
11:       {/* Header */}
12:       <header className="flex items-center p-4 bg-white shadow-sm sticky top-0 z-10">
13:         <button className="p-2 -ml-2 text-gray-600 hover:text-black transition">
14:           <ChevronLeftIcon className="w-6 h-6" />
15:         </button>
16:         <h1 className="mx-auto text-lg font-bold text-gray-800 pr-8">Đặt lịch dọn dẹp</h1>
17:       </header>
18: 
19:       {/* Body */}
20:       <main className="flex-1 overflow-y-auto p-4 space-y-6">
21:         
22:         {/* Service Details */}
23:         <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
24:           <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
25:             Thông tin dịch vụ
26:           </h2>
27:           
28:           <div className="flex items-center justify-between mb-5">
29:             <span className="text-gray-800 font-medium flex items-center gap-2">
30:               <ClockIcon className="w-5 h-5 text-blue-500" />
31:               Thời lượng
32:             </span>
33:             <div className="flex items-center space-x-3 bg-gray-50 rounded-full p-1 border border-gray-100">
34:               <button 
35:                 onClick={() => setDuration(Math.max(1, duration - 1))}
36:                 className="w-8 h-8 rounded-full bg-white text-gray-600 flex items-center justify-center font-bold shadow-sm active:scale-95 transition"
37:               >
38:                 <MinusIcon className="w-4 h-4" />
39:               </button>
40:               <span className="font-bold text-lg w-12 text-center">{duration} giờ</span>
41:               <button 
42:                 onClick={() => setDuration(duration + 1)}
43:                 className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shadow-sm active:scale-95 transition"
44:               >
45:                 <PlusIcon className="w-4 h-4" />
46:               </button>
47:             </div>
48:           </div>
49:           
50:           {/* Date & Time */}
51:           <div className="grid grid-cols-2 gap-3 mt-4 border-t border-gray-100 pt-5">
52:             <button className="p-3 border border-gray-200 rounded-xl text-left focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition group hover:bg-gray-50">
53:               <span className="flex items-center gap-1.5 text-xs text-gray-500">
54:                 <CalendarIcon className="w-4 h-4" /> Ngày làm việc
55:               </span>
56:               <span className="block font-semibold mt-1 text-gray-800 group-hover:text-blue-600">Hôm nay, 15/10</span>
57:             </button>
58:             <button className="p-3 border border-gray-200 rounded-xl text-left focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition group hover:bg-gray-50">
59:               <span className="flex items-center gap-1.5 text-xs text-gray-500">
60:                 <ClockIcon className="w-4 h-4" /> Thời gian bắt đầu
61:               </span>
62:               <span className="block font-semibold mt-1 text-gray-800 group-hover:text-blue-600">14:00</span>
63:             </button>
64:           </div>
65:         </section>
66: 
67:         {/* Location */}
68:         <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
69:           <div className="flex justify-between items-center mb-4">
70:             <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
71:               Vị trí của bạn
72:             </h2>
73:             <button className="text-xs font-semibold text-blue-600 hover:text-blue-700">Thay đổi</button>
74:           </div>
75:           
76:           <div className="flex items-start space-x-3 bg-red-50/50 p-3 rounded-xl border border-red-100/50">
77:             <SolidMapPinIcon className="w-6 h-6 text-red-500 mt-0.5 flex-shrink-0 animate-bounce" />
78:             <div className="flex-1">
79:               <p className="font-semibold text-gray-800">Landmark 81</p>
80:               <p className="text-sm text-gray-500 mt-1 leading-relaxed">720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP. Hồ Chí Minh</p>
81:             </div>
82:           </div>
83:         </section>
84:         
85:         {/* Notice */}
86:         <p className="text-xs text-gray-400 text-center px-4 leading-relaxed">
87:           Bằng việc xác nhận, bạn đồng ý với Điều khoản dịch vụ và Chính sách bảo mật của chúng tôi.
88:         </p>
89: 
90:       </main>
91: 
92:       {/* Sticky Bottom CTA */}
93:       <footer className="bg-white p-4 pb-8 sm:pb-6 border-t shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.05)] rounded-t-3xl sticky bottom-0">
94:         <div className="flex justify-between items-center mb-4 px-2">
95:           <span className="text-gray-500 font-medium">Tổng thanh toán</span>
96:           <div className="text-right">
97:             <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
98:               {(duration * 100000).toLocaleString('vi-VN')}đ
99:             </span>
100:             <span className="block text-xs text-gray-400 font-medium mt-0.5">Giá bao gồm VAT</span>
101:           </div>
102:         </div>
103:         <button className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 transform transition-all active:scale-[0.98] flex justify-center items-center gap-2">
104:           Xác nhận Đặt lịch
105:         </button>
106:       </footer>
107:     </div>
108:   );
109: }
110: 
The above content shows the entire, complete file contents of the requested file.
