# Phase 7.2.0 · Audit baseline trước triển khai

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

Baseline `c9c3a5daf19bcf3a8bd7cd55432396105b45a718`, worktree sạch lúc bắt đầu. Hệ thống dùng monorepo hiện tại. [Quy tắc dự án](../AGENTS.md) · [Kiến trúc](ARCHITECTURE.md)

## Kiểm tra cấu trúc và hợp đồng

- Router có trang chủ, nhận diện/kết quả, thư viện, đăng nhập/đăng ký, quên/đặt lại mật khẩu, xác minh email, hồ sơ/lịch sử, chi tiết lịch sử, Admin và 404. Hồ sơ/lịch sử dùng ProtectedRoute. [Router](../frontend/src/App.tsx)
- API gồm health/live/ready, catalog bệnh, quản lý catalog, multipart predict/save, danh sách/chi tiết/report/image/delete của lịch sử, hồ sơ GET/PUT, feedback POST/PUT, Admin feedback/users/models/official/system/dashboard. OpenAPI có điều kiện theo môi trường. [API](API.md) · [Controllers](../backend/TomatoCare.Api/Controllers/) · [Startup](../backend/TomatoCare.Api/Program.cs)
- Ba migration quản lý schema, catalog và mapping YOLO26. Business tables dùng dedicated PostgreSQL role và RLS. JWT Supabase, ownership, private Storage và receipt ở Backend. [Migrations](../database/supabase/migrations/) · [Database](DATABASE.md) · [SQL RLS test](../database/tests/phase4_rls.sql)
- Docker Compose phục vụ React qua Nginx, Backend .NET 10 CPU trong mạng riêng, model mount chỉ đọc, key ring dùng volume. ARM64 và AMD64 giả lập có bằng chứng riêng. Artifact được băm lại ở lần audit, khớp SHA-256 chính thức. [Compose](../compose.yaml) · [Tích hợp ONNX](ONNX_INTEGRATION.md) · [Model card](MODEL_CARD.md) · [Phase 7.2](PHASE_7_2.md)

## Trạng thái trước khi sửa mã

| Hạng mục | Trạng thái | Dẫn chứng |
| --- | --- | --- |
| AI-01 · Input quality | PARTIAL | Backend kiểm tra 5 MiB, 20 MP, định dạng JPEG/PNG/WebP, ảnh một frame và giải mã đầy đủ. Preview chưa cảnh báo độ sáng, mờ hay chi tiết. [ImageValidator](../backend/TomatoCare.Api/Services/ImageValidator.cs) · [Detect](../frontend/src/pages/DetectPage.tsx) |
| AI-02 · Ảnh ngoài phạm vi | PARTIAL | Parity có ảnh kỹ thuật không lá nhưng chưa có bộ challenge ảnh ngoài phạm vi phân nhóm và đo false positive riêng. [Model parity](MODEL_PARITY_REPORT.md) |
| AI-03 · Upload | PARTIAL | Có preview, file picker, drag/drop, EXIF ở ONNX và receipt kiểm hash. File vượt byte bị từ chối. [Detect](../frontend/src/pages/DetectPage.tsx) · [Predict/Save](../backend/TomatoCare.Api/Controllers/PredictionsController.cs) |
| AI-04 · Trạng thái kết quả | PARTIAL | Có no detection, Healthy, mixed, nhiều lớp, unavailable, timeout và busy. Còn thiếu cảnh báo chất lượng ảnh. [Result](../frontend/src/pages/ResultPage.tsx) · [Mapping lỗi](../frontend/src/services/predictionService.ts) |
| AI-05 · Camera | PARTIAL | File input dùng `capture=environment`. Kiểm thử thiết bị Android/iPhone thật **NOT_TESTED**. [Detect](../frontend/src/pages/DetectPage.tsx) · [Test report](TEST_REPORT.md) |
| USER-01/02 · PDF và tải ảnh | NOT_IMPLEMENTED | ResultViewer xem, zoom, lọc box. Report API trả JSON. [Viewer](../frontend/src/features/prediction/ResultImageViewer.tsx) · [API](API.md) |
| USER-03/04/05 · Tài khoản và lịch sử | PARTIAL | Có hồ sơ, danh sách/lọc lịch sử, xóa từng kết quả. Chưa có luồng tự xóa account hoàn chỉnh, avatar, email mới, ghi chú và CSV. [Phase 4.1](PHASE_4_1.md) · [API](API.md) |
| ADMIN-01/02/03 | PARTIAL | Có tìm kiếm/phân trang, danh sách feedback, aggregation kết quả lưu. Cấp role theo SQL, chưa có khóa account, workflow review và telemetry inference. [Admin Guide](ADMIN_GUIDE.md) · [Phase 6](PHASE_6.md) |
| ADMIN-04 · Audit log | NOT_IMPLEMENTED | Admin mutations hiện có không ghi audit trail chuyên dụng trong schema. [Controllers](../backend/TomatoCare.Api/Controllers/) · [Migrations](../database/supabase/migrations/) |
| ADMIN-05 · Registry | IMPLEMENTED | Model chính thức cố định, offline metrics, mapping, checksum và readiness. Thống kê vận hành mới nằm ở ADMIN-03. [Phase 6](PHASE_6.md) · [Model card](MODEL_CARD.md) |
| QA-01/02/03 | PARTIAL | Đã có nguồn ảnh, scope review, Playwright, xUnit, SQL RLS và audit Phase 7.1. Gate toàn bộ chức năng mới thuộc 7.2.4. [Nguồn ảnh](IMAGE_SOURCES.md) · [Security audit](SECURITY_AUDIT.md) |
| QA-04 · Storage Hosted | PARTIAL | Maintenance dry-run, lock, retry và bảo vệ completed có kiểm thử local. Hosted runtime ngoài checkpoint. [Storage Maintenance](STORAGE_MAINTENANCE.md) |
| QA-05 · Data Protection | PARTIAL | Restart/recreate và key ring trống đã thử. Mã hóa at rest và chuyển host chưa được xác minh. [Phase 7.2](PHASE_7_2.md) |
| QA-06 · CI | NOT_IMPLEMENTED | Baseline chưa có GitHub Actions workflow. [Gate hiện có](../AGENTS.md) |
| QA-07/08 | PARTIAL | Có benchmark ARM64, kiểm tra parity, hồ sơ giấy phép và checklist. Gate sau hoàn thiện feature thuộc 7.2.4. [Hiệu năng](LINUX_PERFORMANCE_REPORT.md) · [Chuẩn bị triển khai](DEPLOYMENT_PREPARATION.md) |
| Cloud, Supabase Hosted, model mới, huấn luyện | OUT_OF_SCOPE | Checkpoint hiện tại chỉ cho phép audit và 7.2.1. [Deployment checklist](DEPLOYMENT_PREPARATION.md) |

## Baseline chạy lại trước chỉnh sửa

`npm ci`, lint và production build thành công. Vitest 9/9, Playwright Chromium 25/25. `dotnet restore --locked-mode`, Release build 0 cảnh báo/lỗi và xUnit 36/36 bài mặc định. Hai bài ONNX opt-in **NOT RUN** trong lượt xUnit baseline. RLS và Docker/Auth là bằng chứng lịch sử ở bảng audit, chưa chạy lại trong lượt baseline này. [Bản ghi baseline](test-evidence/phase-7.2.1/baseline.json) · [Desktop](screenshots/phase-7.2.1/before-desktop.jpg) · [Mobile](screenshots/phase-7.2.1/before-mobile.jpg)
