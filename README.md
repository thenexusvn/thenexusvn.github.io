# Nexus

Siêu ứng dụng cho mọi người, gói trong một trang web tĩnh:

- **Altas**: trợ lý AI
- **CourtDraft**: tạo trận, chia đội
- **TheArena**: game chơi ngay trên trình duyệt: Solaria (thế giới mở), Rim Rush (bóng rổ 3D), Bàn Số 13 / Table 13 (kinh dị 3D) và Desky (10 game nhỏ)
- **CommsHub**: chat theo kênh
- **Loopy**: video của cộng đồng

Có đủ tiếng Việt và tiếng Anh.

## Chạy

Mở `index.html`, hoặc xem bản trên GitHub Pages. Khi chưa nối Firebase, dữ liệu chỉ lưu trên trình duyệt đang dùng.

## Đăng nhập Google và lưu dữ liệu theo tài khoản

1. Làm theo `HUONG-DAN-FIREBASE.txt` để tạo dự án Firebase (miễn phí).
2. Dán cấu hình vào `firebase-config.js`.
3. Thêm `<tên-github>.github.io` vào **Authorized domains** của Firebase.

Sau đó tiến độ game và đồ đã mua đi theo tài khoản Google, đăng nhập trên máy nào cũng có.

## File

| File | Nội dung |
|---|---|
| `index.html` | Toàn bộ app |
| `city.js` | Game Solaria |
| `hoops.js` | Game Rim Rush |
| `table13.js`, `t13/` | Game Bàn Số 13 (Table 13) |
| `desky.js` | Game Desky |
| `firebase-config.js` | Cấu hình Firebase và Cloudinary |
| `firestore.rules` | Luật bảo mật dán vào Firebase |
| `tools/` | Script hỗ trợ lúc phát triển |
