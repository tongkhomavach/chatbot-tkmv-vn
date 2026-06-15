# Chatbot AI — TongKhoMaVach.VN

Chatbot tư vấn AI **độc lập** (tách khỏi site .com), deploy trên **Vercel** (static + serverless function). Không cần PHP/MySQL.

```
chatbot/
├── api/chat.js              # Serverless function (Node) — gọi AI, đa-provider + fallback
├── public/
│   ├── widget.js            # Widget chat vanilla — nhúng 1 dòng vào site .vn
│   └── index.html           # Trang kiểm thử (noindex)
├── lib/
│   ├── knowledge-base.js    # KB sinh tự động (function import) — KHÔNG sửa tay
│   └── knowledge-base.json  # Bản tham khảo
├── scripts/build-knowledge.mjs  # Sinh KB từ ../data-products.js
├── legacy-react/            # Bản React cũ (giữ để dành, KHÔNG dùng khi deploy)
├── vercel.json
├── package.json
└── .env.example             # Mẫu biến môi trường
```

## 1. ⚠️ Bảo mật trước tiên
Các API key trong `config.php` cũ (Gemini, OpenAI) **đã bị lộ** trong source → **thu hồi và tạo key mới**:
- Gemini: https://aistudio.google.com/apikey
- OpenAI: https://platform.openai.com/api-keys

Key mới **chỉ** đặt trong Vercel Environment Variables, **không** commit lên GitHub.

## 2. Deploy lên Vercel
1. Push thư mục `chatbot/` thành 1 repo GitHub riêng.
2. Vercel → **Add New Project** → import repo. Root Directory = thư mục chatbot.
   Framework Preset: **Other** (không build gì, chỉ static + functions).
3. **Settings → Environment Variables** — thêm (xem `.env.example`):
   - `AI_PROVIDER` = `gemini,openrouter` (liệt kê nhiều = fallback tự động)
   - `GEMINI_API_KEY`, `GEMINI_MODEL` (vd `gemini-2.0-flash`)
   - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (vd `meta-llama/llama-3.3-70b-instruct:free`)
   - `NVIDIA_API_KEY`, `NVIDIA_MODEL` (tùy chọn)
   - `ALLOWED_ORIGINS` = `https://tongkhomavach.vn,https://www.tongkhomavach.vn`
4. Deploy → được domain `xxx.vercel.app` (hoặc gắn domain riêng `chatbot-tkmv.vn`).
5. Mở `https://<domain>/` để test widget; gọi thử `https://<domain>/api/chat`.

## 3. Nhúng vào website .vn
Thêm trước `</body>`:
```html
<script src="https://<domain-vercel>/widget.js" defer></script>
```
Widget **tự nhận** endpoint API từ origin của chính nó — không cần sửa URL trong code.

> Trong dự án .vn, loader đã được gắn sẵn (tắt) trong `script-product.js` và `script-index.js`.
> Sau khi deploy xong: đổi `ENABLE_CHATBOT = false` → `true` và cập nhật `WIDGET_URL` trong 2 file đó.

## 4. Providers AI hỗ trợ (xoay vòng khi hết token)
| Provider | Lấy key tại | Ghi chú |
|----------|-------------|---------|
| `nvidia` | build.nvidia.com | FREE, ổn định (đang dùng chính) |
| `groq` | console.groq.com | **FREE, rất nhanh** (khuyến nghị thêm) |
| `cerebras` | cloud.cerebras.ai | FREE, cực nhanh |
| `mistral` | console.mistral.ai | FREE tier |
| `openrouter` | openrouter.ai | Nhiều model `:free` (hay 429 nếu chưa nạp credit) |
| `gemini` | aistudio.google.com | Free hay 429 |
| `github` | github.com/marketplace/models | FREE với GitHub token |
| `openai` / `anthropic` | — | Trả phí, tùy chọn |

**Cơ chế xoay vòng:** để trống `AI_PROVIDER` → tự dùng MỌI provider có key theo thứ tự trên; provider nào hết token/429 thì **tự rớt sang cái kế tiếp** trong cùng 1 request. Tất cả lỗi → fallback theo từ khóa (không bao giờ "chết"). Càng thêm nhiều key free → càng bền. Muốn ép thứ tự: `AI_PROVIDER=groq,cerebras,nvidia`.

> Mẹo: thêm 2–3 key free (vd NVIDIA + Groq + Cerebras) là gần như không bao giờ hết token đồng thời.

## 5. Cập nhật knowledge base khi thêm sản phẩm
```bash
node scripts/build-knowledge.mjs   # đọc ../data-products.js → sinh lib/knowledge-base.*
git commit -am "update KB" && git push   # Vercel tự deploy lại
```

## 6. Rate limiting
Bản hiện tại không rate-limit phía server (serverless không có filesystem bền). Nếu cần chống lạm dụng:
- Bật **Vercel Firewall / Attack Challenge Mode**, hoặc
- Thêm **Upstash Redis** (free) đếm request theo IP trong `api/chat.js`.
