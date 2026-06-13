// Chatbot AI Agent - Tổng Kho Mã Vạch
// Gọi PHP API backend để lấy phản hồi AI

const CHATBOT_API_URL = '/chatbot-ai-tkmv/api.php';

// Contact information
const contactInfo = "Để biết giá cả chính xác, vui lòng liên hệ hotline/Zalo 0903183592 hoặc email sales@tongkhomavach.com";

// Product search URL helper
function buildProductSearchUrl(keyword) {
  return 'https://www.tongkhomavach.com/search.php?search_query=' + encodeURIComponent(keyword);
}

async function createChatAgent(userMessage, chatHistory) {
  try {
    // Parse chat history
    let history = [];
    try {
      history = typeof chatHistory === 'string' ? JSON.parse(chatHistory) : chatHistory;
    } catch (e) {
      history = [];
    }

    // Call PHP API
    const response = await fetch(CHATBOT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMessage,
        history: Array.isArray(history) ? history.slice(-10) : []
      })
    });

    const data = await response.json();

    if (data.success && data.response) {
      return data.response;
    }

    // If API returns error, use fallback
    return data.response || getFallbackResponse(userMessage);

  } catch (error) {
    console.warn('Chatbot API error, using fallback:', error);
    return getFallbackResponse(userMessage);
  }
}

function getFallbackResponse(message) {
  const text = message.toLowerCase();

  if (/xin chào|hello|chào|hi\b/.test(text)) {
    return "Xin chào! Em là AI Assistant của Tổng Kho Mã Vạch. Em có thể hỗ trợ tư vấn về máy đọc mã vạch, hệ thống POS, máy in nhãn và giấy decal. Anh/chị muốn tìm hiểu về sản phẩm nào ạ?";
  }

  if (/mã vạch|barcode|đọc mã|scanner/.test(text)) {
    return "Tổng Kho Mã Vạch có đa dạng máy đọc mã vạch:\n\n• Zebra - DS2208, DS4608, LS2208\n• Honeywell - Voyager, Xenon\n• Datalogic - QuickScan, Gryphon\n\n🔗 Xem sản phẩm: " + buildProductSearchUrl('may doc ma vach') + "\n\n" + contactInfo;
  }

  if (/pos|máy tính tiền|thu ngân/.test(text)) {
    return "Hệ thống POS tại TKMV bao gồm máy tính tiền cảm ứng, phần mềm quản lý, máy in hóa đơn nhiệt.\n\n🔗 Xem sản phẩm: " + buildProductSearchUrl('pos') + "\n\n" + contactInfo;
  }

  if (/nhãn|decal|in nhãn|label|ribbon/.test(text)) {
    return "Chúng em cung cấp đầy đủ máy in nhãn mã vạch, giấy decal các loại, ribbon mực in.\n\n🔗 Xem sản phẩm: " + buildProductSearchUrl('decal') + "\n\n" + contactInfo;
  }

  if (/giá|bao nhiêu|chi phí|báo giá/.test(text)) {
    return "Để nhận báo giá chính xác:\n\n📞 Hotline/Zalo: 0903.183.592\n📧 Email: sales@tongkhomavach.com\n🌐 Website: https://tongkhomavach.com";
  }

  if (/liên hệ|hotline|email|contact|địa chỉ/.test(text)) {
    return "Thông tin liên hệ Tổng Kho Mã Vạch:\n\n📞 Hotline/Zalo: 0903.183.592\n📧 Email: sales@tongkhomavach.com\n🌐 Website: https://tongkhomavach.com\n\n📍 HCM: P.301, K300, Q.Tân Bình\n📍 Đà Nẵng: P.103, Lapaz Building\n📍 Hà Nội: F13, 13 ngõ 68 Quan Nhân";
  }

  return "Cảm ơn anh/chị đã liên hệ! Em có thể hỗ trợ tư vấn về máy đọc mã vạch, máy in nhãn, hệ thống POS, giấy decal. Anh/chị mô tả nhu cầu cụ thể hơn nhé, hoặc liên hệ trực tiếp hotline 0903.183.592 ạ!";
}
