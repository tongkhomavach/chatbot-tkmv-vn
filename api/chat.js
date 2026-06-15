/**
 * Chatbot AI API — Vercel Serverless Function (Node.js)
 * Endpoint: POST /api/chat   Body: { message, history:[{text,isBot}] }
 * Trả về:   { success, response, provider, timestamp }
 *
 * Key đọc TỪ Environment Variables (process.env) — KHÔNG hard-code.
 * Hỗ trợ nhiều provider + fallback: AI_PROVIDER="gemini,openrouter,nvidia"
 */
import KB from '../lib/knowledge-base.js';

const MAX_HISTORY = 10;
const MAX_MSG_LEN = 2000;
const MAX_TOKENS = parseInt(process.env.MAX_TOKENS || '1024', 10);

// Provider hỗ trợ + biến env chứa key. Thứ tự = ưu tiên khi auto-detect (free/nhanh/ổn định trước).
const KEY_ENV = {
  nvidia: 'NVIDIA_API_KEY', groq: 'GROQ_API_KEY', cerebras: 'CEREBRAS_API_KEY',
  mistral: 'MISTRAL_API_KEY', openrouter: 'OPENROUTER_API_KEY', gemini: 'GEMINI_API_KEY',
  github: 'GITHUB_MODELS_TOKEN', openai: 'OPENAI_API_KEY', anthropic: 'ANTHROPIC_API_KEY'
};
const PROVIDER_ORDER = ['nvidia', 'groq', 'cerebras', 'mistral', 'openrouter', 'gemini', 'github', 'openai', 'anthropic'];

// ===================== CORS =====================
function allowedOrigins() {
  return (process.env.ALLOWED_ORIGINS ||
    'https://tongkhomavach.vn,https://www.tongkhomavach.vn,http://localhost:3000')
    .split(',').map(s => s.trim()).filter(Boolean);
}

function setCors(req, res) {
  const origin = req.headers.origin || '';
  const list = allowedOrigins();
  res.setHeader('Access-Control-Allow-Origin', list.includes(origin) ? origin : list[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// ===================== HANDLER =====================
export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === 'OPTIONS') { res.status(204).end(); return; }

  // GET = chẩn đoán cấu hình (chỉ báo CÓ/KHÔNG key, KHÔNG lộ giá trị)
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      AI_PROVIDER: process.env.AI_PROVIDER || '(unset → auto-detect theo key)',
      auto_order: PROVIDER_ORDER.filter(p => process.env[KEY_ENV[p]]),
      keys_present: Object.fromEntries(
        PROVIDER_ORDER.map(p => [p, !!process.env[KEY_ENV[p]]])
      )
    });
  }

  if (req.method !== 'POST') { return json(res, 405, false, 'Method not allowed'); }

  // Parse body (Vercel tự parse JSON, nhưng phòng trường hợp string)
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  if (!body || !body.message || !String(body.message).trim()) {
    return json(res, 400, false, 'Tin nhắn không hợp lệ.');
  }

  const userMessage = String(body.message).trim().slice(0, MAX_MSG_LEN);
  const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY) : [];

  const systemPrompt = buildSystemPrompt(KB, userMessage);

  // Danh sách provider: lấy từ AI_PROVIDER nếu có; nếu trống → tự dùng MỌI provider
  // đang có key, theo thứ tự ưu tiên (free & nhanh & ổn định trước). Provider nào
  // hết token/429 sẽ tự rớt sang cái kế tiếp = xoay vòng.
  let providers = (process.env.AI_PROVIDER || '')
    .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (providers.length === 0) {
    providers = PROVIDER_ORDER.filter(p => process.env[KEY_ENV[p]]);
    if (providers.length === 0) providers = ['gemini'];
  }

  const attempts = [];
  for (const provider of providers) {
    try {
      const text = await callProvider(provider, systemPrompt, userMessage, history);
      if (text && text.trim()) {
        return json(res, 200, true, text.trim(), provider);
      }
      attempts.push({ provider, error: 'empty response' });
    } catch (e) {
      attempts.push({ provider, error: e.message });
      console.error(`[chatbot] provider "${provider}" failed:`, e.message);
    }
  }

  // Tất cả provider lỗi → fallback theo từ khóa (luôn trả 200 để widget hiển thị)
  console.error('[chatbot] all providers failed:', JSON.stringify(attempts));
  const payload = {
    success: true,
    response: getFallbackResponse(userMessage),
    provider: 'fallback',
    timestamp: new Date().toTimeString().slice(0, 8)
  };
  if (body.debug) payload.attempts = attempts; // chỉ trả chi tiết lỗi khi {"debug":true}
  return res.status(200).json(payload);
}

