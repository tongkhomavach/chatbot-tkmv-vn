function ProductComparison({ onClose }) {
  const [selectedProducts, setSelectedProducts] = React.useState([]);

  try {
    const products = [
      {
        id: 'ds2208',
        name: 'Zebra DS2208',
        type: 'Máy đọc mã vạch để bàn',
        url: 'https://www.tongkhomavach.com/search.php?search_query=zebra+ds2208',
        features: {
          'Loại kết nối': 'USB',
          'Đọc mã 1D': 'Có',
          'Đọc mã 2D': 'Có',
          'Độ bền': 'Cao',
          'Phù hợp': 'Quầy thu ngân',
          'Bảo hành': '3 năm'
        }
      },
      {
        id: 'ds4608',
        name: 'Zebra DS4608',
        type: 'Máy đọc mã vạch cầm tay',
        url: 'https://www.tongkhomavach.com/search.php?search_query=zebra+ds4608',
        features: {
          'Loại kết nối': 'USB/Bluetooth',
          'Đọc mã 1D': 'Có',
          'Đọc mã 2D': 'Có',
          'Độ bền': 'Rất cao',
          'Phù hợp': 'Kho hàng, di động',
          'Bảo hành': '5 năm'
        }
      },
      {
        id: 'ls2208',
        name: 'Zebra LS2208',
        type: 'Máy đọc mã vạch cầm tay',
        url: 'https://www.tongkhomavach.com/search.php?search_query=zebra+ls2208',
        features: {
          'Loại kết nối': 'USB',
          'Đọc mã 1D': 'Có',
          'Đọc mã 2D': 'Không',
          'Độ bền': 'Trung bình',
          'Phù hợp': 'Cửa hàng nhỏ',
          'Bảo hành': '3 năm'
        }
      },
      {
        id: 'honeywell',
        name: 'Honeywell Voyager',
        type: 'Máy đọc mã vạch laser',
        url: 'https://www.tongkhomavach.com/search.php?search_query=honeywell',
        features: {
          'Loại kết nối': 'USB',
          'Đọc mã 1D': 'Có',
          'Đọc mã 2D': 'Không',
          'Độ bền': 'Cao',
          'Phù hợp': 'Bán lẻ, văn phòng',
          'Bảo hành': '5 năm'
        }
      }
    ];

    const handleProductSelect = (productId) => {
      if (selectedProducts.includes(productId)) {
        setSelectedProducts(selectedProducts.filter(id => id !== productId));
      } else if (selectedProducts.length < 3) {
        setSelectedProducts([...selectedProducts, productId]);
      }
    };

    const selectedProductsData = products.filter(p => selectedProducts.includes(p.id));
    const allFeatures = [...new Set(products.flatMap(p => Object.keys(p.features)))];

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" data-name="product-comparison" data-file="components/ProductComparison.js">
        <div className="bg-white rounded-lg p-6 w-full max-w-6xl max-h-screen overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900">So sánh sản phẩm</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <div className="icon-x text-xl"></div>
            </button>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-medium mb-4">Chọn sản phẩm để so sánh (tối đa 3)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                    selectedProducts.includes(product.id)
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => handleProductSelect(product.id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{product.name}</h4>
                    {selectedProducts.includes(product.id) && (
                      <div className="icon-check text-blue-600"></div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{product.type}</p>
                </div>
              ))}
            </div>
          </div>

          {selectedProductsData.length > 0 && (
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-gray-900 min-w-32">Tính năng</th>
                      {selectedProductsData.map((product) => (
                        <th key={product.id} className="px-4 py-3 text-center font-medium text-gray-900 min-w-40">
                          <div>{product.name}</div>
                          <div className="text-sm font-normal text-gray-600">{product.type}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allFeatures.map((feature, index) => (
                      <tr key={feature} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-3 font-medium text-gray-900">{feature}</td>
                        {selectedProductsData.map((product) => (
                          <td key={product.id} className="px-4 py-3 text-center">
                            {product.features[feature] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {selectedProductsData.length > 0 && (
            <div className="mt-6">
              <h4 className="font-medium mb-3">Xem chi tiết sản phẩm:</h4>
              <div className="space-y-2">
                {selectedProductsData.map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span>{product.name}</span>
                    <a
                      href={product.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 flex items-center"
                    >
                      <span className="text-sm">Xem chi tiết</span>
                      <div className="icon-external-link text-sm ml-1"></div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              💡 Để nhận tư vấn chi tiết về sản phẩm phù hợp nhất với nhu cầu của bạn, vui lòng liên hệ:
              <br />
              📞 Hotline/Zalo: 0903.183.592 | 📧 Email: sales@tongkhomavach.com
            </p>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('ProductComparison component error:', error);
    return null;
  }
}