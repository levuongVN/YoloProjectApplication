# Kế hoạch kiểm thử Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

## Phạm vi và môi trường

- Baseline `260a278da5421f9e4224a128c1583f73de748388`. Ứng dụng React/Vite, ASP.NET Core .NET 10, Supabase local, PostgreSQL RLS, Chromium và ONNX Runtime CPU 1.24.4.
- Bài kiểm thử chức năng dùng fixture có chủ sở hữu riêng. Benchmark SQL tạo bảng tạm trong transaction rồi rollback. Smoke quản trị thu hồi quyền trên tài khoản do bài kiểm thử tạo.
- Chất lượng tích hợp AI dùng ảnh Validation đã đối chiếu SHA-256 và annotation từ archive local. Fixture kỹ thuật và ảnh mẫu có sẵn chỉ dùng cho regression phần mềm, kể cả khi gửi qua ONNX.
- Giữ YOLO26-M FP32, Global Confidence 0.50, class-aware NMS IoU 0.50 và mapping 9 lớp.

## Chiến lược

| Tầng | Phương pháp | Tiêu chí |
| --- | --- | --- |
| Frontend | Lint, build, Vitest, Playwright, production preview | Không regress luồng hiện có, không tràn ngang 320–1440px ở màn hình kiểm tra, focus và Escape đúng |
| API | Restore/build/test, HTTP smoke trên backend local, Auth và Mailpit | Mã HTTP, dữ liệu và quyền đúng theo từng actor |
| Storage và RLS | SQL rollback, fixture Auth/Storage, maintenance dry-run và apply trong phạm vi fixture | Quyền chính chủ, retry đúng trạng thái, giữ nguyên bản ghi hợp lệ |
| ONNX | Warm-up, request thật, parity với Ultralytics và overlay Chromium | `modelReady=true`, mapping đúng, không dư hoặc thiếu box parity, IoU từng box ≥ 0.90, mean ≥ 0.99, Δ confidence ≤ 0.01 |
| Admin | Sáu trang, thống kê trước/sau, phân trang, thay đổi danh mục và thu hồi quyền | Quyền được kiểm tra trên API, số ảnh và số box tách riêng, metadata model độc lập phân trang |
| Hiệu năng | Production preview, truy vấn SQL 100–10.000 hàng, burst HTTP giới hạn trên loopback | Báo cáo mẫu và điều kiện đo, phân biệt 429 theo thiết kế với lỗi ngoài dự kiến |

## Ghi nhận và nghiệm thu

Mỗi nhóm có input, điều kiện, kỳ vọng, thực tế và bằng chứng trong [TEST_REPORT.md](TEST_REPORT.md). `PASS` chỉ áp dụng cho các assertion đã chạy. `NOT TESTED` dành cho trường hợp chưa chạy và `BLOCKED` dành cho phụ thuộc thiếu. Nghiệm thu đầy đủ cần xử lý lỗi Critical/High, xác minh các tiêu chí bắt buộc và ghi rõ mọi giới hạn. Phân loại Critical, High, Medium, Low theo ảnh hưởng tới quyền, dữ liệu, luồng chính và khả năng sử dụng.

## Gate hiện hành

Phase 7.2 Final kiểm tra Guest/User/Admin trên Docker ONNX và Supabase local, schema mới/nâng cấp, JWT đã thu hồi, avatar và ảnh owner-only. USER-05 không thuộc ma trận nghiệm thu hiện hành. Hosted, SMTP thật và camera vật lý có checklist riêng. [Audit cuối](FINAL_MVP_AUDIT.md)
