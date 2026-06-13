function ChatInput({ onSendMessage, isLoading }) {
  const [message, setMessage] = React.useState('');

  try {
    const handleSubmit = (e) => {
      e.preventDefault();
      if (message.trim() && !isLoading) {
        onSendMessage(message.trim());
        setMessage('');
      }
    };

    return (
      <div className="border-t bg-white p-4" data-name="chat-input" data-file="components/ChatInput.js">
        <form onSubmit={handleSubmit} className="flex space-x-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Nhập câu hỏi về sản phẩm mã vạch, POS..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !message.trim()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {isLoading ? (
              <div className="icon-loader-2 text-lg animate-spin"></div>
            ) : (
              <div className="icon-send text-lg"></div>
            )}
          </button>
        </form>
      </div>
    );
  } catch (error) {
    console.error('ChatInput component error:', error);
    return null;
  }
}