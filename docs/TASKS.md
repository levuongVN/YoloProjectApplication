# Tiến độ

## Phase 1 – Phân tích và khởi tạo

- [x] Xác nhận workspace và kiểm tra runtime/cổng.
- [x] Khởi tạo một Git repository tại root.
- [x] Xác định MVP và kiến trúc.
- [x] Thiết kế ERD, quyền sở hữu và RLS.
- [x] Thiết kế REST/AI contract.
- [x] Tạo quy tắc agent, README, env examples và tài liệu.
- [x] Tạo scaffold monorepo có nội dung thực tế.
- [ ] Tạo ASP.NET project bằng .NET 10 ở Phase 3 (máy chỉ có SDK 8.0.417 và 9.0.305).
- [ ] Tạo Python environment AI (blocker: Python 3.8.20; thực hiện ở Phase 5 với 3.11+).

## Phase 2 – Frontend

- [x] Design tokens, Button, Progress, Skeleton và Sonner chuyển thể từ shadcn/ui.
- [x] Layout responsive, header, footer, route transition.
- [x] Trang chủ có nội dung và minh họa sản phẩm.
- [x] Trang nhận diện có chọn/kéo thả/camera, xem trước, kiểm tra tệp và loading. Playwright đã kiểm tra chọn ảnh, đổi, xóa, định dạng và dung lượng.
- [x] Sáu kịch bản mock có thể chọn trong development. Playwright đã chạy qua cả sáu kịch bản.
- [x] Kết quả giữ ảnh khi chuyển trang và hiện trạng thái trống khi mở trực tiếp hoặc reload. Playwright xác minh ảnh giải mã được ở trang kết quả.
- [x] Trạng thái lỗi và timeout, toast, cảnh báo độ tin cậy thấp và reduced motion.
- [x] Axios, TanStack Query, cấu hình mock/API và schema chung có test contract với response giả lập.
- [x] Playwright đã kiểm tra bố cục ở 390, 768 và 1440 px, liên kết bỏ qua điều hướng và menu bằng bàn phím.
- [ ] Kiểm thử camera trên thiết bị thật và tích hợp dịch vụ backend đang chạy.
- [ ] Kết nối API thật (Phase 3/5).
- [ ] Auth/lịch sử/thư viện/admin (Phase 4/6).

## Phase 3–8

- [ ] Backend .NET, Supabase, AI service, MVP nâng cao, test tích hợp và model thật theo kế hoạch trong prompt.

