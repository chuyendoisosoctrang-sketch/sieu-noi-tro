'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  UsersIcon,
  IdentificationIcon,
  ClipboardDocumentListIcon,
  CurrencyDollarIcon,
  ShieldExclamationIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline';
import { formatVnd } from '@/lib/domain';

interface RecentBookingSummary {
  id: string;
  booking_code?: string;
  category_name: string;
  status: string;
  final_price?: number;
  package_price?: number;
  created_at: string;
}

interface DailyRevenuePoint {
  date: string;
  revenue: number;
  orders: number;
}

interface AdminStatsState {
  pendingVerifications: number;
  activeHelpers: number;
  totalUsers: number;
  totalBookings: number;
  pendingWithdrawals: number;
  openClaims: number;
  totalGmv: number;
  totalPlatformProfit: number;
  recentBookings: RecentBookingSummary[];
  dailyRevenue: DailyRevenuePoint[];
  loading: boolean;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStatsState>({
    pendingVerifications: 0,
    activeHelpers: 0,
    totalUsers: 0,
    totalBookings: 0,
    pendingWithdrawals: 0,
    openClaims: 0,
    totalGmv: 0,
    totalPlatformProfit: 0,
    recentBookings: [],
    dailyRevenue: [],
    loading: true,
  });

  useEffect(() => {
    const loadStats = async () => {
      try {
        const token = localStorage.getItem('admin_token');
        const res = await fetch('/api/admin/stats', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          localStorage.removeItem('admin_token');
          window.location.href = '/admin/login';
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setStats({ ...data, loading: false });
        } else {
          setStats((prev) => ({ ...prev, loading: false }));
        }
      } catch {
        setStats((prev) => ({ ...prev, loading: false }));
      }
    };
    loadStats();
  }, []);

  const cards = [
    { name: 'Hồ sơ chờ duyệt', value: stats.pendingVerifications, href: '/admin/verifications', icon: IdentificationIcon, color: 'text-orange-600', bg: 'bg-orange-100' },
    { name: 'Đối tác hoạt động', value: stats.activeHelpers, href: '/admin/helpers', icon: UsersIcon, color: 'text-green-600', bg: 'bg-green-100' },
    { name: 'Khách hàng', value: stats.totalUsers, href: '/admin/users', icon: UsersIcon, color: 'text-blue-600', bg: 'bg-blue-100' },
    { name: 'Tổng đơn hàng', value: stats.totalBookings, href: '/admin/finance', icon: ClipboardDocumentListIcon, color: 'text-purple-600', bg: 'bg-purple-100' },
    { name: 'Lệnh rút tiền chờ duyệt', value: stats.pendingWithdrawals, href: '/admin/finance', icon: BanknotesIcon, color: 'text-amber-700', bg: 'bg-amber-100' },
    { name: 'Hồ sơ Bảo hiểm mở', value: stats.openClaims, href: '/admin/operations', icon: ShieldExclamationIcon, color: 'text-red-600', bg: 'bg-red-100' },
    { name: 'Tổng GMV hoàn thành', value: formatVnd(stats.totalGmv), href: '/admin/finance', icon: CurrencyDollarIcon, color: 'text-emerald-700', bg: 'bg-emerald-100' },
    { name: 'Doanh thu hoa hồng', value: formatVnd(stats.totalPlatformProfit), href: '/admin/finance', icon: CurrencyDollarIcon, color: 'text-teal-700', bg: 'bg-teal-100' },
  ];

  const maxDaily = Math.max(1, ...(stats.dailyRevenue || []).map((d) => d.revenue || 0));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => (
          <Link
            key={card.name}
            href={card.href}
            className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4 hover:border-green-300 transition"
          >
            <div className={`w-12 h-12 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}>
              <card.icon className={`w-6 h-6 ${card.color}`} />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">{card.name}</p>
              <h3 className="text-xl font-bold text-gray-900 mt-0.5">
                {stats.loading ? '...' : card.value}
              </h3>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Đơn hàng gần đây</h3>
          {(stats.recentBookings || []).length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-12">Chưa có đơn hàng nào.</p>
          ) : (
            <div className="space-y-3">
              {stats.recentBookings.map((b) => (
                <div key={b.id} className="flex justify-between items-center p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm">
                  <div>
                    <p className="font-bold text-gray-800">
                      {b.booking_code || b.id.slice(0, 8)} • {b.category_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(b.created_at).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-green-700 block">
                      {formatVnd(b.final_price || b.package_price)}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Doanh thu 7 ngày gần nhất</h3>
          <div className="flex items-end gap-3 h-56 pt-6">
            {(stats.dailyRevenue || []).map((d) => {
              const pct = Math.max(6, Math.round(((d.revenue || 0) / maxDaily) * 100));
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-gray-500">
                    {d.revenue > 0 ? `${Math.round(d.revenue / 1000)}k` : '0'}
                  </span>
                  <div
                    className="w-full bg-gradient-to-t from-green-600 to-emerald-400 rounded-t-lg transition-all"
                    style={{ height: `${pct}%` }}
                  />
                  <span className="text-xs font-medium text-gray-600">{d.date}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
