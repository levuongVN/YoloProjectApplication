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
  PREDICTIONS { uuid id PK, uuid user_id FK, uuid disease_id FK, uuid model_id FK, text image_path, text predicted_class, numeric confidence, jsonb top_predictions, jsonb detections, integer image_width, integer image_height, integer inference_time_ms, text mode, boolean is_low_confidence, text status, timestamptz created_at }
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
- `ai_models`: runtime đọc metadata cần cho kết quả và quản trị. Model mock giữ metrics rỗng. YOLO26-M có metadata artifact và đánh giá offline trong `metrics`.
- Role admin lấy từ dữ liệu tin cậy/app metadata do server quản lý, không lấy từ `user_metadata` có thể tự sửa.

Supabase từ 2026 không còn tự expose bảng mới ra Data API trong mọi cấu hình. Migration Phase 4 phải explicit `GRANT` đúng operations bên cạnh RLS. Storage dùng bucket private `prediction-images`, path `{user_id}/{prediction_id}/original.ext`, policy ownership trên `storage.objects`; signed URL ngắn hạn do backend cấp.

## Migration

Áp dụng migration theo thứ tự bằng Supabase CLI local. API ánh xạ schema có sẵn qua EF Core. Phase 5 thêm hai chiều ảnh đã xoay EXIF, giữ null cho lịch sử cũ. Cột `detections` giữ JSON đầy đủ của từng vùng.

Migration Phase 5 đăng ký `YOLO26-M / fp32-500087cc5768 / detection` một lần. Luồng lưu tra đúng model name, version và task type. Readiness đến từ native session của instance API. Danh mục thêm `leaf_miner`, `leaf_mold`, `mosaic_virus` và `spider_mites`. Giữ `tomato_yellow_leaf_curl_virus` để tương thích lịch sử và giữ mục Bacterial Spot để tra cứu. Role và RLS Phase 4 tiếp tục áp dụng.

## Dữ liệu quản trị Phase 6

Phase 6 dùng schema và grants hiện tại. Thống kê lớp chính dùng `predicted_class`. Thống kê từng vùng dùng `jsonb_array_elements(detections)` và đếm distinct UUID ảnh theo lớp. Danh sách phản hồi join predictions và ai_models để lấy lớp chính, mode và phiên bản, rồi phân trang trên server. Admin chỉ ngừng công khai mục bệnh để giữ liên kết lịch sử.

## Benchmark và chuẩn bị backup Phase 7.1

Benchmark dùng bảng tạm có cùng index, synthetic 100, 1.000 và 10.000 dự đoán, rồi rollback. RLS chạy riêng trên schema thật. Không có migration index trong lượt này. [Kết quả và query plans](PERFORMANCE_BASELINE.md)

Kế hoạch backup gồm phiên bản PostgreSQL, migration, khóa Data Protection và cấu hình phục hồi được quản lý riêng. Chọn cửa sổ nhất quán để chụp DB và private Storage, thống kê số object, mã SHA-256, owner và đường dẫn, rồi mã hóa dữ liệu sao lưu. Đối chiếu bản ghi completed với object tương ứng và kiểm kê pending/deleting trước khi lưu snapshot.

Kế hoạch restore dùng project test cô lập. Khôi phục schema, role, grants, DB rồi đến bucket private và object. Kiểm tra RLS theo tài khoản, metadata và SHA-256, URL ký mới, History, feedback và dry-run Storage Maintenance. Ghi thời gian khôi phục, điểm phục hồi và sai khác trước khi chuyển sang bước triển khai. Closeout đã diễn tập trên hai project Docker riêng, source ở 55401/55402 và restore ở 55501/55502. Khi các actor fixture ngừng ghi, backup bytes bucket và logical dump Auth/app. Import vào DB đích đã chạy migrations và trống dữ liệu người dùng; sau đó upload lại object vào bucket private. Đối chiếu 6 danh tính, 4 dự đoán, 2 phản hồi, 2 model, 10 mục kiến thức, 4 object, ownership, hash, box và URL ký mới. Dump/import và kiểm chứng hoàn thành trong khoảng hai giây theo timestamp file trên máy này. Số đo chỉ áp dụng cho bộ fixture nhỏ.

Backup gồm Auth users/identities, dữ liệu app và receipt claims. Khóa ký, phiên Auth cũ và cấu hình môi trường do stack đích quản lý riêng. Sau restore, đăng nhập lại và nhận diện lại đối với kết quả chưa lưu. Chưa diễn tập chuyển Data Protection key ring hoặc tái sử dụng receipt cũ. Snapshot và credentials fixture nằm trong thư mục ignore. [Script DB](../scripts/phase71_restore_local.sh) · [Backup](test-evidence/phase-7.1/closeout/backup.json) · [Xác minh restore](test-evidence/phase-7.1/closeout/restore.json) · [RLS sau restore](test-evidence/phase-7.1/closeout/restored-rls.json)

## Migration Phase 7.2.2

`profile-avatars` là bucket private. Object key cố định `<subject>/avatar.jpg`. Chính sách Storage chặn cả đọc và ghi chéo tài khoản. Thay thế hoặc xóa không cần sửa hồ sơ SQL.

Hai cột nullable `predictions.title` và `personal_note` có CHECK độ dài. Runtime chỉ được cấp UPDATE bổ sung cho hai cột. RLS của hàng giữ điều kiện owner và API chỉ cập nhật completed. Do quyền đọc kỹ thuật của Admin đã có trên hàng dự đoán, API loại nội dung riêng khỏi response kỹ thuật khi người gọi không phải owner. Browser role không có grant trực tiếp vào bảng.

Rollback không phá dữ liệu bằng cách quay về application image trước và giữ nguyên cột nullable cùng bucket. Nếu cần gỡ schema, phải sao lưu metadata, ngừng ghi bằng ứng dụng cũ, rồi mới thu hồi grant và drop cột sau khi được duyệt. Bucket phải được dọn qua Storage API và kiểm tra trống trước khi gỡ migration. [Vòng đời tài khoản](ACCOUNT_LIFECYCLE.md)

## Trạng thái tài khoản 7.2.2a

`profiles.lifecycle_state` mặc định `active` cho hồ sơ đã có và hồ sơ mới. `deletion_requested` và `deleting` yêu cầu `lifecycle_changed_at`. Runtime và browser không có grant ghi các cột này. SQL migration có restrictive policy cho profile, prediction, feedback, receipt claim và bucket avatar. Hàm private có `search_path` rỗng và giới hạn EXECUTE theo role. Hàm lookup chung nhận subject/session do các wrapper nội bộ cung cấp. Browser role thiếu USAGE trên schema private và chỉ có quyền chạy wrapper avatar được policy gọi.

Migration đã áp dụng trên fixture mới và fixture review hiện có. App mới yêu cầu migration. Nếu phải trả app image cũ, giữ cổng RLS đã áp dụng và xem review về khả năng truy cập qua API trước khi mở lại môi trường. [Thiết kế](ACCOUNT_LIFECYCLE_DESIGN.md)
