# Tiến độ

## Phase 1 – Phân tích và khởi tạo

- [x] Xác nhận workspace và kiểm tra runtime/cổng.
- [x] Khởi tạo một Git repository tại root.
- [x] Xác định MVP và kiến trúc.
- [x] Thiết kế ERD, quyền sở hữu và RLS.
- [x] Thiết kế REST/AI contract.
- [x] Tạo quy tắc agent, README, env examples và tài liệu.
- [x] Tạo scaffold monorepo có nội dung thực tế.
- [x] Tạo ASP.NET Core API và project test dùng .NET 10.

## Phase 2 – Frontend

- [x] Design tokens, Button, Progress, Skeleton và Sonner chuyển thể từ shadcn/ui.
- [x] Layout responsive, header, footer, route transition.
- [x] Trang chủ có nội dung và minh họa sản phẩm.
- [x] Trang nhận diện có chọn/kéo thả/camera, xem trước, kiểm tra tệp và loading. Playwright đã kiểm tra chọn ảnh, đổi, xóa, định dạng và dung lượng.
- [x] Sáu kịch bản mock có thể chọn trong development. Playwright đã chạy qua cả sáu kịch bản.
- [x] Kết quả giữ ảnh khi chuyển trang và hiện trạng thái trống khi mở trực tiếp hoặc reload. Playwright xác minh ảnh giải mã được ở trang kết quả.
- [x] Trạng thái lỗi và timeout, toast, cảnh báo độ tin cậy thấp và reduced motion.
- [x] Axios, TanStack Query, cấu hình mock/API và schema chung có test contract với response giả lập.
- [x] Playwright đã kiểm tra bố cục ở 390, 768 và 1440 px, liên kết bỏ qua điều hướng và menu bằng bàn phím.
- [ ] Kiểm thử camera trên thiết bị thật và tích hợp dịch vụ backend đang chạy.
- [ ] Kết nối API thật (Phase 3/5).
- [ ] Auth/lịch sử/thư viện/admin (Phase 4/6).

## Phase 2.1 – Redesign frontend

- [x] Lưu file tham chiếu chính thức và chuyển hệ thống giao diện sang Be Vietnam Pro, bảng màu xanh/slate và bố cục của bản demo.
- [x] Redesign header, footer, trang chủ, trang nhận diện, trang kết quả và trạng thái trống.
- [x] Thư viện có tìm tiếng Việt/Anh, lọc nhóm tác nhân, dialog và tab kiến thức Radix.
- [x] Nhận diện có PNG mẫu, kích thước ảnh từ trình duyệt, zoom kết quả và ghi chú nháp.
- [x] Leaf Inspector có xoay, zoom, reset, lật, chọn tình trạng, hotspot và mở rộng.
- [x] Đối chiếu bản tham chiếu với ảnh chụp và kiểm tra responsive ở 390/768/1024/1440 px. Cả 5 test Vitest và 18 test Playwright đã qua.
- [ ] Kiểm tra thật camera trên điện thoại, Auth, gửi phản hồi và lưu kết quả sau khi kết nối Supabase.

## Phase 2.2 – Hoàn thiện frontend

- [x] Nâng cấp trang chủ, nhận diện, kết quả và thư viện trên desktop và mobile.
- [x] Bổ sung ảnh lá cà chua có nguồn và chú thích giấy phép.
- [x] Cải thiện vật liệu và bề mặt lá trong Canvas 2D, giữ giao diện điều khiển và fallback.
- [x] Chỉnh focus, skip link và cuộn khi đổi route. Bổ sung kiểm thử Playwright.
- [x] Lưu [ảnh Before/After](screenshots/phase-2.2/README.md) và ghi lại [kết quả kiểm tra](UI_POLISH.md).

## Phase 3 – Backend .NET

- [x] Solution .NET 10, EF Core/Npgsql và InMemory cho chạy local.
- [x] OpenAPI, Swagger UI, DTO, Problem Details, giới hạn và giải mã ảnh.
- [x] API mock nhận diện và API danh mục, hồ sơ, lịch sử, phản hồi, quản trị.
- [x] JWT Supabase qua JWKS và policy phân quyền dựa trên hồ sơ trong database.
- [x] 12 test backend qua TestServer và kiểm tra dịch SQL bằng Npgsql. Smoke test HTTP với PNG hợp lệ đã xác minh Swagger, CORS và schema Zod của frontend.
- [ ] Xác minh Supabase Auth/PostgreSQL, migration và thao tác private Storage trên project thật (Phase 4).
- [x] Chọn implementation ONNX trực tiếp trong ASP.NET Core ở Phase 5.

## Phase 4 – Supabase

- [x] Migration PostgreSQL, role runtime, RLS, bucket private và seed danh mục đã review.
- [x] Tài khoản, hồ sơ, receipt, lưu và xóa ảnh, lịch sử, phản hồi và bảo vệ API quản trị.
- [x] Kiểm chứng migration và quyền truy cập bằng PostgreSQL local. Hướng dẫn cấu hình [Supabase](SUPABASE_SETUP.md) và [bảo mật](SECURITY.md).
- [ ] Xác minh và áp dụng vào project hosted do chủ dự án chọn.

## Phase 4.1 – Hoàn thiện tài khoản và lịch sử

