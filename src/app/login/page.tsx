'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheckIcon, PhoneIcon, UserIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export default function LoginScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isHelper = searchParams?.get('role') === 'helper';
  
  const [step, setStep] = useState<'PHONE' | 'INFO' | 'TERMS'>('PHONE');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'NAM' | 'NỮ' | ''>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    // Check if already logged in
    const token = localStorage.getItem('supabase_custom_token');
    if (token) {
      if (isHelper) {
        router.push('/helper');
      } else {
        router.push('/');
      }
    }
  }, [router, isHelper]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 9) {
      return setError('Vui lòng nhập số điện thoại hợp lệ.');
    }
    setError('');
    setLoading(true);

    try {
      const role = isHelper ? 'helper' : 'user';
      const response = await fetch('/api/auth/insecure-phone-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber, role })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to login');
      }
      
      localStorage.setItem('supabase_custom_token', data.supabaseToken);
      
      if (data.isNewUser) {
        setStep('INFO');
      } else {
        setStep('TERMS'); // Cho phép xem điều khoản nếu đã có tài khoản
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Lỗi đăng nhập. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !gender) {
      return setError('Vui lòng nhập đầy đủ họ tên và chọn giới tính.');
    }
    setError('');
    setLoading(true);

    try {
      const role = isHelper ? 'helper' : 'user';
      const response = await fetch('/api/auth/insecure-phone-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber, role, name, gender })
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      
      localStorage.setItem('supabase_custom_token', data.supabaseToken);
      setStep('TERMS');
    } catch (err: any) {
      setError('Cập nhật thông tin thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleTermsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      return setError('Bạn phải đồng ý với Điều khoản & Dịch vụ để tiếp tục.');
    }
    if (isHelper) {
      router.push('/helper');
    } else {
      router.push('/');
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        
        <div className="bg-gradient-to-r from-green-600 to-green-800 pt-12 pb-12 px-6 text-white text-center rounded-b-3xl shadow-md shrink-0">
          <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/40 shadow-lg mb-4">
            <img src="/snt-logo.png" alt="Siêu Nội Trợ Logo" className="w-full h-full object-cover scale-[1.02]" />
          </div>
          <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Siêu Nội Trợ</h2>
          <p className="text-green-100/90 text-xs italic">Siêu Nội Trợ – Trợ thủ đắc lực cho tổ ấm hiện đại.</p>
        </div>

      <div className="flex-1 flex flex-col px-6 pt-8 pb-10 overflow-y-auto">

        <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">
          {step === 'PHONE' ? 'Chào mừng bạn!' 
           : step === 'INFO' ? 'Thông tin cơ bản' 
           : 'Điều khoản sử dụng'}
        </h1>
        
        <p className="text-center text-gray-500 mb-8 text-sm">
          {step === 'PHONE' ? 'Nhập số điện thoại để tiếp tục.'
           : step === 'INFO' ? 'Cho chúng tôi biết thêm về bạn.'
           : 'Vui lòng đọc và đồng ý để sử dụng dịch vụ.'}
        </p>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 text-center font-medium">
            {error}
          </div>
        )}

        {step === 'PHONE' && (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <div className="relative">
              <PhoneIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                placeholder="Số điện thoại (VD: 0901234567)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition font-medium"
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 transform transition active:scale-[0.98] disabled:opacity-70"
            >
              {loading ? 'Đang xử lý...' : 'Đăng nhập ngay'}
            </button>
          </form>
        )}

        {step === 'INFO' && (
          <form onSubmit={handleInfoSubmit} className="space-y-4">
            <div className="relative">
              <UserIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Họ và tên của bạn"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition font-medium"
              />
            </div>
            
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setGender('NAM')}
                className={`flex-1 py-4 rounded-2xl font-bold border-2 transition ${gender === 'NAM' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
              >
                Nam
              </button>
              <button
                type="button"
                onClick={() => setGender('NỮ')}
                className={`flex-1 py-4 rounded-2xl font-bold border-2 transition ${gender === 'NỮ' ? 'border-pink-500 bg-pink-50 text-pink-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
              >
                Nữ
              </button>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 transform transition active:scale-[0.98] disabled:opacity-70"
            >
              {loading ? 'Đang lưu...' : 'Tiếp tục'}
            </button>
          </form>
        )}

        {step === 'TERMS' && (
          <form onSubmit={handleTermsSubmit} className="space-y-4">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 h-48 overflow-y-auto text-sm text-gray-600">
              <h3 className="font-bold text-gray-800 mb-2">ĐIỀU KHOẢN VÀ ĐIỀU KIỆN SỬ DỤNG</h3>
              <p className="mb-2">1. Siêu Nội Trợ cung cấp nền tảng kết nối khách hàng và đối tác giúp việc.</p>
              <p className="mb-2">2. Người dùng cam kết sử dụng dịch vụ với mục đích hợp pháp, không vi phạm pháp luật Việt Nam.</p>
              <p className="mb-2">3. Đối tác và Khách hàng tự chịu trách nhiệm về tài sản cá nhân trong quá trình giao dịch.</p>
              <p className="mb-2">4. Nghiêm cấm mọi hành vi gạ gẫm, quấy rối hoặc lừa đảo qua ứng dụng.</p>
              <p>5. Siêu Nội Trợ có quyền từ chối cung cấp dịch vụ nếu phát hiện vi phạm.</p>
            </div>
            
            <label className="flex items-start gap-3 mt-4 cursor-pointer group">
              <div className="relative flex items-center justify-center mt-1">
                <input 
                  type="checkbox" 
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 appearance-none bg-gray-100 checked:bg-blue-600 transition cursor-pointer"
                />
                <CheckCircleIcon className={`w-4 h-4 text-white absolute pointer-events-none transition-opacity ${acceptedTerms ? 'opacity-100' : 'opacity-0'}`} />
              </div>
              <span className="text-sm text-gray-700 font-medium">Tôi đã đọc và đồng ý với Điều khoản & Dịch vụ của Siêu Nội Trợ.</span>
            </label>

            <button 
              type="submit" 
              className="w-full py-4 mt-6 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-green-200 transform transition active:scale-[0.98]"
            >
              Vào Trang Chủ
            </button>
          </form>
        )}

      </div>
      </div>
    </div>
  );
}
