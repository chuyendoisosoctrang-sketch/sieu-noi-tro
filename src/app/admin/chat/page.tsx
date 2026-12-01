'use client';

import { useEffect, useState } from 'react';
import { ChatBubbleLeftRightIcon, XCircleIcon } from '@heroicons/react/24/outline';

interface Message {
  id: string;
  sender: string;
  text: string;
  created_at: string;
}

interface ChatBooking {
  id: string;
  category_name: string;
  status: string;
  users: { name: string; phone: string } | null;
  helpers: { name: string } | null;
  messages: Message[];
  created_at: string;
}

export default function ChatAdminPage() {
  const [chats, setChats] = useState<ChatBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedChat, setSelectedChat] = useState<ChatBooking | null>(null);
  const [adminMessage, setAdminMessage] = useState('');
  
  const sendAdminMessage = async () => {
    if (!adminMessage.trim() || !selectedChat) return;
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('/api/admin/chat', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ booking_id: selectedChat.id, text: adminMessage })
      });
      if (res.ok) {
        const msg = await res.json();
        // Optimistically update
        setSelectedChat({
          ...selectedChat,
          messages: [...selectedChat.messages, msg.message]
        });
        setAdminMessage('');
      }
    } catch (e) {
      alert('Lỗi gửi tin nhắn');
    }
  };

  useEffect(() => {
    const fetchChats = async () => {
      try {
        const token = localStorage.getItem('admin_token');
        const res = await fetch('/api/admin/chat', {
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
        setChats(data.chats || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchChats();
  }, []);

  if (loading) return <div>Đang tải...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-8rem)]">
      <h2 className="text-2xl font-bold text-gray-800 shrink-0">Giám Sát Hội Thoại</h2>
      
      <div className="flex flex-1 overflow-hidden gap-6">
        {/* Danh sách nhóm chat */}
        <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-y-auto">
          {chats.map((chat) => (
            <div 
              key={chat.id} 
              onClick={() => setSelectedChat(chat)}
              className={`p-4 border-b border-gray-100 cursor-pointer transition-colors ${selectedChat?.id === chat.id ? 'bg-green-50 border-l-4 border-l-green-600' : 'hover:bg-gray-50'}`}
            >
              <div className="flex justify-between items-start mb-1">
                <h4 className="font-bold text-gray-800 line-clamp-1">
                  Khách: {chat.users?.name || 'Vô danh'}
                </h4>
                <span className="text-xs text-gray-500 shrink-0">
                  {new Date(chat.created_at).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <p className="text-sm text-gray-600">Đối tác: {chat.helpers?.name || 'Chưa nhận'}</p>
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs font-semibold px-2 py-1 bg-gray-100 rounded-md text-gray-600">
                  {chat.category_name}
                </span>
                <span className="text-xs text-green-600 font-medium">
                  {chat.messages.length} tin nhắn
                </span>
              </div>
            </div>
          ))}
          {chats.length === 0 && (
            <div className="p-10 text-center text-gray-500">
              <ChatBubbleLeftRightIcon className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              Chưa có đoạn hội thoại nào
            </div>
          )}
        </div>

        {/* Khung chat chi tiết */}
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
          {selectedChat ? (
            <>
              <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center shrink-0">
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">Đơn: {selectedChat.category_name}</h3>
                  <p className="text-sm text-gray-500">
                    Trạng thái đơn: <span className="font-semibold">{selectedChat.status}</span>
                  </p>
                </div>
                <button onClick={() => setSelectedChat(null)} className="text-gray-400 hover:text-gray-600">
                  <XCircleIcon className="w-6 h-6" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/30">
                {selectedChat.messages.map((msg) => {
                  const isClient = msg.sender === 'client';
                  return (
                    <div key={msg.id} className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}>
                      <span className="text-xs text-gray-400 mb-1 mx-1">
                        {isClient ? selectedChat.users?.name : selectedChat.helpers?.name} • {new Date(msg.created_at).toLocaleTimeString('vi-VN')}
                      </span>
                      <div className={`px-4 py-2.5 rounded-2xl max-w-[70%] ${
                        isClient 
                          ? 'bg-blue-600 text-white rounded-tr-sm shadow-sm' 
                          : 'bg-green-100 text-green-900 rounded-tl-sm shadow-sm'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="p-4 border-t border-gray-200 bg-white flex gap-3 shrink-0">
                <input
                  type="text"
                  value={adminMessage}
                  onChange={(e) => setAdminMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendAdminMessage()}
                  placeholder="Nhập tin nhắn với tư cách Admin..."
                  className="flex-1 px-4 py-2 bg-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                />
                <button
                  onClick={sendAdminMessage}
                  className="bg-green-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-green-700"
                >
                  Gửi
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
              <ChatBubbleLeftRightIcon className="w-16 h-16 mb-4 text-gray-200" />
              <p>Chọn một đoạn hội thoại để giám sát</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
