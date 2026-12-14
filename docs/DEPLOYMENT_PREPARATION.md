# Chuẩn bị triển khai TomatoCare AI

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Phase 7.2 đóng gói hai service application. Nginx phục vụ SPA, chuyển /api tới .NET 10 và giữ một origin cho website. Backend truy cập Supabase và mount model read-only. Chuẩn bị artifact, keys và credentials ngoài build context. [Hướng dẫn và biến cấu hình](DOCKER_GUIDE.md)

## Kích thước Backend để kiểm tra hosting

Đợt đo cuối Phase 7.2 tại 2 vCPU và intra-op 2 cho HTTP median/P95 khoảng 2,85/2,99 giây ở 1 GiB và 2,86/2,93 giây ở 2 GiB. Lượt thử 6 phút ở 1 GiB trả 124/124 HTTP 200, RAM đỉnh 606 MiB. Dùng 1 GiB riêng cho Backend khi kiểm tra demo tải thấp và cân nhắc 2 GiB để thêm dư địa. Cộng dự phòng cho hệ điều hành, Nginx và các dịch vụ cùng máy. Chọn `Prediction__IntraOpNumThreads=2` khi kiểm tra lại trên host 2 vCPU. Giá trị `0` giữ cách chọn thread tự động của ORT. Các số đo đến từ Docker Desktop Apple M1. [Benchmark kiểm soát](LINUX_PERFORMANCE_REPORT.md)

## Checklist Phase 7.3

- Chọn kiến trúc và kích thước máy dựa trên phép đo cgroup, chừa RAM cho Nginx, hệ điều hành và các tiến trình quản lý. Chạy lại benchmark bằng CPU native ở hosting dự kiến. [Số đo Linux](LINUX_PERFORMANCE_REPORT.md)
- Tạo Supabase Hosted khi được phép, kiểm tra migrations, runtime role và RLS, issuer/JWKS, bucket private và TTL URL ký. Đặt DSN TLS và credentials backend trên secret store của hosting.
- Định tuyến domain, cấp HTTPS và kiểm tra proxy tin cậy đầu tiên ghi đúng IP client. Cấu hình AllowedHosts, Origin và callback Auth chính xác, SMTP và password reset. Chỉ publish ingress cần thiết.
- Giữ named volume hoặc storage bền vững dành cho Data Protection, bảo vệ keys khi lưu trữ và ghi cách phục hồi cùng application name ổn định. Quản lý artifact theo SHA-256, chính sách backup và quyền truy cập.
- Sao lưu dữ liệu Postgres, object private, key ring, cấu hình và fingerprint model theo quy trình riêng. Kiểm tra phục hồi vào project test trước rollout. [Bài diễn tập Phase 7.1](DATABASE.md)
- Theo dõi readiness, số lần OOM/restart, memory headroom, CPU throttle, 429/504/503 và thời gian cold start. Xem xét chi phí máy, ổ lưu artifact và filesystem, băng thông, SMTP/backup và giấy phép model trước khi cấu hình demo công khai.

## Cổng kiểm tra phiên 7.2.2a

Migrate PostgreSQL trước khi dùng Backend 7.2.2a với Supabase. Xác minh login và đường đọc/ghi private bằng phiên còn hoạt động, rồi xác minh token cũ bị từ chối sau sign-out hoặc ban trên fixture. Guest inference và readiness tiếp tục dùng YOLO26-M FP32 hiện có. Kiểm tra lại latency Auth và số kết nối DB trong môi trường đích khi được phê duyệt. USER-05 và Phase 7.2.3 còn chờ nghiệm thu. [Báo cáo 7.2.2a](PHASE_7_2_2A.md)
