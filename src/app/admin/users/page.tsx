'use client';

import { useEffect, useState } from 'react';
import { 
  NoSymbolIcon, 
  CheckCircleIcon,
  PhoneIcon,
  ClockIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

interface User {
  id: string;
  name: string;
  phone: string;
  points: number;
  jobs_created: number;
  referrals_count: number;
  vouchers_used: number;
  total_spent: number;
  created_at: string;
  is_banned: boolean;
}

export default function UsersAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'history'>('info');
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/users', {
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
      setUsers(data.users || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleBanStatus = async (id: string, currentValue: boolean) => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_banned: !currentValue })
      });
      if (!res.ok) throw new Error('Lỗi cập nhật');
      
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_banned: !currentValue } : u));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const fetchHistory = async (user: User) => {
    setSelectedUser(user);
    setActiveTab('history');
    setLoadingHistory(true);
    setHistory([]);
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`/api/admin/users/${user.id}/history`, {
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

  if (loading) return <div>Đang tải...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Quản Lý Khách Hàng</h2>
      
      <div className="bg-white shadow-sm border border-gray-200 rounded-2xl overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-blue-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-blue-800 uppercase">Khách hàng</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-blue-800 uppercase">Liên hệ</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-blue-800 uppercase">Điểm thưởng</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-blue-800 uppercase">Số lần đặt</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-blue-800 uppercase">Giới thiệu</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-blue-800 uppercase">Tổng chi</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-blue-800 uppercase">Trạng thái</th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-blue-800 uppercase">Hành động</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((u) => (
              <tr key={u.id} className={`transition-colors ${u.is_banned ? 'bg-red-50/50' : 'hover:bg-gray-50'}`}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button 
                    onClick={() => { setSelectedUser(u); setActiveTab('info'); }} 
                    className="font-bold text-blue-600 hover:text-blue-800 text-left transition"
                  >
                    {u.name}
                  </button>
                  <div className="text-xs text-gray-500 mt-1">Tham gia: {new Date(u.created_at).toLocaleDateString('vi-VN')}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-1 text-sm font-medium text-gray-700">
                    <PhoneIcon className="w-4 h-4 text-gray-400" />
                    {u.phone}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-yellow-600 font-bold">
                  {u.points}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-gray-700 font-semibold">
                  {u.jobs_created}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="text-sm font-bold text-blue-600">{u.referrals_count || 0} lượt</div>
                  <div className="text-xs text-gray-500">{u.vouchers_used || 0} voucher đã dùng</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center text-green-700 font-bold">
                  {(u.total_spent || 0).toLocaleString('vi-VN')}đ
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  {u.is_banned ? (
                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      Bị cấm
                    </span>
                  ) : (
                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      Bình thường
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="flex justify-center items-center gap-2">
                    <button
                      onClick={() => fetchHistory(u)}
                      className="p-2 rounded-lg transition-colors bg-blue-100 text-blue-700 hover:bg-blue-200"
                      title="Lịch sử hoạt động"
                    >
                      <ClockIcon className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => toggleBanStatus(u.id, u.is_banned)}
                    className={`p-2 rounded-lg transition-colors ${u.is_banned ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                    title={u.is_banned ? "Mở Khóa" : "Khóa Tài Khoản"}
                  >
                    {u.is_banned ? <CheckCircleIcon className="w-5 h-5" /> : <NoSymbolIcon className="w-5 h-5" />}
                  </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-gray-500">
                  Không có khách hàng nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thông tin & Lịch sử Khách hàng */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h3 className="text-xl font-bold text-gray-800">
                {selectedUser.name}
              </h3>
              <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-gray-200 rounded-full transition">
                <XMarkIcon className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="flex border-b border-gray-200 bg-gray-50 px-6">
              <button 
                onClick={() => setActiveTab('info')} 
                className={`py-3 px-4 font-bold text-sm border-b-2 transition ${activeTab === 'info' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500'}`}
              >
                Thông tin chung
              </button>
              <button 
                onClick={() => setActiveTab('history')} 
                className={`py-3 px-4 font-bold text-sm border-b-2 transition ${activeTab === 'history' ? 'border-orange-600 text-orange-700' : 'border-transparent text-gray-500'}`}
              >
                Lịch sử đặt dịch vụ
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {activeTab === 'info' && (
                <div className="space-y-6">
                  <h4 className="font-bold text-lg text-gray-800 border-b pb-2">Hồ sơ khách hàng</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 p-4 rounded-xl">
                      <p className="text-xs text-blue-800/70 font-semibold uppercase mb-1">Điện thoại</p>
                      <p className="font-bold text-blue-900 text-lg">{selectedUser.phone}</p>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-xl">
                      <p className="text-xs text-yellow-800/70 font-semibold uppercase mb-1">Điểm thưởng</p>
                      <p className="font-bold text-yellow-900 text-lg">{selectedUser.points} điểm</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-xl">
                      <p className="text-xs text-green-800/70 font-semibold uppercase mb-1">Lượt giới thiệu (Mời bạn)</p>
                      <p className="font-bold text-green-900 text-lg">{selectedUser.referrals_count || 0} lượt</p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-xl">
                      <p className="text-xs text-purple-800/70 font-semibold uppercase mb-1">Voucher đã dùng</p>
                      <p className="font-bold text-purple-900 text-lg">{selectedUser.vouchers_used || 0} voucher</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 flex justify-between items-center mt-4">
                    <div>
                      <p className="text-sm font-semibold text-gray-500 mb-1">Tổng chi tiêu cho dịch vụ</p>
                      <p className="text-3xl font-black text-gray-800">{(selectedUser.total_spent || 0).toLocaleString('vi-VN')} đ</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-500 mb-1">Số lần đặt</p>
                      <p className="text-2xl font-bold text-gray-800">{selectedUser.jobs_created} lần</p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'history' && (
                <>
                  {loadingHistory ? (
                    <div className="text-center py-10 text-gray-500">Đang tải lịch sử...</div>
                  ) : (
                    <div className="space-y-4">
                  {history.map((h, i) => (
                    <div key={i} className="border border-gray-100 rounded-xl p-4 flex justify-between items-center bg-white shadow-sm hover:border-blue-200 transition">
                      <div>
                        <h4 className="font-bold text-gray-800">{h.category_name} - {h.package_name}</h4>
                        <div className="text-sm text-gray-500 mt-1 flex gap-3">
                          <span>📅 {new Date(h.created_at).toLocaleDateString('vi-VN')}</span>
                          <span>👷 Đối tác: {h.helpers?.name || 'Chưa nhận'}</span>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                            h.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                            h.status === 'CANCELED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {h.status}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-700 text-lg">
                          {(h.final_price || 0).toLocaleString('vi-VN')}đ
                        </div>
                        <div className="text-xs text-gray-500">Đã chi</div>
                      </div>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-xl">
                      Khách hàng này chưa đặt dịch vụ nào.
                    </div>
                  )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
