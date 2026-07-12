"use client";

import { useState, useEffect } from "react";
import { supabase, setSupabaseToken } from "@/lib/supabase";
import {
  HomeIcon,
  ClockIcon,
  BellIcon,
  UserIcon,
  MapPinIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/solid";
import { useRouter } from "next/navigation";

export type Booking = {
  id: string;
  categoryName: string;
  packageName: string;
  packagePrice: number;
  date: string;
  status:
    | "NEW"
    | "SCHEDULED"
    | "IN_PROGRESS"
    | "WAITING_ACCEPTANCE"
    | "COMPLETED"
    | "CANCELED";
  helper: any;
  address?: string;
  startTime?: number;
  endTime?: number;
  calculatedHours?: number;
  finalPrice?: number;
};

export default function HelperApp() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [helperEarnings, setHelperEarnings] = useState<any>({
    today: 450000,
    total: 4500000,
    daily: {},
  });

  const [activeTab, setActiveTab] = useState("HOME");

  // Chat
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");

  // Auth
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [availableHelpers, setAvailableHelpers] = useState<any[]>([]);
  const [isSelectingHelper, setIsSelectingHelper] = useState(false);

  const fetchInitialData = async () => {
    const { data: bookingsData } = await supabase
      .from("bookings")
      .select("*, user:users(*)")
      .order("created_at", { ascending: false });
    if (bookingsData) {
      const mappedBookings = bookingsData.map((b: any) => ({
        id: b.id,
        categoryName: b.category_name,
        packageName: b.package_name,
        packagePrice: b.package_price,
        address: b.address,
        date: b.date,
        status: b.status,
        startTime: b.start_time,
        endTime: b.end_time,
        calculatedHours: b.calculated_hours,
        finalPrice: b.final_price,
        helper: null,
        user: b.user,
      }));
      setBookings(mappedBookings);
    }

    const { data: statsData } = await supabase
      .from("helper_stats")
      .select("*")
      .limit(1);
    if (statsData && statsData[0]) {
      setHelperEarnings({
        id: statsData[0].id,
        today: statsData[0].today_earnings,
        total: statsData[0].total_earnings,
        daily: {},
      });
    }

    const { data: messagesData } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });
    if (messagesData) {
      setChatMessages(
        messagesData.map((m: any) => ({
          id: m.id,
          sender: m.sender,
          text: m.text,
          time: m.time,
        })),
      );
    }
  };

  const handleSelectHelper = async (helperId: string) => {
    try {
      const res = await fetch("/api/auth/mock-helper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ helperId }),
      });
      const { token } = await res.json();
      if (token) {
        localStorage.setItem("supabase_custom_token", token);
        await setSupabaseToken(token);
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setCurrentUser(user);
          setIsSelectingHelper(false);
          fetchInitialData();
        }
      }
    } catch (e) {
      console.error(e);
      alert("Login failed");
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const customToken = localStorage.getItem("supabase_custom_token");
      if (customToken) {
        await setSupabaseToken(customToken);
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: helperData } = await supabase
            .from("helpers")
            .select("id, name")
            .eq("id", user.id)
            .single();
          if (helperData) {
            setCurrentUser(user);
            fetchInitialData();
            return;
          } else {
            router.push('/login?role=helper');
            return;
          }
        }
      }

      router.push('/login?role=helper');
    };

    initAuth();

    // Subscribe to realtime changes
    const bookingsSub = supabase
      .channel("public:bookings")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings" },
        (payload) => {
          fetchInitialData();
        },
      )
      .subscribe();

    const messagesSub = supabase
      .channel("public:messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          setChatMessages((prev) => [...prev, payload.new]);
        },
      )
      .subscribe();

    const statsSub = supabase
      .channel("public:helper_stats")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "helper_stats" },
        (payload) => {
          if (payload.new) {
            setHelperEarnings({
              id: payload.new.id,
              today: payload.new.today_earnings,
              total: payload.new.total_earnings,
              daily: {},
            });
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(bookingsSub);
      supabase.removeChannel(messagesSub);
      supabase.removeChannel(statsSub);
    };
  }, []);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-900 p-2 sm:p-4 font-sans text-gray-800">
      <div className="w-full max-w-md h-[90vh] max-h-[850px] bg-gray-50 rounded-[2.5rem] shadow-2xl relative overflow-hidden border-[6px] border-gray-800 ring-4 ring-gray-900/50 flex flex-col">
        {/* Header */}
        <header className="bg-gradient-to-r from-green-600 to-green-800 pt-12 pb-6 px-6 text-white shrink-0 rounded-b-3xl shadow-md">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center overflow-hidden border-2 border-white/40 shadow-sm shrink-0">
                <img
                  src="/snt-logo.jpg"
                  alt="Logo"
                  className="w-full h-full object-cover scale-[1.02]"
                />
              </div>
              <div>
                <p className="text-green-200 text-sm font-medium">
                  Đối tác Siêu Nội Trợ
                </p>
                <h1 className="text-2xl font-black">Xin chào, Hoa! 👋</h1>
              </div>
            </div>
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl shadow-inner border-2 border-green-400">
              👩
            </div>
          </div>

          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 flex justify-between items-center border border-white/20">
            <div>
              <p className="text-green-100 text-xs uppercase tracking-wider font-bold mb-1">
                Thu nhập hôm nay
              </p>
              <p className="text-3xl font-black">
                {helperEarnings.today.toLocaleString("vi-VN")}đ
              </p>
            </div>
            <div className="text-right">
              <p className="text-green-100 text-xs uppercase tracking-wider font-bold mb-1">
                Đánh giá
              </p>
              <p className="text-xl font-bold flex items-center gap-1">
                5.0 <span className="text-amber-300">★</span>
              </p>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 pb-24">
          {/* HOME TAB */}
          {activeTab === "HOME" && (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <h2 className="font-extrabold text-gray-800 mb-4 text-lg">
                Việc mới chờ nhận
              </h2>
              <div className="flex flex-col gap-4">
                {bookings
                  .filter((j) => j.status === "NEW")
                  .map((job) => (
                    <div
                      key={job.id}
                      className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider bg-amber-100 text-amber-700">
                          Chờ nhận
                        </span>
                        <span className="text-sm font-bold text-gray-500">
                          {job.date}
                        </span>
                      </div>

                      <h3 className="font-black text-lg text-gray-800 mb-1">
                        {job.packageName}
                      </h3>

                      <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                        <span className="font-bold text-gray-700">
                          Khách hàng
                        </span>
                      </div>

                      <div className="flex items-start gap-2 text-gray-500 text-xs mb-5 bg-gray-50 p-2 rounded-xl">
                        <MapPinIcon className="w-4 h-4 shrink-0 text-green-500 mt-0.5" />
                        <span>{job.address || "Chưa cập nhật địa chỉ"}</span>
                      </div>

                      <button
                        onClick={() =>
                          supabase
                            .from("bookings")
                            .update({ status: "SCHEDULED" })
                            .eq("id", job.id)
                        }
                        className="w-full py-3.5 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition shadow-md"
                      >
                        Nhận đơn này
                      </button>
                    </div>
                  ))}

                {bookings.filter((j) => j.status === "NEW").length === 0 && (
                  <div className="text-center text-gray-400 py-10">
                    Hiện chưa có việc mới.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* HISTORY TAB */}
          {activeTab === "HISTORY" && (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <h2 className="font-extrabold text-gray-800 mb-4 text-lg">
                Lịch sử công việc
              </h2>
              <div className="flex flex-col gap-4">
                {bookings
                  .filter((j) => j.status !== "NEW")
                  .map((job) => (
                    <div
                      key={job.id}
                      className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${
                            job.status === "SCHEDULED"
                              ? "bg-blue-100 text-blue-700"
                              : job.status === "IN_PROGRESS"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {job.status === "SCHEDULED"
                            ? "Đã nhận"
                            : job.status === "IN_PROGRESS"
                              ? "Đang làm"
                              : "Hoàn thành"}
                        </span>
                        <span className="text-sm font-bold text-gray-500">
                          {job.date}
                        </span>
                      </div>

                      <h3 className="font-black text-lg text-gray-800 mb-1">
                        {job.packageName}
                      </h3>

                      <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
                        <span className="font-bold text-gray-700">
                          Khách hàng
                        </span>
                      </div>

                      <div className="flex items-start gap-2 text-gray-500 text-xs mb-5 bg-gray-50 p-2 rounded-xl">
                        <MapPinIcon className="w-4 h-4 shrink-0 text-green-500 mt-0.5" />
                        <span>{job.address || "Chưa cập nhật địa chỉ"}</span>
                      </div>

                      {job.status === "SCHEDULED" && (
                        <button
                          onClick={() =>
                            supabase
                              .from("bookings")
                              .update({
                                status: "IN_PROGRESS",
                                start_time: Date.now(),
                              })
                              .eq("id", job.id)
                          }
                          className="w-full py-3.5 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition shadow-md"
                        >
                          Bắt đầu làm việc
                        </button>
                      )}

                      {job.status === "IN_PROGRESS" && (
                        <>
                          <button
                            onClick={() => {
                              const endTime = Date.now();
                              const start = job.startTime || Date.now();
                              const finalPrice = 4 * 60000; // Mock 4 hours
                              supabase
                                .from("bookings")
                                .update({
                                  status: "WAITING_ACCEPTANCE",
                                  end_time: endTime,
                                  calculated_hours: 4,
                                  final_price: finalPrice,
                                })
                                .eq("id", job.id);
                            }}
                            className="w-full py-3.5 bg-purple-500 text-white rounded-xl font-bold hover:bg-purple-600 transition shadow-md"
                          >
                            Hoàn thành công việc
                          </button>
                          <button
                            onClick={() => setShowChat(true)}
                            className="w-full py-3.5 mt-2 bg-green-100 text-green-700 rounded-xl font-bold hover:bg-green-200 transition shadow-sm border border-green-200"
                          >
                            Nhắn tin với khách hàng
                          </button>
                        </>
                      )}
                    </div>
                  ))}

                {bookings.filter((j) => j.status !== "NEW").length === 0 && (
                  <div className="text-center text-gray-400 py-10">
                    Không có công việc nào.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === "NOTIFICATIONS" && (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <h2 className="font-extrabold text-gray-800 mb-4 text-lg">
                Thông báo
              </h2>
              <div className="flex flex-col gap-3">
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                  <h3 className="font-bold text-gray-800 text-sm">
                    Có đơn hàng mới gần bạn!
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Cách bạn 2km - Dọn dẹp nhà cửa (3h).
                  </p>
                  <span className="text-[10px] text-gray-400 mt-2 block">
                    10 phút trước
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === "PROFILE" && (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <h2 className="font-extrabold text-gray-800 mb-4 text-lg">
                Cá nhân
              </h2>
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 text-center">
                <div className="w-24 h-24 bg-green-100 text-4xl mx-auto rounded-full flex items-center justify-center mb-3">
                  👩
                </div>
                <h3 className="font-black text-xl text-gray-800">Hoa Nguyễn</h3>
                <p className="text-gray-500 text-sm mb-5">Đội trưởng Vệ sinh</p>

                <div className="flex justify-between border-t border-gray-100 pt-4 px-2">
                  <div className="text-center">
                    <p className="text-2xl font-black text-green-600">
                      {helperEarnings.total.toLocaleString("vi-VN")}đ
                    </p>
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-bold">
                      Tổng thu nhập
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-black text-green-600">48</p>
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-bold">
                      Đơn hoàn thành
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* REWARDS TAB */}
          {activeTab === "REWARDS" && (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <h2 className="font-extrabold text-gray-800 mb-4 text-lg">
                Chế độ Thưởng
              </h2>
              <div className="bg-gradient-to-br from-orange-400 to-amber-500 rounded-3xl p-6 text-white text-center shadow-lg">
                <div className="text-5xl mb-4 drop-shadow-md">🏆</div>
                <h3 className="font-black text-2xl mb-2">Thưởng năng suất</h3>
                <p className="text-orange-50 text-sm mb-6 opacity-90">
                  Hoàn thành 5 đơn hàng trong hôm nay để nhận thêm 100.000đ tiền
                  thưởng!
                </p>
                <div className="w-full bg-black/20 h-4 rounded-full overflow-hidden p-0.5">
                  <div className="bg-white h-full rounded-full w-[40%]"></div>
                </div>
                <p className="text-xs font-bold mt-2">2 / 5 Đơn</p>
              </div>
            </div>
          )}
        </main>

        {/* Bottom Nav */}
        <div className="absolute bottom-6 left-0 right-0 px-5 flex items-center justify-between gap-3 z-50 animate-in slide-in-from-bottom-8">
          {/* Main Nav Pill */}
          <div className="flex-1 bg-white/70 backdrop-blur-xl border border-white/60 rounded-full h-[60px] flex items-center justify-around px-2 shadow-2xl">
            <button
              onClick={() => setActiveTab("HOME")}
              className={`h-[48px] ${activeTab === "HOME" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <HomeIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab("HISTORY")}
              className={`h-[48px] ${activeTab === "HISTORY" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <ClockIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab("NOTIFICATIONS")}
              className={`h-[48px] ${activeTab === "NOTIFICATIONS" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <BellIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setActiveTab("PROFILE")}
              className={`h-[48px] ${activeTab === "PROFILE" ? "w-[64px] bg-gradient-to-r from-green-400 to-emerald-400 text-white shadow-md" : "w-12 text-gray-400 hover:text-green-600"} rounded-full flex items-center justify-center transition-all duration-300`}
            >
              <UserIcon className="w-6 h-6" />
            </button>
          </div>
          {/* Rewards/Trophy Button */}
          <button
            onClick={() => setActiveTab("REWARDS")}
            className={`w-[60px] h-[60px] backdrop-blur-xl border border-white/60 rounded-full flex items-center justify-center shadow-2xl transition relative shrink-0 ${activeTab === "REWARDS" ? "bg-gradient-to-r from-orange-400 to-amber-400 scale-110" : "bg-gradient-to-b from-green-50 to-white hover:scale-105"}`}
          >
            {activeTab !== "REWARDS" && (
              <div className="absolute top-0 right-0 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></div>
            )}
            <span
              className={`text-2xl drop-shadow-md ${activeTab === "REWARDS" ? "scale-110" : ""}`}
            >
              🏆
            </span>
          </button>
        </div>

        {/* Chat UI Modal */}
        {showChat && (
          <div className="absolute inset-0 z-50 bg-gray-50 flex flex-col rounded-[2.5rem] overflow-hidden">
            <div className="bg-gradient-to-r from-green-600 to-green-800 p-4 text-white flex items-center gap-3 shrink-0 pt-10">
              <button
                onClick={() => setShowChat(false)}
                className="p-2 hover:bg-white/20 rounded-full transition"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <div>
                <h3 className="font-bold">Khách hàng</h3>
                <p className="text-xs text-green-200">Đang hoạt động</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-gray-100">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex max-w-[80%] ${msg.sender === "helper" ? "self-end justify-end" : "self-start"}`}
                >
                  <div
                    className={`p-3 rounded-2xl shadow-sm ${msg.sender === "helper" ? "bg-green-600 text-white rounded-tr-none" : "bg-white text-gray-800 rounded-tl-none border border-gray-100"}`}
                  >
                    <p className="text-sm">{msg.text}</p>
                    <span
                      className={`text-[10px] mt-1 block ${msg.sender === "helper" ? "text-green-200 text-right" : "text-gray-400"}`}
                    >
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 bg-white border-t border-gray-100 shrink-0 pb-6">
              <div className="flex items-center gap-2 bg-gray-100 p-1.5 rounded-full">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && chatInput.trim()) {
                      const sendMsg = async () => {
                        const activeBooking = bookings.find(
                          (b) =>
                            b.status === "IN_PROGRESS" ||
                            b.status === "WAITING_ACCEPTANCE",
                        );
                        await supabase.from("messages").insert({
                          booking_id: activeBooking ? activeBooking.id : null,
                          sender: "helper",
                          text: chatInput,
                          time: new Date().toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          }),
                        });
                        setChatInput("");
                      };
                      sendMsg();
                    }
                  }}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 text-sm px-3 py-2 text-gray-700"
                />
                <button
                  onClick={() => {
                    if (chatInput.trim()) {
                      const sendMsg = async () => {
                        const activeBooking = bookings.find(
                          (b) =>
                            b.status === "IN_PROGRESS" ||
                            b.status === "WAITING_ACCEPTANCE",
                        );
                        await supabase.from("messages").insert({
                          booking_id: activeBooking ? activeBooking.id : null,
                          sender: "helper",
                          text: chatInput,
                          time: new Date().toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          }),
                        });
                        setChatInput("");
                      };
                      sendMsg();
                    }
                  }}
                  className="w-10 h-10 bg-green-600 text-white rounded-full flex items-center justify-center hover:bg-green-700 shadow-md transition shrink-0"
                >
                  <svg
                    className="w-4 h-4 translate-x-[-1px] translate-y-[1px]"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
