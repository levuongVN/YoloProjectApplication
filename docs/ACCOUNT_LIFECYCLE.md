# Vòng đời tài khoản

## Avatar private

Ảnh đại diện được cắt vuông từ tâm ở 256 × 256 px rồi mã hóa JPEG trong trình duyệt. Supabase Storage giữ một object tại `<subject>/avatar.jpg` trong bucket private `profile-avatars`. RLS chỉ cho JWT của chủ sở hữu đọc, ghi và xóa đúng key. Bucket giới hạn JPEG tối đa 512 KiB. Thay ảnh dùng upsert tại cùng key. Không có thao tác cập nhật đường dẫn ở PostgreSQL, vì vậy retry không tạo object phụ hoặc đường dẫn mồ côi. Backend từ chối gán URL avatar mới vào hồ sơ. UI dùng chữ cái khi chưa có ảnh.

Rollback theo thứ tự quay về bản ứng dụng trước, giữ bucket và chính sách để bảo toàn dữ liệu. Nếu loại bỏ hẳn tính năng, sao lưu trước rồi dùng Storage API để xóa các object sau khi được duyệt, kiểm tra bucket trống và mới dọn bucket/policy. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

## Đổi email

Luồng yêu cầu mật khẩu hiện tại và kiểm tra lại đúng subject. Tài khoản đang xác thực yêu cầu đổi qua `supabase.auth.updateUser`. Cấu hình Secure Email Change ở Auth quyết định số liên kết cần xác nhận. Kiểm thử fixture dùng hai email và Mailpit. Callback dùng route `/xac-nhan-email` trong allowlist hiện có và trao đổi PKCE khi có code. Hồ sơ đọc trạng thái chờ từ Auth. [Supabase updateUser](https://supabase.com/docs/reference/javascript/auth-updateuser)

## Xóa tài khoản · BLOCKED

Phase 7.2.2a bổ sung trạng thái hồ sơ do hệ thống quản lý. Backend kiểm tra danh tính, trạng thái và session còn hiệu lực trước khi xử lý request đã xác thực. Runtime RLS kiểm tra trạng thái cho hồ sơ, lịch sử, feedback và receipt claim. Storage avatar kiểm tra JWT của owner, trạng thái và phiên. Áp dụng migration trước khi chạy Backend này. [Schema và quyền](DATABASE.md)

Kiểm thử fixture chỉ ra GoTrue vẫn nhận thay đổi metadata qua direct Auth khi trạng thái ứng dụng là `deletion_requested` và Auth chưa bị khóa. Việc tuần tự hóa các request đang chạy, duy trì Admin cuối cùng, chạy cleanup qua nhiều dịch vụ và phục hồi job sau restart vẫn là điều kiện nghiệm thu. Chưa có thao tác xóa tài khoản cho người dùng. [Thiết kế](ACCOUNT_LIFECYCLE_DESIGN.md) · [Bằng chứng](ACCOUNT_LIFECYCLE_TEST_REPORT.md) · [Runbook](ACCOUNT_DELETION_RUNBOOK.md)
