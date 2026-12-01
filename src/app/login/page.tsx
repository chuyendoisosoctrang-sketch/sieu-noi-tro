'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  PhoneIcon,
  UserIcon,
  CheckCircleIcon,
  KeyIcon,
  GiftIcon,
} from '@heroicons/react/24/outline';
import { auth } from '@/lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { authFetch, getAuthToken, persistAuthToken } from '@/lib/client-auth';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isHelper = searchParams?.get('role') === 'helper';

  const [step, setStep] = useState<'PHONE' | 'OTP' | 'INFO' | 'TERMS'>('PHONE');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'NAM' | 'NỮ' | ''>('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [pendingToken, setPendingToken] = useState<string | null>(null);

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const allowDemoFallback =
    process.env.NEXT_PUBLIC_ALLOW_DEMO_AUTH === 'true' || process.env.NODE_ENV !== 'production';

  useEffect(() => {
    if (isHelper) {
      router.replace('/helper/login');
      return;
    }
    const token = getAuthToken();
    if (token && step === 'PHONE') {
      router.push('/');
    }
  }, [router, isHelper, step]);

  useEffect(() => {
    if (typeof window !== 'undefined' && !recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
        });
      } catch (err) {
        console.warn('Recaptcha init warning:', err);
      }
    }
  }, []);

  const formatE164 = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) return '+84' + digits.slice(1);
    if (digits.startsWith('84')) return '+' + digits;
    return '+84' + digits;
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 11) {
      return setError('Vui lòng nhập số điện thoại hợp lệ (9–11 chữ số).');
    }
    setError('');
    setLoading(true);

    try {
      if (!recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
        });
      }
      const formatted = formatE164(phoneNumber);
      const confirmation = await signInWithPhoneNumber(auth, formatted, recaptchaVerifierRef.current);
      setConfirmationResult(confirmation);
      setStep('OTP');
    } catch (err: unknown) {
      const fbErr = err as { message?: string; code?: string };
      console.error('Firebase OTP send error:', err);
      setError(
        fbErr?.message?.includes('billing') || fbErr?.code === 'auth/operation-not-allowed'
          ? 'Firebase Phone Auth chưa bật trên project này. Vui lòng dùng chế độ Demo bên dưới hoặc cấu hình Firebase SMS.'
          : 'Không thể gửi mã OTP. Vui lòng kiểm tra số điện thoại hoặc thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 9) {
      return setError('Nhập số điện thoại để đăng nhập Demo.');
    }
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/mock-customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Đăng nhập thất bại.');

      if (data.isNewUser) {
        setPendingToken(data.supabaseToken);
        await persistAuthToken(data.supabaseToken);
        setStep('INFO');
      } else {
        await persistAuthToken(data.supabaseToken);
        router.push('/');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi đăng nhập.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6 || !confirmationResult) {
      return setError('Vui lòng nhập đủ 6 chữ số OTP.');
    }
    setError('');
    setLoading(true);

    try {
      const result = await confirmationResult.confirm(otpCode);
      const idToken = await result.user.getIdToken();

      const response = await fetch('/api/auth/firebase-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, role: 'user' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Đăng nhập thất bại.');

      setPendingToken(data.supabaseToken);
      await persistAuthToken(data.supabaseToken);

      if (data.isNewUser) {
        setStep('INFO');
      } else {
        router.push('/');
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Mã OTP không chính xác. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !gender) {
      return setError('Vui lòng nhập họ tên và chọn giới tính.');
    }
    setError('');
    setLoading(true);

    try {
      if (pendingToken) {
        await persistAuthToken(pendingToken);
      }
      const response = await authFetch('/api/auth/profile', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          gender,
          referralCode: referralCode.trim() || undefined,
        }),
      });
      if (!response.ok) {
        const d = await response.json();
        throw new Error(d.error || 'Cập nhật thất bại');
      }
      setStep('TERMS');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Cập nhật thông tin thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleTermsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      return setError('Bạn phải đồng ý với Điều khoản & Dịch vụ để tiếp tục.');
    }
    router.push('/');
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div id="recaptcha-container" />
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        <div className="relative pt-10 pb-9 px-6 text-white text-center rounded-b-3xl shadow-md shrink-0 overflow-hidden">
          <img
            src="/images/hero-clean-home.jpg"
            alt="Không gian nhà sạch sẽ"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-900/80 via-green-800/80 to-emerald-950/90" />
          <div className="relative z-10">
            <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center overflow-hidden border-4 border-white/50 shadow-lg mb-3">
              <img src="/snt-logo.png" alt="Siêu Nội Trợ Logo" className="w-full h-full object-cover scale-[1.02]" />
            </div>
            <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Siêu Nội Trợ</h2>
            <p className="text-green-100/95 text-xs italic">Ngôi nhà tinh tươm mỗi ngày – Bảo hiểm SNT Care</p>
          </div>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-7 pb-8 overflow-y-auto">
          <h1 className="text-2xl font-bold text-center text-gray-800 mb-2">
            {step === 'PHONE'
              ? 'Chào mừng bạn!'
              : step === 'OTP'
                ? 'Xác thực OTP SMS'
                : step === 'INFO'
                  ? 'Thông tin cơ bản'
                  : 'Điều khoản sử dụng'}
          </h1>

          <p className="text-center text-gray-500 mb-6 text-sm">
            {step === 'PHONE'
              ? 'Nhập số điện thoại để nhận mã OTP bảo mật.'
              : step === 'OTP'
                ? `Nhập mã 6 chữ số đã gửi tới ${phoneNumber}.`
                : step === 'INFO'
                  ? 'Hoàn tất hồ sơ để nhận ưu đãi thành viên.'
                  : 'Vui lòng đọc và đồng ý để sử dụng dịch vụ.'}
          </p>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm mb-5 text-center font-medium border border-red-100">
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
                  className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition font-medium"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-2xl font-bold text-lg shadow-xl shadow-green-200 transform transition active:scale-[0.98] disabled:opacity-70 flex justify-center items-center"
              >
                {loading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" /> : 'Gửi mã OTP'}
              </button>

              {allowDemoFallback && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDemoLogin}
                  className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl font-semibold text-sm transition"
                >
                  Đăng nhập nhanh (Chế độ Demo / Test nội bộ)
                </button>
              )}

              <div className="pt-4 border-t border-gray-200 text-center">
                <button
                  type="button"
                  onClick={() => router.push('/helper/login')}
                  className="text-sm font-semibold text-green-700 hover:underline"
                >
                  Bạn là Cộng tác viên? Đăng nhập Đối tác →
                </button>
              </div>
            </form>
          )}

          {step === 'OTP' && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="relative">
                <KeyIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Nhập 6 số OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition font-bold text-center tracking-[0.4em] text-lg"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-green-200 flex justify-center items-center"
              >
                {loading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" /> : 'Xác nhận OTP'}
              </button>
              <div className="text-center mt-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep('PHONE');
                    setOtpCode('');
                    setError('');
                  }}
                  className="text-sm text-green-700 font-semibold hover:underline"
                >
                  Đổi số điện thoại khác
                </button>
              </div>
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
                  className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition font-medium"
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setGender('NAM')}
                  className={`flex-1 py-3.5 rounded-2xl font-bold border-2 transition ${
                    gender === 'NAM'
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  Nam
                </button>
                <button
                  type="button"
                  onClick={() => setGender('NỮ')}
                  className={`flex-1 py-3.5 rounded-2xl font-bold border-2 transition ${
                    gender === 'NỮ'
                      ? 'border-pink-500 bg-pink-50 text-pink-700'
                      : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  Nữ
                </button>
              </div>

              <div className="relative">
                <GiftIcon className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Mã giới thiệu (SĐT bạn bè - không bắt buộc)"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-green-500 outline-none transition text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 mt-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl flex justify-center items-center"
              >
                {loading ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" /> : 'Tiếp tục'}
              </button>
            </form>
          )}

          {step === 'TERMS' && (
            <form onSubmit={handleTermsSubmit} className="space-y-4">
              <div className="bg-white border border-gray-200 rounded-2xl p-4 h-48 overflow-y-auto text-sm text-gray-600 space-y-2">
                <h3 className="font-bold text-gray-800">ĐIỀU KHOẢN VÀ BẢO HIỂM SNT CARE</h3>
                <p>1. Siêu Nội Trợ kết nối khách hàng với đối tác đã xác minh CCCD & qua đào tạo chuẩn 5 sao.</p>
                <p>2. Mọi đơn hàng đặt qua hệ thống đều được áp dụng chính sách bảo hiểm tài sản SNT Care tối đa 20.000.000đ.</p>
                <p>3. Khách hàng không giao dịch riêng ngoài ứng dụng để đảm bảo quyền lợi bảo hiểm & khiếu nại.</p>
                <p>4. Hủy ca muộn dưới 2 giờ trước giờ làm có thể áp dụng trừ điểm uy tín.</p>
              </div>

              <label className="flex items-start gap-3 mt-4 cursor-pointer">
                <div className="relative flex items-center justify-center mt-1">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="w-5 h-5 rounded border-gray-300 appearance-none bg-gray-100 checked:bg-green-600 transition cursor-pointer"
                  />
                  <CheckCircleIcon
                    className={`w-4 h-4 text-white absolute pointer-events-none transition-opacity ${
                      acceptedTerms ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
                <span className="text-sm text-gray-700 font-medium">
                  Tôi đã đọc và đồng ý với Điều khoản & Chính sách bảo hiểm SNT Care.
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-4 mt-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl"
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

export default function LoginScreen() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-gray-900 text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
