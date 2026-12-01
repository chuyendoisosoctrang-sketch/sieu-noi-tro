'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HelperJobFeedRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/helper');
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50 text-gray-500 text-sm">
      Đang chuyển đến Bảng việc Đối tác...
    </div>
  );
}
