'use client';
import { useState } from 'react';
import { MapPinIcon, ClockIcon, CalendarIcon, MinusIcon, PlusIcon, ChevronLeftIcon } from '@heroicons/react/24/outline';
import { MapPinIcon as SolidMapPinIcon } from '@heroicons/react/24/solid';

export default function BookingScreen() {
  const [duration, setDuration] = useState(2);

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans max-w-md mx-auto sm:border-x sm:border-gray-200">
      {/* Header */}
      <header className="flex items-center p-4 bg-white shadow-sm sticky top-0 z-10">
        <button className="p-2 -ml-2 text-gray-600 hover:text-black transition">
          <ChevronLeftIcon className="w-6 h-6" />
        </button>
        <h1 className="mx-auto text-lg font-bold text-gray-800 pr-8">Đặt lịch dọn dẹp</h1>
      </header>

      {/* Body */}
      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* Service Details */}
        <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
            Thông tin dịch vụ
          </h2>
          
          <div className="flex items-center justify-between mb-5">
            <span className="text-gray-800 font-medium flex items-center gap-2">
              <ClockIcon className="w-5 h-5 text-blue-500" />
              Thời lượng
            </span>
            <div className="flex items-center space-x-3 bg-gray-50 rounded-full p-1 border border-gray-100">
              <button 
                onClick={() => setDuration(Math.max(1, duration - 1))}
                className="w-8 h-8 rounded-full bg-white text-gray-600 flex items-center justify-center font-bold shadow-sm active:scale-95 transition"
              >
                <MinusIcon className="w-4 h-4" />
              </button>
              <span className="font-bold text-lg w-12 text-center">{duration} giờ</span>
              <button 
                onClick={() => setDuration(duration + 1)}
                className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shadow-sm active:scale-95 transition"
              >
                <PlusIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3 mt-4 border-t border-gray-100 pt-5">
            <button className="p-3 border border-gray-200 rounded-xl text-left focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition group hover:bg-gray-50">
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <CalendarIcon className="w-4 h-4" /> Ngày làm việc
              </span>
              <span className="block font-semibold mt-1 text-gray-800 group-hover:text-blue-600">Hôm nay, 15/10</span>
            </button>
            <button className="p-3 border border-gray-200 rounded-xl text-left focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition group hover:bg-gray-50">
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <ClockIcon className="w-4 h-4" /> Thời gian bắt đầu
              </span>
              <span className="block font-semibold mt-1 text-gray-800 group-hover:text-blue-600">14:00</span>
            </button>
          </div>
        </section>

        {/* Location */}
        <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
              Vị trí của bạn
            </h2>
            <button className="text-xs font-semibold text-blue-600 hover:text-blue-700">Thay đổi</button>
          </div>
          
          <div className="flex items-start space-x-3 bg-red-50/50 p-3 rounded-xl border border-red-100/50">
            <SolidMapPinIcon className="w-6 h-6 text-red-500 mt-0.5 flex-shrink-0 animate-bounce" />
            <div className="flex-1">
              <p className="font-semibold text-gray-800">Landmark 81</p>
              <p className="text-sm text-gray-500 mt-1 leading-relaxed">720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP. Hồ Chí Minh</p>
            </div>
          </div>
        </section>
        
        {/* Notice */}
        <p className="text-xs text-gray-400 text-center px-4 leading-relaxed">
          Bằng việc xác nhận, bạn đồng ý với Điều khoản dịch vụ và Chính sách bảo mật của chúng tôi.
        </p>

      </main>

      {/* Sticky Bottom CTA */}
      <footer className="bg-white p-4 pb-8 sm:pb-6 border-t shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.05)] rounded-t-3xl sticky bottom-0">
        <div className="flex justify-between items-center mb-4 px-2">
          <span className="text-gray-500 font-medium">Tổng thanh toán</span>
          <div className="text-right">
            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
              {(duration * 100000).toLocaleString('vi-VN')}đ
            </span>
            <span className="block text-xs text-gray-400 font-medium mt-0.5">Giá bao gồm VAT</span>
          </div>
        </div>
        <button className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 transform transition-all active:scale-[0.98] flex justify-center items-center gap-2">
          Xác nhận Đặt lịch
        </button>
      </footer>
    </div>
  );
}
