'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeftIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { supabase } from '@/lib/supabase';
import { authFetch } from '@/lib/client-auth';

interface ChatMessage {
  id?: string;
  booking_id?: string;
  sender: string;
  text: string;
  time?: string;
  created_at?: string;
}

interface BookingChatModalProps {
  bookingId: string;
  peerName: string;
  myRole: 'CLIENT' | 'HELPER';
  onClose: () => void;
  onCall?: () => void;
}

export default function BookingChatModal({
  bookingId,
  peerName,
  myRole,
  onClose,
  onCall,
}: BookingChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      try {
        const res = await authFetch(`/api/messages?bookingId=${encodeURIComponent(bookingId)}`);
        if (res.ok && active) {
          const data = await res.json();
          setMessages(data.messages || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadMessages();

    const channel = supabase
      .channel(`booking_chat_${bookingId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `booking_id=eq.${bookingId}` },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) => {
            if (incoming.id && prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [bookingId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      const res = await authFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ bookingId, text: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => {
          if (data.message?.id && prev.some((m) => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
        setInput('');
      }
    } finally {
      setSending(false);
    }
  };

  const isMyMessage = (sender: string) => {
    const norm = sender.toUpperCase();
    if (myRole === 'CLIENT') return norm === 'CLIENT' || norm === 'USER';
    return norm === 'HELPER';
  };

  return (
    <div className="absolute inset-0 z-[70] bg-gray-50 flex flex-col animate-in slide-in-from-right duration-200">
      <div className="bg-white px-4 py-3.5 flex items-center justify-between shadow-sm border-b border-gray-200 shrink-0">
        <button onClick={onClose} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <div className="flex-1 flex flex-col items-center">
          <span className="font-bold text-gray-900">{peerName}</span>
          <span className="text-[10px] text-green-600 font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
            Trò chuyện trực tiếp (Có giám sát an toàn)
          </span>
        </div>
        {onCall ? (
          <button onClick={onCall} className="p-2 rounded-full bg-green-50 hover:bg-green-100 text-green-700 transition">
            <PhoneIcon className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-9" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-[#F0F2F5]">
        {loading && <p className="text-center text-xs text-gray-400 py-4">Đang tải hội thoại...</p>}
        {!loading && messages.length === 0 && (
          <p className="text-center text-xs text-gray-400 py-8">
            Chưa có tin nhắn nào. Hãy nhắn tin để trao đổi chi tiết công việc!
          </p>
        )}
        {messages.map((msg, idx) => {
          const mine = isMyMessage(msg.sender);
          const isAdmin = msg.sender.toUpperCase() === 'ADMIN';
          return (
            <div key={msg.id || idx} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 shadow-sm ${
                  mine
                    ? 'bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-br-none'
                    : isAdmin
                      ? 'bg-amber-50 border border-amber-200 text-amber-900'
                      : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                }`}
              >
                {isAdmin && (
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-0.5">
                    Tổng đài Hỗ trợ SNT
                  </p>
                )}
                <p className="text-sm leading-relaxed">{msg.text}</p>
                <p className={`text-[10px] mt-1 text-right ${mine ? 'text-green-100' : 'text-gray-400'}`}>
                  {msg.time || ''}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="p-3 bg-white border-t border-gray-200 shrink-0">
        <div className="flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2 border border-gray-200">
          <input
            type="text"
            placeholder="Nhập tin nhắn..."
            className="flex-1 bg-transparent text-sm outline-none text-gray-800"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendMessage();
            }}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              input.trim() ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-300 text-gray-500'
            }`}
          >
            Gửi
          </button>
        </div>
      </div>
    </div>
  );
}
