# Bàn giao Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

## Thay đổi và kết quả

Baseline `260a278da5421f9e4224a128c1583f73de748388`. Phase 7.1 giữ artifact và pipeline YOLO26-M FP32, Supabase local và kiến trúc hiện tại.

- System Status kiểm tra PostgreSQL, Supabase Auth và metadata bucket Storage private. Mỗi probe có thời điểm, độ trễ, timeout, cancellation và mã lỗi. Public API health xác nhận liveness và readiness của model. Chi tiết service nằm sau policy Admin.
- Server trả metadata model chính thức độc lập khỏi pagination. Phản hồi Admin hiển thị tên Việt từ catalog, kể cả mục đã ngừng công khai, kèm mã lớp để đối chiếu. Lớp Healthy được khóa nhóm trên API và form.
- Dashboard phân màu phản hồi, nhấn mạnh số ảnh và số box. Editor nhóm nội dung và có footer cố định. Mutation 403 tải lại quyền Admin và dọn cache khi quyền bị thu hồi. Thêm header bảo mật cho API.
- Build tách biểu đồ Admin và animation features. Entry giảm từ 647,29 xuống 563,71 kB. Kiểm tra tràn ngang và focus trên Chromium.
- 4 ảnh Validation đủ 9 lớp qua API và Chromium, 1 ảnh Test kiểm tra cấu hình cố định, 160/160 box qua parity 39 ảnh. Giữ nguyên số liệu nghiên cứu chính thức.
- Vitest 9/9, Playwright 25/25, xUnit 35/35. RLS và smoke Phases 4, 4.1, 5, 6 đều qua. Benchmark có SQL 100–10.000 hàng, production preview và tải HTTP có giới hạn.

## Trạng thái nghiệm thu

**Chưa nghiệm thu toàn bộ Phase 7.1.** Chưa có manifest đầy đủ để xác thực toàn bộ archive và file báo cáo 12C chưa đọc được từ Drive. Ma trận sự cố thật trên PostgreSQL/Auth/Storage, cross-browser và diễn tập restore vẫn chưa chạy. Cảnh báo kích thước entry Vite còn ở mức Medium. Các bước đã xác minh và các mục mở nằm trong [TEST_REPORT.md](TEST_REPORT.md).

## Chạy local

```sh
TOMATOCARE_API_PORT=5088 TOMATOCARE_FRONTEND_PORT=5190 sh scripts/start-local.sh
```

[Frontend](http://127.0.0.1:5190/) · [Admin](http://127.0.0.1:5190/admin) · [Backend](http://localhost:5088/) · [Health](http://localhost:5088/api/health) · [Swagger](http://localhost:5088/swagger/index.html)

Cổng 5190 đã kiểm tra đăng nhập và các luồng dùng access token. Callback email được kiểm tra qua cổng 5186, đang nằm trong allowlist Supabase local cùng với cổng mặc định 5173. Khi kiểm thử xác nhận email và đặt lại mật khẩu ở cổng khác, Supabase cần URL callback đúng cổng.

## Kế hoạch các chặng sau

- Phase 7.2 sẽ đóng gói Docker, đối chiếu Linux/ONNX native, đo CPU và RAM ở memory limit thực, kiểm tra production configuration và load.
- Phase 7.3 sẽ chuẩn bị Supabase Hosted, migrations, HTTPS/CORS, callback Auth và SMTP. Kiểm thử key persistence, Storage private, backup/restore và ngân sách hosting; xác nhận giấy phép model/dependencies trước khi công bố bản demo.

[Kế hoạch kiểm thử](TEST_PLAN.md) · [Kết quả](TEST_REPORT.md) · [Audit bảo mật](SECURITY_AUDIT.md) · [Hiệu năng](PERFORMANCE_BASELINE.md) · [Tích hợp AI](AI_INTEGRATION_TEST_REPORT.md) · [Ảnh Before/After](screenshots/phase-7.1/README.md)
