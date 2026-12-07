# Bàn giao Phase 6 · Quản trị TomatoCare AI

## Phạm vi

Baseline `4085e20`. Admin module tải riêng trong React và dùng layout quản trị với sidebar desktop, drawer mobile, breadcrumb, menu tài khoản và trạng thái AI. Sáu route gồm Dashboard, Danh mục bệnh, Người dùng, Phản hồi, Mô hình AI và Trạng thái hệ thống.

Dashboard lấy dữ liệu server từ các kết quả hoàn tất. KPI toàn thời gian được tách khỏi các biểu đồ và tổng theo bộ lọc UTC. Câu truy vấn PostgreSQL nhóm lớp chính từ prediction và nhóm các vùng từ cột JSONB detections. Số ảnh theo lớp dùng ID ảnh distinct. Phản hồi lọc theo ngày gửi và chế độ của ảnh.

Admin CRUD danh mục giữ class key của model bất biến và dùng unpublish. Danh sách người dùng chỉ phục vụ tra cứu. Trang phản hồi dùng metadata từ chế độ và phiên bản đã lưu. Registry phân biệt cờ active, artifact chính thức và model đang được runtime nạp. API trạng thái kiểm tra kết nối DB và dùng readiness ONNX hiện có.

Phân quyền dùng profile do API xác minh và policy Admin dựa trên database. Các tài nguyên riêng có khóa cache theo UUID tài khoản. Việc thu hồi quyền dẫn đến tải lại profile và hủy cache quản trị. Không có migration mới. Các chính sách RLS và grants Phase 4 tiếp tục áp dụng. URL ảnh và report yêu cầu chính chủ.

Toolbar kết quả nằm ngoài ảnh. Viewer mở rộng qua Radix Dialog giữ zoom, pan, lớp lọc và vùng đang chọn. Kết quả nhiều lớp phân biệt lớp chính với vùng đang xem. Thư viện phân biệt lớp YOLO26-M và mục chỉ tra cứu; ảnh nhện đỏ vẫn có chú thích loài minh họa.

API và cách cấp quyền được ghi tại [API](API.md) và [Admin Guide](ADMIN_GUIDE.md). Output .NET đầy đủ và reference độc lập nằm trong [báo cáo parity](MODEL_PARITY_REPORT.md).

## Quality gates

| Kiểm tra | Kết quả |
|---|---|
| Baseline `4085e20` qua launcher | ONNX ready, nhận diện ảnh thật trả `mode=model` và bbox hợp lệ |
| Frontend | `npm ci`, lint và build đạt. Vitest 9/9 và Playwright 23/23 |
| Backend .NET 10 | Restore, build đạt. xUnit 30/30, gồm kiểm thử ONNX với artifact chính thức |
| Supabase local | SQL RLS, Auth/Mailpit, Phase 4 và Storage Maintenance đạt |
| Regression Phase 5 ONNX | Đạt, gồm EXIF, zoom/pan, lưu lịch sử và phản hồi |
| Admin API và Chromium | Đạt trên Supabase local với khách, user và admin. Kiểm tra 403 sau thu hồi role, mẫu dashboard từ dữ liệu đã lưu, CRUD danh mục, registry, phản hồi và quyền ảnh |
| Parity | 160/160 bbox trên 39 ảnh, đủ 9 lớp. IoU trung bình 0,999934 |

Đã kiểm tra chiều rộng 390, 768, 1024, 1280 và 1440 px, điều hướng bàn phím và độ lệch overlay khi mở rộng hoặc zoom. Admin tải trong một chunk riêng. Vite vẫn báo cảnh báo kích thước của bundle chính.

## Visual review

[Xem ảnh chụp Admin và Detection Viewer](screenshots/phase-6/README.md).

## Trước triển khai

Phase 7 cần chạy kiểm thử tổng thể trên máy Linux đích, đo throughput và RAM theo cấu hình hosting, chuẩn bị policy và credentials Supabase Hosted, cấu hình HTTPS/callback/SMTP, sao lưu dữ liệu và xét điều kiện giấy phép phân phối model. Phase 6 kiểm thử trên Supabase local; trạng thái Auth và Storage trong Admin hiện mô tả rằng chưa có probe riêng.
