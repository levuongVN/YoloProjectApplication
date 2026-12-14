# Vòng đời tài khoản

## Avatar private

Ảnh đại diện được cắt vuông từ tâm ở 256 × 256 px rồi mã hóa JPEG trong trình duyệt. Supabase Storage giữ một object tại `<subject>/avatar.jpg` trong bucket private `profile-avatars`. RLS chỉ cho JWT của chủ sở hữu đọc, ghi và xóa đúng key. Bucket giới hạn JPEG tối đa 512 KiB. Thay ảnh dùng upsert tại cùng key. Không có thao tác cập nhật đường dẫn ở PostgreSQL, vì vậy retry không tạo object phụ hoặc đường dẫn mồ côi. Backend từ chối gán URL avatar mới vào hồ sơ. UI dùng chữ cái khi chưa có ảnh.

Rollback theo thứ tự quay về bản ứng dụng trước, giữ bucket và chính sách để bảo toàn dữ liệu. Nếu loại bỏ hẳn tính năng, sao lưu trước rồi dùng Storage API để xóa các object sau khi được duyệt, kiểm tra bucket trống và mới dọn bucket/policy. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

## Đổi email

Luồng yêu cầu mật khẩu hiện tại và kiểm tra lại đúng subject. Tài khoản đang xác thực yêu cầu đổi qua `supabase.auth.updateUser`. Cấu hình Secure Email Change ở Auth quyết định số liên kết cần xác nhận. Kiểm thử fixture dùng hai email và Mailpit. Callback dùng route `/xac-nhan-email` trong allowlist hiện có và trao đổi PKCE khi có code. Hồ sơ đọc trạng thái chờ từ Auth. [Supabase updateUser](https://supabase.com/docs/reference/javascript/auth-updateuser)

## Quyền riêng tư và phiên đăng nhập

API kiểm tra session còn hoạt động, đúng identity và trạng thái ban từ Supabase. Policy avatar kiểm tra cùng các điều kiện trên bên cạnh quyền chủ sở hữu. Xem [Security](SECURITY.md).

USER-05 **DEFERRED – OUT OF MVP SCOPE**. Người dùng có thể xóa từng kết quả cùng ảnh riêng qua lịch sử. MVP không cung cấp nút tự xóa toàn bộ tài khoản hoặc deletion worker/jobs. Trước khi mở cho người dùng thật, chủ dự án công bố kênh hỗ trợ do người vận hành quản lý để nhận yêu cầu dữ liệu cá nhân. Người vận hành xác minh chủ thể bằng kênh đã xác thực, đối chiếu phạm vi và retention, xử lý thủ công theo quyền và chính sách áp dụng, sau đó xác nhận kết quả. Không yêu cầu gửi mật khẩu hoặc JWT qua kênh hỗ trợ. [Phạm vi MVP](MVP_SCOPE_FREEZE.md)
