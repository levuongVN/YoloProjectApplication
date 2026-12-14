# Báo cáo PDF và ảnh nhận diện

Từ kết quả đang xem hoặc chi tiết lịch sử, mở **Tải kết quả**. Tải báo cáo PDF, ảnh đã thực sự dùng cho inference, ảnh toàn bộ khung phát hiện hoặc ảnh theo lớp đang chọn. Ảnh đã chuẩn hóa ở bước upload là ảnh dùng cho nhận diện. Tệp PDF không cần lưu một bản ghi mới. Nội dung báo cáo gồm ảnh, khung, điểm từng vùng và kiến thức công khai theo lớp. Với lịch sử, báo cáo dùng thời điểm **lưu** có trong API. Nếu thời điểm nhận diện chưa được API cung cấp, mẫu PDF không điền một thời điểm suy đoán.

## Quyết định kỹ thuật

Chọn jsPDF 4.2.1 theo giấy phép MIT, nạp động khi chọn PDF. Báo cáo A4 viết chữ và đường vector trực tiếp, dùng Be Vietnam Pro TrueType theo SIL OFL 1.1. Ảnh trong PDF được giảm cạnh dài tối đa 1.600 px. Bản tải JPEG kèm box giữ kích thước ảnh đã nhận diện. Bản tải ảnh nhận diện nguyên byte. Một hàm canvas dùng chung đọc EXIF, đặt box theo tọa độ chuẩn hóa và giới hạn label trong ảnh. [jsPDF](https://github.com/parallax/jsPDF) · [Be Vietnam Pro và giấy phép](../frontend/src/assets/report/OFL.txt)

Khi PDF có trên 40 vùng, ảnh kèm khung giữ đường viền của từng vùng. Danh sách bên dưới lưu lớp, confidence và tọa độ chuẩn hóa theo thứ tự trái, trên, phải, dưới. Cách trình bày này giữ ảnh dễ quan sát khi nhiều khung chồng nhau.

Phương án dùng trình in HTML phụ thuộc thao tác Save as PDF, bố cục giữa trình duyệt và cách tải file trên mobile. Phương án PDF backend phải tải ảnh và xử lý lại trên server vốn có giới hạn RAM. Cách hiện tại tạo file trong browser và lấy ảnh lịch sử qua endpoint owner-only. Signed URL được xin mới khi bắt đầu và xin lại một lần nếu Storage báo URL không còn hợp lệ. File tạo cục bộ và quyền truy cập ảnh vẫn do API kiểm tra theo chủ sở hữu.
