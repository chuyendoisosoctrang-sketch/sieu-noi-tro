import fs from 'fs';

const pagePath = 'd:\\Project\\sieu-noi-tro\\src\\app\\page.tsx';
let content = fs.readFileSync(pagePath, 'utf8');

const replacements = {
  "Cho gia dnh, mnh s? d?n dng gi? ?!": "Chào gia đình, mình sẽ đến đúng giờ ạ!",
  "?? Gi?m 50K cho d?ch v? V? sinh": "🎁 Giảm 50K cho dịch vụ Vệ sinh",
  "H?t h?n vo 15/07. Nh?n d? s? d?ng ngay!": "Hết hạn vào 15/07. Nhấn để sử dụng ngay!",
  "C?p nh?t ?ng d?ng": "Cập nhật ứng dụng",
  "Phin b?n m?i v?i giao di?n d?p hon v?a ra m?t.": "Phiên bản mới với giao diện đẹp hơn vừa ra mắt.",
  "Chi ti?t d?ch v?": "Chi tiết dịch vụ",
  "Ch?n d?i tc": "Chọn đối tác",
  "Dng th?c hi?n": "Đang thực hiện",
  "Nghi?m thu & Thanh ton": "Nghiệm thu & Thanh toán",
  "xin cho b?n!": "xin chào bạn!",
  "D?ch v? c?a chng ti": "Dịch vụ của chúng tôi",
  "Khm ph & Video": "Khám phá & Video",
  "Gi?i thi?u d?ch v? chu?n 5 sao c?a Siu N?i Tr?": "Giới thiệu dịch vụ chuẩn 5 sao của Siêu Nội Trợ",
  "Gi?m 50K": "Giảm 50K",
  "Cho l?n d?u d?t d?ch v?": "Cho lần đầu đặt dịch vụ",
  "Khuy?n mi": "Khuyến mãi",
  "D?ng gi 50K/gi?": "Đồng giá 50K/giờ",
  "Khung gi? 13:00 - 16:00": "Khung giờ 13:00 - 16:00",
  "Gi? vng": "Giờ vàng",
  "Hon 10%": "Hoàn 10%",
  "Khi qut m QR ngn hng": "Khi quét mã QR ngân hàng",
  "L?ch s? giao d?ch": "Lịch sử giao dịch",
  "Chua c l?ch s? giao d?ch": "Chưa có lịch sử giao dịch",
  "Ch? d?n": "Chờ đến",
  "Dng lm": "Đang làm",
  "Ch? nghi?m thu": "Chờ nghiệm thu",
  "D h?y": "Đã hủy",
  "Hon thnh": "Hoàn thành",
  "D?i tc s? d?n": "Đối tác sẽ đến",
  "D?i tc ph? trch": "Đối tác phụ trách",
  "H?y don": "Hủy đơn",
  "Th?i gian th?c t?": "Thời gian thực tế",
  "Thng bo": "Thông báo",
  "S? d?ng ngay!": "Sử dụng ngay!",
  "Xc th?c danh tnh": "Xác thực danh tính",
  "Gi d?ch v?": "Gói dịch vụ",
  "Th?i gian & D?a di?m": "Thời gian & Địa điểm",
  "Ti?p t?c tm ngu?i": "Tiếp tục tìm người",
  "Dng qut khu v?c": "Đang quét khu vực",
  "d?n lm": "đến làm",
  "dang h?at d?ng": "đang hoạt động",
  "chuy?n d ph?c v?": "chuyến đã phục vụ",
  "Th? Qu T?ng": "Thẻ Quà Tặng",
  "Gi?i thi?u b?n b": "Giới thiệu bạn bè",
  "D?i qu ngay": "Đổi quà ngay",
  "Ph?n thu?ng c?a b?n": "Phần thưởng của bạn",
  "Cu?c g?i an ton": "Cuộc gọi an toàn",
  "G?i di?n": "Gọi điện",
  "Di?m tch l?y": "Điểm tích lũy"
};

for (const [key, value] of Object.entries(replacements)) {
  content = content.replaceAll(key, value);
}

// Some other replacements for simple words
content = content.replaceAll("d?ch v?", "dịch vụ");
content = content.replaceAll("D?ch v?", "Dịch vụ");
content = content.replaceAll(" d? ", " để ");
content = content.replaceAll("s? d?ng", "sử dụng");
content = content.replaceAll("mnh", "mình");
content = content.replaceAll("gi?", "giờ");
content = content.replaceAll(" tc", " tác");
content = content.replaceAll(" c?a", " của");
content = content.replaceAll(" hng", " hàng");

fs.writeFileSync(pagePath, content, 'utf8');
console.log('Fixed Vietnamese text.');