function json(res, code, success, response, provider) {
  res.status(code).json({
    success,
    response,
    provider: provider || null,
    timestamp: new Date().toTimeString().slice(0, 8)
  });
}

// ===================== RETRIEVAL =====================
// Bỏ dấu tiếng Việt để so khớp (memor, máy, in...)
function deburr(s) {
  return (s || '').toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}
// Chọn ~N sản phẩm liên quan nhất tới câu hỏi (thay vì gửi cả 259)
const STOPWORDS = new Set(['may', 'va', 'co', 'cho', 'toi', 'ban', 'can', 'tu', 'van',
  'gia', 'la', 'khong', 'hang', 'cua', 'cai', 'nao', 'the', 'duoc', 'minh', 'xin',
  'muon', 'mua', 'tim', 'loai', 'gium', 'giup', 'em', 'anh', 'chi', 'shop']);
function pickRelevantProducts(kb, message, n = 24) {
  const all = kb.products || [];
  const q = [...new Set(deburr(message).split(/[^a-z0-9]+/)
    .filter(w => w.length >= 2 && !STOPWORDS.has(w)))];
  if (!q.length) return (kb.featured_products || all).slice(0, n);
  const scored = all.map(p => {
    const name = deburr(p.name), specs = deburr(p.specs), cat = deburr(p.category);
    let s = 0;
    for (const w of q) {
      if (name.includes(w)) s += 3;
      if (specs.includes(w)) s += 1;
      if (cat.includes(w)) s += 1;
    }
    return { p, s };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  let list = scored.slice(0, n).map(x => x.p);
  if (list.length < 8) {
    const extra = (kb.featured_products || []).filter(f => !list.some(l => l.url === f.url));
    list = list.concat(extra).slice(0, Math.max(n, 12));
  }
  return list;
}

// ===================== SYSTEM PROMPT =====================
function buildSystemPrompt(kb, userMessage) {
  const c = kb.company;
  const cats = (kb.categories || []).map(x => `- ${x.name} (${x.count} sản phẩm)`).join('\n');

  // Chỉ đưa sản phẩm LIÊN QUAN tới câu hỏi (prompt gọn → nhanh & rẻ hơn)
  const relevant = pickRelevantProducts(kb, userMessage);
  const prods = relevant
    .map(p => `• ${p.name}${p.specs ? ' — ' + p.specs : ''} → ${p.url}`)
    .join('\n');

  const faqs = (kb.faqs || []).map(f => `Hỏi: ${f.q}\nĐáp: ${f.a}`).join('\n\n');

  return `Bạn là "${c.name} AI Assistant" — nhân viên tư vấn bán hàng chuyên nghiệp của Tổng Kho Mã Vạch (${c.website}).

## THÔNG TIN CÔNG TY
- Tên: ${c.full_name}
- Website: ${c.website}
- Hotline: ${c.hotline} (HCM/Đà Nẵng), ${c.hotline_hn} (Hà Nội)
- Zalo: ${c.zalo} | Email: ${c.email}
- Mô tả: ${c.description}
- Văn phòng: ${c.offices.map(o => `${o.city} (${o.address}, ${o.hotline})`).join(' | ')}

## NHÓM SẢN PHẨM
${cats}

## SẢN PHẨM LIÊN QUAN NHẤT TỚI CÂU HỎI (dùng để tư vấn & dẫn link CHÍNH XÁC; tổng kho còn ${kb.product_count || 'nhiều'} sản phẩm tại ${c.website})
${prods}

## CÂU HỎI THƯỜNG GẶP
${faqs}

## QUY TẮC BẮT BUỘC
1. CHỈ tư vấn dựa trên danh sách sản phẩm ở trên + kiến thức ngành mã vạch/POS/kiểm kho. KHÔNG bịa sản phẩm, giá, thông số.
2. Khi giới thiệu một sản phẩm cụ thể, LUÔN kèm đúng link sản phẩm lấy từ danh sách trên (không tự chế URL).
3. Khi khách hỏi GIÁ: hướng dẫn liên hệ hotline ${c.hotline}, Zalo ${c.zalo} hoặc email ${c.email} để nhận báo giá tốt nhất.
4. Nếu không có sản phẩm phù hợp trong danh sách, đề nghị khách liên hệ hotline để được tư vấn thêm.
5. Trả lời tiếng Việt, ngắn gọn, dễ đọc, dùng gạch đầu dòng khi liệt kê.
6. Kết thúc bằng một câu hỏi gợi mở hoặc lời mời hỗ trợ thêm.
7. Câu hỏi ngoài lĩnh vực mã vạch/POS/kho: lịch sự từ chối và hướng về sản phẩm.

## PHONG CÁCH
- Xưng "em" (nhân viên), gọi khách "anh/chị". Thân thiện, nhiệt tình, chuyên nghiệp. Dùng emoji vừa phải.`;
}

// ===================== PROVIDER ROUTER =====================
function callProvider(provider, systemPrompt, userMessage, history) {
  switch (provider) {
    case 'gemini': return callGemini(systemPrompt, userMessage, history);
    case 'anthropic': return callAnthropic(systemPrompt, userMessage, history);
    case 'openrouter':
      return callOpenRouter(systemPrompt, userMessage, history);
    case 'nvidia':
      return callOpenAICompatible({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        apiKey: process.env.NVIDIA_API_KEY,
        model: process.env.NVIDIA_MODEL || 'meta/llama-3.1-70b-instruct'
      }, systemPrompt, userMessage, history);
    case 'groq': // Groq Cloud — free, rất nhanh
      return callOpenAICompatible({
        url: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: process.env.GROQ_API_KEY,
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
      }, systemPrompt, userMessage, history);
    case 'cerebras': // Cerebras — free, cực nhanh
      return callOpenAICompatible({
        url: 'https://api.cerebras.ai/v1/chat/completions',
        apiKey: process.env.CEREBRAS_API_KEY,
        model: process.env.CEREBRAS_MODEL || 'llama-3.3-70b'
      }, systemPrompt, userMessage, history);
    case 'mistral': // Mistral La Plateforme — free tier
      return callOpenAICompatible({
        url: 'https://api.mistral.ai/v1/chat/completions',
        apiKey: process.env.MISTRAL_API_KEY,
        model: process.env.MISTRAL_MODEL || 'mistral-small-latest'
      }, systemPrompt, userMessage, history);
    case 'github': // GitHub Models — free với GitHub token
      return callOpenAICompatible({
        url: 'https://models.inference.ai.azure.com/chat/completions',
        apiKey: process.env.GITHUB_MODELS_TOKEN,
        model: process.env.GITHUB_MODEL || 'gpt-4o-mini'
      }, systemPrompt, userMessage, history);
    case 'openai':
    default:
      return callOpenAICompatible({
        url: 'https://api.openai.com/v1/chat/completions',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
      }, systemPrompt, userMessage, history);
  }
}

function msgText(m) { return m && (m.text || m.message) || ''; }

// OpenRouter: thử lần lượt nhiều model free (model nào rảnh thì dùng)
async function callOpenRouter(systemPrompt, userMessage, history) {
  const models = (process.env.OPENROUTER_MODEL ||
    'google/gemini-2.0-flash-exp:free,meta-llama/llama-3.3-70b-instruct:free,mistralai/mistral-small-3.2-24b-instruct:free,deepseek/deepseek-chat-v3-0324:free'
  ).split(',').map(s => s.trim()).filter(Boolean);
  let lastErr = null;
  for (const model of models) {
    try {
      return await callOpenAICompatible({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: process.env.OPENROUTER_API_KEY,
        model,
        extraHeaders: { 'HTTP-Referer': 'https://tongkhomavach.vn', 'X-Title': 'TongKhoMaVach Chatbot' }
      }, systemPrompt, userMessage, history);
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('OpenRouter: no model available');
}

async function fetchWithTimeout(url, opts, ms = 45000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); }
  finally { clearTimeout(t); }
}

// ===================== GEMINI (native) =====================
async function callGemini(systemPrompt, userMessage, history) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  const contents = history.map(m => ({
    role: m.isBot ? 'model' : 'user',
    parts: [{ text: msgText(m) }]
  }));
  contents.push({ role: 'user', parts: [{ text: userMessage }] });

  const payload = {
    contents,
    systemInstruction: { parts: [{ text: systemPrompt }] },
    generationConfig: { temperature: 0.7, maxOutputTokens: Math.max(MAX_TOKENS, 2048), topP: 0.95 }
  };
  if (model.includes('preview') || model.includes('thinking')) {
    payload.generationConfig.thinkingConfig = { thinkingBudget: 1024 };
  }
  const apiVer = model.includes('preview') ? 'v1alpha' : 'v1beta';
  const url = `https://generativelanguage.googleapis.com/${apiVer}/models/${model}:generateContent?key=${key}`;

  const r = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`Gemini HTTP ${r.status}: ${JSON.stringify(data).slice(0, 300)}`);

  const parts = data?.candidates?.[0]?.content?.parts || [];
  for (const p of parts) if (p.text && !p.thought) return p.text;
  for (const p of [...parts].reverse()) if (p.text) return p.text;
  throw new Error('Gemini: empty response');
}

