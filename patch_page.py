import sys
import re

with open('src/app/page.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add imports
import_target = "import { useSharedState } from '@/hooks/useSharedState';"
import_replacement = import_target + "\nimport { supabase, setSupabaseToken } from '@/lib/supabase';\nimport { useRouter } from 'next/navigation';"
content = content.replace(import_target, import_replacement)

# 2. Add auth and dbHelpers state
wizard_target = "export default function BookingWizard() {"
wizard_replacement = """export default function BookingWizard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [dbHelpers, setDbHelpers] = useState<any[]>([]);

  useEffect(() => {
    const initData = async () => {
      const token = localStorage.getItem('supabase_custom_token');
      if (token) {
        await setSupabaseToken(token);
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setCurrentUser(user);
          const { data: existing } = await supabase.from('users').select('id').eq('id', user.id).single();
          if (!existing) {
             await supabase.from('users').insert({
               id: user.id,
               name: user.phone || 'Khách hàng',
               phone: user.phone || ''
             });
          }
        }
      }
      
      const { data: helpersData } = await supabase.from('helpers').select('*').eq('is_online', true);
      if (helpersData) {
        setDbHelpers(helpersData);
      }
    };
    initData();
  }, [router]);

  useEffect(() => {
    if (!currentUser) return;
    
    // Fetch initial bookings
    const fetchBookings = async () => {
      const { data } = await supabase.from('bookings').select('*, helper:helpers(*)').eq('user_id', currentUser.id).order('created_at', { ascending: false });
      if (data) {
        setBookings(data as any);
      }
    };
    fetchBookings();

    const channel = supabase.channel('client_bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings', filter: `user_id=eq.${currentUser.id}` }, (payload) => {
        console.log('Booking update:', payload);
        fetchBookings(); // Refresh bookings on any change
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, setBookings]);
"""
content = content.replace(wizard_target, wizard_replacement)

# 3. Replace MOCK_HELPERS with dbHelpers in the list
mock_helpers_target = "MOCK_HELPERS.filter((h) => h.isOnline)"
mock_helpers_replacement = "dbHelpers"
content = content.replace(mock_helpers_target, mock_helpers_replacement)

# Also fix the helper map properties since dbHelpers uses jobs_completed instead of jobs, avatar_url instead of avatar
content = content.replace("{helper.avatar}", "{helper.avatar_url || helper.avatar}")
content = content.replace("{helper.jobs} chuyến", "{helper.jobs_completed || helper.jobs} chuyến")

# 4. Replace booking insertion
booking_target_regex = r"onClick=\{\(\) => \{\s*const newBooking: Booking = \{[\s\S]*?setActiveTab\(\"HISTORY\"\);\s*\}\}"

booking_replacement = """onClick={async () => {
                    if (!currentUser) {
                      alert('Vui lòng đăng nhập để đặt dịch vụ');
                      router.push('/login');
                      return;
                    }

                    const categoryName = CATEGORIES.find((c) => c.id === category)?.name || "Dịch vụ";
                    
                    const { data, error } = await supabase.from('bookings').insert({
                      user_id: currentUser.id,
                      helper_id: selectedHelper.id,
                      category_name: categoryName,
                      package_name: selectedPackage.name,
                      package_price: selectedPackage.price,
                      address: locationAddress,
                      date: new Date().toLocaleDateString("vi-VN") + " - " + (scheduledTime || "Hôm nay"),
                      scheduled_time: new Date(scheduledTime || Date.now()).toISOString(),
                      duration: selectedPackage.duration,
                      status: "SCHEDULED"
                    }).select().single();

                    if (error) {
                      console.error(error);
                      alert('Có lỗi xảy ra khi tạo đơn');
                      return;
                    }

                    addNotification(
                      "Đã chốt lịch hẹn!",
                      `Lịch hẹn dịch vụ ${categoryName} với đối tác ${selectedHelper.name} đã được xác nhận. Chúng tôi sẽ nhắc bạn trước 1 giờ khi đối tác bắt đầu di chuyển.`,
                    );
                    resetFlow();
                    setActiveTab("HISTORY");
                  }}"""
content = re.sub(booking_target_regex, booking_replacement, content)

# Write back
with open('src/app/page.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
print("Patch applied successfully.")
