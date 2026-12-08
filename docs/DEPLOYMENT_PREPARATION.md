# Chuẩn bị triển khai TomatoCare AI

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Phase 7.2 đóng gói hai service application. Nginx phục vụ SPA, chuyển /api tới .NET 10 và giữ một origin cho website. Backend truy cập Supabase và mount model read-only. Chuẩn bị artifact, keys và credentials ngoài build context. [Hướng dẫn và biến cấu hình](DOCKER_GUIDE.md)

## Checklist Phase 7.3

- Chọn kiến trúc và kích thước máy dựa trên phép đo cgroup, chừa RAM cho Nginx, hệ điều hành và các tiến trình quản lý. Chạy lại benchmark bằng CPU native ở hosting dự kiến. [Số đo Linux](LINUX_PERFORMANCE_REPORT.md)
- Tạo Supabase Hosted khi được phép, kiểm tra migrations, runtime role và RLS, issuer/JWKS, bucket private và TTL URL ký. Đặt DSN TLS và credentials backend trên secret store của hosting.
- Định tuyến domain, cấp HTTPS và kiểm tra proxy tin cậy đầu tiên ghi đúng IP client. Cấu hình AllowedHosts, Origin và callback Auth chính xác, SMTP và password reset. Chỉ publish ingress cần thiết.
- Giữ named volume hoặc storage bền vững dành cho Data Protection, bảo vệ keys khi lưu trữ và ghi cách phục hồi cùng application name ổn định. Quản lý artifact theo SHA-256, chính sách backup và quyền truy cập.
- Sao lưu dữ liệu Postgres, object private, key ring, cấu hình và fingerprint model theo quy trình riêng. Kiểm tra phục hồi vào project test trước rollout. [Bài diễn tập Phase 7.1](DATABASE.md)
- Theo dõi readiness, số lần OOM/restart, memory headroom, CPU throttle, 429/504/503 và thời gian cold start. Xem xét chi phí máy, ổ lưu artifact và filesystem, băng thông, SMTP/backup và giấy phép model trước khi cấu hình demo công khai.