// ===================== OPENAI-COMPATIBLE (OpenRouter / NVIDIA / OpenAI) =====================
async function callOpenAICompatible({ url, apiKey, model, extraHeaders = {} }, systemPrompt, userMessage, history) {
  if (!apiKey) throw new Error(`${url}: API key missing`);

  const messages = [{ role: 'system', content: systemPrompt }];
  for (const m of history) messages.push({ role: m.isBot ? 'assistant' : 'user', content: msgText(m) });
  messages.push({ role: 'user', content: userMessage });

  const r = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}`, ...extraHeaders },
    body: JSON.stringify({ model, messages, max_tokens: MAX_TOKENS, temperature: 0.7 })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${JSON.stringify(data).slice(0, 300)}`);

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI-compatible: empty response');
  return text;
}

// ===================== ANTHROPIC =====================
async function callAnthropic(systemPrompt, userMessage, history) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY missing');
  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';

  const messages = history.map(m => ({ role: m.isBot ? 'assistant' : 'user', content: msgText(m) }));
  messages.push({ role: 'user', content: userMessage });

  const r = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: MAX_TOKENS, system: systemPrompt, messages })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`Anthropic HTTP ${r.status}: ${JSON.stringify(data).slice(0, 300)}`);

  const text = data?.content?.[0]?.text;
  if (!text) throw new Error('Anthropic: empty response');
  return text;
}

