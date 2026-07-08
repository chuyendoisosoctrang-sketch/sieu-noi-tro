'use client';
import { useState } from 'react';
import { MapPinIcon, CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { MapPinIcon as SolidMapPinIcon, ArrowRightIcon } from '@heroicons/react/24/solid';

export default function HelperJobFeed() {
  const [isOnline, setIsOnline] = useState(true);

  // Mock data for the job feed
  const [jobs, setJobs] = useState([
    {
      id: 'job-1',
      title: 'Dọn dẹp nhà cửa',
      date: 'Hôm nay',
      time: '14:00',
      duration: 2,
      price: 200000,
      distance: 1.2,
      address: 'Landmark 81, Bình Thạnh',
      isNew: true,
    },
    {
      id: 'job-2',
      title: 'Đi chợ hộ',
      date: 'Hôm nay',
      time: '16:30',
      duration: 1,
      price: 150000,
      distance: 3.5,
      address: 'Chợ Bến Thành, Quận 1',
      isNew: false,
    }
  ]);

  const handleDecline = (id: string) => {
    setJobs(jobs.filter(job => job.id !== id));
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100 font-sans max-w-md mx-auto sm:border-x sm:border-gray-200">
      {/* Top Bar */}
      <header className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-5 rounded-b-3xl shadow-md sticky top-0 z-20">
        <div className="flex justify-between items-center">
          <div 
            className="cursor-pointer" 
            onClick={() => setIsOnline(!isOnline)}
          >
            <p className="text-sm text-blue-200 font-medium">Trạng thái hoạt động</p>
            <div className="flex items-center space-x-2 mt-1">
              <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-400 animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.8)]' : 'bg-gray-400'}`}></div>
              <span className="font-bold text-lg">{isOnline ? 'Sẵn sàng nhận việc' : 'Đang tạm nghỉ'}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-blue-200 font-medium">Thu nhập hôm nay</p>
            <p className="font-bold text-xl tracking-tight">450,000đ</p>
          </div>
        </div>
      </header>

      {/* Feed */}
      <main className="flex-1 overflow-y-auto p-4 space-y-5 pb-8">
        {!isOnline ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
              <CheckCircleIcon className="w-8 h-8 text-gray-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-700">Bạn đang offline</h2>
            <p className="text-gray-500 mt-2">Bật trạng thái sẵn sàng để nhận các công việc mới quanh bạn nhé!</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center animate-pulse">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <SolidMapPinIcon className="w-8 h-8 text-blue-500" />
            </div>
            <p className="text-gray-500 font-medium">Đang quét các công việc quanh đây...</p>
          </div>
        ) : (
          jobs.map(job => (
            <article 
              key={job.id} 
              className="bg-white rounded-2xl p-5 shadow-sm border-l-4 border-blue-500 relative overflow-hidden transition-all hover:shadow-md"
            >
              {/* Badge Mới */}
              {job.isNew && (
                <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl animate-pulse shadow-sm tracking-wider uppercase">
                  Việc Mới
                </span>
              )}
              
              <div className="flex justify-between items-start mb-4 pr-10">
                <div>
                  <h3 className="font-bold text-lg text-gray-800 leading-tight">{job.title}</h3>
                  <p className="text-gray-500 text-sm mt-1.5 flex items-center gap-1.5 font-medium">
                    {job.date} &bull; {job.time} ({job.duration} giờ)
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="block font-black text-xl text-green-600">
                    {(job.price / 1000)}k
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-2 text-sm text-gray-600 mb-5 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                <MapPinIcon className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-800">Cách bạn {job.distance} km</span>
                  <span className="text-gray-500 text-xs mt-0.5">{job.address}</span>
                </div>
              </div>

              <div className="flex space-x-3">
                <button 
                  onClick={() => handleDecline(job.id)}
                  className="flex-1 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-600 font-semibold rounded-xl transition flex justify-center items-center gap-1 active:scale-95"
                >
                  <XMarkIcon className="w-5 h-5" /> Bỏ qua
                </button>
                <button className="flex-[2] py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 transform transition active:scale-95 flex justify-center items-center space-x-2">
                  <span>Nhận Việc Ngay</span>
                  <ArrowRightIcon className="w-5 h-5" />
                </button>
              </div>
            </article>
          ))
        )}
      </main>
    </div>
  );
}
