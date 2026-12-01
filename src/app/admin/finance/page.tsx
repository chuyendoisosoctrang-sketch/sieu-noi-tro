'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  BanknotesIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { formatVietnameseDateTime, formatVnd } from '@/lib/domain';

interface WithdrawalTx {
  id: string;
  reference_code: string;
  amount: number;
  status: string;
  helpers?: { name?: string; phone?: string } | null;
  bank_info?: {
    bank_name?: string;
    bank_account_number?: string;
    bank_account_name?: string;
  } | null;
}

interface SepayAlert {
  id: string;
  created_at: string;
  message: string;
}

interface FinanceSummary {
  totalRevenue: number;
  todayRevenue: number;
  helperEarnings: number;
  platformProfit: number;
  pendingReconciliation: number;
  totalCompletedBookings: number;
  withdrawals: WithdrawalTx[];
  sepayAlerts: SepayAlert[];
}

export default function FinanceAdminPage() {
  const [finance, setFinance] = useState<FinanceSummary>({
    totalRevenue: 0,
    todayRevenue: 0,
    helperEarnings: 0,
    platformProfit: 0,
    pendingReconciliation: 0,
    totalCompletedBookings: 0,
    withdrawals: [],
    sepayAlerts: [],
  });
  const [loading, setLoading] = useState(true);

  const fetchFinance = useCallback(async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/finance', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        window.location.href = '/admin/login';
        return;
      }
      if (res.ok) {
        setFinance(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFinance();
  }, [fetchFinance]);

  const handleWithdrawal = async (transactionId: string, decision: 'APPROVE' | 'REJECT') => {
    const note =
      decision === 'REJECT' ? prompt('Nhập lý do từ chối lệnh rút:') || 'Thông tin ngân hàng chưa khớp' : 'Đã chuyển khoản';
    const token = localStorage.getItem('admin_token');
    const res = await fetch('/api/admin/finance', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ transactionId, decision, note }),
    });
    if (res.ok) {
      alert(decision === 'APPROVE' ? 'Đã duyệt giải ngân!' : 'Đã từ chối và hoàn tiền vào ví đối tác!');
      fetchFinance();
    } else {
      const d = await res.json();
      alert(d.error || 'Lỗi xử lý');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Quản Lý Tài Chính & Đối Soát</h2>
        <button
          onClick={fetchFinance}
          className="bg-white border border-gray-200 px-4 py-2 rounded-xl text-sm font-medium hover:bg-gray-50 flex items-center gap-2"
        >
          <ClockIcon className="w-4 h-4" />
          Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-gray-500 uppercase">Doanh thu hôm nay</h3>
            <ArrowTrendingUpIcon className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-3">
            {loading ? '...' : formatVnd(finance.todayRevenue)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-gray-500 uppercase">Tổng GMV ({finance.totalCompletedBookings} đơn)</h3>
            <CurrencyDollarIcon className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-3">
            {loading ? '...' : formatVnd(finance.totalRevenue)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-gray-500 uppercase">Lợi nhuận nền tảng</h3>
            <BanknotesIcon className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-3">
            {loading ? '...' : formatVnd(finance.platformProfit)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-gray-500 uppercase">Chờ đối soát</h3>
            <ClockIcon className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-2xl font-black text-orange-600 mt-3">
            {loading ? '...' : formatVnd(finance.pendingReconciliation)}
          </p>
        </div>
      </div>

      {/* Withdrawal queue */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800">Lệnh Rút Tiền Đối Tác</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Mã GD</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Đối tác</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Ngân hàng</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Số tiền</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Trạng thái / Duyệt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {(finance.withdrawals || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-gray-400">
                    Chưa có lệnh rút tiền nào.
                  </td>
                </tr>
              ) : (
                finance.withdrawals.map((w) => (
                  <tr key={w.id}>
                    <td className="px-5 py-3 font-mono text-xs">{w.reference_code}</td>
                    <td className="px-5 py-3 font-semibold">{w.helpers?.name || 'Đối tác'}</td>
                    <td className="px-5 py-3 text-xs text-gray-600">
                      {w.bank_info?.bank_name} • {w.bank_info?.bank_account_number} ({w.bank_info?.bank_account_name})
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-orange-600">
                      {formatVnd(Math.abs(w.amount))}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {w.status === 'PENDING' ? (
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => handleWithdrawal(w.id, 'APPROVE')}
                            className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-bold"
                          >
                            Duyệt chi
                          </button>
                          <button
                            onClick={() => handleWithdrawal(w.id, 'REJECT')}
                            className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-bold"
                          >
                            Từ chối
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-700">
                          {w.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SePay Logs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800">Lịch sử Chuyển khoản tự động (SePay)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thời gian</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nội dung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {(finance.sepayAlerts || []).length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-6 text-center text-gray-400">
                    Chưa có giao dịch SePay nào.
                  </td>
                </tr>
              ) : (
                finance.sepayAlerts.map((n) => (
                  <tr key={n.id}>
                    <td className="px-5 py-3 whitespace-nowrap text-gray-500">
                      {formatVietnameseDateTime(n.created_at)}
                    </td>
                    <td className="px-5 py-3 text-gray-800">{n.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
