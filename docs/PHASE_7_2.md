# Phase 7.2 · Docker hóa và xác minh Linux

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Baseline `65e435f47215d9b2e72f009fc9dd82644746fd25` đã hoàn thành kiểm chứng fingerprint Clean Retrain bằng metadata tái dựng. Phase 7.2 đóng gói ứng dụng và xác minh trên Docker Desktop với Supabase CLI riêng. Kết quả Cloud và AMD64 native thuộc bước triển khai kế tiếp.

## Docker và runtime

- Nginx Alpine phục vụ Vite production build trong container không root. Reverse proxy chuyển `/api` tới ASP.NET Core Release trong mạng nội bộ. Docker publish duy nhất frontend trên loopback cổng 5196. [Cấu hình và lệnh chạy](DOCKER_GUIDE.md)
- Backend Ubuntu 24.04 dùng ONNX Runtime CPU. Model được gắn chỉ đọc và giữ nguyên SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`. Readiness chỉ báo 200 sau warm-up thực. Bài thử artifact thiếu, sai checksum hoặc không đủ quyền đọc trả 503, giữ chế độ ONNX. [Bằng chứng model](test-evidence/phase-7.2/model-checksum.json)
- Linux ARM64 khớp 160/160 bounding box trên 39 ảnh, đủ 9 lớp. Linux AMD64 build hai image và chạy Backend giả lập, readiness 200 và ảnh Validation khớp 5/5 box. Nginx AMD64 qua kiểm tra cấu hình. [Runtime và parity](LINUX_RUNTIME_VALIDATION.md)

| Image | ARM64 | AMD64 |
| --- | ---: | ---: |
| Frontend | 35.387.385 byte | 34.850.571 byte |
| Backend | 378.263.743 byte | 382.223.382 byte |
| Artifact cấp riêng | 81.680.450 byte | 81.680.450 byte |

Kích thước là trường `Size` của Docker inspect, đã loại metadata chứa cấu hình runtime. Build đầu tiên của hai service ở bản frontend Debian mất 95,05 giây trên ARM64 và 399,94 giây trên AMD64 giả lập. Build thay riêng frontend Alpine mất 31,84 giây trên ARM64 và 50,34 giây trên AMD64 giả lập, với một phần cache build có sẵn. Build lại cả hai image trên ARM64 với cache mất 9,25 giây. Các thời gian phụ thuộc cache và tải Docker Desktop. [Metadata image](test-evidence/phase-7.2/) · [Thời gian build và dung lượng Docker toàn máy](test-evidence/phase-7.2/build-measurements.json)

## End-to-end và persistence

- Browser Chromium chạy SPA cùng origin trên Docker. Luồng Auth/Mailpit xác minh đăng ký, email confirmation và đặt lại mật khẩu. Admin System thấy Database, Auth và Storage khả dụng. Smoke ONNX kiểm tra ảnh thật, bounding box, nhiều lớp, lưu, lịch sử, phân quyền owner, ảnh private và feedback. [Kết quả Admin](test-evidence/phase-7.2/admin-browser.json)
- Receipt ONNX còn hạn claim được sau backend restart và recreate, giữ 5 box và log không có lượt inference mới. Volume key ring giữ file mode 600 của UID 1654. Receipt sửa sai và dùng khác account bị từ chối. Mô phỏng thư mục key trống trả 400 `receipt_invalid`; sau khi khôi phục cấu hình volume, receipt được claim. Sau frontend restart/recreate, account đăng nhập lại, đọc lịch sử và feedback, ảnh private tải về khớp bytes. Hết hạn được kiểm tra bằng đồng hồ giả trong xUnit. Chuyển key ring sang host khác chưa được xác minh. [Kết quả persistence](test-evidence/phase-7.2/receipt-persistence.json)
- Bộ RLS SQL chạy trong transaction rollback trên Supabase kiểm thử. Storage Maintenance qua các trường hợp dry-run, lock, retry và cleanup. Supabase local của chủ dự án chạy ngoài Compose này. [Bằng chứng hồi quy](test-evidence/phase-7.2/)

## Hiệu năng và vận hành

Ở 4 CPU, 2 GiB, lượt matrix đo startup 7,01 giây, HTTP tuần tự median 2,29 giây và p95 2,49 giây, cgroup RAM đỉnh 579 MiB. Phép đo native tách riêng: ở 2 CPU, 2 GiB, median inference 3,91 giây và pipeline 3,95 giây trên 30 lượt sau warm-up. Giới hạn 256 MiB gây OOM trong container cô lập, exit 137. Lượt sau với giới hạn đủ lên readiness và phản hồi HTTP. Khi gửi SIGTERM, request đang chạy trả 200 và tiến trình thoát mã 0. Readiness trả 200 khi khởi động lại. Mức thấp nhất quan sát được ở bài thử ngắn là 1 CPU và 512 MiB, gần đầy quota. Cấu hình đề xuất để thử hosting là 4 CPU và 2 GiB riêng cho Backend, cộng RAM cho hệ điều hành và ingress. [Matrix, tải đồng thời và OOM](LINUX_PERFORMANCE_REPORT.md) · [SIGTERM](test-evidence/phase-7.2/graceful-shutdown-arm64.json)

## Bảo mật và hồi quy

Cả hai runtime image chạy non-root, read-only, drop capabilities, no-new-privileges và giới hạn PID. Backend không xuất bản cổng riêng. Forwarded headers nhận từ Nginx tin cậy. Kiểm tra qua proxy ghi nhận 429 theo IP và client IP thứ hai vẫn có quota. Trivy 0.77.0 không ghi nhận Critical/High trong bốn image cuối. Ubuntu có 60 Medium và 5 Low trên mỗi kiến trúc, Alpine không có mục được scanner báo tại thời điểm quét. Image Debian frontend thử ban đầu được thay sau khi quét. npm audit cho production dependency trả 0 mục. [Trivy ARM64](test-evidence/phase-7.2/security-scan-arm64.json) · [Trivy AMD64](test-evidence/phase-7.2/security-scan-amd64.json) · [Rate limit](test-evidence/phase-7.2/proxy-rate-limit.json)

Quality gates gồm npm ci trong build, lint, Vite build, Vitest 9/9, Playwright 25/25 và xUnit 36/36 mặc định. Hai bài ONNX opt-in chạy riêng trên Linux. [Ảnh kiểm thử](screenshots/phase-7.2/) · [Bằng chứng](test-evidence/phase-7.2/)

## Phạm vi cần xác minh tiếp

Bài thử Linux dùng image chính thức có native dependencies. Trường hợp cố tình loại bỏ native library và outage riêng từng dịch vụ Supabase chưa lặp lại trên Docker. Phase 7.1 đã có kiểm tra mất và phục hồi kết nối trên stack cô lập. AMD64 native, tải dài ở hosting, kiểm tra Supabase Hosted, cơ chế mã hóa key ring tại nơi lưu, restore sang host khác, TLS, DNS, SMTP, chi phí và giấy phép trước khi public. Phase 7.2 dùng volume local và XML key chưa mã hóa ở tầng ứng dụng. [Checklist Phase 7.3](DEPLOYMENT_PREPARATION.md)
