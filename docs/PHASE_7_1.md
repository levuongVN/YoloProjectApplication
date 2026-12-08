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

**Phần mềm đã qua lượt xác minh cuối. AI-04 đã xác minh bằng metadata khôi phục.** Baseline closeout là `1686432b84264cf8fe5c3346105cf42e3962e65e`. Đã truy xuất 4.239/4.239 đường dẫn nguồn và tái tính đúng fingerprint Clean Retrain, giữ nguyên split trong ZIP. Benchmark 12C đối chiếu từ output đã lưu; PyTorch–ONNX khớp 45/45 box trên 16 ảnh Validation. Các file Clean Retrain gốc và CSV gốc của 12C vẫn chưa tìm được. Đây là hạn chế lưu trữ hồ sơ; việc chuẩn bị Phase 7.2 có thể tiếp tục. [Báo cáo AI và manifest khôi phục](AI_INTEGRATION_TEST_REPORT.md)

- Thử ngắt và phục hồi PostgreSQL, Supabase Auth và Storage thật trên stack Docker riêng. Thử lỗi ghi PostgreSQL ngay sau upload và ngay sau xóa object. API giới hạn request Storage ở 10 giây, vẫn giữ nguyên trạng thái bền vững và retry hiện có.
- Đã diễn tập phục hồi DB và 4 object private vào stack khác. Đã kiểm tra tài khoản, hash, signed URL mới, bounding box, phản hồi, registry và quyền RLS. Báo cáo ghi riêng chính sách phiên và receipt lúc restore.
- Đã đo 30 lượt inference tuần tự, burst trên backend Release và API PostgreSQL ở 1.000/10.000 bản ghi synthetic. Không đổi inference, ngưỡng, rate limit hoặc index.
- Chromium, Firefox và WebKit đều qua luồng ONNX, Auth, History, đổi tài khoản và Admin. Camera thiết bị thật nằm ngoài lượt thử này.
- Đã quét lịch sử Git và file tracked bằng Gitleaks. Lượt QA chạy lại UI 25/25, Vitest 9/9, xUnit 36/36 kiểm thử mặc định có môi trường. Bài benchmark opt-in chạy riêng. Bộ parity 39 ảnh giữ bằng chứng từ lượt trước vì runtime và pipeline không đổi; ảnh Test đã được đối chiếu thêm với Ultralytics 8.4.202.

[Các kết quả chi tiết và mục còn mở](TEST_REPORT.md) · [Bằng chứng closeout](test-evidence/phase-7.1/closeout/)

## Chạy local

```sh
npx --yes supabase@3.5.0 --workdir database start &&
TOMATOCARE_FRONTEND_PORT=5186 sh scripts/start-local.sh
```

[Frontend](http://127.0.0.1:5186/) · [Admin](http://127.0.0.1:5186/admin) · [Health](http://localhost:5080/api/health) · [Swagger](http://localhost:5080/swagger/index.html)

Cổng 5186 nằm trong allowlist callback Auth. Closeout sử dụng API và frontend riêng, giữ nguyên bản demo local do chủ dự án đang chạy.

## Kế hoạch các chặng sau

- Phase 7.2 sẽ đóng gói Docker, đối chiếu Linux/ONNX native, đo CPU và RAM ở memory limit thực, kiểm tra production configuration và load.
- Phase 7.3 sẽ chuẩn bị Supabase Hosted, migrations, HTTPS/CORS, callback Auth và SMTP. Kiểm thử key persistence, Storage private, backup/restore và ngân sách hosting; xác nhận giấy phép model/dependencies trước khi công bố bản demo.

[Kế hoạch kiểm thử](TEST_PLAN.md) · [Kết quả](TEST_REPORT.md) · [Audit bảo mật](SECURITY_AUDIT.md) · [Hiệu năng](PERFORMANCE_BASELINE.md) · [Tích hợp AI](AI_INTEGRATION_TEST_REPORT.md) · [Ảnh Before/After](screenshots/phase-7.1/README.md)
