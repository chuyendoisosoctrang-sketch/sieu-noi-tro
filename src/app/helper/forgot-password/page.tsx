'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';

export default function HelperForgotPasswordScreen() {
  const router = useRouter();

  const [step, setStep] = useState<'VERIFY' | 'OTP_RESET'>('VERIFY');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const allowDevBypass =
    process.env.NEXT_PUBLIC_ALLOW_DEMO_AUTH === 'true' || process.env.NODE_ENV !== 'production';

  useEffect(() => {
    if (typeof window !== 'undefined' && !recaptchaRef.current) {
      try {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'helper-forgot-recaptcha', {
          size: 'invisible',
        });
      } catch {
        // ignore
      }
    }
  }, []);

  const formatE164 = (phone: string) => {
    const d = phone.replace(/\D/g, '');
    if (d.startsWith('0')) return `+84${d.slice(1)}`;
    if (d.startsWith('84')) return `+${d}`;
    return `+84${d}`;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || phoneNumber.replace(/\D/g, '').length < 9 || idNumber.trim().length < 9) {
      return setError('Vui lòng nhập đầy đủ Số điện thoại và Số CCCD.');
    }
    if (newPassword.length < 6) {
      return setError('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }
    setError('');
    setLoading(true);

    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'helper-forgot-recaptcha', {
          size: 'invisible',
        });
      }
      const res = await signInWithPhoneNumber(auth, formatE164(phoneNumber), recaptchaRef.current);
      setConfirmationResult(res);
      setStep('OTP_RESET');
    } catch {
      if (allowDevBypass) {
        await submitReset(undefined);
      } else {
        setError('Không thể gửi OTP SMS. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (firebaseIdToken?: string) => {
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/helper-forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneNumber,
          idNumber: idNumber.trim(),
          newPassword,
          firebaseIdToken,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Cập nhật thất bại');

      setSuccess('Đặt lại mật khẩu thành công! Đang chuyển về trang đăng nhập...');
      setTimeout(() => router.push('/helper/login'), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult || otpCode.length < 6) {
      return setError('Vui lòng nhập đủ 6 chữ số OTP.');
    }
    setLoading(true);
    try {
      const cred = await confirmationResult.confirm(otpCode);
      const idToken = await cred.user.getIdToken();
      await submitReset(idToken);
    } catch {
      setError('Mã OTP không chính xác.');
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div id="helper-forgot-recaptcha" />
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        <div className="bg-gradient-to-r from-green-600 to-green-800 pt-10 pb-8 px-6 text-white text-center rounded-b-3xl shadow-md shrink-0">
          <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/40 shadow-lg mb-3">
            <img src="/snt-logo.png" alt="Siêu Nội Trợ Logo" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Khôi phục Mật khẩu</h2>
          <p className="text-green-100/90 text-xs italic">Bảo mật OTP + CCCD cho Đối tác</p>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-6 pb-8 overflow-y-auto">
          {error && (
            <p className="text-red-500 text-sm mb-4 text-center bg-red-50 py-2 px-3 rounded-xl border border-red-100 font-medium">
              {error}
            </p>
          )}
          {success && (
            <p className="text-green-600 text-sm mb-4 text-center bg-green-50 py-2 px-3 rounded-xl border border-green-200 font-medium">
              {success}
            </p>
          )}

          {step === 'VERIFY' ? (
            <form onSubmit={handleSendOtp} className="flex-1 flex flex-col space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none bg-white font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số CCCD / CMND</label>
                <input
                  type="text"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="Nhập số CCCD đã đăng ký"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none bg-white font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Ít nhất 6 ký tự"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none bg-white font-medium"
                />
              </div>

              <div className="mt-auto pt-4 space-y-3">
                <button
                  type="submit"
                  disabled={loading || !!success}
                  className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg disabled:opacity-50"
                >
                  {loading ? 'Đang xử lý...' : 'Xác thực & Đặt lại mật khẩu'}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/helper/login')}
                  className="w-full py-3.5 bg-white text-gray-600 border-2 border-gray-100 rounded-xl font-bold"
                >
                  Quay lại Đăng nhập
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtpAndReset} className="flex-1 flex flex-col space-y-4">
              <p className="text-sm text-gray-600 text-center">Nhập mã OTP 6 số gửi đến {phoneNumber}</p>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full px-4 py-4 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none bg-white text-center font-bold tracking-[0.4em] text-lg"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg"
              >
                {loading ? 'Đang cập nhật...' : 'Xác nhận OTP'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
