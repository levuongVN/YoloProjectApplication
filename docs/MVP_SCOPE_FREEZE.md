# TomatoCare AI · Phạm vi MVP

Ứng dụng web nhận diện bệnh lá cà chua để nghiên cứu, học tập và trình diễn quy mô nhỏ. Phạm vi này có hiệu lực từ Phase 7.2 Final. Các roadmap mở rộng cũ là lịch sử.

| Phân hệ | Phạm vi chính thức |
| --- | --- |
| Guest | Trang chủ, giới thiệu, nhận diện, upload/camera picker, ảnh mẫu, preview, kiến thức bệnh, Leaf Inspector, xem và lọc vùng phát hiện, tải ảnh và PDF, đăng ký và đăng nhập. |
| User | Hồ sơ, avatar, email, mật khẩu, nhận diện, chủ động lưu kết quả, lịch sử và bộ lọc, ghi chú và tiêu đề, xóa từng kết quả cùng ảnh riêng, PDF/JPEG/CSV, gửi và cập nhật feedback. |
| Admin | Dashboard, danh mục và công khai nội dung, tra cứu người dùng, xem/lọc feedback, Model Registry và trạng thái dịch vụ. Role được quản lý qua SQL vận hành hiện có. |
| AI | YOLO26-M FP32 ONNX, CPU và 9 lớp, 640 × 640, confidence > 0,50, NMS IoU 0,50. Kiểm tra chất lượng ảnh, nhiều vùng và cảnh báo giới hạn. |
| Hạ tầng | React/Vite/TypeScript, ASP.NET Core .NET 10, Supabase Free PostgreSQL/Auth/Storage và RLS. Docker Compose và Nginx. |

Artifact chính thức `YOLO26-M_FP32.onnx` có SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`. Kết quả Test đã công bố trong hồ sơ dự án là Precision 93,82%, Recall 89,22%, mAP50 96,20%, mAP50–95 88,13%. [Model card](MODEL_CARD.md)

**USER-05 · DEFERRED – OUT OF MVP SCOPE.** Tự xóa toàn bộ tài khoản, deletion worker/jobs, Account Lifecycle nâng cao, quản lý người dùng/role nâng cao và quản lý model qua giao diện thuộc hướng phát triển tương lai. Hủy hướng triển khai theo 7.2.2b–d và 7.2.3. 7.2 Final thay 7.2.4.

## Gate cho Phase 7.3

Nghiệm thu local yêu cầu AI thật, lưu/xem/xuất/xóa từng kết quả, Admin catalog/dashboard, bảo vệ dữ liệu private, schema nâng cấp được, Docker ổn định và không còn lỗi P0 đã biết. Hồ sơ audit xác định phần đã kiểm thử và giới hạn. [Final MVP Audit](FINAL_MVP_AUDIT.md)

Trước khi đưa lên Hosted, kiểm tra phương án Free Tier, SMTP, HTTPS/redirect URLs, cấu hình tài khoản runtime, quota và backup/restore. Chủ dự án xác nhận phạm vi phân phối model, dataset và ảnh. Camera Android và iPhone thật cần smoke trên thiết bị. Phase này kết thúc ở local review. [Free Tier](FREE_TIER_READINESS.md) · [Chuẩn bị triển khai](DEPLOYMENT_PREPARATION.md)
