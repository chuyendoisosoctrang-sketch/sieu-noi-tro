'use client';

import { useState } from 'react';
import { BanknotesIcon, ArrowDownTrayIcon, ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import { authFetch } from '@/lib/client-auth';
import { buildVietQrUrl, formatVnd } from '@/lib/domain';

interface WalletSummary {
  balance?: number;
  today_earnings?: number;
  total_earnings?: number;
  min_required_balance?: number;
}

interface BankInfoSummary {
  bank_name?: string;
  bank_account_number?: string;
  bank_account_name?: string;
}

interface WalletTxItem {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  status: string;
  reference_code?: string | null;
  note?: string | null;
  created_at: string;
}

interface Props {
  wallet: WalletSummary | null | undefined;
  bankInfo: BankInfoSummary | null | undefined;
  transactions: WalletTxItem[];
  topupCode: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export default function HelperWalletTab({
  wallet,
  bankInfo,
  transactions,
  topupCode,
  onRefresh,
  onToast,
}: Props) {
  const [showTopup, setShowTopup] = useState(false);
  const [topupAmount, setTopupAmount] = useState(200000);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('100000');
  const [submitting, setSubmitting] = useState(false);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(withdrawAmount || '0', 10);
    if (!amount || amount < 50000) {
      onToast('Số tiền rút tối thiểu là 50.000đ');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch('/api/wallet', {
        method: 'POST',
        body: JSON.stringify({ action: 'WITHDRAW', amount }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Không thể tạo lệnh rút tiền');
        return;
      }
      onToast('Đã gửi lệnh rút tiền! Admin sẽ duyệt chi về ngân hàng của bạn.');
      setShowWithdraw(false);
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const txLabel: Record<string, { label: string; color: string }> = {
    TOPUP: { label: 'Nạp tiền VietQR', color: 'text-emerald-600' },
    BOOKING_PAYOUT: { label: 'Thu nhập ca làm', color: 'text-emerald-600' },
    COMMISSION_FEE: { label: 'Phí nền tảng (Ca tiền mặt)', color: 'text-red-600' },
    WITHDRAWAL: { label: 'Rút về ngân hàng', color: 'text-orange-600' },
    BONUS: { label: 'Thưởng / Hoàn tiền', color: 'text-blue-600' },
    PENALTY: { label: 'Phạt vi phạm', color: 'text-red-600' },
    INSURANCE_FEE: { label: 'Phí bảo hiểm', color: 'text-gray-600' },
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-green-700 to-emerald-900 rounded-3xl p-5 text-white shadow-xl space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs text-green-200 font-semibold uppercase">Số dư Ví Đối tác</p>
            <p className="text-3xl font-black mt-1">{formatVnd(wallet?.balance || 0)}</p>
          </div>
          <BanknotesIcon className="w-8 h-8 text-green-200" />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-white/15">
          <div>
            <p className="text-green-200 text-[10px]">Thu nhập hôm nay</p>
            <p className="font-bold text-sm">{formatVnd(wallet?.today_earnings || 0)}</p>
          </div>
          <div>
            <p className="text-green-200 text-[10px]">Tổng thu nhập</p>
            <p className="font-bold text-sm">{formatVnd(wallet?.total_earnings || 0)}</p>
          </div>
        </div>

        <p className="text-[11px] bg-white/10 rounded-xl px-3 py-2 text-green-100">
          Hạn mức tối thiểu để nhận đơn thu tiền mặt: <b>{formatVnd(wallet?.min_required_balance || 100000)}</b>
        </p>

        <div className="flex gap-2.5">
          <button
            onClick={() => {
              setShowTopup(!showTopup);
              setShowWithdraw(false);
            }}
            className="flex-1 py-2.5 bg-white text-green-800 rounded-xl font-bold text-xs flex items-center justify-center gap-1 shadow"
          >
            <ArrowDownTrayIcon className="w-4 h-4" /> Nạp tiền
          </button>
          <button
            onClick={() => {
              setShowWithdraw(!showWithdraw);
              setShowTopup(false);
            }}
            className="flex-1 py-2.5 bg-green-500/30 border border-white/30 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1"
          >
            <ArrowUpTrayIcon className="w-4 h-4" /> Rút tiền
          </button>
        </div>
      </div>

      {showTopup && (
        <div className="bg-white rounded-3xl p-5 border border-green-200 shadow-sm text-center space-y-3">
          <h4 className="font-bold text-sm text-gray-800">Nạp tiền vào Ví qua VietQR (Tự động 24/7)</h4>
          <div className="flex gap-2 justify-center">
            {[100000, 200000, 500000].map((amt) => (
              <button
                key={amt}
                onClick={() => setTopupAmount(amt)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  topupAmount === amt ? 'bg-green-600 text-white border-green-600' : 'bg-gray-50 text-gray-700'
                }`}
              >
                {amt / 1000}K
              </button>
            ))}
          </div>
          <img
            src={buildVietQrUrl(topupAmount, topupCode)}
            alt="VietQR Topup"
            className="w-48 h-48 mx-auto object-contain rounded-xl border"
          />
          <p className="text-xs text-gray-600">
            Nội dung chuyển khoản bắt buộc: <b className="text-green-700 font-mono">{topupCode}</b>
          </p>
        </div>
      )}

      {showWithdraw && (
        <form onSubmit={handleWithdraw} className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm space-y-3">
          <h4 className="font-bold text-sm text-gray-800">Rút tiền về tài khoản Ngân hàng</h4>
          <div className="bg-gray-50 p-3 rounded-xl text-xs text-gray-600">
            {bankInfo?.bank_account_number ? (
              <>
                <p>Ngân hàng: <b>{bankInfo.bank_name}</b></p>
                <p>STK: <b>{bankInfo.bank_account_number}</b> ({bankInfo.bank_account_name})</p>
              </>
            ) : (
              <p className="text-red-600 font-semibold">Bạn chưa cập nhật STK ngân hàng ở tab Cá nhân.</p>
            )}
          </div>
          <input
            type="number"
            min={50000}
            step={10000}
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            placeholder="Nhập số tiền muốn rút (tối thiểu 50.000đ)"
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-bold"
          />
          <button
            type="submit"
            disabled={submitting || !bankInfo?.bank_account_number}
            className="w-full py-3 bg-green-600 text-white rounded-xl font-bold text-xs disabled:opacity-50"
          >
            {submitting ? 'Đang gửi lệnh...' : 'Xác nhận Rút tiền'}
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        <h3 className="font-bold text-sm text-gray-800">Lịch sử giao dịch ví</h3>
        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-xs text-gray-400 border border-gray-100">
            Chưa có giao dịch tài chính nào.
          </div>
        ) : (
          transactions.map((tx) => {
            const info = txLabel[tx.type] || { label: tx.type, color: 'text-gray-700' };
            return (
              <div key={tx.id} className="bg-white rounded-2xl p-3.5 border border-gray-100 flex justify-between items-center gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-xs text-gray-800">{info.label}</p>
                  <p className="text-[11px] text-gray-500 truncate">{tx.note || tx.reference_code || ''}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {new Date(tx.created_at).toLocaleString('vi-VN')} • {tx.status}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`font-black text-sm ${info.color}`}>
                    {tx.amount >= 0 ? '+' : ''}
                    {formatVnd(tx.amount)}
                  </p>
                  <p className="text-[10px] text-gray-400">Sau GD: {formatVnd(tx.balance_after)}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
