'use client';

import { useEffect, useState, useCallback } from 'react';
import { XCircleIcon, EyeIcon } from '@heroicons/react/24/outline';

interface Verification {
  id: string;
  name: string;
  phone: string;
  id_number: string;
  skills?: string[];
  status: string;
  id_front_url: string;
  id_back_url: string;
  front_signed_url?: string;
  back_signed_url?: string;
  reject_reason?: string;
  created_at: string;
}

export default function VerificationsPage() {
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedV, setSelectedV] = useState<Verification | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchVerifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/verifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        localStorage.removeItem('admin_token');
        window.location.href = '/admin/login';
        return;
      }
      if (!res.ok) throw new Error('Không thể tải dữ liệu');
      const data = await res.json();
      setVerifications(data.verifications || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchVerifications();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchVerifications]);

  const handleApprove = async () => {
    if (!selectedV) return;
    if (passwordInput.length < 6) {
      alert('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`/api/admin/verifications/${selectedV.id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: passwordInput }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      alert(`Đã duyệt thành công! Đã tạo Ví Đối tác & Bảo hiểm SNT Care.\nMật khẩu cấp phát: ${data.password}`);
      setSelectedV(null);
      fetchVerifications();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Lỗi phê duyệt');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedV) return;
    setActionLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`/api/admin/verifications/${selectedV.id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: rejectReason }),
      });
      if (!res.ok) throw new Error('Không thể từ chối hồ sơ');
      alert('Đã từ chối hồ sơ.');
      setSelectedV(null);
      fetchVerifications();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Lỗi từ chối');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div>Đang tải...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Duyệt Hồ Sơ Đối Tác (eKYC)</h2>

      <div className="bg-white shadow-sm border border-gray-200 rounded-2xl overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Ngày nộp</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Đối tác</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">CCCD</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Trạng thái</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase">Hành động</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {verifications.map((v) => (
              <tr key={v.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(v.created_at).toLocaleDateString('vi-VN')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-semibold text-gray-900">{v.name}</div>
                  <div className="text-sm text-gray-500">{v.phone}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">{v.id_number}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      v.status === 'APPROVED'
                        ? 'bg-green-100 text-green-800'
                        : v.status === 'REJECTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-orange-100 text-orange-800'
                    }`}
                  >
                    {v.status === 'APPROVED' ? 'Đã duyệt' : v.status === 'REJECTED' ? 'Từ chối' : 'Chờ duyệt'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <button
                    onClick={() => {
                      setSelectedV(v);
                      setPasswordInput(Math.random().toString(36).slice(-8));
                      setRejectReason('');
                    }}
                    className="text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                  >
                    <EyeIcon className="w-4 h-4" /> Xem
                  </button>
                </td>
              </tr>
            ))}
            {verifications.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                  Không có hồ sơ nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedV && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-bold text-gray-900">Chi tiết Hồ sơ eKYC</h3>
              <button onClick={() => setSelectedV(null)} className="text-gray-400 hover:text-gray-700">
                <XCircleIcon className="w-8 h-8" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500">Họ tên</p>
                <p className="font-bold text-base">{selectedV.name}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Số điện thoại</p>
                <p className="font-bold text-base">{selectedV.phone}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Số CCCD</p>
                <p className="font-mono font-bold text-base">{selectedV.id_number}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Chuyên môn</p>
                <p className="text-sm font-medium">{(selectedV.skills || []).join(', ') || 'Chưa chọn'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="border border-gray-200 rounded-xl p-2 bg-gray-50">
                <p className="text-xs text-center font-semibold mb-2">Mặt trước CCCD (Signed URL)</p>
                <img
                  src={selectedV.front_signed_url || ''}
                  alt="Mặt trước"
                  className="w-full h-48 object-contain rounded-lg bg-white"
                />
              </div>
              <div className="border border-gray-200 rounded-xl p-2 bg-gray-50">
                <p className="text-xs text-center font-semibold mb-2">Mặt sau CCCD (Signed URL)</p>
                <img
                  src={selectedV.back_signed_url || ''}
                  alt="Mặt sau"
                  className="w-full h-48 object-contain rounded-lg bg-white"
                />
              </div>
            </div>

            {selectedV.status === 'PENDING' && (
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200 space-y-4">
                <h4 className="font-bold text-gray-800">Phê duyệt & Kích hoạt Ví + Bảo hiểm</h4>
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Mật khẩu cấp phát</label>
                    <input
                      type="text"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 outline-none"
                    />
                  </div>
                  <button
                    onClick={handleApprove}
                    disabled={actionLoading}
                    className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 disabled:opacity-50"
                  >
                    {actionLoading ? 'Đang xử lý...' : 'Phê Duyệt'}
                  </button>
                </div>

                <div className="flex gap-3 items-end pt-3 border-t border-gray-200">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Lý do từ chối (nếu ảnh mờ / sai CCCD)..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 text-sm outline-none"
                  />
                  <button
                    onClick={handleReject}
                    disabled={actionLoading}
                    className="bg-red-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-red-600 disabled:opacity-50"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
