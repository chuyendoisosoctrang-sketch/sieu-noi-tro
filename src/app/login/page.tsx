'use client';

import { useState, useEffect } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { ShieldCheckIcon, PhoneIcon, ChatBubbleLeftEllipsisIcon } from '@heroicons/react/24/outline';

export default function LoginScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // We only initialize Recaptcha after the component mounts on the client
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
  }, []);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) return setError("Vui lòng nhập số điện thoại.");
    setError('');
    setLoading(true);

    try {
      // Vietnam country code format required (+84)
      const formattedPhone = phoneNumber.startsWith('0') 
        ? '+84' + phoneNumber.slice(1) 
        : phoneNumber.startsWith('+') ? phoneNumber : '+84' + phoneNumber;

      const appVerifier = window.recaptchaVerifier;
      const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      
      window.confirmationResult = confirmationResult;
      setStep('OTP');
    } catch (err: any) {
      console.error(err);
      setError("Lỗi khi gửi mã OTP. Vui lòng kiểm tra lại số điện thoại.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return setError("Vui lòng nhập mã OTP.");
    setError('');
    setLoading(true);

    try {
      const result = await window.confirmationResult.confirm(otp);
      const user = result.user;
      console.log("Logged in successfully:", user);
      
      // Get Firebase ID token
      const firebaseToken = await user.getIdToken();
      
      // Exchange for Supabase JWT
      const urlParams = new URLSearchParams(window.location.search);
      const isHelper = urlParams.get('role') === 'helper';
      const role = isHelper ? 'helper' : 'user';

      const response = await fetch('/api/auth/supabase-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseToken, role })
      });
      
      if (!response.ok) {
        throw new Error('Failed to exchange token with Supabase');
      }
      
      const { supabaseToken } = await response.json();
      
      // Store in localStorage for the custom Supabase client to use
      localStorage.setItem('supabase_custom_token', supabaseToken);
      
      // In a real app, you would redirect or update app state here
      alert(`Đăng nhập thành công!`);
    } catch (err: any) {
      console.error(err);
      setError("Mã OTP không hợp lệ hoặc đã hết hạn.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-white font-sans max-w-md mx-auto sm:border-x sm:border-gray-200">
      <div className="flex-1 flex flex-col justify-center px-6 pb-20">
        
        {/* Logo / Icon */}
        <div className="flex justify-center mb-8">
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center">
            <ShieldCheckIcon className="w-10 h-10 text-blue-600" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">
          {step === 'PHONE' ? 'Chào mừng bạn!' : 'Xác thực OTP'}
        </h1>
        <p className="text-center text-gray-500 mb-8 text-sm">
          {step === 'PHONE' 
            ? 'Đăng nhập hoặc đăng ký bằng số điện thoại để bắt đầu.'
            : `Nhập mã 6 số vừa được gửi đến ${phoneNumber}`}
        </p>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 text-center font-medium">
            {error}
          </div>
        )}

        {step === 'PHONE' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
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
              {loading ? 'Đang gửi...' : 'Gửi mã OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="relative">
              <ChatBubbleLeftEllipsisIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={6}
                placeholder="Mã OTP 6 số"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition font-bold tracking-widest text-center text-lg"
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-green-200 transform transition active:scale-[0.98] disabled:opacity-70"
            >
              {loading ? 'Đang xác thực...' : 'Xác thực'}
            </button>
            <button 
              type="button"
              onClick={() => setStep('PHONE')}
              className="w-full py-3 text-gray-500 font-medium hover:text-gray-800 transition"
            >
              Thay đổi số điện thoại
            </button>
          </form>
        )}

      </div>
      
      {/* Invisible container required for Firebase reCAPTCHA */}
      <div id="recaptcha-container"></div>
    </div>
  );
}

// Global declaration for window.recaptchaVerifier and window.confirmationResult
declare global {
  interface Window {
    recaptchaVerifier: any;
    confirmationResult: any;
  }
}
