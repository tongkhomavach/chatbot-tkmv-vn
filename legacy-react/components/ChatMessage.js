function ChatMessage({ message, isBot, timestamp }) {
  try {
    return (
      <div className={`flex ${isBot ? 'justify-start' : 'justify-end'} mb-4`} data-name="chat-message" data-file="components/ChatMessage.js">
        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          isBot 
            ? 'bg-gray-100 text-gray-800' 
            : 'bg-blue-600 text-white'
        }`}>
          {isBot && (
            <div className="flex items-center mb-1">
              <div className="icon-bot text-sm mr-1"></div>
              <span className="text-xs font-medium text-gray-600">AI Assistant</span>
            </div>
          )}
          <p className="text-sm whitespace-pre-wrap">{message}</p>
          <p className="text-xs opacity-70 mt-1">{timestamp}</p>
        </div>
      </div>
    );
  } catch (error) {
    console.error('ChatMessage component error:', error);
    return null;
  }
}