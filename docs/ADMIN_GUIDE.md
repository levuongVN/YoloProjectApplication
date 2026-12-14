# Quản trị TomatoCare AI

## Cấp quyền trên Supabase local

Đăng ký tài khoản qua ứng dụng và xác nhận email bằng Mailpit. Trong phiên SQL local dùng credential quản trị database, tra tài khoản theo email đã xác nhận và đối chiếu UUID với chủ tài khoản.

```sql
select id, email, email_confirmed_at
from auth.users
where email = 'dia-chi-da-xac-nhan@example.test';
```

Cấp quyền cho đúng UUID từ kết quả trên. Thay placeholder trước khi thực thi.

```sql
update public.profiles
set role = 'admin', updated_at = now()
where id = 'UUID_DA_XAC_MINH'::uuid
returning id, role;
```

Đổi `role` về `user` khi thu hồi quyền. API kiểm tra trạng thái role ở database trên mỗi request quản trị. Runtime role của API không có quyền ghi cột `profiles.role`. Tài khoản đầu tiên được tạo với role `user`.

Khởi động bằng `sh scripts/start-local.sh` và dùng URL frontend được script in ra. Mở `/admin` hoặc chọn **Quản trị hệ thống** từ menu tài khoản. Khi chưa đăng nhập, Login chuyển về route quản trị nội bộ sau xác thực. Tài khoản thường thấy trang 403.

## Sử dụng

- **Tổng quan** đặt KPI toàn thời gian ở trên và biểu đồ theo bộ lọc ở dưới. Biểu đồ đếm ảnh đã lưu, lớp chính, số ảnh có lớp và số bbox riêng. Tỷ lệ phản hồi phản ánh ý kiến người dùng.
- **Danh mục bệnh** tìm kiếm, lọc, tạo, chỉnh sửa, xem trước và ngừng công khai mục kiến thức. Mục công khai cần nguồn tham khảo. Các class key trong mapping YOLO26-M được khóa.
- **Người dùng** tra theo tên hoặc UUID, lọc vai trò và xem ngày cập nhật hồ sơ.
- **Phản hồi nhận diện** lọc theo trạng thái, model/mock, khoảng ngày UTC và nội dung. Dialog xem metadata của phản hồi. Ảnh riêng tư và báo cáo vẫn dùng API chính chủ.
- **Mô hình AI** hiển thị artifact chính thức, metadata registry và phiên bản mà runtime xác nhận đã nạp. Phần đánh giá, parity và CPU benchmark là dữ liệu offline.
- **Trạng thái hệ thống** hiển thị phản hồi API, kết nối PostgreSQL và readiness từ ONNX. Auth và Storage hiển thị “Chưa kiểm tra” vì trang không chạy probe riêng hai dịch vụ đó.

Bảo trì ảnh local qua [runbook Storage Maintenance](STORAGE_MAINTENANCE.md).

## Phạm vi Admin MVP

Quyền Admin cấp qua SQL kiểm soát như hướng dẫn trên. Các trang đang mở gồm Dashboard, danh mục bệnh, người dùng, feedback, Model Registry và System Status. Quyền Admin không cấp URL của ảnh private của người khác. [Phạm vi đóng băng](MVP_SCOPE_FREEZE.md)
