/* Dán cấu hình Firebase của bạn vào đây (Firebase console > Project settings > Your apps > Web app > SDK setup and configuration > Config).
   Để trống (null) thì app chạy ở chế độ ngoại tuyến: dữ liệu chỉ lưu trong trình duyệt đang dùng. Xem HUONG-DAN-FIREBASE.txt. */
window.NEXUS_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCzABiZ__kL-SoTBRSqm7E119AHHWiQfPk",
  authDomain: "nexus-4012e.firebaseapp.com",
  projectId: "nexus-4012e",
  storageBucket: "nexus-4012e.firebasestorage.app",
  messagingSenderId: "240483465870",
  appId: "1:240483465870:web:15559312f4d6f68344e7df",
  databaseURL: "https://nexus-4012e-default-rtdb.asia-southeast1.firebasedatabase.app"   // Realtime Database cho Nexus City Multiplayer (Singapore)
};
/* Tài khoản quản trị: đọc được đánh giá ở trang #admin. Nhớ sửa cả danh sách trong firestore.rules (hàm isAdmin). */
window.NEXUS_ADMIN_EMAILS = ["nguyenphucvy08@gmail.com"];
/* Nơi lưu video cho Loopy (Cloudinary, miễn phí). Xem bước 7 trong HUONG-DAN-FIREBASE.txt. */
window.NEXUS_VIDEO_UPLOAD = { cloudName: "znot6i1w", uploadPreset: "loopy_unsigned" };   // Cloudinary: preset unsigned, lưu vào thư mục loopy
window.NEXUS_TURN = { servers: [{ urls: ["turn:free.expressturn.com:3478", "turn:free.expressturn.com:3478?transport=tcp"], username: "000000002112608645", credential: "5vvXS1h1Ktw07WbVb5nLRFH0rKw=" }], url: "https://thenexusvn.metered.live/api/v1/turn/credentials?apiKey=32c1b77fbafb4c6b2c6c18b5cdbb0c81ebfa" };   // Gọi điện CommsHub: link lấy máy chủ TURN miễn phí của Metered (https://<tên-app>.metered.live/api/v1/turn/credentials?apiKey=...). Để trống thì chỉ gọi được khi mạng không chặn.
/* Chuyển khoản trong Cửa hàng game: mã ngân hàng (VD "MB", "VCB", "TCB", "ACB"), số tài khoản và tên chủ tài khoản (không dấu). Để trống acc thì chỉ nhận tiền mặt. */
window.NEXUS_BANK = { bank: "", acc: "", name: "" };
/* Chỉ cho email trường đăng video, VD "@truong.edu.vn". Để trống "" thì ai có tài khoản cũng đăng được. */
window.NEXUS_SCHOOL_EMAIL_DOMAIN = "";

// The 7-Vault AI server (folder ai-server/, deployed on Vercel). Paste its address here, e.g. "https://nexus-ai.vercel.app". Empty = AI shows "being set up".
window.NEXUS_AI_URL = "";
/* Ví dụ:
window.NEXUS_FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "ten-du-an.firebaseapp.com",
  projectId: "ten-du-an",
  appId: "1:123456789:web:abcdef"
};
*/
