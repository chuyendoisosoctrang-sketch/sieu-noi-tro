'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HelperForgotPasswordScreen() {
  const router = useRouter();
  
  const [phoneNumber, setPhoneNumber] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.length < 9 || !idNumber || !newPassword) {
      return setError('Vui lòng nhập đầy đủ thông tin.');
    }
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/helper-forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber, idNumber, newPassword })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Cập nhật thất bại');
      }
      
      setSuccess('Mật khẩu của bạn đã được cập nhật thành công!');
      setTimeout(() => {
        router.push('/helper/login');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Lỗi hệ thống. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        
        <div className="bg-gradient-to-r from-green-600 to-green-800 pt-12 pb-8 px-6 text-white text-center rounded-b-3xl shadow-md shrink-0">
          <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/40 shadow-lg mb-4">
            <img src="/snt-logo.png" alt="Siêu Nội Trợ Logo" className="w-full h-full object-cover scale-[1.02]" />
          </div>
          <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Khôi phục Mật khẩu</h2>
          <p className="text-green-100/90 text-xs italic">Dành cho Đối tác Siêu Nội Trợ</p>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-8 pb-10 overflow-y-auto">
          <p className="text-center text-gray-500 mb-8 text-sm">Nhập số điện thoại và số CCCD đã đăng ký để tạo mật khẩu mới.</p>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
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
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số CCCD / CMND</label>
                <input
                  type="text"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="Nhập 12 số CCCD"
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none text-gray-800 font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tạo mật khẩu mới"
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none text-gray-800 font-medium"
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm mb-4 text-center bg-red-50 py-2 rounded-lg border border-red-100 font-medium">{error}</p>}
            {success && <p className="text-green-600 text-sm mb-4 text-center bg-green-50 py-2 rounded-lg border border-green-200 font-medium">{success}</p>}

            <div className="mt-auto pt-4 space-y-4">
              <button
                type="submit"
                disabled={loading || !!success}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg hover:from-green-600 hover:to-green-700 transition shadow-lg shadow-green-500/30 disabled:opacity-50"
              >
                {loading ? 'Đang xử lý...' : 'Xác nhận'}
              </button>

              <button
                type="button"
                onClick={() => router.push('/helper/login')}
                className="w-full py-4 bg-white text-gray-600 border-2 border-gray-100 rounded-xl font-bold text-lg hover:bg-gray-50 transition"
              >
                Quay lại Đăng nhập
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
