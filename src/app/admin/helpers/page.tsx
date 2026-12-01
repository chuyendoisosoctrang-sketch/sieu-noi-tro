'use client';

import { useEffect, useState, useCallback } from 'react';
import { 
  NoSymbolIcon, 
  CheckCircleIcon,
  StarIcon,
  PhoneIcon,
  DocumentTextIcon,
  XMarkIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

interface Helper {
  id: string;
  name: string;
  avatar_url: string;
  rating: number;
  jobs_completed: number;
  is_online: boolean;
  created_at: string;
  is_banned: boolean;
  is_priority: boolean;
  identity_card_front: string | null;
  identity_card_back: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  helper_credentials: { phone: string } | null;
}

interface HelperHistoryRow {
  category_name: string;
  package_name: string;
  created_at: string;
  status: string;
  final_price?: number;
  helper_income?: number;
  users?: { name?: string } | null;
}

export default function HelpersAdminPage() {
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [selectedHelper, setSelectedHelper] = useState<Helper | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'history'>('profile');
  const [history, setHistory] = useState<HelperHistoryRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  const fetchHelpers = useCallback(async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/helpers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        if (res.status === 401) {
          localStorage.removeItem('admin_token');
          window.location.href = '/admin/login';
          return;
        }
        throw new Error('Không thể tải dữ liệu');
      }
      const data = await res.json();
      setHelpers(data.helpers || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchHelpers();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchHelpers]);

  const toggleStatus = async (id: string, field: 'is_banned' | 'is_priority', currentValue: boolean) => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`/api/admin/helpers/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ [field]: !currentValue })
      });
      if (!res.ok) throw new Error('Lỗi cập nhật');
      
      setHelpers(prev => prev.map(h => h.id === id ? { ...h, [field]: !currentValue } : h));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Lỗi cập nhật');
    }
  };

  const fetchHistory = async (helper: Helper) => {
    setSelectedHelper(helper);
    setActiveTab('history');
    setLoadingHistory(true);
    setHistory([]);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`/api/admin/helpers/${helper.id}/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const openProfile = (helper: Helper) => {
    setSelectedHelper(helper);
    setActiveTab('profile');
  };

  if (loading) return <div>Đang tải...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Quản Lý Đối Tác</h2>
      
      <div className="bg-white shadow-sm border border-gray-200 rounded-2xl overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-green-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-green-800 uppercase">Đối tác</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-green-800 uppercase">Liên hệ</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-green-800 uppercase">Đánh giá</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-green-800 uppercase">Việc đã nhận</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-green-800 uppercase">Trạng thái</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-green-800 uppercase">Hành động</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {helpers.map((h) => (
              <tr key={h.id} className={`transition-colors ${h.is_banned ? 'bg-red-50/50' : 'hover:bg-gray-50'}`}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-xl shrink-0">
                      {h.avatar_url}
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 flex items-center gap-2">
                        <button 
                          onClick={() => openProfile(h)}
                          className="text-green-700 hover:text-green-900 text-left transition"
                        >
                          {h.name}
                        </button>
                        {h.is_priority && <StarIconSolid className="w-4 h-4 text-yellow-500" title="Đang được Ưu tiên" />}
                      </div>
                      <div className="text-xs text-gray-500">Tham gia: {new Date(h.created_at).toLocaleDateString('vi-VN')}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-1 text-sm font-medium text-gray-700">
                    <PhoneIcon className="w-4 h-4 text-gray-400" />
                    {h.helper_credentials?.phone || 'Chưa cập nhật'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="inline-flex items-center gap-1 bg-yellow-50 px-2 py-1 rounded-lg">
                    <span className="font-bold text-yellow-700">{h.rating}</span>
                    <StarIconSolid className="w-4 h-4 text-yellow-500" />
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-gray-700 font-semibold">
                  {h.jobs_completed}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  {h.is_banned ? (
                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      Bị cấm
                    </span>
                  ) : (
                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      Hoạt động
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="flex justify-center items-center gap-2">
                    <button
                      onClick={() => toggleStatus(h.id, 'is_priority', h.is_priority)}
                      className={`p-2 rounded-lg transition-colors ${h.is_priority ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                      title={h.is_priority ? "Tắt Ưu Tiên" : "Bật Ưu Tiên"}
                    >
                      <StarIcon className="w-5 h-5" />
                    </button>
                    
                    <button
                      onClick={() => openProfile(h)}
                      className="p-2 rounded-lg transition-colors bg-blue-100 text-blue-700 hover:bg-blue-200"
                      title="Hồ sơ & Tài chính"
                    >
                      <DocumentTextIcon className="w-5 h-5" />
                    </button>

                    <button
                      onClick={() => fetchHistory(h)}
                      className="p-2 rounded-lg transition-colors bg-orange-100 text-orange-700 hover:bg-orange-200"
                      title="Lịch sử hoạt động"
                    >
                      <StarIcon className="w-5 h-5" />
                    </button>

                    <button
                      onClick={() => toggleStatus(h.id, 'is_banned', h.is_banned)}
                      className={`p-2 rounded-lg transition-colors ${h.is_banned ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                      title={h.is_banned ? "Mở Khóa" : "Khóa Tài Khoản"}
                    >
                      {h.is_banned ? <CheckCircleIcon className="w-5 h-5" /> : <NoSymbolIcon className="w-5 h-5" />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {helpers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                  Không có đối tác nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Hồ sơ & Tài chính */}
      {selectedHelper && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h3 className="text-xl font-bold text-gray-800">
                {selectedHelper.name}
              </h3>
              <button onClick={() => setSelectedHelper(null)} className="p-2 hover:bg-gray-200 rounded-full transition">
                <XMarkIcon className="w-6 h-6 text-gray-500" />
              </button>
            </div>
            
            <div className="flex border-b border-gray-200 bg-gray-50 px-6">
              <button 
                onClick={() => setActiveTab('profile')} 
                className={`py-3 px-4 font-bold text-sm border-b-2 transition ${activeTab === 'profile' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500'}`}
              >
                Hồ sơ & Tài chính
              </button>
              <button 
                onClick={() => setActiveTab('history')} 
                className={`py-3 px-4 font-bold text-sm border-b-2 transition ${activeTab === 'history' ? 'border-orange-600 text-orange-700' : 'border-transparent text-gray-500'}`}
              >
                Lịch sử hoạt động
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-8">
              {activeTab === 'profile' && (
                <>
                  {/* Phần 1: Hồ sơ pháp lý */}
                  <div>
                    <h4 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                      <DocumentTextIcon className="w-5 h-5 text-blue-600" />
                      Hồ sơ pháp lý (CCCD)
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 flex flex-col items-center justify-center bg-gray-50 h-48">
                        {selectedHelper.identity_card_front ? (
                          <img src={selectedHelper.identity_card_front} alt="CCCD Trước" className="max-h-full max-w-full object-contain rounded" />
                        ) : (
                          <p className="text-sm text-gray-400 font-medium">Chưa có ảnh mặt trước</p>
                        )}
                      </div>
                      <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 flex flex-col items-center justify-center bg-gray-50 h-48">
                        {selectedHelper.identity_card_back ? (
                          <img src={selectedHelper.identity_card_back} alt="CCCD Sau" className="max-h-full max-w-full object-contain rounded" />
                        ) : (
                          <p className="text-sm text-gray-400 font-medium">Chưa có ảnh mặt sau</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Phần 2: Tài khoản ngân hàng */}
                  <div>
                    <h4 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-green-600">🏦</span>
                      Tài khoản nhận tiền (Đối soát duyệt chi)
                    </h4>
                    <div className="bg-green-50 border border-green-100 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-green-800/70 font-semibold uppercase tracking-wider mb-1">Ngân hàng</p>
                        <p className="font-bold text-green-900">{selectedHelper.bank_name || 'Chưa cập nhật'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-green-800/70 font-semibold uppercase tracking-wider mb-1">Số tài khoản</p>
                        <p className="font-bold text-green-900">{selectedHelper.bank_account_number || 'Chưa cập nhật'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-green-800/70 font-semibold uppercase tracking-wider mb-1">Chủ tài khoản</p>
                        <p className="font-bold text-green-900 uppercase">{selectedHelper.bank_account_name || 'Chưa cập nhật'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Phần 3: Đối soát thu nhập */}
                  <div>
                    <h4 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                      <ArrowDownTrayIcon className="w-5 h-5 text-orange-600" />
                      Đối soát thu nhập (Kỳ hạn 2 năm)
                    </h4>
                    <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-sm text-gray-600">
                        <p>Xuất báo cáo doanh thu để kiểm tra đối soát, tính thuế thu nhập cá nhân.</p>
                      </div>
                      <div className="flex gap-2">
                        {([true, false] as const).map((onlyThisMonth) => (
                          <button
                            key={String(onlyThisMonth)}
                            className={`px-4 py-2 font-bold rounded-xl text-sm flex items-center gap-2 transition ${
                              onlyThisMonth
                                ? 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                : 'bg-orange-100 hover:bg-orange-200 text-orange-700'
                            }`}
                            onClick={async () => {
                              const token = localStorage.getItem('admin_token');
                              const res = await fetch(`/api/admin/helpers/${selectedHelper.id}/history`, {
                                headers: { Authorization: `Bearer ${token}` },
                              });
                              const d = res.ok ? await res.json() : { history: [] };
                              const monthPrefix = new Date().toISOString().slice(0, 7);
                            const rows: HelperHistoryRow[] = (d.history || []).filter((x: HelperHistoryRow) =>
                              onlyThisMonth ? String(x.created_at || '').startsWith(monthPrefix) : true
                            );
                            const csv = [
                              ['Ngay', 'DichVu', 'Goi', 'TrangThai', 'GiaDon', 'ThuLaoDoiTac'].join(','),
                              ...rows.map((r: HelperHistoryRow) =>
                                  [r.created_at, `"${r.category_name}"`, `"${r.package_name}"`, r.status, r.final_price || 0, r.helper_income || 0].join(',')
                                ),
                              ].join('\n');
                              const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `doi-soat-${selectedHelper.name}-${onlyThisMonth ? monthPrefix : 'toan-bo'}.csv`;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                          >
                            {!onlyThisMonth && <ArrowDownTrayIcon className="w-4 h-4" />}
                            {onlyThisMonth ? 'Tháng này (.CSV)' : 'Xuất toàn bộ (.CSV)'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'history' && (
                <div>
                  {loadingHistory ? (
                    <div className="text-center py-10 text-gray-500">Đang tải lịch sử...</div>
                  ) : (
                    <div className="space-y-4">
                      {history.map((h, i) => (
                        <div key={i} className="border border-gray-100 rounded-xl p-4 flex justify-between items-center bg-white shadow-sm hover:border-orange-200 transition">
                          <div>
                            <h4 className="font-bold text-gray-800">{h.category_name} - {h.package_name}</h4>
                            <div className="text-sm text-gray-500 mt-1 flex gap-3">
                              <span>📅 {new Date(h.created_at).toLocaleDateString('vi-VN')}</span>
                              <span>🧑‍🦱 Khách: {h.users?.name || 'Vô danh'}</span>
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                h.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                                h.status === 'CANCELED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                              }`}>
                                {h.status}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-orange-600 text-lg">
                              + {(h.helper_income || 0).toLocaleString('vi-VN')}đ
                            </div>
                            <div className="text-xs text-gray-500">Thù lao</div>
                          </div>
                        </div>
                      ))}
                      {history.length === 0 && (
                        <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-xl">
                          Đối tác này chưa hoàn thành dịch vụ nào.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
