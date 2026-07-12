import fs from 'fs';

const filePath = 'd:\\Project\\sieu-noi-tro\\src\\app\\page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Replace useSharedState with standard useState
content = content.replace(
  "import { useSharedState } from '@/hooks/useSharedState';",
  "import { supabase } from '@/lib/supabase';"
);

// We need to change how states are declared
// From: const [bookings, setBookings] = useSharedState<Booking[]>('shared_bookings', []);
// To: const [bookings, setBookings] = useState<Booking[]>([]);

content = content.replace(
  /const \[bookings, setBookings\] = useSharedState<Booking\[\]>\('shared_bookings', \[\]\);/g,
  "const [bookings, setBookings] = useState<Booking[]>([]);"
);

content = content.replace(
  /const \[stats, setStats\] = useSharedState<RewardStats>\('shared_user_stats', \{ points: 2450, charity: 0, jobs: 0 \}\);/g,
  "const [stats, setStats] = useState<RewardStats>({ points: 2450, charity: 0, jobs: 0 });"
);

content = content.replace(
  /const \[helperEarnings, setHelperEarnings\] = useSharedState<any>\('shared_helper_earnings', \{ today: 450000, total: 4500000, daily: \{\} \}\);/g,
  "const [helperEarnings, setHelperEarnings] = useState<any>({ today: 450000, total: 4500000, daily: {} });"
);

content = content.replace(
  /const \[chatMessages, setChatMessages\] = useSharedState\('shared_chat', \[\{sender: 'helper', text: 'Chào gia đình, mình sẽ đến đúng giờ ạ!', time: '10:00'\}\]\);/g,
  "const [chatMessages, setChatMessages] = useState<any[]>([]);"
);

// Add useEffect for Supabase
const supabaseEffect = `
  useEffect(() => {
    // Fetch initial data
    const fetchInitialData = async () => {
      const { data: bookingsData } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
      if (bookingsData) {
        // Map database fields to app fields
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
          helper: { name: 'Hoa', avatar: '👩', rating: 5.0, distance: '2.5 km', reviews: 128 } // mock helper
        }));
        setBookings(mappedBookings);
      }

      const { data: statsData } = await supabase.from('helper_stats').select('*').limit(1);
      if (statsData && statsData[0]) {
        setHelperEarnings({
          id: statsData[0].id,
          today: statsData[0].today_earnings,
          total: statsData[0].total_earnings,
          daily: {}
        });
      }

      const { data: messagesData } = await supabase.from('messages').select('*').order('created_at', { ascending: true });
      if (messagesData) {
        setChatMessages(messagesData.map((m: any) => ({ id: m.id, sender: m.sender, text: m.text, time: m.time })));
      }
    };

    fetchInitialData();

    // Subscribe to realtime changes
    const bookingsSub = supabase.channel('public:bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
        fetchInitialData(); // Re-fetch on any change for simplicity
      })
      .subscribe();

    const messagesSub = supabase.channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setChatMessages(prev => [...prev, payload.new]);
      })
      .subscribe();

    const statsSub = supabase.channel('public:helper_stats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'helper_stats' }, (payload) => {
        if (payload.new) {
          setHelperEarnings({
            id: payload.new.id,
            today: payload.new.today_earnings,
            total: payload.new.total_earnings,
            daily: {}
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(bookingsSub);
      supabase.removeChannel(messagesSub);
      supabase.removeChannel(statsSub);
    };
  }, []);
`;

// Insert the useEffect after the state declarations
content = content.replace(
  "const [chatInput, setChatInput] = useState('');",
  "const [chatInput, setChatInput] = useState('');\n" + supabaseEffect
);

// Update Booking creation to insert into Supabase
const createBookingOld = `const newBooking: Booking = {
                      id: Math.random().toString(36).substr(2, 9),
                      categoryName: category,
                      packageName: selectedPackage.name,
                      packagePrice: selectedPackage.price,
                      address: locationAddress,
                      date: scheduledTime || 'Sớm nhất có thể',
                      status: 'NEW',
                      helper: selectedHelper
                    };
                    setBookings([newBooking, ...bookings]);`;

const createBookingNew = `
                    const insertBooking = async () => {
                      const { data, error } = await supabase.from('bookings').insert({
                        category_name: category,
                        package_name: selectedPackage.name,
                        package_price: selectedPackage.price,
                        address: locationAddress,
                        date: scheduledTime || 'Sớm nhất có thể',
                        status: 'NEW'
                      }).select();
                      if (error) console.error("Error creating booking:", error);
                    };
                    insertBooking();
`;
content = content.replace(createBookingOld, createBookingNew);

// Update Chat send to insert into Supabase
const chatSendOld = `setChatMessages([...chatMessages, { sender: 'user', text: chatInput, time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) }]);`;
const chatSendNew = `
                      const sendMsg = async () => {
                        const activeBooking = bookings.find(b => b.status === 'IN_PROGRESS' || b.status === 'WAITING_ACCEPTANCE');
                        await supabase.from('messages').insert({
                          booking_id: activeBooking ? activeBooking.id : null,
                          sender: 'user',
                          text: chatInput,
                          time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
                        });
                      };
                      sendMsg();
`;
content = content.replaceAll(chatSendOld, chatSendNew);

// Update payment logic to update Supabase
const paymentOld = `setBookings(bookings.map(x => x.id === selectedBookingId ? {...x, status: 'COMPLETED'} : x));
                  addNotification('Thanh toán thành công', 'Cảm ơn bạn đã sử dụng dịch vụ. Điểm thưởng và đóng góp từ thiện đã được cập nhật.');
                  
                  // Tự động cập nhật tiền vào ví đối tác
                  if (selectedPackage && selectedPackage.price) {
                    const price = selectedPackage.price;
                    const todayStr = new Date().toLocaleDateString('vi-VN');
                    setHelperEarnings(prev => ({
                      ...prev,
                      today: prev.today + price,
                      total: prev.total + price,
                      daily: {
                        ...prev.daily,
                        [todayStr]: (prev.daily[todayStr] || 0) + price
                      }
                    }));
                  }`;

const paymentNew = `
                  const processPayment = async () => {
                    const booking = bookings.find(x => x.id === selectedBookingId);
                    if (booking) {
                      await supabase.from('bookings').update({ status: 'COMPLETED' }).eq('id', booking.id);
                      
                      const price = booking.finalPrice || booking.packagePrice || 0;
                      if (price > 0 && helperEarnings && helperEarnings.id) {
                        await supabase.from('helper_stats').update({
                          today_earnings: helperEarnings.today + price,
                          total_earnings: helperEarnings.total + price
                        }).eq('id', helperEarnings.id);
                      }
                    }
                  };
                  processPayment();
                  addNotification('Thanh toán thành công', 'Cảm ơn bạn đã sử dụng dịch vụ. Điểm thưởng và đóng góp từ thiện đã được cập nhật.');
`;
content = content.replace(paymentOld, paymentNew);

fs.writeFileSync(filePath, content, 'utf8');
console.log('page.tsx updated with Supabase');
