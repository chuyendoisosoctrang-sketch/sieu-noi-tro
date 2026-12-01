'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CameraIcon, DocumentCheckIcon, QrCodeIcon } from '@heroicons/react/24/outline';
import jsQR from 'jsqr';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function HelperRegisterScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [name, setName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [showLiveScanner, setShowLiveScanner] = useState(false);

  const SKILL_OPTIONS = [
    { id: 'Bếp nút & nấu ăn', label: 'Bếp nút & nấu ăn' },
    { id: 'Dọn dẹp & Vệ sinh Tổng thể', label: 'Dọn dẹp & Vệ sinh Tổng thể' },
    { id: 'Chăm sóc con cái và người thân', label: 'Chăm sóc con cái & người thân' },
  ];

  useEffect(() => {
    if (!showLiveScanner) return;
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );
    scanner.render(
      (decodedText) => {
        const parts = decodedText.split('|');
        if (parts.length >= 3) {
          setIdNumber(parts[0]);
          if (!name) setName(parts[2]);
          alert(`Quét QR thành công!\nCCCD: ${parts[0]}\nHọ tên: ${parts[2]}`);
          scanner.clear().catch(() => {});
          setShowLiveScanner(false);
        }
      },
      () => {}
    );
    return () => {
      scanner.clear().catch(() => {});
    };
  }, [showLiveScanner, name]);

  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    if (!name.trim() || phoneNumber.replace(/\D/g, '').length < 9) {
      return setError('Vui lòng nhập đầy đủ họ tên và số điện thoại hợp lệ.');
    }
    if (skills.length === 0) {
      return setError('Vui lòng chọn ít nhất 1 chuyên môn.');
    }
    setError('');
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!idNumber.trim() || idNumber.trim().length < 9) {
      return setError('Vui lòng nhập hoặc quét mã QR để điền số CCCD/CMND (ít nhất 9 số).');
    }
    if (!idFront || !idBack) {
      return setError('Vui lòng tải lên đầy đủ mặt trước và mặt sau CCCD.');
    }
    setError('');
    setLoading(true);

    try {
      const getBase64 = (file: File): Promise<string> =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (err) => reject(err);
        });

      const idFrontBase64 = await getBase64(idFront);
      const idBackBase64 = await getBase64(idBack);

      const response = await fetch('/api/auth/helper-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phoneNumber.trim(),
          idNumber: idNumber.trim(),
          skills,
          idFrontBase64,
          idBackBase64,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Nộp hồ sơ thất bại');
      setStep(3);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi hệ thống. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleIDFrontUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdFront(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code) {
            const parts = code.data.split('|');
            if (parts.length >= 3) {
              setIdNumber(parts[0]);
              if (!name) setName(parts[2]);
            }
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        <div className="bg-gradient-to-r from-green-600 to-green-800 pt-10 pb-7 px-6 text-white shrink-0 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-wider mb-1">Đăng ký Đối tác</h2>
              <p className="text-green-100/90 text-xs italic">
                {step === 1 && 'Bước 1: Thông tin & Chuyên môn'}
                {step === 2 && 'Bước 2: eKYC Xác minh CCCD'}
                {step === 3 && 'Hoàn tất nộp hồ sơ'}
              </p>
            </div>
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center overflow-hidden border-2 border-white/40 shadow-lg">
              <img src="/snt-logo.png" alt="Logo" className="w-full h-full object-cover" />
            </div>
          </div>
          <div className="flex gap-2 mt-5">
            <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-white' : 'bg-white/30'}`} />
            <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-white' : 'bg-white/30'}`} />
            <div className={`h-1.5 flex-1 rounded-full ${step >= 3 ? 'bg-white' : 'bg-white/30'}`} />
          </div>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-5 pb-6 overflow-y-auto">
          {error && (
            <p className="text-red-500 text-sm mb-4 text-center bg-red-50 py-2 px-3 rounded-xl border border-red-100 font-medium shrink-0">
              {error}
            </p>
          )}

          {step === 1 && (
            <div className="space-y-4 flex-1">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Họ và Tên</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập đầy đủ họ tên theo CCCD"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Nhập số điện thoại liên hệ"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Chuyên môn đăng ký</label>
                <div className="space-y-2">
                  {SKILL_OPTIONS.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-center gap-3 p-3 bg-white border-2 border-gray-100 rounded-xl cursor-pointer hover:border-green-300 transition"
                    >
                      <input
                        type="checkbox"
                        checked={skills.includes(opt.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSkills([...skills, opt.id]);
                          else setSkills(skills.filter((s) => s !== opt.id));
                        }}
                        className="w-5 h-5 text-green-600 rounded"
                      />
                      <span className="text-sm font-medium text-gray-700">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 flex-1">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Số CCCD / CMND (tự điền khi quét QR hoặc nhập tay)
                </label>
                <input
                  type="text"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value.replace(/\s+/g, ''))}
                  placeholder="Nhập 12 số CCCD"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 outline-none font-mono font-bold bg-white"
                />
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowLiveScanner(!showLiveScanner)}
                  className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-full font-bold text-sm shadow hover:bg-blue-700 transition"
                >
                  <QrCodeIcon className="w-5 h-5" />
                  {showLiveScanner ? 'Tắt Camera QR' : 'Quét QR trên CCCD gắn chip'}
                </button>
              </div>

              {showLiveScanner && (
                <div className="p-2 bg-white rounded-xl border border-gray-200">
                  <div id="qr-reader" className="w-full" />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mặt trước CCCD / CMND</label>
                <div className="relative border-2 border-dashed border-gray-300 rounded-2xl h-28 flex flex-col items-center justify-center bg-white hover:bg-gray-50 transition cursor-pointer overflow-hidden">
                  {idFront ? (
                    <div className="text-center">
                      <DocumentCheckIcon className="w-7 h-7 text-green-500 mx-auto mb-1" />
                      <span className="text-xs font-semibold text-green-700">{idFront.name}</span>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400">
                      <CameraIcon className="w-7 h-7 mx-auto mb-1" />
                      <span className="text-xs font-medium">Chụp / Chọn mặt trước</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleIDFrontUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mặt sau CCCD / CMND</label>
                <div className="relative border-2 border-dashed border-gray-300 rounded-2xl h-28 flex flex-col items-center justify-center bg-white hover:bg-gray-50 transition cursor-pointer overflow-hidden">
                  {idBack ? (
                    <div className="text-center">
                      <DocumentCheckIcon className="w-7 h-7 text-green-500 mx-auto mb-1" />
                      <span className="text-xs font-semibold text-green-700">{idBack.name}</span>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400">
                      <CameraIcon className="w-7 h-7 mx-auto mb-1" />
                      <span className="text-xs font-medium">Chụp / Chọn mặt sau</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => setIdBack(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-5">
                <DocumentCheckIcon className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Nộp hồ sơ thành công!</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Hồ sơ CCCD của bạn đã được gửi lên hệ thống xét duyệt. Sau khi Admin phê duyệt và cấp hợp đồng bảo hiểm SNT Care, bạn có thể đăng nhập để làm bài đào tạo & nhận việc ngay.
              </p>
            </div>
          )}

          <div className="pt-5 mt-auto">
            {step === 1 && (
              <>
                <button
                  onClick={handleNext}
                  className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg"
                >
                  Tiếp tục
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/helper/login')}
                  className="w-full py-3.5 mt-3 bg-white text-green-600 border-2 border-green-100 rounded-xl font-bold text-base"
                >
                  Đã có tài khoản? Đăng nhập
                </button>
              </>
            )}

            {step === 2 && (
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-4 bg-gray-200 text-gray-700 rounded-xl font-bold"
                >
                  Quay lại
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-[2] py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold shadow-lg disabled:opacity-50"
                >
                  {loading ? 'Đang gửi...' : 'Nộp hồ sơ eKYC'}
                </button>
              </div>
            )}

            {step === 3 && (
              <button
                onClick={() => router.push('/helper/login')}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg"
              >
                Về trang Đăng nhập
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
