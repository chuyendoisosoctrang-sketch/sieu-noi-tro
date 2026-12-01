'use client';

import { useEffect, useState } from 'react';
import { VideoCameraIcon, MegaphoneIcon, PhotoIcon, CurrencyDollarIcon, TagIcon, PlusIcon, ListBulletIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { supabase } from '@/lib/supabase';

interface Promotion {
  id: string;
  campaign_name: string;
  content: string;
  discount_code: string;
  target_audience: string;
  created_at: string;
}

interface PriceHistory {
  id: string;
  target_type: string;
  old_price: number;
  new_price: number;
  reason: string;
  changed_at: string;
}

export default function MarketingAdminPage() {
  const [settings, setSettings] = useState({
    promo_video_url: '',
    promo_banner: '',
    promo_image_url: '',
    customer_price_adjustment: 0,
    helper_rate_adjustment: 0,
    helper_promo_msg: '',
  });
  
  const [mainTab, setMainTab] = useState<'marketing' | 'promotion' | 'price_history'>('marketing');
  const [subTab, setSubTab] = useState<'customer' | 'helper'>('customer');

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([]);
  const [newPromo, setNewPromo] = useState({ campaign_name: '', content: '', discount_code: '', target_audience: '' });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Lấy Settings
      const resSettings = await fetch('/api/admin/marketing', { headers });
      if (resSettings.ok) {
        const d = await resSettings.json();
        if (d.settings) setSettings(prev => ({ ...prev, ...d.settings }));
      }

      // Lấy Promotions
      const resPromo = await fetch('/api/admin/marketing/promotions', { headers });
      if (resPromo.ok) {
        const d = await resPromo.json();
        if (d.promotions) setPromotions(d.promotions);
      }

      // Lấy Price History
      const resPrice = await fetch('/api/admin/marketing/price_history', { headers });
      if (resPrice.ok) {
        const d = await resPrice.json();
        if (d.history) setPriceHistory(d.history);
      }

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('admin_token');
      
      // Check if price changed, log it. (Trong thực tế cần so sánh với giá trị cũ, đây là logic giản lược)
      
      const res = await fetch('/api/admin/marketing', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });
      if (!res.ok) throw new Error('Lỗi cập nhật cài đặt chung');
      alert('Đã lưu cài đặt!');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddPromotion = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/marketing/promotions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newPromo)
      });
      if (!res.ok) throw new Error('Lỗi tạo chiến dịch');
      const data = await res.json();
      setPromotions([data.promotion, ...promotions]);
      setNewPromo({ campaign_name: '', content: '', discount_code: '', target_audience: '' });
      alert('Tạo chiến dịch thành công!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleLogPriceHistory = async (type: string, oldP: number, newP: number, reason: string) => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/marketing/price_history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ target_type: type, old_price: oldP, new_price: newP, reason })
      });
      if (res.ok) {
        const data = await res.json();
        setPriceHistory([data.record, ...priceHistory]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const saveCustomerPrice = () => {
    handleLogPriceHistory('CUSTOMER', 60000, 60000 + settings.customer_price_adjustment, 'Điều chỉnh giá giờ cao điểm/khuyến mãi');
    handleSaveSettings();
  };

  const saveHelperPrice = () => {
    handleLogPriceHistory('HELPER', 50000, 50000 + settings.helper_rate_adjustment, 'Thưởng thêm/Giảm thu nhập');
    handleSaveSettings();
  };

  if (loading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Quản lý Marketing & Khuyến Mãi</h2>
      
      {error && <div className="text-red-500">{error}</div>}

      {/* Main Tabs */}
      <div className="flex space-x-2 border-b border-gray-200">
        <button
          onClick={() => setMainTab('marketing')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            mainTab === 'marketing' ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Marketing
        </button>
        <button
          onClick={() => setMainTab('promotion')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            mainTab === 'promotion' ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Khuyến Mãi & Chiến Dịch
        </button>
        <button
          onClick={() => setMainTab('price_history')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            mainTab === 'price_history' ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Lịch Sử Giá & Điều Chỉnh
        </button>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 max-w-4xl">
        
        {/* MARKETING */}
        {mainTab === 'marketing' && (
          <div className="space-y-6">
            <h3 className="font-bold text-lg">Cài đặt Marketing Tổng Quan</h3>
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <VideoCameraIcon className="w-5 h-5 text-gray-400" />
                Video Quảng Cáo (URL hoặc Tải lên)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.promo_video_url || ''}
                  onChange={(e) => setSettings({ ...settings, promo_video_url: e.target.value })}
                  placeholder="https://youtube.com/... hoặc upload file"
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 outline-none"
                />
                <label className={`bg-gray-100 hover:bg-gray-200 border border-gray-300 px-4 py-3 rounded-xl cursor-pointer flex items-center transition ${uploadingVideo ? 'opacity-50' : ''}`}>
                  <span className="text-sm font-semibold whitespace-nowrap">{uploadingVideo ? 'Đang tải...' : 'Tải Video'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="video/*"
                    disabled={uploadingVideo}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingVideo(true);
                      try {
                        const fileExt = file.name.split('.').pop();
                        const fileName = `video_${Math.random()}.${fileExt}`;
                        const { data, error } = await supabase.storage.from('marketing').upload(fileName, file);
                        if (error) throw error;
                        const { data: { publicUrl } } = supabase.storage.from('marketing').getPublicUrl(fileName);
                        setSettings({ ...settings, promo_video_url: publicUrl });
                      } catch (err: any) {
                        alert('Lỗi tải video: ' + err.message);
                      } finally {
                        setUploadingVideo(false);
                      }
                    }}
                  />
                </label>
              </div>
              {settings.promo_video_url && settings.promo_video_url.includes('.mp4') && (
                <video src={settings.promo_video_url} controls className="mt-4 w-full max-h-64 rounded-xl border border-gray-200" />
              )}
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                <PhotoIcon className="w-5 h-5 text-gray-400" />
                Hình ảnh Banner (URL hoặc Tải lên)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.promo_image_url || ''}
                  onChange={(e) => setSettings({ ...settings, promo_image_url: e.target.value })}
                  placeholder="https://..."
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 outline-none"
                />
                <label className={`bg-gray-100 hover:bg-gray-200 border border-gray-300 px-4 py-3 rounded-xl cursor-pointer flex items-center transition ${uploadingImage ? 'opacity-50' : ''}`}>
                  <span className="text-sm font-semibold whitespace-nowrap">{uploadingImage ? 'Đang tải...' : 'Tải Ảnh'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingImage(true);
                      try {
                        const fileExt = file.name.split('.').pop();
                        const fileName = `banner_${Math.random()}.${fileExt}`;
                        const { data, error } = await supabase.storage.from('marketing').upload(fileName, file);
                        if (error) throw error;
                        const { data: { publicUrl } } = supabase.storage.from('marketing').getPublicUrl(fileName);
                        setSettings({ ...settings, promo_image_url: publicUrl });
                      } catch (err: any) {
                        alert('Lỗi tải ảnh: ' + err.message);
                      } finally {
                        setUploadingImage(false);
                      }
                    }}
                  />
                </label>
              </div>
              {settings.promo_image_url && (
                <img src={settings.promo_image_url} alt="Banner Preview" className="mt-4 w-full max-h-48 object-contain rounded-xl border border-gray-200" />
              )}
            </div>

            <div className="pt-4">
              <button onClick={handleSaveSettings} disabled={saving} className="bg-green-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-green-700">Lưu Marketing</button>
            </div>
          </div>
        )}

        {/* PROMOTIONS */}
        {mainTab === 'promotion' && (
          <div className="space-y-8">
            {/* Create Promo */}
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><PlusIcon className="w-5 h-5"/> Tạo Chiến Dịch Mới</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Tên chương trình</label>
                  <input type="text" value={newPromo.campaign_name} onChange={e=>setNewPromo({...newPromo, campaign_name: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-gray-300" placeholder="VD: Tri ân khách hàng cũ"/>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Mã giảm giá</label>
                  <input type="text" value={newPromo.discount_code} onChange={e=>setNewPromo({...newPromo, discount_code: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-gray-300 uppercase" placeholder="VD: VIP2026"/>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Đối tượng (Khách hàng/Đối tác)</label>
                  <input type="text" value={newPromo.target_audience} onChange={e=>setNewPromo({...newPromo, target_audience: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-gray-300" placeholder="VD: Khách hàng mới"/>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Nội dung chi tiết</label>
                  <input type="text" value={newPromo.content} onChange={e=>setNewPromo({...newPromo, content: e.target.value})} className="w-full px-4 py-2 rounded-xl border border-gray-300" placeholder="Giảm 20% cho đơn hàng đầu tiên..."/>
                </div>
              </div>
              <button onClick={handleAddPromotion} className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-blue-700">Tạo Chiến Dịch</button>
            </div>

            {/* List Promo */}
            <div>
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><ListBulletIcon className="w-5 h-5"/> Danh sách Chiến Dịch</h3>
              <div className="space-y-3">
                {promotions.map(p => (
                  <div key={p.id} className="border border-gray-200 rounded-xl p-4 flex justify-between items-center bg-white shadow-sm">
                    <div>
                      <h4 className="font-bold text-gray-800 text-lg">{p.campaign_name} <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded ml-2">{p.target_audience}</span></h4>
                      <p className="text-gray-600 text-sm mt-1">{p.content}</p>
                    </div>
                    {p.discount_code && (
                      <div className="bg-orange-50 border border-orange-200 text-orange-700 font-mono px-4 py-2 rounded-lg font-bold">
                        {p.discount_code}
                      </div>
                    )}
                  </div>
                ))}
                {promotions.length === 0 && <p className="text-gray-500 italic">Chưa có chiến dịch nào.</p>}
              </div>
            </div>
          </div>
        )}

        {/* PRICE HISTORY & ADJUSTMENTS */}
        {mainTab === 'price_history' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-6">
              {/* Customer Adjustment */}
              <div className="bg-blue-50 border border-blue-100 p-5 rounded-2xl">
                <h4 className="font-bold text-blue-900 mb-3">Điều chỉnh Giá Khách Hàng</h4>
                <p className="text-sm text-blue-700 mb-2">Giá gốc mặc định: 60,000 VNĐ/Giờ</p>
                <div className="flex gap-2">
                  <input type="number" value={settings.customer_price_adjustment} onChange={e=>setSettings({...settings, customer_price_adjustment: Number(e.target.value)})} className="flex-1 px-4 py-2 rounded-xl border border-blue-200" placeholder="+10000 hoặc -10000" />
                  <button onClick={saveCustomerPrice} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-700">Lưu & Ghi log</button>
                </div>
                <p className="text-xs text-blue-600 mt-2">Giá áp dụng hiện tại: {(60000 + settings.customer_price_adjustment).toLocaleString()} VNĐ/Giờ</p>
              </div>

              {/* Helper Adjustment */}
              <div className="bg-orange-50 border border-orange-100 p-5 rounded-2xl">
                <h4 className="font-bold text-orange-900 mb-3">Điều chỉnh Thu Nhập Đối Tác</h4>
                <p className="text-sm text-orange-700 mb-2">Thu nhập gốc: 50,000 VNĐ/Giờ</p>
                <div className="flex gap-2">
                  <input type="number" value={settings.helper_rate_adjustment} onChange={e=>setSettings({...settings, helper_rate_adjustment: Number(e.target.value)})} className="flex-1 px-4 py-2 rounded-xl border border-orange-200" placeholder="+10000 hoặc -5000" />
                  <button onClick={saveHelperPrice} className="bg-orange-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-orange-700">Lưu & Ghi log</button>
                </div>
                <p className="text-xs text-orange-600 mt-2">Thu nhập áp dụng hiện tại: {(50000 + settings.helper_rate_adjustment).toLocaleString()} VNĐ/Giờ</p>
              </div>
            </div>

            {/* History Table */}
            <div>
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><ArrowPathIcon className="w-5 h-5"/> Lịch sử Điều Chỉnh Giá</h3>
              <table className="min-w-full divide-y divide-gray-200 border rounded-xl overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Ngày giờ</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Đối tượng</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Giá cũ</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Giá mới</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Lý do</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {priceHistory.map(h => (
                    <tr key={h.id}>
                      <td className="px-4 py-3 text-sm text-gray-600">{new Date(h.changed_at).toLocaleString('vi-VN')}</td>
                      <td className="px-4 py-3 text-sm font-bold">{h.target_type === 'CUSTOMER' ? 'Khách Hàng' : 'Đối Tác'}</td>
                      <td className="px-4 py-3 text-sm text-center line-through text-gray-400">{h.old_price.toLocaleString()}đ</td>
                      <td className="px-4 py-3 text-sm text-center font-bold text-green-600">{h.new_price.toLocaleString()}đ</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{h.reason}</td>
                    </tr>
                  ))}
                  {priceHistory.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">Chưa có lịch sử điều chỉnh.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
