# Kiến trúc hệ thống

## Phạm vi MVP

MVP gồm trang chủ, upload/kéo-thả/chụp ảnh, validate ảnh phía client và server, dự đoán qua backend, kết quả có độ tin cậy/top 3/thời gian/model, thư viện bệnh, đăng nhập Supabase, lưu/xóa lịch sử cá nhân và phản hồi đúng/sai. Admin tối thiểu xem thống kê thực, quản lý bệnh, phản hồi và metadata model.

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
                 └─ HTTP nội bộ + timeout
                      └─ FastAPI AI Service
                           └─ PredictionService
                                ├─ MockPredictionService
                                └─ YoloPredictionService -> best.pt
```

Frontend không gọi FastAPI. Backend là ranh giới nghiệp vụ: xác thực token, quyền sở hữu, validate nội dung ảnh, điều phối upload/inference và ghép kết quả với kiến thức bệnh.

## Frontend

Tổ chức theo page + feature nhỏ. `pages/` điều phối route, `features/prediction/` chứa luồng upload, `components/ui/` là design system, `lib/` chứa API client và mock adapter. TanStack Query quản lý server state; local state chỉ giữ preview và bước UI. Khi backend sẵn sàng, mock adapter được thay bằng Axios mà không đổi contract màn hình.

## Backend (Phase 4)

Một Web API duy nhất, phân lớp vừa đủ:

```text
Controllers -> Application services -> EF Core / AI client / Storage client
                ↕ DTOs + validation
Entities + DbContext
```

Áp dụng Problem Details thống nhất, rate limit cho prediction, authorization policy `Admin`, kiểm tra ownership tại service và cancellation/timeout khi gọi AI.

Supabase Auth xử lý đăng ký, đăng nhập và refresh. API xác minh JWT qua JWKS, đặt UUID đã xác minh vào phiên PostgreSQL dành cho runtime và kiểm tra quyền trước khi gọi Storage. Demo InMemory là cấu hình riêng. [Phân quyền và lưu trữ](SECURITY.md)

## Luồng dự đoán

1. Client kiểm tra định dạng/dung lượng và gửi multipart tới backend.
2. Backend đọc magic bytes, decode ảnh trong giới hạn, chuẩn hóa metadata và không lưu ảnh khách nếu chưa đồng ý.
3. Phase 4 giữ MockPredictionService. Backend sẽ gọi FastAPI bằng stream với timeout và correlation ID ở Phase 5.
4. Hợp đồng suy luận hỗ trợ classification và detection.
5. Backend ánh xạ `predicted_class` sang `diseases`, áp dụng ngưỡng cấu hình và trả kiến thức đã duyệt.
6. API cấp phiếu gắn hash ảnh và kết quả. Người dùng chủ động lưu ảnh private sau khi đăng nhập. Lịch sử và phản hồi đọc qua API.

## Khả năng mở rộng có kiểm soát

Scale frontend tĩnh độc lập; tăng instance API khi cần; AI service ban đầu chạy một máy và giới hạn semaphore. Không thêm queue/cache phân tán cho tới khi đo tải chứng minh cần thiết.

