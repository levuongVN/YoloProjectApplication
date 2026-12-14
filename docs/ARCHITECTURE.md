# Kiến trúc hệ thống

## Phạm vi MVP

MVP gồm trang chủ, upload/kéo-thả/chụp ảnh, validate ảnh phía client và server, dự đoán qua backend, kết quả có bounding box/độ tin cậy/thời gian/model, thư viện bệnh, đăng nhập Supabase, lưu/xóa lịch sử cá nhân và phản hồi đúng/sai. Admin tối thiểu xem thống kê thực, quản lý bệnh, phản hồi và metadata model.

Ngoài MVP: social login, xuất báo cáo, đối chiếu model, phân tích vùng bệnh nâng cao, đa ngôn ngữ và PWA/offline. Huấn luyện model trên web không nằm trong phạm vi.

## Sơ đồ thành phần

```text
Browser
  ├─ Supabase Auth (đăng ký/đăng nhập/refresh token)
  └─ React SPA
       └─ HTTPS + Bearer JWT
            └─ ASP.NET Core Web API
                 ├─ PostgreSQL (EF Core/Npgsql)
                 ├─ Supabase Storage (private bucket, signed URL)
                 └─ IPredictionService
                      ├─ MockPredictionService (Development/Testing)
                      └─ ONNX Runtime CPU → YOLO26-M FP32
```

Backend xác thực token, kiểm tra quyền sở hữu và nội dung ảnh, chạy inference trong process .NET và ghép kết quả với kiến thức bệnh.

## Frontend

Tổ chức theo page + feature nhỏ. `pages/` điều phối route, `features/prediction/` chứa luồng upload, `components/ui/` là design system, `lib/` chứa API client và mock adapter. TanStack Query quản lý server state; local state chỉ giữ preview và bước UI. API mode dùng Axios và cùng schema Zod với mock.

## Backend

Một Web API duy nhất, phân lớp vừa đủ:

```text
Controllers -> Application services -> EF Core / ONNX Runtime / Storage client
                ↕ DTOs + validation
Entities + DbContext
```

Áp dụng Problem Details thống nhất, rate limit cho prediction, authorization policy `Admin`, kiểm tra ownership tại service và cancellation và timeout cho ONNX Runtime.

Supabase Auth xử lý đăng ký, đăng nhập và refresh. API xác minh JWT qua JWKS, đặt UUID đã xác minh vào phiên PostgreSQL dành cho runtime và kiểm tra quyền trước khi gọi Storage. Demo InMemory là cấu hình riêng. [Phân quyền và lưu trữ](SECURITY.md)

## Luồng dự đoán

1. Client kiểm tra định dạng/dung lượng và gửi multipart tới backend.
2. Backend đọc magic bytes, decode ảnh trong giới hạn, chuẩn hóa metadata và không lưu ảnh khách nếu chưa đồng ý.
3. ONNX Runtime chạy một session CPU dùng chung. Mỗi request có tensor, bộ đệm và RunOptions riêng.
4. Hợp đồng suy luận hỗ trợ classification và detection.
5. Backend lọc ngưỡng, chạy class-aware NMS, hoàn tác letterbox rồi liên kết lớp chuẩn hóa với mục đã công khai trong `diseases`.
6. API cấp phiếu gắn hash ảnh và kết quả. Người dùng chủ động lưu ảnh private sau khi đăng nhập. Lịch sử và phản hồi đọc qua API.

## Khả năng mở rộng có kiểm soát

Frontend tĩnh triển khai độc lập. Mỗi instance API giữ một native session và giới hạn inference đồng thời bằng semaphore. Đo CPU và bộ nhớ trước khi tăng số instance.

## Quản trị

React tải riêng module `/admin` với nested routes. API xác minh role `admin` từ database và truy vấn bằng runtime role hiện có. PostgreSQL tổng hợp theo UTC, model hoặc mock, lớp chính, số ảnh theo lớp và số bbox trước khi trả về frontend. Viewer ảnh mở rộng dùng cùng dữ liệu normalized và phép căn ảnh của trang kết quả.

## Kiểm tra trạng thái và frontend Phase 7.1

Public `/api/health` báo liveness và readiness ONNX từ phiên đã warm-up. Chi tiết `/api/admin/system` được kiểm tra quyền theo profile DB rồi chạy các probe có thời hạn cho DB, Supabase Auth và metadata bucket private. Admin shell và Model Registry dùng projection nhẹ `probe=false`; trang System Status chạy probe thật. Registry lấy bản ghi chính thức theo tên và phiên bản của artifact. Route Dashboard tải Recharts riêng, còn tính năng animation được nạp động. [Báo cáo Phase 7.1](PHASE_7_1.md)

## Docker Phase 7.2

Nginx non-root phục vụ React production build và proxy `/api/` tới ASP.NET Core trên mạng Compose. Nginx publish loopback cổng 5196, Backend tiếp tục chạy ONNX trong process. Model mount chỉ đọc và Data Protection dùng volume riêng. Supabase giữ database, Auth và ảnh private. Smoke local dùng public issuer của Supabase và URL vận chuyển nội bộ chỉ khi bật cấu hình local. [Docker Guide](DOCKER_GUIDE.md)

## Chất lượng ảnh đầu vào Phase 7.2.1

Trình duyệt đánh giá nhanh sáng/tối, tương phản, độ phân giải và độ sắc nét trên ảnh preview. JPEG vượt giới hạn phù hợp được chuẩn hóa trước khi tạo một File duy nhất cho preview, inference, receipt và lưu trữ. Cảnh báo theo phiên React. Backend vẫn kiểm tra ảnh độc lập và thực thi pipeline ONNX hiện tại. [Báo cáo chất lượng ảnh](AI_INPUT_QUALITY_REPORT.md)

## Phạm vi MVP cuối

React và .NET 10 dùng Supabase Free cho Auth, PostgreSQL và Storage private. ONNX Runtime chạy trong tiến trình .NET. Cổng phiên và quyền Admin/owner phục vụ các chức năng hiện hành. Xóa dữ liệu ở mức từng prediction. [Phạm vi đóng băng](MVP_SCOPE_FREEZE.md)