// ===================== FALLBACK (keyword) =====================
function getFallbackResponse(message) {
  const t = message.toLowerCase();
  const c = KB.company;
  const contact = `📞 Hotline/Zalo: ${c.hotline}\n📧 Email: ${c.email}\n🌐 Website: ${c.website}`;

  if (/xin chào|hello|chào|hi\b/.test(t))
    return `Xin chào anh/chị! 👋 Em là AI Assistant của Tổng Kho Mã Vạch. Em hỗ trợ tư vấn:\n• Máy quét mã vạch\n• Máy in tem nhãn mã vạch\n• Máy kiểm kho (PDA)\n• Máy in hóa đơn, decal, ribbon\n\nAnh/chị quan tâm sản phẩm nào ạ?`;
  if (/kiểm kho|pda|kiểm kê|data collector/.test(t))
    return `Tổng Kho Mã Vạch có nhiều dòng máy kiểm kho (PDA) Android: Zebra, Honeywell, Datalogic, Urovo, Meferi...\n\n🔗 Xem tại: ${c.website}\n\nĐể được tư vấn cấu hình phù hợp:\n${contact}`;
  if (/mã vạch|barcode|đọc mã|quét|scanner/.test(t))
    return `TKMV cung cấp máy quét mã vạch 1D/2D từ Zebra, Honeywell, Datalogic...\n\n🔗 Xem tại: ${c.website}\n\nTư vấn & báo giá:\n${contact}`;
  if (/in tem|in nhãn|in mã vạch|máy in|tsc|decal|ribbon|label/.test(t))
    return `TKMV có đầy đủ máy in tem nhãn mã vạch (TSC, Zebra, Godex), giấy decal & ribbon mực in các loại.\n\n🔗 Xem tại: ${c.website}\n\nLiên hệ tư vấn:\n${contact}`;
  if (/giá|bao nhiêu|chi phí|báo giá|price/.test(t))
    return `Để nhận báo giá chính xác và ưu đãi tốt nhất, anh/chị vui lòng liên hệ:\n\n${contact}\n\nĐội ngũ tư vấn sẽ hỗ trợ chọn sản phẩm phù hợp nhu cầu và ngân sách ạ!`;
  if (/liên hệ|hotline|email|contact|địa chỉ|ở đâu/.test(t))
    return `Thông tin liên hệ Tổng Kho Mã Vạch:\n\n${contact}\n\n📍 HCM: ${c.offices[0].address}\n📍 Đà Nẵng: ${c.offices[1].address} (${c.offices[1].hotline})\n📍 Hà Nội: ${c.offices[2].address}\n\nAnh/chị cần hỗ trợ gì thêm ạ?`;

  return `Cảm ơn anh/chị đã liên hệ! Em hỗ trợ tư vấn:\n• Máy quét mã vạch\n• Máy in tem nhãn\n• Máy kiểm kho (PDA)\n• Máy in hóa đơn, decal, ribbon\n\nAnh/chị mô tả nhu cầu cụ thể hơn, hoặc liên hệ trực tiếp:\n${contact}`;
}
