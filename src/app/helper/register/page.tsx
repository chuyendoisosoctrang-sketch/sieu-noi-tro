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
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [showLiveScanner, setShowLiveScanner] = useState(false);
  
  useEffect(() => {
    if (showLiveScanner) {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );
      
      scanner.render((decodedText) => {
        const parts = decodedText.split('|');
        if (parts.length >= 3) {
           setIdNumber(parts[0]);
           if (!name) setName(parts[2]);
           alert(`Quét QR thành công!\nCCCD: ${parts[0]}\nHọ tên: ${parts[2]}`);
           scanner.clear();
           setShowLiveScanner(false);
        }
      }, (error) => {
        // console.warn(error);
      });

      return () => {
        scanner.clear().catch(e => console.error("Scanner clear error", e));
      };
    }
  }, [showLiveScanner]);
  
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    if (step === 1) {
      if (!name || !phoneNumber || !password) {
        return setError('Vui lòng điền đầy đủ thông tin cá nhân.');
      }
      if (phoneNumber.length < 9) {
        return setError('Số điện thoại không hợp lệ.');
      }
      setError('');
      setStep(2);
    }
  };

  const handleSubmit = async () => {
    if (!idFront || !idBack) {
      return setError('Vui lòng tải lên đầy đủ mặt trước và mặt sau CCCD.');
    }
    
    setError('');
    setLoading(true);

    try {
      // Gọi API đăng ký (mock image upload)
      const response = await fetch('/api/auth/helper-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          phone: phoneNumber, 
          password, 
          name,
          idNumber,
          idFrontUrl: 'mock_url_front',
          idBackUrl: 'mock_url_back'
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Đăng ký thất bại');
      }
      
      setStep(3); // Success step
    } catch (err: any) {
      setError(err.message || 'Lỗi hệ thống. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleIDFrontUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIdFront(file);
    
    // Đọc ảnh và quét mã QR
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
            // Định dạng QR CCCD: Số CCCD|Số CMND cũ|Họ tên|Ngày sinh|Giới tính|Địa chỉ...
            const parts = code.data.split('|');
            if (parts.length >= 3) {
               setIdNumber(parts[0]);
               if (!name) setName(parts[2]);
               alert(`Quét QR thành công!\nCCCD: ${parts[0]}\nHọ tên: ${parts[2]}`);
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
        
        <div className="bg-gradient-to-r from-green-600 to-green-800 pt-12 pb-8 px-6 text-white shrink-0 rounded-b-3xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Đăng ký Đối tác</h2>
              <p className="text-green-100/90 text-sm italic">
                {step === 1 && "Bước 1: Thông tin cá nhân"}
                {step === 2 && "Bước 2: Xác minh danh tính"}
                {step === 3 && "Hoàn tất"}
              </p>
            </div>
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center overflow-hidden border-2 border-white/40 shadow-lg">
              <img src="/snt-logo.png" alt="Logo" className="w-full h-full object-cover scale-[1.02]" />
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="flex gap-2 mt-6">
            <div className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-white' : 'bg-white/30'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-white' : 'bg-white/30'}`}></div>
            <div className={`h-1.5 flex-1 rounded-full ${step >= 3 ? 'bg-white' : 'bg-white/30'}`}></div>
          </div>
        </div>

        <div className="flex-1 flex flex-col px-6 pt-6 pb-6 overflow-y-auto">
          {error && <p className="text-red-500 text-sm mb-4 text-center bg-red-50 py-2 rounded-lg border border-red-100 font-medium shrink-0">{error}</p>}

          {step === 1 && (
            <div className="space-y-4 flex-1">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Họ và Tên</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập đầy đủ họ tên"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Dùng để đăng nhập"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none font-medium"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mật khẩu</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tạo mật khẩu"
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/20 transition outline-none font-medium"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 flex-1">
              <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl text-sm text-orange-800">
                <span className="font-bold">Lưu ý:</span> Hình ảnh cần rõ nét, không bị chói sáng, không mất góc để quá trình duyệt diễn ra nhanh chóng.
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Mặt trước CCCD / CMND</label>
                <div className="relative border-2 border-dashed border-gray-300 rounded-2xl h-32 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition cursor-pointer overflow-hidden">
                  {idFront ? (
                    <div className="text-center">
                      <DocumentCheckIcon className="w-8 h-8 text-green-500 mx-auto mb-1" />
                      <span className="text-sm font-medium text-green-700">Đã tải lên</span>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400">
                      <CameraIcon className="w-8 h-8 mx-auto mb-1" />
                      <span className="text-sm font-medium">Bấm để chụp/chọn ảnh</span>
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
              
              <div className="flex justify-center mt-4">
                <button 
                  onClick={() => setShowLiveScanner(!showLiveScanner)}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-full font-bold shadow-lg hover:shadow-xl transition"
                >
                  <QrCodeIcon className="w-6 h-6" /> 
                  {showLiveScanner ? "Tắt Camera QR" : "Mở Camera quét mã QR"}
                </button>
              </div>

              {showLiveScanner && (
                <div className="mt-4 p-2 bg-white rounded-xl shadow-inner border border-gray-200">
                  <div id="qr-reader" className="w-full"></div>
                  <p className="text-center text-xs text-gray-500 mt-2">Hướng Camera vào mã QR trên thẻ CCCD gắn chip</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Mặt sau CCCD / CMND</label>
                <div className="relative border-2 border-dashed border-gray-300 rounded-2xl h-32 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition cursor-pointer overflow-hidden">
                  {idBack ? (
                    <div className="text-center">
                      <DocumentCheckIcon className="w-8 h-8 text-green-500 mx-auto mb-1" />
                      <span className="text-sm font-medium text-green-700">Đã tải lên</span>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400">
                      <CameraIcon className="w-8 h-8 mx-auto mb-1" />
                      <span className="text-sm font-medium">Bấm để chụp/chọn ảnh</span>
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
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
                <DocumentCheckIcon className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Nộp hồ sơ thành công!</h3>
              <p className="text-gray-500 text-sm">
                Cảm ơn bạn đã đăng ký trở thành Đối tác Siêu Nội Trợ. Hồ sơ của bạn đang được xét duyệt. Vui lòng đăng nhập để kiểm tra trạng thái.
              </p>
            </div>
          )}

          <div className="pt-6 mt-auto">
            {step === 1 && (
              <button
                onClick={handleNext}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition"
              >
                Tiếp tục
              </button>
            )}
            
            {step === 2 && (
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-xl font-bold text-lg hover:bg-gray-200 transition"
                >
                  Quay lại
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-[2] py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition disabled:opacity-50"
                >
                  {loading ? 'Đang gửi...' : 'Nộp hồ sơ'}
                </button>
              </div>
            )}

            {step === 3 && (
              <button
                onClick={() => router.push('/helper/login')}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition"
              >
                Về trang Đăng nhập
              </button>
            )}
            
            {step === 1 && (
               <button
                 type="button"
                 onClick={() => router.push('/helper/login')}
                 className="w-full py-4 mt-3 bg-white text-green-600 border-2 border-green-100 rounded-xl font-bold text-lg hover:bg-green-50 transition"
               >
                 Đã có tài khoản? Đăng nhập
               </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
