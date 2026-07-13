'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HelperLoginScreen() {
  const router = useRouter();
  
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if already logged in
    const token = localStorage.getItem('supabase_custom_token');
    if (token) {
      router.push('/helper');
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 9 || !password) {
      return setError('Vui lòng nhập đầy đủ Số điện thoại và Mật khẩu.');
    }
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/helper-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber, password })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Đăng nhập thất bại');
      }
      
      localStorage.setItem('supabase_custom_token', data.supabaseToken);
      router.push('/helper');
    } catch (err: any) {
      setError(err.message || 'Lỗi hệ thống. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        
        <div className="bg-gradient-to-r from-green-600 to-green-800 pt-12 pb-12 px-6 text-white text-center rounded-b-3xl shadow-md shrink-0">
          <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/40 shadow-lg mb-4">
            <img src="/snt-logo.png" alt="Siêu Nội Trợ Logo" className="w-full h-full object-cover scale-[1.02]" />
          </div>
          <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Đối Tác Siêu Nội Trợ</h2>
          <p className="text-green-100/90 text-xs italic">Cùng nhau xây dựng cộng đồng</p>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-8 pb-10 overflow-y-auto">
          <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">Đăng nhập Đối tác</h1>
          <p className="text-center text-gray-500 mb-8 text-sm">Nhập số điện thoại và mật khẩu của bạn.</p>

          <form onSubmit={handleLogin} className="flex-1 flex flex-col">
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none text-gray-800 font-medium"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-semibold text-gray-700">Mật khẩu</label>
                  <button 
                    type="button" 
                    onClick={() => router.push('/helper/forgot-password')}
                    className="text-sm font-bold text-green-600 hover:text-green-700 transition"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none text-gray-800 font-medium"
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm mb-4 text-center bg-red-50 py-2 rounded-lg border border-red-100 font-medium">{error}</p>}

            <div className="mt-auto pt-4 space-y-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg hover:from-green-600 hover:to-green-700 transition shadow-lg shadow-green-500/30 disabled:opacity-50"
              >
                {loading ? 'Đang xử lý...' : 'Đăng nhập'}
              </button>

              <button
                type="button"
                onClick={() => router.push('/helper/register')}
                className="w-full py-4 bg-white text-green-600 border-2 border-green-100 rounded-xl font-bold text-lg hover:bg-green-50 transition"
              >
                Đăng ký tài khoản mới
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
