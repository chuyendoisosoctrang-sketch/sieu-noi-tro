import fs from 'fs';

const filePath = 'd:\\Project\\sieu-noi-tro\\src\\app\\helper\\page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(
  "import { useSharedState } from '@/hooks/useSharedState';",
  "import { supabase } from '@/lib/supabase';"
);

content = content.replace(
  /const \[bookings, setBookings\] = useSharedState<Booking\[\]>\('shared_bookings', \[\]\);/g,
  "const [bookings, setBookings] = useState<Booking[]>([]);"
);

content = content.replace(
  /const \[helperEarnings, setHelperEarnings\] = useSharedState<any>\('shared_helper_earnings', \{ today: 450000, total: 4500000, daily: \{\} \}\);/g,
  "const [helperEarnings, setHelperEarnings] = useState<any>({ today: 450000, total: 4500000, daily: {} });"
);

content = content.replace(
  /const \[chatMessages, setChatMessages\] = useSharedState\('shared_chat', \[\{sender: 'helper', text: 'Chào gia đình, mình sẽ đến đúng giờ ạ!', time: '10:00'\}\]\);/g,
  "const [chatMessages, setChatMessages] = useState<any[]>([]);"
);

const supabaseEffect = `
  useEffect(() => {
    // Fetch initial data
    const fetchInitialData = async () => {
      const { data: bookingsData } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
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
          helper: null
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
        fetchInitialData();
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

content = content.replace(
  "const [chatInput, setChatInput] = useState('');",
  "const [chatInput, setChatInput] = useState('');\n" + supabaseEffect
);

// Update Actions

// ACCEPT BOOKING
const acceptOld = `setBookings(bookings.map(j => j.id === job.id ? {...j, status: 'SCHEDULED'} : j))`;
const acceptNew = `supabase.from('bookings').update({ status: 'SCHEDULED' }).eq('id', job.id)`;
content = content.replaceAll(acceptOld, acceptNew);

// START BOOKING
const startOld = `setBookings(bookings.map(j => j.id === job.id ? {...j, status: 'IN_PROGRESS', startTime: Date.now()} : j))`;
const startNew = `supabase.from('bookings').update({ status: 'IN_PROGRESS', start_time: Date.now() }).eq('id', job.id)`;
content = content.replaceAll(startOld, startNew);

// COMPLETE BOOKING
const completeOld = `onClick={() => setBookings(bookings.map(j => j.id === job.id ? {...j, status: 'WAITING_ACCEPTANCE', 
                      endTime: Date.now(),
                      calculatedHours: 4, // Mock 4 hours
                      finalPrice: 4 * 60000 
                    } : j))}`;
const completeNew = `onClick={() => {
                      const endTime = Date.now();
                      const start = job.startTime || Date.now();
                      const finalPrice = 4 * 60000; // Mock 4 hours
                      supabase.from('bookings').update({
                        status: 'WAITING_ACCEPTANCE',
                        end_time: endTime,
                        calculated_hours: 4,
                        final_price: finalPrice
                      }).eq('id', job.id);
                    }}`;
content = content.replaceAll(completeOld, completeNew);

// CHAT SEND
const chatSendOld = `setChatMessages([...chatMessages, { sender: 'helper', text: chatInput, time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) }]);
                      setChatInput('');`;
const chatSendNew = `
                      const sendMsg = async () => {
                        const activeBooking = bookings.find(b => b.status === 'IN_PROGRESS' || b.status === 'WAITING_ACCEPTANCE');
                        await supabase.from('messages').insert({
                          booking_id: activeBooking ? activeBooking.id : null,
                          sender: 'helper',
                          text: chatInput,
                          time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
                        });
                        setChatInput('');
                      };
                      sendMsg();
`;
content = content.replaceAll(chatSendOld, chatSendNew);

fs.writeFileSync(filePath, content, 'utf8');
console.log('helper/page.tsx updated with Supabase');
