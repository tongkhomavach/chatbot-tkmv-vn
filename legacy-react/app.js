class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h1>
            <p className="text-gray-600 mb-4">We're sorry, but something unexpected happened.</p>
            <button
              onClick={() => window.location.reload()}
              className="btn btn-black"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  const [messages, setMessages] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [showContactForm, setShowContactForm] = React.useState(false);
  const [showProductComparison, setShowProductComparison] = React.useState(false);

  try {
    React.useEffect(() => {
      const welcomeMessage = {
        id: 1,
        text: "Xin chào! Tôi là AI Assistant của Tổng Kho Mã Vạch (tongkhomavach.com) - chuyên tư vấn về sản phẩm mã vạch, hệ thống POS, máy quản lý kho và nhãn decal.\n\nTôi có thể hỗ trợ bạn:\n✓ Tư vấn sản phẩm phù hợp với nhu cầu\n✓ Giải thích tính năng và lợi ích\n✓ Hướng dẫn liên hệ để nhận báo giá\n\nBạn muốn tìm hiểu về sản phẩm nào?",
        isBot: true,
        timestamp: new Date().toLocaleTimeString('vi-VN')
      };
      setMessages([welcomeMessage]);
    }, []);

    const handleSendMessage = async (userMessage) => {
      const userMsg = {
        id: Date.now(),
        text: userMessage,
        isBot: false,
        timestamp: new Date().toLocaleTimeString('vi-VN')
      };

      setMessages(prev => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const chatHistory = JSON.stringify(messages.slice(-5));
        const botResponse = await createChatAgent(userMessage, chatHistory);
        
        const botMsg = {
          id: Date.now() + 1,
          text: botResponse,
          isBot: true,
          timestamp: new Date().toLocaleTimeString('vi-VN')
        };

        setMessages(prev => [...prev, botMsg]);
      } catch (error) {
        const errorMsg = {
          id: Date.now() + 1,
          text: "Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại.",
          isBot: true,
          timestamp: new Date().toLocaleTimeString('vi-VN')
        };
        setMessages(prev => [...prev, errorMsg]);
      } finally {
        setIsLoading(false);
      }
    };

    const quickQuestions = [
      {
        title: "Máy đọc mã vạch",
        description: "Tư vấn máy đọc mã vạch phù hợp cho cửa hàng",
        question: "Tôi cần tư vấn máy đọc mã vạch cho cửa hàng nhỏ, có thể giới thiệu sản phẩm nào phù hợp?"
      },
      {
        title: "Hệ thống POS",
        description: "Giải pháp POS toàn diện cho doanh nghiệp",
        question: "Tôi muốn tìm hiểu về hệ thống POS cho nhà hàng và cách liên hệ để được báo giá"
      },
      {
        title: "Máy in nhãn & Decal",
        description: "Máy in nhãn và giấy decal chất lượng cao",
        question: "Tôi cần máy in nhãn decal cho sản phẩm, có những loại nào và giá như thế nào?"
      }
    ];

    const actionButtons = [
      {
        title: "Yêu cầu tư vấn",
        description: "Gửi thông tin để nhận tư vấn chi tiết",
        icon: "icon-user-plus",
        action: () => setShowContactForm(true)
      },
      {
        title: "So sánh sản phẩm",
        description: "Đối chiếu tính năng các sản phẩm",
        icon: "icon-git-compare",
        action: () => setShowProductComparison(true)
      }
    ];

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col" data-name="app" data-file="app.js">
        <Header />
        
        <div className="flex-1 max-w-4xl mx-auto w-full flex">
          <div className="flex-1 flex flex-col bg-white shadow-sm">
            <div className="flex-1 p-4 overflow-y-auto">
              {messages.length === 1 && (
                <div className="mb-6">
                  <h2 className="text-lg font-medium text-gray-900 mb-4">Câu hỏi thường gặp</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {quickQuestions.map((item, index) => (
                      <ProductCard
                        key={index}
                        title={item.title}
                        description={item.description}
                        onClick={() => handleSendMessage(item.question)}
                      />
                    ))}
                  </div>
                  
                  <h2 className="text-lg font-medium text-gray-900 mb-4">Dịch vụ hỗ trợ</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {actionButtons.map((item, index) => (
                      <div
                        key={index}
                        className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 cursor-pointer hover:shadow-md transition-shadow"
                        onClick={item.action}
                      >
                        <div className="flex items-center mb-2">
                          <div className={`${item.icon} text-xl text-blue-600 mr-3`}></div>
                          <h3 className="font-medium text-gray-900">{item.title}</h3>
                        </div>
                        <p className="text-sm text-gray-600">{item.description}</p>
                        <div className="flex items-center mt-3 text-blue-600">
                          <span className="text-sm font-medium">Bắt đầu</span>
                          <div className="icon-arrow-right text-sm ml-1"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 border-t pt-4">
                    <h3 className="font-medium text-gray-900 mb-2">Cuộc trò chuyện</h3>
                  </div>
                </div>
              )}
              
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message.text}
                  isBot={message.isBot}
                  timestamp={message.timestamp}
                />
              ))}
              
              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-gray-100 px-4 py-2 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <div className="icon-loader-2 text-lg animate-spin text-gray-600"></div>
                      <span className="text-sm text-gray-600">Đang suy nghĩ...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
          </div>
        </div>
        
        {showContactForm && (
          <ContactForm
            onClose={() => setShowContactForm(false)}
            onSubmit={() => {
              const successMsg = {
                id: Date.now(),
                text: "Cảm ơn bạn đã gửi yêu cầu tư vấn! Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất để hỗ trợ tư vấn chi tiết về sản phẩm phù hợp với nhu cầu của bạn.",
                isBot: true,
                timestamp: new Date().toLocaleTimeString('vi-VN')
              };
              setMessages(prev => [...prev, successMsg]);
            }}
          />
        )}
        
        {showProductComparison && (
          <ProductComparison onClose={() => setShowProductComparison(false)} />
        )}
      </div>
    );
  } catch (error) {
    console.error('App component error:', error);
    return null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);