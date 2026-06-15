/**
 * TKMV Chatbot Widget — TongKhoMaVach.VN
 *
 * Nhúng 1 dòng vào site .vn:
 *   <script src="https://<domain-vercel>/widget.js" defer></script>
 *
 * - Tự suy ra endpoint API từ origin của chính file widget.js (không cần sửa URL).
 *   Có thể override: window.TKMV_CHATBOT_CONFIG = { apiUrl: '...' } TRƯỚC khi load script.
 * - Vị trí xếp chồng dọc: nút chat dưới cùng, KHÔNG đè nút Zalo nổi / sticky footer mobile.
 */
(function () {
  'use strict';
  if (window.__tkmvChatLoaded) return;
  window.__tkmvChatLoaded = true;

  // ===== Tự suy ra API endpoint từ origin của widget.js =====
  function resolveApiUrl() {
    var override = (window.TKMV_CHATBOT_CONFIG && window.TKMV_CHATBOT_CONFIG.apiUrl);
    if (override) return override;
    try {
      var s = document.currentScript;
      if (!s) {
        var all = document.getElementsByTagName('script');
        for (var i = all.length - 1; i >= 0; i--) {
          if (all[i].src && all[i].src.indexOf('widget.js') !== -1) { s = all[i]; break; }
        }
      }
      if (s && s.src) return new URL(s.src).origin + '/api/chat';
    } catch (e) {}
    return '/api/chat';
  }

  var USER = (window.TKMV_CHATBOT_CONFIG || {});
  var CONFIG = {
    apiUrl: resolveApiUrl(),
    botName: USER.botName || 'TKMV Assistant',
    welcomeMessage: USER.welcomeMessage || 'Xin chào anh/chị! 👋 Em là AI Assistant của Tổng Kho Mã Vạch.\n\nEm có thể hỗ trợ tư vấn về:\n• Máy quét mã vạch\n• Máy in tem nhãn mã vạch\n• Máy kiểm kho (PDA)\n• Máy in hóa đơn, decal, ribbon\n\nAnh/chị cần tìm hiểu sản phẩm nào ạ?',
    quickQuestions: USER.quickQuestions || [
      'Tư vấn máy quét mã vạch cho cửa hàng',
      'Máy kiểm kho PDA cho kho hàng',
      'Máy in tem nhãn mã vạch',
      'Thông tin liên hệ'
    ],
    primaryColor: USER.primaryColor || '#0068ff',
    position: USER.position || 'right'
  };

  var state = { isOpen: false, isLoading: false, messages: [], messageId: 0 };

  // ===== STYLES =====
  function injectStyles() {
    var pos = CONFIG.position, color = CONFIG.primaryColor;
    var css = '\
    #tkmv-chatbot-widget *, #tkmv-chatbot-widget *::before, #tkmv-chatbot-widget *::after { box-sizing: border-box; margin: 0; padding: 0; border: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }\
    #tkmv-chatbot-widget { position: fixed; bottom: 24px; ' + pos + ': 22px; z-index: 2147482000; font-size: 14px; line-height: 1.5; }\
    /* ===== Toggle (liquid glass) ===== */\
    #tkmv-chat-toggle { width: 60px; height: 60px; border-radius: 50%; background: linear-gradient(135deg, #2b8bff, ' + color + '); cursor: pointer; box-shadow: 0 10px 28px rgba(0,104,255,0.45), inset 0 1px 1px rgba(255,255,255,0.45); display: flex; align-items: center; justify-content: center; transition: transform .3s cubic-bezier(.2,.8,.2,1), box-shadow .3s; position: relative; }\
    #tkmv-chat-toggle:hover { transform: translateY(-3px) scale(1.06); box-shadow: 0 16px 36px rgba(0,104,255,0.55), inset 0 1px 1px rgba(255,255,255,0.5); }\
    #tkmv-chat-toggle svg { width: 28px; height: 28px; fill: #fff; filter: drop-shadow(0 1px 2px rgba(0,0,0,.15)); }\
    #tkmv-chat-toggle.open svg.chat-icon { display: none; }\
    #tkmv-chat-toggle.open svg.close-icon { display: block; }\
    #tkmv-chat-toggle svg.close-icon { display: none; }\
    #tkmv-chat-toggle::before { content: ""; position: absolute; inset: 0; border-radius: 50%; background: ' + color + '; opacity: 0; animation: tkmv-pulse 2.2s infinite; z-index:-1; }\
    #tkmv-chat-toggle.open::before { animation: none; }\
    @keyframes tkmv-pulse { 0% { transform: scale(1); opacity: .35; } 100% { transform: scale(1.55); opacity: 0; } }\
    /* ===== Window (liquid glass) ===== */\
    #tkmv-chat-window { display: none; position: absolute; bottom: 76px; ' + pos + ': 0; width: 384px; max-width: calc(100vw - 32px); height: 540px; max-height: calc(100vh - 120px); border-radius: 26px; overflow: hidden; flex-direction: column; background: rgba(255,255,255,0.72); -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%); box-shadow: 0 24px 70px rgba(8,22,58,0.30), 0 2px 10px rgba(8,22,58,0.12); animation: tkmv-slideUp .35s cubic-bezier(.2,.8,.2,1); }\
    #tkmv-chat-window.visible { display: flex; }\
    @keyframes tkmv-slideUp { from { opacity: 0; transform: translateY(24px) scale(.98);} to { opacity:1; transform: translateY(0) scale(1);} }\
    /* ===== Header ===== */\
    #tkmv-chat-header { background: linear-gradient(135deg, rgba(43,139,255,.96), rgba(0,80,204,.94)); color:#fff; padding:16px 18px; display:flex; align-items:center; gap:12px; flex-shrink:0; box-shadow: 0 8px 24px rgba(0,80,204,.28); }\
    #tkmv-chat-header .avatar { width:42px; height:42px; background:rgba(255,255,255,.22); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:21px; flex-shrink:0; box-shadow: inset 0 1px 1px rgba(255,255,255,.5); }\
    #tkmv-chat-header .info h3 { font-size:15.5px; font-weight:700; letter-spacing:.2px; }\
    #tkmv-chat-header .info p { font-size:12px; opacity:.9; display:flex; align-items:center; gap:6px; }\
    #tkmv-chat-header .info p::before { content:""; width:7px; height:7px; border-radius:50%; background:#37e07a; box-shadow:0 0 0 3px rgba(55,224,122,.3); }\
    #tkmv-chat-header .close-btn { margin-left:auto; background:rgba(255,255,255,.12); color:#fff; cursor:pointer; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; transition:background .2s, transform .2s; }\
    #tkmv-chat-header .close-btn:hover { background:rgba(255,255,255,.28); transform: rotate(90deg); }\
    /* ===== Messages ===== */\
    #tkmv-chat-messages { flex:1; overflow-y:auto; padding:18px 16px; display:flex; flex-direction:column; gap:12px; background:transparent; }\
    #tkmv-chat-messages::-webkit-scrollbar { width:5px; }\
    #tkmv-chat-messages::-webkit-scrollbar-thumb { background:rgba(8,22,58,.18); border-radius:3px; }\
    .tkmv-msg { max-width:86%; padding:11px 15px; border-radius:20px; font-size:13.5px; line-height:1.6; word-wrap:break-word; white-space:pre-wrap; box-shadow: 0 4px 18px rgba(8,22,58,.10); }\
    .tkmv-msg a { color:' + color + '; text-decoration:underline; font-weight:600; }\
    .tkmv-msg-bot { background:rgba(255,255,255,.78); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); color:#0b1b3a; border-bottom-left-radius:7px; align-self:flex-start; box-shadow: inset 0 1px 1px rgba(255,255,255,.6), 0 4px 18px rgba(8,22,58,.10); }\
    .tkmv-msg-user { background: linear-gradient(135deg, #2b8bff, ' + color + '); color:#fff; border-bottom-right-radius:7px; align-self:flex-end; box-shadow: 0 6px 20px rgba(0,104,255,.34); }\
    .tkmv-msg-user a { color:#dcebff; }\
    .tkmv-msg-time { font-size:10.5px; margin-top:5px; opacity:.6; }\
    .tkmv-msg-bot .tkmv-msg-time { color:#0b1b3a; }\
    .tkmv-msg-user .tkmv-msg-time { text-align:right; color:#fff; }\
    /* ===== Typing ===== */\
    .tkmv-typing { display:flex; align-items:center; gap:5px; padding:13px 16px; background:rgba(255,255,255,.78); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); border-radius:20px; border-bottom-left-radius:7px; align-self:flex-start; box-shadow: 0 4px 18px rgba(8,22,58,.10); }\
    .tkmv-typing span { width:8px; height:8px; background:#9bb3d6; border-radius:50%; animation:tkmv-typing 1.4s infinite; }\
    .tkmv-typing span:nth-child(2){ animation-delay:.2s; } .tkmv-typing span:nth-child(3){ animation-delay:.4s; }\
    @keyframes tkmv-typing { 0%,60%,100%{ transform:translateY(0); opacity:.4;} 30%{ transform:translateY(-6px); opacity:1;} }\
    /* ===== Quick questions ===== */\
    .tkmv-quick-questions { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }\
    .tkmv-quick-btn { background:rgba(255,255,255,.62); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); color:' + color + '; padding:8px 14px; border-radius:22px; font-size:12.5px; font-weight:600; cursor:pointer; transition:all .2s; box-shadow: inset 0 1px 1px rgba(255,255,255,.6), 0 3px 12px rgba(8,22,58,.10); }\
    .tkmv-quick-btn:hover { background: linear-gradient(135deg, #2b8bff, ' + color + '); color:#fff; transform: translateY(-2px); box-shadow: 0 6px 18px rgba(0,104,255,.32); }\
    /* ===== Input ===== */\
    #tkmv-chat-input-area { padding:13px 14px; background:rgba(255,255,255,.5); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); display:flex; gap:9px; align-items:flex-end; flex-shrink:0; box-shadow: 0 -10px 24px -16px rgba(8,22,58,.25); }\
    #tkmv-chat-input { flex:1; background:rgba(255,255,255,.9); border-radius:22px; padding:11px 17px; font-size:13.5px; color:#0b1b3a; outline:none; resize:none; max-height:84px; font-family:inherit; line-height:1.45; box-shadow: inset 0 1px 3px rgba(8,22,58,.08); transition: box-shadow .2s; }\
    #tkmv-chat-input::placeholder { color: rgba(11,27,58,.42); }\
    #tkmv-chat-input:focus { box-shadow: inset 0 1px 3px rgba(8,22,58,.08), 0 0 0 3px rgba(0,104,255,.2); }\
    #tkmv-chat-send { width:42px; height:42px; border-radius:50%; background: linear-gradient(135deg, #2b8bff, ' + color + '); cursor:pointer; display:flex; align-items:center; justify-content:center; transition:transform .2s, box-shadow .2s, opacity .2s; flex-shrink:0; box-shadow: 0 6px 18px rgba(0,104,255,.4), inset 0 1px 1px rgba(255,255,255,.4); }\
    #tkmv-chat-send:hover { transform: scale(1.07); } #tkmv-chat-send:disabled { opacity:.45; cursor:not-allowed; transform:none; }\
    #tkmv-chat-send svg { width:19px; height:19px; fill:#fff; }\
    /* ===== Footer ===== */\
    #tkmv-chat-footer { text-align:center; padding:7px; font-size:11px; color:rgba(11,27,58,.5); background:transparent; flex-shrink:0; }\
    #tkmv-chat-footer a { color:' + color + '; text-decoration:none; font-weight:600; }\
    /* ===== Mobile ===== */\
    @media (max-width: 768px) {\
      #tkmv-chatbot-widget { bottom: 76px; ' + pos + ': 14px; }\
      #tkmv-chat-window { position: fixed; top:0; left:0; right:0; bottom:0; width:100%; height:100%; max-width:100%; max-height:100%; border-radius:0; background: rgba(255,255,255,.86); }\
    }\
    @media (prefers-reduced-motion: reduce) { #tkmv-chat-toggle::before { animation:none; } #tkmv-chat-window, #tkmv-chat-send, .tkmv-quick-btn, .tkmv-chat-toggle { transition:none; animation:none; } }\
    /* ===== Fallback khi trình duyệt không hỗ trợ backdrop-filter ===== */\
    @supports not ((backdrop-filter: blur(2px)) or (-webkit-backdrop-filter: blur(2px))) {\
      #tkmv-chat-window { background: rgba(247,249,252,.99); }\
      .tkmv-msg-bot, .tkmv-typing { background: #fff; }\
      #tkmv-chat-input-area { background: rgba(247,249,252,.99); }\
      .tkmv-quick-btn { background: #fff; }\
    }\
    ';
    var style = document.createElement('style');
    style.id = 'tkmv-chatbot-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ===== BUILD =====
  function buildWidget() {
    var c = document.createElement('div');
    c.id = 'tkmv-chatbot-widget';
    c.innerHTML = '\
    <div id="tkmv-chat-window" role="dialog" aria-label="Cửa sổ chat tư vấn">\
      <div id="tkmv-chat-header">\
        <div class="avatar">🤖</div>\
        <div class="info"><h3>' + CONFIG.botName + '</h3><p>Online - Sẵn sàng hỗ trợ</p></div>\
        <button class="close-btn" id="tkmv-chat-close" title="Đóng" aria-label="Đóng">\
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>\
        </button>\
      </div>\
      <div id="tkmv-chat-messages"></div>\
      <div id="tkmv-chat-input-area">\
        <textarea id="tkmv-chat-input" rows="1" placeholder="Nhập tin nhắn..." maxlength="2000" aria-label="Nhập tin nhắn"></textarea>\
        <button id="tkmv-chat-send" title="Gửi" aria-label="Gửi"><svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>\
      </div>\
      <div id="tkmv-chat-footer">Powered by <a href="https://tongkhomavach.vn" target="_blank" rel="noopener">TongKhoMaVach.vn</a></div>\
    </div>\
    <button id="tkmv-chat-toggle" title="Chat với chúng tôi" aria-label="Mở chat tư vấn">\
      <svg class="chat-icon" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/><path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/></svg>\
      <svg class="close-icon" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>\
    </button>';
    document.body.appendChild(c);
    document.getElementById('tkmv-chat-toggle').addEventListener('click', TKMVChat.toggle);
    document.getElementById('tkmv-chat-close').addEventListener('click', TKMVChat.toggle);
    document.getElementById('tkmv-chat-send').addEventListener('click', TKMVChat.send);
  }

  // ===== HELPERS =====
  function ts() { var n = new Date(); return ('0'+n.getHours()).slice(-2)+':'+('0'+n.getMinutes()).slice(-2); }
  function escapeHtml(t){ var d=document.createElement('div'); d.textContent=t; return d.innerHTML; }
  function formatMessage(t){
    var f = escapeHtml(t);
    f = f.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    f = f.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    f = f.replace(/^[•●]\s?/gm, '• ');
    return f;
  }
  function scrollBottom(){ var el=document.getElementById('tkmv-chat-messages'); setTimeout(function(){ el.scrollTop=el.scrollHeight; },50); }

  function addMessage(text, isBot){
    state.messageId++;
    var msg={ id:state.messageId, text:text, isBot:isBot, timestamp:ts() };
    state.messages.push(msg);
    var el=document.getElementById('tkmv-chat-messages');
    var div=document.createElement('div');
    div.className='tkmv-msg '+(isBot?'tkmv-msg-bot':'tkmv-msg-user');
    div.innerHTML=formatMessage(text)+'<div class="tkmv-msg-time">'+msg.timestamp+'</div>';
    el.appendChild(div);
    scrollBottom();
  }
  function showTyping(){ var el=document.getElementById('tkmv-chat-messages'); var d=document.createElement('div'); d.id='tkmv-typing'; d.className='tkmv-typing'; d.innerHTML='<span></span><span></span><span></span>'; el.appendChild(d); scrollBottom(); }
  function hideTyping(){ var e=document.getElementById('tkmv-typing'); if(e) e.remove(); }
  function showQuick(){
    var el=document.getElementById('tkmv-chat-messages');
    var wrap=document.createElement('div'); wrap.id='tkmv-quick-questions'; wrap.className='tkmv-quick-questions';
    CONFIG.quickQuestions.forEach(function(q){
      var b=document.createElement('button'); b.className='tkmv-quick-btn'; b.textContent=q;
      b.onclick=function(){ var w=document.getElementById('tkmv-quick-questions'); if(w) w.remove(); sendMessage(q); };
      wrap.appendChild(b);
    });
    el.appendChild(wrap); scrollBottom();
  }

  function sendMessage(text){
    if(!text || !text.trim() || state.isLoading) return;
    text=text.trim();
    var w=document.getElementById('tkmv-quick-questions'); if(w) w.remove();
    addMessage(text,false);
    var input=document.getElementById('tkmv-chat-input'); input.value=''; input.style.height='auto';
    state.isLoading=true; updateSend(); showTyping();

    var history=state.messages.slice(-10).map(function(m){ return { text:m.text, isBot:m.isBot }; });

    var xhr=new XMLHttpRequest();
    xhr.open('POST', CONFIG.apiUrl);
    xhr.setRequestHeader('Content-Type','application/json');
    xhr.timeout=50000;
    xhr.onload=function(){
      hideTyping(); state.isLoading=false; updateSend();
      try { var d=JSON.parse(xhr.responseText);
        addMessage((d && d.response) ? d.response : 'Xin lỗi, đã có lỗi. Vui lòng liên hệ hotline 0903.183.592.', true);
      } catch(e){ addMessage('Xin lỗi, đã có lỗi. Vui lòng liên hệ hotline 0903.183.592.', true); }
    };
    xhr.onerror=function(){ hideTyping(); state.isLoading=false; updateSend(); addMessage('Không thể kết nối. Vui lòng thử lại hoặc liên hệ hotline 0903.183.592.', true); };
    xhr.ontimeout=function(){ hideTyping(); state.isLoading=false; updateSend(); addMessage('Phản hồi quá lâu. Vui lòng thử lại hoặc liên hệ hotline 0903.183.592.', true); };
    xhr.send(JSON.stringify({ message:text, history:history }));
  }
  function updateSend(){ var b=document.getElementById('tkmv-chat-send'); if(b) b.disabled=state.isLoading; }

  // ===== PUBLIC API =====
  window.TKMVChat = {
    toggle: function(){
      state.isOpen=!state.isOpen;
      var win=document.getElementById('tkmv-chat-window');
      var tog=document.getElementById('tkmv-chat-toggle');
      if(state.isOpen){
        win.classList.add('visible'); tog.classList.add('open');
        if(state.messages.length===0){ addMessage(CONFIG.welcomeMessage,true); showQuick(); }
        setTimeout(function(){ var i=document.getElementById('tkmv-chat-input'); if(i) i.focus(); },300);
      } else { win.classList.remove('visible'); tog.classList.remove('open'); }
    },
    send: function(){ var i=document.getElementById('tkmv-chat-input'); sendMessage(i.value); },
    open: function(){ if(!state.isOpen) this.toggle(); },
    close: function(){ if(state.isOpen) this.toggle(); }
  };

  // ===== INIT =====
  function init(){
    injectStyles(); buildWidget();
    document.addEventListener('keydown', function(e){
      if(e.target && e.target.id==='tkmv-chat-input' && e.key==='Enter' && !e.shiftKey){ e.preventDefault(); sendMessage(e.target.value); }
    });
    document.addEventListener('input', function(e){
      if(e.target && e.target.id==='tkmv-chat-input'){ e.target.style.height='auto'; e.target.style.height=Math.min(e.target.scrollHeight,80)+'px'; }
    });
  }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
