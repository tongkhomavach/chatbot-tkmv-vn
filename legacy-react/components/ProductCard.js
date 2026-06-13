function ProductCard({ title, description, onClick }) {
  try {
    return (
      <div 
        className="bg-white border border-gray-200 rounded-lg p-4 cursor-pointer hover:shadow-md transition-shadow"
        onClick={onClick}
        data-name="product-card" 
        data-file="components/ProductCard.js"
      >
        <h3 className="font-medium text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-600">{description}</p>
        <div className="flex items-center mt-3 text-blue-600">
          <span className="text-sm font-medium">Tìm hiểu thêm</span>
          <div className="icon-arrow-right text-sm ml-1"></div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('ProductCard component error:', error);
    return null;
  }
}