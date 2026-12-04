# Phase 4.1 · Hoàn thiện trải nghiệm tài khoản

## Những vấn đề đã xử lý

- Đăng nhập, đăng ký, khôi phục mật khẩu và xác nhận email dùng chung `AuthLayout`. Bố cục desktop tái sử dụng ảnh lá khỏe đã duyệt, bản mobile ưu tiên biểu mẫu. Trang hiển thị trạng thái đang xử lý, lỗi, thành công và lỗi liên kết hết hạn khi Supabase trả mã tương ứng.
- Menu tài khoản dùng Radix và `AccountAvatar`, có tên, email, vai trò từ API, mục hồ sơ, lịch sử và đăng xuất. Hồ sơ tách tổng quan, chỉnh sửa tên và đổi mật khẩu có xác minh mật khẩu hiện tại.
- Lịch sử hỗ trợ tìm tên bệnh hoặc mã lớp, lọc theo chế độ, danh mục và khoảng ngày, lấy tổng số và phân trang từ server. Khoảng ngày lấy đầu và cuối ngày theo giờ địa phương rồi gửi UTC. Có trạng thái tải, thử lại, danh sách trống và bộ lọc trống. Xóa bản ghi cuối trang quay về trang trước và làm mới cache lịch sử, chi tiết và ảnh.
- Lịch sử dùng `isLowConfidence` đã lưu để hiển thị “Chưa đủ cơ sở nhận diện”, confidence thật và hướng dẫn chụp lại. Các mục lá khỏe, không có kết quả và đang xóa có trạng thái riêng.
- `DiseaseCombobox` tìm theo tên tiếng Việt hoặc tiếng Anh từ Disease Catalog. Lựa chọn “Không xác định được bệnh” gửi `null`. Nếu bệnh đã chọn bị gỡ khỏi danh mục công khai, người dùng được yêu cầu chọn lại.
- Lưu nhận diện giữ bản nháp của khách xuyên qua bước đăng nhập. Khi phiếu hết hạn, trang hướng dẫn nhận diện lại theo thao tác của người dùng. Cache private và trạng thái mutation gắn với ID tài khoản, còn API client kiểm tra tài khoản trước khi gửi các request liên quan.

## API và bảo trì Storage

- Lịch sử trả thêm `isLowConfidence`. Hợp đồng client kiểm tra field này bằng Zod. Bộ lọc dùng các tham số `query`, `mode`, `diseaseId`, `from` và `to` đã có.
- API lưu phân biệt phiếu hết hạn, phiếu không còn khả dụng, yêu cầu đang xử lý và lỗi lưu có thể thử lại. API phản hồi kiểm tra lớp đề xuất đang được công khai và trả mã `suggestion_unavailable` khi cần chọn lại. Chi tiết xem [API](API.md).
- CLI `storage-maintenance` dùng kết nối bảo trì riêng trên loopback, mặc định dry-run và chỉ thực hiện thay đổi khi có cả `--apply` lẫn `--confirm-local`. Lệnh đối soát ảnh rồi xóa qua Storage API, dùng cùng advisory lock với luồng lưu/xóa và đọc lại điều kiện dưới khóa. Các bản ghi completed và pending mới được bảo toàn. Có thể lọc theo UUID và tùy chọn dọn dấu nhận đã hết hạn quá một giờ nếu không còn prediction. Xem [runbook](STORAGE_MAINTENANCE.md).
- Giữ các migration Phase 4 và quyền runtime hiện tại. Signed URL tiếp tục có hạn 120 giây.

## Kiểm thử

| Hạng mục | Kết quả |
|---|---|
| Frontend `npm ci`, lint, build | PASS |
| Vitest | 8/8 |
| Playwright Chromium | 23/23 |
| .NET 10 restore, build, xUnit | PASS, 14/14 |
| SQL `phase4_rls.sql` | PASS trên PostgreSQL local |
| `smoke-auth-phase4.mjs` | PASS với Supabase Auth và Mailpit local |
| `smoke-phase4.mjs` | PASS với API, Auth, PostgreSQL và Storage local |
| `capture-phase41.mjs after` | PASS với API, Auth, PostgreSQL và Storage local |
| `smoke-maintenance-phase41.mjs` | PASS với Storage và PostgreSQL local. Kiểm tra dry-run, xác nhận, ảnh vắng, tranh chấp khóa, giữ bản ghi an toàn, chạy lại và dọn receipt claim. |

Script giao diện kiểm tra các chiều rộng 320, 360, 390, 430, 768, 1024, 1280 và 1440 px. Tài khoản, ảnh, dữ liệu lịch sử và phản hồi là fixture dùng một lần trên Supabase local. Trường hợp UI nhận `receipt_expired` dùng response kiểm soát trong trình duyệt để kiểm tra hướng dẫn và số request inference. xUnit kiểm tra thời hạn phiếu thật phía API.

## Ảnh và việc còn lại trước production

[Bộ ảnh Before/After](screenshots/phase-4.1/README.md) gồm ảnh baseline Phase 4 và ảnh Phase 4.1 dùng cùng quy trình chụp trên môi trường local.

Phase 4.1 dừng ở môi trường local. Việc triển khai sau này cần kiểm tra redirect, luồng email qua SMTP, cấu hình Auth/API và chính sách vận hành Storage trên môi trường đích. Lệnh bảo trì hiện tại dùng thủ công và chỉ nhận endpoint IPv4 loopback.
