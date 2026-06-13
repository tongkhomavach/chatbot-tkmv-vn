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
    #tkmv-chatbot-widget * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }\
    #tkmv-chatbot-widget { position: fixed; bottom: 24px; ' + pos + ': 22px; z-index: 2147482000; font-size: 14px; line-height: 1.5; }\
    #tkmv-chat-toggle { width: 58px; height: 58px; border-radius: 50%; background: ' + color + '; border: none; cursor: pointer; box-shadow: 0 4px 14px rgba(0,104,255,0.45); display: flex; align-items: center; justify-content: center; transition: transform .3s, box-shadow .3s; position: relative; }\
    #tkmv-chat-toggle:hover { transform: scale(1.08); box-shadow: 0 6px 22px rgba(0,104,255,0.55); }\
    #tkmv-chat-toggle svg { width: 28px; height: 28px; fill: #fff; }\
    #tkmv-chat-toggle.open svg.chat-icon { display: none; }\
    #tkmv-chat-toggle.open svg.close-icon { display: block; }\
    #tkmv-chat-toggle svg.close-icon { display: none; }\
    #tkmv-chat-toggle::before { content: ""; position: absolute; width: 100%; height: 100%; border-radius: 50%; background: ' + color + '; opacity: 0; animation: tkmv-pulse 2s infinite; z-index:-1; }\
    #tkmv-chat-toggle.open::before { animation: none; }\
    @keyframes tkmv-pulse { 0% { transform: scale(1); opacity: .4; } 100% { transform: scale(1.5); opacity: 0; } }\
    #tkmv-chat-window { display: none; position: absolute; bottom: 72px; ' + pos + ': 0; width: 380px; max-width: calc(100vw - 32px); height: 520px; max-height: calc(100vh - 120px); background: #fff; border-radius: 16px; box-shadow: 0 8px 40px rgba(0,0,0,0.18); overflow: hidden; flex-direction: column; animation: tkmv-slideUp .3s ease; }\
    #tkmv-chat-window.visible { display: flex; }\
    @keyframes tkmv-slideUp { from { opacity: 0; transform: translateY(20px);} to { opacity:1; transform: translateY(0);} }\
    #tkmv-chat-header { background: linear-gradient(135deg, ' + color + ', #0050cc); color:#fff; padding:16px; display:flex; align-items:center; gap:12px; flex-shrink:0; }\
    #tkmv-chat-header .avatar { width:40px; height:40px; background:rgba(255,255,255,.2); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:20px; flex-shrink:0; }\
    #tkmv-chat-header .info h3 { font-size:15px; font-weight:600; }\
    #tkmv-chat-header .info p { font-size:12px; opacity:.85; }\
    #tkmv-chat-header .close-btn { margin-left:auto; background:none; border:none; color:#fff; cursor:pointer; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; transition:background .2s; }\
    #tkmv-chat-header .close-btn:hover { background:rgba(255,255,255,.2); }\
    #tkmv-chat-messages { flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:12px; background:#f7f8fa; }\
    #tkmv-chat-messages::-webkit-scrollbar { width:4px; }\
    #tkmv-chat-messages::-webkit-scrollbar-thumb { background:#ccc; border-radius:2px; }\
    .tkmv-msg { max-width:85%; padding:10px 14px; border-radius:16px; font-size:13.5px; line-height:1.6; word-wrap:break-word; white-space:pre-wrap; }\
    .tkmv-msg a { color:' + color + '; text-decoration:underline; }\
    .tkmv-msg-bot { background:#fff; color:#1a1a1a; border:1px solid #e8e8e8; border-bottom-left-radius:4px; align-self:flex-start; }\
    .tkmv-msg-user { background:' + color + '; color:#fff; border-bottom-right-radius:4px; align-self:flex-end; }\
    .tkmv-msg-user a { color:#cce0ff; }\
    .tkmv-msg-time { font-size:11px; color:#999; margin-top:4px; }\
    .tkmv-msg-user .tkmv-msg-time { text-align:right; }\
    .tkmv-typing { display:flex; align-items:center; gap:4px; padding:12px 16px; background:#fff; border:1px solid #e8e8e8; border-radius:16px; border-bottom-left-radius:4px; align-self:flex-start; }\
    .tkmv-typing span { width:8px; height:8px; background:#bbb; border-radius:50%; animation:tkmv-typing 1.4s infinite; }\
    .tkmv-typing span:nth-child(2){ animation-delay:.2s; } .tkmv-typing span:nth-child(3){ animation-delay:.4s; }\
    @keyframes tkmv-typing { 0%,60%,100%{ transform:translateY(0); opacity:.4;} 30%{ transform:translateY(-6px); opacity:1;} }\
    .tkmv-quick-questions { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }\
    .tkmv-quick-btn { background:#fff; border:1px solid ' + color + '; color:' + color + '; padding:6px 12px; border-radius:20px; font-size:12.5px; cursor:pointer; transition:all .2s; }\
    .tkmv-quick-btn:hover { background:' + color + '; color:#fff; }\
    #tkmv-chat-input-area { padding:12px 16px; border-top:1px solid #e8e8e8; background:#fff; display:flex; gap:8px; align-items:flex-end; flex-shrink:0; }\
    #tkmv-chat-input { flex:1; border:1px solid #ddd; border-radius:20px; padding:10px 16px; font-size:13.5px; outline:none; resize:none; max-height:80px; font-family:inherit; line-height:1.4; }\
    #tkmv-chat-input:focus { border-color:' + color + '; }\
    #tkmv-chat-send { width:38px; height:38px; border-radius:50%; background:' + color + '; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:background .2s; flex-shrink:0; }\
    #tkmv-chat-send:hover { background:#0050cc; } #tkmv-chat-send:disabled { background:#ccc; cursor:not-allowed; }\
    #tkmv-chat-send svg { width:18px; height:18px; fill:#fff; }\
    #tkmv-chat-footer { text-align:center; padding:6px; font-size:11px; color:#aaa; background:#fff; border-top:1px solid #f0f0f0; flex-shrink:0; }\
    #tkmv-chat-footer a { color:' + color + '; text-decoration:none; }\
    @media (max-width: 768px) {\
      #tkmv-chatbot-widget { bottom: 76px; ' + pos + ': 14px; }\
      #tkmv-chat-window { position: fixed; top:0; left:0; right:0; bottom:0; width:100%; height:100%; max-width:100%; max-height:100%; border-radius:0; }\
    }\
    @media (prefers-reduced-motion: reduce) { #tkmv-chat-toggle::before { animation:none; } }\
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
