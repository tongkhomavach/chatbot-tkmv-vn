function Header() {
  try {
    return (
      <header className="bg-blue-600 text-white p-4 shadow-lg" data-name="header" data-file="components/Header.js">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <div className="icon-scan-barcode text-xl text-blue-600"></div>
            </div>
            <div>
              <h1 className="text-xl font-bold">AI Chatbot Tư vấn</h1>
              <p className="text-blue-100 text-sm">Mã vạch • POS • Inventory • Decal</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-1">
              <div className="icon-phone text-lg"></div>
              <span>0903.183.592</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="icon-mail text-lg"></div>
              <span>sales@tongkhomavach.com</span>
            </div>
          </div>
        </div>
      </header>
    );
  } catch (error) {
    console.error('Header component error:', error);
    return null;
  }
}