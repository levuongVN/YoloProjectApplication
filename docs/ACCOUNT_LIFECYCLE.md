# Vòng đời tài khoản · Phase 7.2.2

## Avatar private

Ảnh đại diện được cắt vuông từ tâm ở 256 × 256 px rồi mã hóa JPEG trong trình duyệt. Supabase Storage giữ một object tại `<subject>/avatar.jpg` trong bucket private `profile-avatars`. RLS chỉ cho JWT của chủ sở hữu đọc, ghi và xóa đúng key. Bucket giới hạn JPEG tối đa 512 KiB. Thay ảnh dùng upsert tại cùng key. Không có thao tác cập nhật đường dẫn ở PostgreSQL, vì vậy retry không tạo object phụ hoặc đường dẫn mồ côi. Backend từ chối gán URL avatar mới vào hồ sơ. UI dùng chữ cái khi chưa có ảnh.

Rollback theo thứ tự quay về bản ứng dụng trước, giữ bucket và chính sách để bảo toàn dữ liệu. Nếu loại bỏ hẳn tính năng, sao lưu trước rồi dùng Storage API để xóa các object sau khi được duyệt, kiểm tra bucket trống và mới dọn bucket/policy. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

## Đổi email

Luồng yêu cầu mật khẩu hiện tại và kiểm tra lại đúng subject. Tài khoản đang xác thực yêu cầu đổi qua `supabase.auth.updateUser`. Cấu hình Secure Email Change ở Auth quyết định số liên kết cần xác nhận. Kiểm thử fixture dùng hai email và Mailpit. Callback dùng route `/xac-nhan-email` trong allowlist hiện có và trao đổi PKCE khi có code. Hồ sơ đọc trạng thái chờ từ Auth. [Supabase updateUser](https://supabase.com/docs/reference/javascript/auth-updateuser)

## Xóa tài khoản · BLOCKED

Schema hiện có hồ sơ cascade từ `auth.users`, nhưng lịch sử và phản hồi giữ foreign key bảo vệ. Prediction save/delete khóa theo từng kết quả. Hồ sơ, feedback, Storage avatar trực tiếp qua RLS và JWT đã phát hành hiện không có chung cổng chặn ghi theo vòng đời tài khoản. Xóa identity ngay sẽ làm mất subject để tiếp tục an toàn. Xóa SQL trước cũng không hoàn tất phần object, receipt và session. Invariant Admin cuối cùng chưa được bảo vệ bằng thao tác tuần tự ở cấp tài khoản.

Một triển khai an toàn cần lưu durable deletion state trước khi thao tác, chặn mọi write mới bằng cổng account-wide áp dụng cùng lúc ở API, RLS và Storage, kiểm tra Admin cuối cùng trong giao dịch khóa, thu hồi session và từ chối JWT còn hạn tại cổng trạng thái. Tiến trình phải retry việc xử lý ảnh, avatar, lịch sử, feedback và receipt theo từng mục, đối chiếu sạch object trước khi xóa identity, và giữ trạng thái hoàn tất có thể truy vấn an toàn sau khi identity mất. Chỉ mở nút xóa sau khi kiểm thử failure/retry ở ba dịch vụ, concurrent write, cross-owner, session còn hạn và Admin cuối cùng bằng fixture.

Checkpoint này giữ trạng thái BLOCKED theo yêu cầu. Chưa có API hoặc UI thực hiện xóa tài khoản và chưa có bài xóa tài khoản nào được báo PASS.