- [x] Auth layout, dropdown tài khoản và hồ sơ.
- [x] Bộ lọc và phân trang server, trạng thái độ tin cậy và combobox phản hồi.
- [x] Xử lý phiếu hết hạn, tách cache theo tài khoản và đối soát Storage local.

## Phase 5 – YOLO26-M Object Detection

- [x] Model chính thức và phiên ONNX Runtime CPU dùng chung.
- [x] Hợp đồng detection, registry và catalog, lưu toàn bộ vùng vào lịch sử.
- [x] Overlay SVG, chọn vùng, zoom, kiến thức theo vùng và tương thích classification.
- Xem [bàn giao Phase 5](PHASE_5.md) và [đối chiếu parity](MODEL_PARITY_REPORT.md).

## Phase 5.1 – Đọc kết quả và tra cứu

- [x] Lọc vùng theo lớp, làm nổi bật box đã chọn, thu gọn nhãn khi nhiều vùng và cuộn ảnh khi zoom.
- [x] Lọc lịch sử theo cả lớp chính lẫn lớp của vùng phụ. Phân trang tiếp tục chạy phía server.
- [x] Thêm ảnh có ghi nguồn cho Sâu vẽ bùa, Mốc lá, Khảm lá và Nhện đỏ.

## Phase 6 · Quản trị MVP

- [x] Admin dashboard, CRUD danh mục, tra cứu người dùng, phản hồi, model registry và trạng thái hệ thống.
- [x] Viewer bbox mở rộng và làm rõ kết quả nhiều lớp.
- [x] Bổ sung output parity .NET độc lập.
- Xem [bàn giao Phase 6](PHASE_6.md) và [hướng dẫn Admin](ADMIN_GUIDE.md).

## Các bước tiếp theo

- [ ] Trước Cloud, kiểm tra tải thực tế trên Linux và giới hạn RAM của hosting.
- [ ] Hoàn thiện cấu hình Supabase Hosted.
- [ ] Kiểm tra điều kiện giấy phép AGPL-3.0 của model theo [Model Card](MODEL_CARD.md).


## Phase 7.1 · Kiểm thử hệ thống và hoàn thiện giao diện

- [x] Health probes Auth/Storage, Registry độc lập phân trang, nhãn Feedback và khóa category Healthy.
- [x] Kiểm thử AI tích hợp, parity 39 ảnh, regression, phân quyền/RLS, hiệu năng local và screenshots.
- [x] Diễn tập ngắt PostgreSQL/Auth/Storage, xử lý lỗi giữa DB và Storage, hết hạn URL ký và khôi phục DB/ảnh fixture trên stack riêng.
- [x] Closeout cross-browser, security regression và đo lại ONNX/API.
- [x] Đối chiếu benchmark và parity 12C từ output notebook, 45/45 box trên 16 ảnh Validation.
- [x] AI-04 xác minh được fingerprint toàn bộ Clean Retrain từ metadata khôi phục. Hồ sơ gốc vẫn chưa tìm được. [Bàn giao Phase 7.1](PHASE_7_1.md)

## Phase 7.2 · Docker và runtime Linux

- [x] Build Frontend production và Backend Release cho ARM64 và AMD64.
- [x] Xác minh ONNX ARM64, AMD64 giả lập, benchmark cgroup và theo dõi lỗi artifact.
- [x] Kiểm tra Auth, PostgreSQL, private Storage, RLS và receipt qua reverse proxy.
- [ ] Chạy validation tải trên CPU native của hosting dự kiến trong bước chuẩn bị triển khai.

[Báo cáo Phase 7.2](PHASE_7_2.md) · [Checklist Phase 7.3](DEPLOYMENT_PREPARATION.md)

## Checkpoint Phase 7.2.1

- Audit baseline và trạng thái triển khai trong [PRE_DEPLOYMENT_AUDIT](PRE_DEPLOYMENT_AUDIT.md).
- Xác minh cảnh báo chất lượng, JPEG trước upload, trạng thái API, camera file picker và ảnh ngoài phạm vi trong [bàn giao 7.2.1](PHASE_7_2_1.md).
- Nghiệm thu Android Chrome/iPhone Safari trên thiết bị thật còn chờ. Xem phạm vi và gate hiện hành trong [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

## Checkpoint Phase 7.2.2

- Tải PDF, ảnh dùng cho nhận diện, ảnh có box và ảnh theo lớp lọc.
- Avatar private, xác minh đổi email, tiêu đề và ghi chú riêng, CSV theo bộ lọc.
- Xóa tài khoản từng bị BLOCKED ở checkpoint này. Phạm vi cuối đã hoãn USER-05.
- Kết quả chạy thực tế ở [PHASE_7_2_2](PHASE_7_2_2.md). Xem lộ trình hiện hành ở cuối file.

## Phase 7.2 Final

- USER-05 **DEFERRED – OUT OF MVP SCOPE**. Hủy các kế hoạch mở rộng 7.2.2b–d và 7.2.3. Phase 7.2 Final thay 7.2.4.
- Giữ cổng phiên, role Admin, owner RLS và xóa từng kết quả. [Kiểm thử cuối](FINAL_MVP_AUDIT.md)
- Trước khi triển khai, xác minh Hosted Free, SMTP, camera thiết bị thật và giấy phép phân phối. [Phạm vi và gate](MVP_SCOPE_FREEZE.md)
