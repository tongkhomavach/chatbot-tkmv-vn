# Bản React (giữ để dành — KHÔNG dùng khi deploy)

Đây là phiên bản chatbot dạng **React app full-page** từ site .com cũ
(`app.js` + `components/` + `utils/chatAgent.js`).

Bản đang dùng cho .vn là **widget vanilla** ở `../public/widget.js` + backend `../api/chat.js`.

Giữ thư mục này để tham khảo / tái sử dụng sau (ProductCard, ProductComparison, ContactForm...).
Nếu muốn dùng bản React, cần:
- React + ReactDOM (CDN hoặc bundler) + Babel cho JSX
- Sửa endpoint gọi API trỏ về `/api/chat` (serverless mới), bỏ phụ thuộc backend PHP .com.
