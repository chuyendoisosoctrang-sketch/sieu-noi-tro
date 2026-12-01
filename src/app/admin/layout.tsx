'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  HomeIcon,
  UsersIcon,
  IdentificationIcon,
  CurrencyDollarIcon,
  VideoCameraIcon,
  ArrowLeftOnRectangleIcon,
  ChatBubbleLeftRightIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [newNotification, setNewNotification] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token && !pathname.includes('/admin/login')) {
      router.push('/admin/login');
      return;
    }
    const timer = setTimeout(() => setIsAuthenticated(true), 0);
    return () => clearTimeout(timer);
  }, [pathname, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const channel = supabase
      .channel('admin_notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'target_role=eq.ADMIN' },
        (payload) => {
          if (payload.new?.message) {
            setNewNotification(payload.new.message);
            setTimeout(() => setNewNotification(null), 8000);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated]);

  if (pathname.includes('/admin/login')) {
    return <>{children}</>;
  }

  if (!isAuthenticated) return null;

  const navigation = [
    { name: 'Tổng quan', href: '/admin', icon: HomeIcon },
    { name: 'Duyệt Hồ Sơ', href: '/admin/verifications', icon: IdentificationIcon },
    { name: 'Đối Tác', href: '/admin/helpers', icon: UsersIcon },
    { name: 'Khách Hàng', href: '/admin/users', icon: UsersIcon },
    { name: 'Tài Chính & Rút tiền', href: '/admin/finance', icon: CurrencyDollarIcon },
    { name: 'Bảng giá, Đào tạo & BH', href: '/admin/operations', icon: ShieldCheckIcon },
    { name: 'Giám sát Chat', href: '/admin/chat', icon: ChatBubbleLeftRightIcon },
    { name: 'Marketing & KM', href: '/admin/marketing', icon: VideoCameraIcon },
  ];

  const handleLogout = async () => {
    localStorage.removeItem('admin_token');
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
    router.push('/admin/login');
  };

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <div className="w-64 bg-green-800 text-white flex flex-col shadow-2xl z-10 shrink-0">
        <div className="p-6 flex items-center gap-3 border-b border-green-700">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-1">
            <img src="/snt-logo.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white block">Admin SNT</span>
            <span className="text-[10px] text-green-200 uppercase">Operations Center</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-green-800 font-bold shadow-md'
                    : 'text-green-100 hover:bg-green-700 hover:text-white font-medium'
                }`}
              >
                <item.icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-green-800' : 'text-green-200'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-green-700">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 text-red-200 hover:bg-red-500 hover:text-white rounded-xl transition-colors font-medium text-sm"
          >
            <ArrowLeftOnRectangleIcon className="w-5 h-5" />
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white shadow-sm flex items-center px-8 shrink-0 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            {navigation.find((n) => n.href === pathname)?.name || 'Quản trị viên'}
          </h2>
        </header>
        <main className="flex-1 overflow-y-auto p-8 bg-gray-50/50 relative">
          {newNotification && (
            <div className="fixed top-5 right-5 bg-green-700 text-white p-4 rounded-xl shadow-xl flex items-start gap-3 z-50 max-w-sm">
              <CurrencyDollarIcon className="w-6 h-6 shrink-0" />
              <div className="text-sm">
                <h4 className="font-bold">Cảnh báo hệ thống</h4>
                <p className="mt-0.5 text-green-50">{newNotification}</p>
              </div>
              <button onClick={() => setNewNotification(null)} className="ml-2 text-lg leading-none">
                &times;
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
