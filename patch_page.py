import re

with open('src/app/page.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add getGreeting
import_target = '''export default function BookingWizard() {'''
import_replacement = '''const getGreeting = (name?: string, gender?: string) => {
  const hour = new Date().getHours();
  let timeOfDay = "Chào buổi tối";
  if (hour >= 5 && hour < 11) timeOfDay = "Chào buổi sáng";
  else if (hour >= 11 && hour < 14) timeOfDay = "Chào buổi trưa";
  else if (hour >= 14 && hour < 18) timeOfDay = "Chào buổi chiều";
  
  const title = gender === 'NAM' ? 'anh' : gender === 'NỮ' ? 'chị' : 'bạn';
  const shortName = name ? name.split(' ').pop() : '';
  return `${timeOfDay} ${title} ${shortName}!`.replace(' !', '!');
}

export default function BookingWizard() {'''
content = content.replace(import_target, import_replacement)

# 2. Greeting replace
content = content.replace('xin chào bạn!', '{currentUser ? getGreeting(currentUser.name, currentUser.user_metadata?.gender) : "xin chào bạn!"}')

# 3. Remove Xem tien trinh
xem_tien_trinh_html = '''                    <button className="bg-white/80 backdrop-blur-sm text-green-700 text-[10px] font-bold px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1 border border-white">
                      Xem tiến trình{" "}
                      <ChevronLeftIcon className="w-3 h-3 rotate-180" />
                    </button>'''
content = content.replace(xem_tien_trinh_html, '')

# 4. Remove Thanh Toan
thanh_toan_html = '''                  <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 shadow-sm border border-white/60 flex items-center gap-4 cursor-pointer hover:-translate-y-0.5 hover:shadow-md transition">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl flex items-center justify-center text-2xl drop-shadow-sm border border-white">
                      💳
                    </div>
                    <span className="font-bold text-gray-800 text-sm flex-1">
                      Thanh toán
                    </span>
                    <ChevronLeftIcon className="w-5 h-5 text-gray-400 rotate-180" />
                  </div>'''
content = content.replace(thanh_toan_html, '')

# 5. Cam on text size
cam_on_target = '''<p className="text-[10px] text-green-800 font-medium text-center mt-4 px-1 relative z-10 leading-relaxed bg-green-100/50 rounded-xl p-2">'''
cam_on_replacement = '''<p className="text-sm text-green-800 font-bold text-center mt-4 px-1 relative z-10 leading-relaxed bg-green-100/50 rounded-xl p-3">'''
content = content.replace(cam_on_target, cam_on_replacement)

# 6. Click Logo -> Show Company Info
state_target = '''  const [showQrModal, setShowQrModal] = useState(false);'''
state_replacement = '''  const [showQrModal, setShowQrModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);'''
content = content.replace(state_target, state_replacement)

# Update logo click
logo_div_target = '''                <div
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => setActiveTab("PROFILE")}
                >'''
logo_div_replacement = '''                <div
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => setShowCompanyModal(true)}
                >'''
content = content.replace(logo_div_target, logo_div_replacement)

# Update Hotline link
hotline_target = '''href="tel:0901234567"'''
hotline_replacement = '''href="tel:0939149966"'''
content = content.replace(hotline_target, hotline_replacement)

# Update Hotline text
hotline_text_target = '''Hotline:{" "}
                      <span className="text-orange-500">
                        1900 1234
                      </span>'''
hotline_text_replacement = '''Hotline:{" "}
                      <span className="text-orange-500">
                        0939 149 966
                      </span>'''
content = content.replace(hotline_text_target, hotline_text_replacement)


with open('src/app/page.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
