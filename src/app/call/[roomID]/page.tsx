'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';

export default function CallPage() {
  const router = useRouter();
  const params = useParams();
  const roomID = typeof params?.roomID === 'string' ? params.roomID : '';
  const callContainerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const initCall = async () => {
      try {
        if (!roomID) throw new Error('Invalid Room ID');
        if (!callContainerRef.current) return;

        const appID = parseInt(process.env.NEXT_PUBLIC_ZEGO_APP_ID || '0');
        const serverSecret = process.env.NEXT_PUBLIC_ZEGO_SERVER_SECRET || '';
        
        if (!appID || !serverSecret) {
          throw new Error('ZegoCloud AppID or ServerSecret is missing in .env.local');
        }

        const token = localStorage.getItem('supabase_custom_token');
        if (!token) {
          router.push('/login');
          return;
        }

        // We can decode JWT to get user info, but let's just generate a random ID for the call if not available
        // Or fetch from our DB. Let's just create a dynamic ID for the call session.
        const userID = Math.floor(Math.random() * 10000).toString();
        const userName = 'User_' + userID; // Ideally, parse from token payload.

        // Generate Kit Token
        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
          appID,
          serverSecret,
          roomID,
          userID,
          userName
        );

        // Create instance
        const zp = ZegoUIKitPrebuilt.create(kitToken);
        
        // Start Call
        zp.joinRoom({
          container: callContainerRef.current,
          sharedLinks: [
            {
              name: 'Copy link',
              url: window.location.origin + window.location.pathname + '?roomID=' + roomID,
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
             // Go back when call ends
             router.back();
          }
        });
      } catch (err: any) {
        setError(err.message);
      }
    };
    
    initCall();
    
    // Cleanup is handled by Zego UI Kit when leaving the room.
  }, [roomID, router]);

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 text-white p-4 text-center">
        <div>
          <h2 className="text-xl font-bold text-red-500 mb-2">Call Error</h2>
          <p>{error}</p>
          <button 
            onClick={() => router.back()} 
            className="mt-4 px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-gray-900">
      <div ref={callContainerRef} className="w-full h-full" />
    </div>
  );
}
