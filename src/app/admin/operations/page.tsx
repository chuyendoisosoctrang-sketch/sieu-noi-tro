'use client';

import { useEffect, useState, useCallback } from 'react';
import { formatVnd } from '@/lib/domain';

interface ClaimRow {
  id: string;
  claim_code: string;
  incident_type: string;
  status: string;
  description: string;
  reporter_role: string;
  claim_amount: number;
  approved_amount: number;
}

interface PolicyRow {
  id: string;
  policy_number: string;
  status: string;
  helpers?: { name?: string } | null;
}

interface PricingRow {
  id: string;
  category_name: string;
  package_name: string;
  base_price: number;
  commission_rate: number;
}

interface ModuleRow {
  id: string;
  title: string;
  category_name: string;
  description?: string;
  passing_score: number;
  reward_points: number;
}

export default function AdminOperationsPage() {
  const [tab, setTab] = useState<'INSURANCE' | 'PRICING' | 'TRAINING'>('INSURANCE');
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [pricing, setPricing] = useState<PricingRow[]>([]);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    const token = localStorage.getItem('admin_token');
    const headers = { Authorization: `Bearer ${token}` };

    const [insRes, priceRes, trainRes] = await Promise.all([
      fetch('/api/admin/insurance', { headers }),
      fetch('/api/pricing'),
      fetch('/api/training', { headers }),
    ]);

    if (insRes.ok) {
      const d = await insRes.json();
      setClaims(d.claims || []);
      setPolicies(d.policies || []);
    }
    if (priceRes.ok) {
      const p = await priceRes.json();
      setPricing(p.pricing || []);
    }
    if (trainRes.ok) {
      const t = await trainRes.json();
      setModules(t.modules || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  const handleUpdateClaim = async (claimId: string, status: 'APPROVED' | 'PAID' | 'REJECTED') => {
    const amtInput =
      status !== 'REJECTED' ? prompt('Nhập số tiền bồi thường (VNĐ):', '500000') : '0';
    const note = prompt('Ghi chú xử lý của Admin:', '') || '';
    const token = localStorage.getItem('admin_token');

    const res = await fetch('/api/admin/insurance', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        claimId,
        status,
        approvedAmount: parseInt(amtInput || '0', 10) || 0,
        adminNote: note,
      }),
    });
    if (res.ok) {
      alert('Đã cập nhật hồ sơ bảo hiểm!');
      loadAll();
    }
  };

  const handleUpdatePricing = async (item: PricingRow) => {
    const newPriceStr = prompt(`Cập nhật giá cho ${item.category_name} (${item.package_name}):`, String(item.base_price));
    if (!newPriceStr) return;
    const newCommStr = prompt('Tỷ lệ chiết khấu (VD: 0.20 = 20%):', String(item.commission_rate));
    const token = localStorage.getItem('admin_token');

    const res = await fetch('/api/pricing', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        id: item.id,
        base_price: parseInt(newPriceStr, 10),
        commission_rate: newCommStr ? parseFloat(newCommStr) : item.commission_rate,
        reason: 'Điều chỉnh từ Admin Operations',
      }),
    });

    if (res.ok) {
      alert('Đã cập nhật bảng giá trực tiếp!');
      loadAll();
    }
  };

  if (loading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b border-gray-200 pb-3">
        {(
          [
            { id: 'INSURANCE', label: `Bảo hiểm SNT Care (${claims.length} hồ sơ)` },
            { id: 'PRICING', label: `Bảng giá & Hoa hồng (${pricing.length} gói)` },
            { id: 'TRAINING', label: `Học viện Đào tạo (${modules.length} bài)` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${
              tab === t.id ? 'bg-green-700 text-white' : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'INSURANCE' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">Danh sách Yêu cầu Bồi thường Bảo hiểm</h3>
            </div>
            <div className="divide-y divide-gray-100">
              {claims.length === 0 ? (
                <p className="p-6 text-center text-gray-400 text-sm">Chưa có yêu cầu bảo hiểm nào.</p>
              ) : (
                claims.map((c) => (
                  <div key={c.id} className="p-5 flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-gray-900">{c.claim_code}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-gray-100 font-semibold">{c.incident_type}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">{c.status}</span>
                      </div>
                      <p className="text-sm text-gray-700">{c.description}</p>
                      <p className="text-xs text-gray-500">
                        Người báo: {c.reporter_role} • Đề xuất: <b>{formatVnd(c.claim_amount)}</b>
                        {c.approved_amount > 0 && ` • Đã duyệt: ${formatVnd(c.approved_amount)}`}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {c.status !== 'PAID' && c.status !== 'REJECTED' && (
                        <>
                          <button
                            onClick={() => handleUpdateClaim(c.id, 'PAID')}
                            className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold"
                          >
                            Duyệt & Chi trả
                          </button>
                          <button
                            onClick={() => handleUpdateClaim(c.id, 'REJECTED')}
                            className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-bold"
                          >
                            Từ chối
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 mb-3">Hợp đồng Bảo hiểm Đối tác đang hiệu lực ({policies.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {policies.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-green-50 border border-green-100 text-xs flex justify-between">
                  <div>
                    <p className="font-bold text-green-900">{p.helpers?.name || 'Đối tác'}</p>
                    <p className="font-mono text-green-700">{p.policy_number}</p>
                  </div>
                  <span className="font-bold text-green-700">{p.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'PRICING' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Dịch vụ</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Gói</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Giá niêm yết</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Chiết khấu</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Sửa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pricing.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 font-semibold">{p.category_name}</td>
                  <td className="px-5 py-3">{p.package_name}</td>
                  <td className="px-5 py-3 text-right font-bold text-green-700">{formatVnd(p.base_price)}</td>
                  <td className="px-5 py-3 text-center">{Math.round((p.commission_rate || 0.2) * 100)}%</td>
                  <td className="px-5 py-3 text-center">
                    <button
                      onClick={() => handleUpdatePricing(p)}
                      className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold"
                    >
                      Chỉnh sửa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'TRAINING' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modules.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-2">
              <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full">
                {m.category_name}
              </span>
              <h4 className="font-bold text-gray-900">{m.title}</h4>
              <p className="text-xs text-gray-500">{m.description}</p>
              <p className="text-xs font-semibold text-green-700">
                Điểm đạt: {m.passing_score}% • Thưởng: +{m.reward_points} bReward
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
