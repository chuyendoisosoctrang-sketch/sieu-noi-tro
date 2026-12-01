'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';
import { authFetch } from '@/lib/client-auth';

export default function CallPage() {
  const router = useRouter();
  const params = useParams();
  const roomID = typeof params?.roomID === 'string' ? params.roomID : '';
  const callContainerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let zp: { destroy: () => void } | null = null;

    const initCall = async () => {
      try {
        if (!roomID) throw new Error('Mã phòng cuộc gọi không hợp lệ');
        if (!callContainerRef.current) return;

        const response = await authFetch('/api/call/generate-token', {
          method: 'POST',
          body: JSON.stringify({ roomID }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Không thể lấy mã kết nối cuộc gọi');
        }

        const { appID, token, userID, userName } = data;
        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForProduction(
          appID,
          token,
          roomID,
          userID,
          userName
        );

        const instance = ZegoUIKitPrebuilt.create(kitToken);
        zp = instance;
        instance.joinRoom({
          container: callContainerRef.current,
          sharedLinks: [
            {
              name: 'Sao chép liên kết cuộc gọi',
              url: `${window.location.origin}/call/${roomID}`,
            },
          ],
          scenario: {
            mode: ZegoUIKitPrebuilt.OneONoneCall,
          },
          showScreenSharingButton: false,
          turnOnMicrophoneWhenJoining: true,
          turnOnCameraWhenJoining: false,
          showMyCameraToggleButton: true,
          showMyMicrophoneToggleButton: true,
          showAudioVideoSettingsButton: true,
          onLeaveRoom: () => {
            router.back();
          },
        });
      } catch (err: unknown) {
        console.error('ZegoCloud Error:', err);
        setError(err instanceof Error ? err.message : 'Lỗi kết nối cuộc gọi');
      } finally {
        setIsInitializing(false);
      }
    };

    initCall();

    return () => {
      if (zp) {
        zp.destroy();
      }
    };
  }, [roomID, router]);

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 text-white p-4 text-center">
        <div className="max-w-sm bg-gray-800 p-6 rounded-2xl border border-gray-700">
          <h2 className="text-xl font-bold text-red-400 mb-2">Không thể thực hiện cuộc gọi</h2>
          <p className="text-sm text-gray-300">{error}</p>
          <button
            onClick={() => router.back()}
            className="mt-5 px-5 py-2.5 bg-green-600 rounded-xl font-semibold hover:bg-green-700 transition"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-gray-900 relative">
      {isInitializing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-gray-900 text-white gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" />
          <p className="text-sm text-gray-300">Đang thiết lập cuộc gọi bảo mật...</p>
        </div>
      )}
      <div ref={callContainerRef} className="w-full h-full" />
    </div>
  );
}
