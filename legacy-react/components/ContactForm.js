function ContactForm({ onClose, onSubmit }) {
  const [formData, setFormData] = React.useState({
    Name: '',
    Phone: '',
    Email: '',
    CompanyName: '',
    BusinessType: '',
    ProductInterest: '',
    Budget: '',
    Requirements: ''
  });
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  try {
    const handleChange = (e) => {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      });
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!formData.Name || !formData.Phone) {
        alert('Vui lòng điền tên và số điện thoại');
        return;
      }

      setIsSubmitting(true);
      try {
        const contactData = {
          ...formData,
          Status: 'Mới'
        };
        
        // Save to database
        await trickleCreateObject('contact_request', contactData);
        
        // Send email notification to sales
        const emailContent = `
Yêu cầu tư vấn mới từ website:

Thông tin khách hàng:
- Tên: ${formData.Name}
- Số điện thoại: ${formData.Phone}
- Email: ${formData.Email || 'Không cung cấp'}
- Công ty: ${formData.CompanyName || 'Không cung cấp'}
- Loại hình kinh doanh: ${formData.BusinessType || 'Không cung cấp'}
- Sản phẩm quan tâm: ${formData.ProductInterest || 'Không cung cấp'}
- Ngân sách dự kiến: ${formData.Budget || 'Không cung cấp'}
- Yêu cầu chi tiết: ${formData.Requirements || 'Không có'}

Vui lòng liên hệ khách hàng trong thời gian sớm nhất.
        `;

        try {
          await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              service_id: 'default_service',
              template_id: 'template_notification',
              user_id: 'public_key',
              template_params: {
                to_email: 'sales@tongkhomavach.com',
                subject: `Yêu cầu tư vấn từ ${formData.Name}`,
                message: emailContent,
                from_name: 'Website Tổng Kho Mã Vạch'
              }
            })
          });
        } catch (emailError) {
          console.log('Email notification failed, but form data saved');
        }
        
        alert('Gửi yêu cầu thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất.');
        onSubmit();
        onClose();
      } catch (error) {
        alert('Có lỗi xảy ra. Vui lòng thử lại.');
      } finally {
        setIsSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" data-name="contact-form" data-file="components/ContactForm.js">
        <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">Yêu cầu tư vấn</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <div className="icon-x text-xl"></div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên *</label>
                <input
                  type="text"
                  name="Name"
                  value={formData.Name}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại *</label>
                <input
                  type="tel"
                  name="Phone"
                  value={formData.Phone}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  name="Email"
                  value={formData.Email}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên công ty</label>
                <input
                  type="text"
                  name="CompanyName"
                  value={formData.CompanyName}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loại hình kinh doanh</label>
                <select
                  name="BusinessType"
                  value={formData.BusinessType}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Chọn loại hình</option>
                  <option value="Cửa hàng bán lẻ">Cửa hàng bán lẻ</option>
                  <option value="Nhà hàng">Nhà hàng</option>
                  <option value="Siêu thị">Siêu thị</option>
                  <option value="Kho hàng">Kho hàng</option>
                  <option value="Văn phòng">Văn phòng</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sản phẩm quan tâm</label>
                <select
                  name="ProductInterest"
                  value={formData.ProductInterest}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Chọn sản phẩm</option>
                  <option value="Máy đọc mã vạch">Máy đọc mã vạch</option>
                  <option value="Hệ thống POS">Hệ thống POS</option>
                  <option value="Máy in nhãn">Máy in nhãn</option>
                  <option value="Giấy decal">Giấy decal</option>
                  <option value="Ribbon">Ribbon</option>
                  <option value="Tư vấn tổng thể">Tư vấn tổng thể</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ngân sách dự kiến</label>
              <select
                name="Budget"
                value={formData.Budget}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Chọn ngân sách</option>
                <option value="Dưới 5 triệu">Dưới 5 triệu</option>
                <option value="5-10 triệu">5-10 triệu</option>
                <option value="10-20 triệu">10-20 triệu</option>
                <option value="20-50 triệu">20-50 triệu</option>
                <option value="Trên 50 triệu">Trên 50 triệu</option>
                <option value="Chưa xác định">Chưa xác định</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Yêu cầu chi tiết</label>
              <textarea
                name="Requirements"
                value={formData.Requirements}
                onChange={handleChange}
                rows="4"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Mô tả chi tiết về nhu cầu sử dụng, số lượng, yêu cầu đặc biệt..."
              ></textarea>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  } catch (error) {
    console.error('ContactForm component error:', error);
    return null;
  }
}