'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PhoneIcon, KeyIcon } from '@heroicons/react/24/outline';
import { getAuthToken, persistAuthToken } from '@/lib/client-auth';

export default function HelperLoginScreen() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (getAuthToken()) {
      router.push('/helper');
    }
  }, [router]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.replace(/\D/g, '').length < 9) {
      return setError('Vui lòng nhập số điện thoại hợp lệ.');
    }
    if (!password || password.length < 6) {
      return setError('Mật khẩu phải có ít nhất 6 ký tự.');
    }
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/helper-password-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Đăng nhập thất bại.');
      }

      await persistAuthToken(data.supabaseToken);
      router.push('/helper');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Mật khẩu không chính xác hoặc tài khoản chưa duyệt.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        <div className="relative pt-10 pb-9 px-6 text-white text-center rounded-b-3xl shadow-md shrink-0 overflow-hidden">
          <img
            src="/images/service-bedroom-care.jpg"
            alt="Phòng ngủ ngăn nắp chuẩn 5 sao"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-900/80 via-green-800/80 to-emerald-950/90" />
          <div className="relative z-10">
            <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/50 shadow-lg mb-3">
              <img src="/snt-logo.png" alt="Siêu Nội Trợ Logo" className="w-full h-full object-cover scale-[1.02]" />
            </div>
            <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Đối Tác Siêu Nội Trợ</h2>
            <p className="text-green-100/95 text-xs italic">Cộng tác viên chuẩn 5 sao – Thu nhập minh bạch</p>
          </div>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-8 pb-8 overflow-y-auto">
          <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">Đăng nhập Đối tác</h1>
          <p className="text-center text-gray-500 mb-6 text-sm">
            Nhập Số điện thoại và Mật khẩu tài khoản Đối tác.
          </p>

          {error && (
            <p className="text-red-500 text-sm mb-4 text-center bg-red-50 py-2.5 px-3 rounded-xl border border-red-100 font-medium">
              {error}
            </p>
          )}

          <form onSubmit={handleLoginSubmit} className="flex-1 flex flex-col">
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số điện thoại</label>
                <div className="relative">
                  <PhoneIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Ví dụ: 0912345678"
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none text-gray-800 font-medium bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mật khẩu</label>
                <div className="relative">
                  <KeyIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full pl-12 pr-12 py-3.5 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none text-gray-800 font-medium bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500"
                  >
                    {showPassword ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => router.push('/helper/forgot-password')}
                    className="text-sm font-medium text-green-600 hover:underline"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg hover:from-green-600 hover:to-green-700 transition shadow-lg shadow-green-500/30 disabled:opacity-50 flex justify-center items-center"
              >
                {loading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" /> : 'Đăng nhập'}
              </button>

              <button
                type="button"
                onClick={() => router.push('/helper/register')}
                className="w-full py-3.5 bg-white text-green-600 border-2 border-green-100 rounded-xl font-bold text-base hover:bg-green-50 transition"
              >
                Đăng ký trở thành Đối tác
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
