/**
 * Build Knowledge Base cho Chatbot TKMV (.vn)
 * ------------------------------------------------------------
 * Đọc danh sách sản phẩm từ ../../data-products.js (site .vn tĩnh)
 * và sinh ra:
 *   - lib/knowledge-base.js   (ESM, function import trực tiếp — luôn được bundle)
 *   - lib/knowledge-base.json (bản tham khảo, người đọc được)
 *
 * Chạy:  node scripts/build-knowledge.mjs
 * (chạy lại mỗi khi data-products.js thay đổi)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// Đường dẫn tới data-products.js của site .vn (mặc định: thư mục cha của chatbot/)
const DATA_PRODUCTS = process.env.DATA_PRODUCTS_PATH
  || resolve(ROOT, '..', 'data-products.js');

const SITE = 'https://tongkhomavach.vn';

// ---- 1. Parse data-products.js (dạng: const productData = [ ... ];) ----
function loadProducts(path) {
  const txt = readFileSync(path, 'utf8');
  const json = txt
    .replace(/^\s*(?:const|var|let)\s+productData\s*=\s*/, '')
    .replace(/;\s*$/, '')
    .trim();
  return JSON.parse(json);
}

// ---- 2. Thông tin công ty (cố định cho .vn) ----
const company = {
  name: 'Tổng Kho Mã Vạch (TKMV)',
  full_name: 'Công Ty TNHH Tổng Kho Mã Vạch',
  website: SITE,
  hotline: '0903.183.592',
  hotline_hn: '0988.937.913',
  email: 'sales@tongkhomavach.com',
  zalo: '0903183592',
  description: 'Chuyên cung cấp thiết bị mã vạch, máy in tem nhãn, máy quét mã vạch, máy kiểm kho (PDA), hệ thống POS, giấy decal và ribbon mực in. Hàng chính hãng, bảo hành đầy đủ, giao hàng toàn quốc.',
  offices: [
    { city: 'TP. Hồ Chí Minh', address: 'Tầng 12, Toà nhà Hải Âu, 39B Trường Sơn, P.Tân Sơn Nhất, TP.HCM', hotline: '0903.183.592' },
    { city: 'Đà Nẵng', address: 'Lapaz Building, 10 Nguyễn Chí Thanh, Đà Nẵng', hotline: '0988.937.913' },
    { city: 'Hà Nội', address: '68 Quan Nhân - Trung Hòa - Q.Cầu Giấy', hotline: '0903.183.592' }
  ],
  services: [
    'Tư vấn giải pháp mã vạch & kiểm kho',
    'Cung cấp thiết bị chính hãng',
    'Bảo hành và sửa chữa',
    'Hỗ trợ kỹ thuật, cài đặt phần mềm',
    'Giao hàng toàn quốc, miễn phí vận chuyển'
  ]
};

// ---- 3. FAQ ----
const faqs = [
  { q: 'Làm sao chọn máy quét mã vạch phù hợp?', a: 'Cửa hàng nhỏ nên dùng máy cầm tay có dây (tiết kiệm); kho hàng dùng máy không dây; quầy thu ngân nên dùng máy đặt bàn. Mã 1D dùng máy 1D, có QR/DataMatrix nên chọn máy 2D. Liên hệ 0903.183.592 để được tư vấn.' },
  { q: 'Máy kiểm kho (PDA) khác máy quét thường thế nào?', a: 'Máy kiểm kho (PDA) là máy tính cầm tay chạy Android, vừa quét mã vừa cài phần mềm quản lý kho, có màn hình & pin lớn — phù hợp kiểm kê, bán hàng lưu động, giao nhận. Máy quét thường chỉ quét và truyền về máy tính.' },
  { q: 'Chính sách bảo hành ra sao?', a: 'Sản phẩm bảo hành theo chính sách hãng, thường 12–24 tháng. TKMV hỗ trợ bảo hành & kỹ thuật tại 3 văn phòng HCM, Đà Nẵng, Hà Nội.' },
  { q: 'Có giao hàng toàn quốc không?', a: 'Có. TKMV giao hàng toàn quốc, miễn phí vận chuyển.' },
  { q: 'Muốn nhận báo giá thì làm sao?', a: 'Vui lòng liên hệ hotline/Zalo 0903.183.592 hoặc email sales@tongkhomavach.com để nhận báo giá tốt nhất và ưu đãi.' }
];

// ---- 4. Build ----
const products = loadProducts(DATA_PRODUCTS);

const kbProducts = products.map(p => ({
  name: p.name,
  category: p.category || '',
  badge: p.badge || '',
  specs: Array.isArray(p.specs) ? p.specs.join(' · ') : '',
  url: p.url ? `${SITE}/${p.url}` : SITE
}));

// Gom theo nhóm để dễ tra cứu
const categories = [...new Set(kbProducts.map(p => p.category))].filter(Boolean).map(name => ({
  name,
  count: kbProducts.filter(p => p.category === name).length
}));

// Sản phẩm nổi bật = có badge
const featured = kbProducts.filter(p => p.badge).slice(0, 40);

const knowledge = {
  company,
  categories,
  product_count: kbProducts.length,
  products: kbProducts,
  featured_products: featured,
  faqs,
  last_updated: new Date().toISOString().slice(0, 10)
};

// ---- 5. Ghi file ----
const libDir = join(ROOT, 'lib');
mkdirSync(libDir, { recursive: true });

const jsonStr = JSON.stringify(knowledge, null, 2);
writeFileSync(join(libDir, 'knowledge-base.json'), jsonStr, 'utf8');
writeFileSync(
  join(libDir, 'knowledge-base.js'),
  '// AUTO-GENERATED bởi scripts/build-knowledge.mjs — KHÔNG sửa tay.\n' +
  '// Chạy lại: node scripts/build-knowledge.mjs\n' +
  'export default ' + jsonStr + ';\n',
  'utf8'
);

console.log('✓ Knowledge base built');
console.log('  - Sản phẩm:', kbProducts.length);
console.log('  - Nhóm:', categories.length);
console.log('  - Nổi bật:', featured.length);
console.log('  - Nguồn:', DATA_PRODUCTS);
console.log('  - Xuất: lib/knowledge-base.js + lib/knowledge-base.json');
