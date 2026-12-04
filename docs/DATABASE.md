# Database và ERD

## ERD

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : owns
  PROFILES ||--o{ PREDICTIONS : creates
  PROFILES ||--o{ FEEDBACKS : submits
  PROFILES ||--o{ PREDICTION_RECEIPTS : redeems
  DISEASES ||--o{ PREDICTIONS : classified_as
  AI_MODELS ||--o{ PREDICTIONS : produced_by
  PREDICTIONS ||--o| FEEDBACKS : receives

  PROFILES { uuid id PK, text full_name, text avatar_url, text role, timestamptz created_at, timestamptz updated_at }
  DISEASES { uuid id PK, text class_name UK, text display_name_vi, text display_name_en, text category, text description, text[] symptoms, text[] causes, text[] conditions, text[] treatment, text[] prevention, text image_url, jsonb reference_sources, boolean is_published }
  AI_MODELS { uuid id PK, text model_name, text version, text task_type, jsonb metrics, boolean is_active, timestamptz created_at }
  PREDICTIONS { uuid id PK, uuid user_id FK, uuid disease_id FK, uuid model_id FK, text image_path, text predicted_class, numeric confidence, jsonb top_predictions, jsonb detections, integer inference_time_ms, text mode, boolean is_low_confidence, text status, timestamptz created_at }
  FEEDBACKS { uuid id PK, uuid prediction_id FK, uuid user_id FK, boolean is_correct, text suggested_class, text comment, timestamptz created_at }
  PREDICTION_RECEIPTS { uuid id PK, uuid user_id FK, timestamptz expires_at }
```

## Điều chỉnh có chủ đích

- Dùng UUID cho toàn bộ entity để không lộ sequence và thuận lợi đồng bộ.
- Mảng text cho các mục có thứ tự; `jsonb` cho nguồn tham khảo/top predictions/metrics có cấu trúc thay đổi.
- `is_published` ngăn nội dung chưa duyệt xuất hiện công khai.
- `predictions.user_id` bắt buộc trong SQL. Kết quả khách được trả về trong phiên và chỉ ghi row khi đã đăng nhập và yêu cầu lưu.
- Unique `(model_name, version)` và chỉ một model active bằng partial unique index.
- Unique `feedbacks.prediction_id` giới hạn một phản hồi tổng hợp cho mỗi kết quả; có thể mở rộng thành lịch sử sau.

## Index và ràng buộc

Index dự kiến: prediction `(user_id, created_at desc)`, `(disease_id, created_at)`, feedback `(user_id, created_at)`, disease search `lower(display_name_vi)`/`class_name`, model partial index `where is_active`. Confidence trong `[0,1]`; inference time không âm; role chỉ `user|admin`; task type chỉ `classification|detection`.

## RLS và quyền

- Bật RLS trên mọi bảng trong schema được expose và revoke quyền mặc định dư thừa.
- `profiles`: login của backend đọc hồ sơ theo subject và quyền admin đã lưu, cập nhật cột hồ sơ của chính chủ.
- `diseases`: backend phục vụ bản ghi công khai cho khách. Ghi hoặc đọc bản nháp qua backend Admin.
- `predictions` và `feedbacks`: RLS áp dụng subject xác minh từ JWT do backend đặt trên phiên Npgsql; API kiểm tra riêng quyền sở hữu.
- `ai_models`: runtime đọc metadata cần cho kết quả và quản trị. Seed model mock có metrics rỗng.
- Role admin lấy từ dữ liệu tin cậy/app metadata do server quản lý, không lấy từ `user_metadata` có thể tự sửa.

Supabase từ 2026 không còn tự expose bảng mới ra Data API trong mọi cấu hình. Migration Phase 4 phải explicit `GRANT` đúng operations bên cạnh RLS. Storage dùng bucket private `prediction-images`, path `{user_id}/{prediction_id}/original.ext`, policy ownership trên `storage.objects`; signed URL ngắn hạn do backend cấp.

## Migration

Phase 3 có mapping EF Core cho các bảng, khóa ngoại truy vấn và index dự kiến. Mapping backend liên kết `user_id` với `profiles.id`, đại diện cho UUID người dùng trong `auth.users`. Tạo profile, ràng buộc với `auth.users`, migration và xử lý xóa tài khoản sẽ được kiểm chứng cùng Supabase ở Phase 4. API không tự tạo schema khi khởi động.

Phase 4 sẽ dùng Supabase CLI hiện hành để tạo migration, chạy local database, pgTAP test RLS và advisors trước khi áp dụng project thật. Không có migration giả trong Phase 1 vì chưa có Supabase CLI/project local để kiểm chứng.

