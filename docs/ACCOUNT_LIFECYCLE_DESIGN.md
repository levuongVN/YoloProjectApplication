# Thiết kế vòng đời tài khoản · Phase 7.2.2a

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

Phase 7.2.2a đã triển khai schema trạng thái và kiểm tra trạng thái/phiên cho Backend, RLS nghiệp vụ và avatar. Các phần thiết kế dưới đây về chuyển trạng thái, khóa account, Auth, job và cleanup mô tả phần còn lại trước khi mở tính năng xóa. [Báo cáo kiểm thử](ACCOUNT_LIFECYCLE_TEST_REPORT.md)

## Kiểm kê tài nguyên

| Tài nguyên | Chủ sở hữu và quan hệ | Đường tạo, sửa và quyền hiện tại | Xóa, lỗi từng phần và phục hồi |
| --- | --- | --- | --- |
| Identity và liên kết xác minh | Subject do Supabase Auth cấp. `profiles.id` tham chiếu `auth.users` với cascade. | Đăng ký, đổi mật khẩu, đổi email, callback và refresh đi trực tiếp qua Supabase Auth. | Xóa identity cuối cùng qua Auth Admin API sau đối soát object và FK. Xử lý link đang chờ và thu hồi phiên. Nếu API không xác nhận được, kiểm tra lại bằng Auth Admin. |
| Phiên, refresh token, access token | JWT mang subject và session ID. Auth quản lý phiên và refresh token. | JWT được Backend kiểm tra chữ ký, thời hạn, issuer, audience và role authenticated. Admin dựa vào role trong DB. | Thu hồi refresh session và chặn JWT cũ qua state gate. Access JWT đã phát hành vẫn có thời hạn riêng. |
| Hồ sơ, role | Một hồ sơ cho một identity. Dự đoán và feedback giữ FK RESTRICT tới hồ sơ. | Trigger sau khi tạo identity sinh hồ sơ. API cập nhật họ tên. Cấp role quản trị qua SQL được vận hành kiểm soát. | Sau khi giải quyết FK, Auth delete cascade hồ sơ. Quy trình role cần dùng cùng khóa với thao tác chuyển trạng thái. |
| Predictions, tiêu đề và ghi chú | `user_id` tới hồ sơ, FK RESTRICT. Tiêu đề và ghi chú là cột của prediction. | Claim và save đi qua .NET. Pending/completed/deleting có khóa advisory theo prediction. Metadata cập nhật qua API và grant mức cột. | Xử lý cả ba trạng thái. Xóa object trước, xác nhận rồi xóa row. Ghi dang dở tiếp tục từ trạng thái durable. |
| Receipt và receipt claim | Receipt là dữ liệu có chữ ký Data Protection ở client đến khi hết hạn. Claim SQL liên kết user và tự cascade theo hồ sơ. | API phát receipt khi inference. Save ghi claim một lần, DB có expiry. | Không xoay key ảnh hưởng người khác. Chặn subject đang bị xóa trước khi claim và kiểm tra khi còn giữ khóa. Dọn claim SQL theo owner kể cả bị hết hạn. |
| Feedback | FK trực tiếp RESTRICT tới hồ sơ và FK kép (prediction, user) CASCADE. | API kiểm tra owner. Admin đọc thống kê và metadata theo quyền hiện có. | Xóa trong giao dịch cleanup của owner. Kiểm tra không còn row liên quan trước ghi nhận hoàn tất. |
| Ảnh prediction và signed URL | Bucket private `prediction-images`. Path theo subject, prediction ID và đuôi đã kiểm chứng. | .NET ghi, xóa và ký URL bằng credential server. Browser bị chặn thao tác trực tiếp theo RLS. URL ký giữ hiệu lực tối đa 120 giây. | Dọn byte qua Storage API. Đối soát row và prefix sau cleanup. Chặn cấp URL mới. URL đã cấp có thể hoạt động đến khi object bị xóa hoặc URL hết hạn. |
| Avatar và metadata Storage | Bucket private `profile-avatars`, key duy nhất `<subject>/avatar.jpg`. PostgreSQL profile không giữ pointer. | Browser tải, upsert và xóa trực tiếp qua Storage RLS owner-only. | Cần đồng bộ cổng ghi và cleanup xuyên Storage, kể cả upsert đã khởi chạy. Xóa byte qua API rồi đối soát. |
| RLS và runtime role | Runtime `tomatocare_runtime` là NOBYPASSRLS. Interceptor gắn subject đã xác minh. | Browser không có grants cho bảng nghiệp vụ. Service Storage có thể bypass RLS để thực hiện thao tác server. | State gate bảo vệ cả truy cập theo chủ lẫn thao tác Admin. Privilege cleanup cần danh tính riêng và phân quyền qua thủ tục hẹp. |
| Frontend cache, request và object URL | Dữ liệu private được gắn với subject. Element sở hữu object URL. | `AuthProvider` hủy và bỏ query private khi account thay đổi, export theo dõi owner lúc tải. | Sau khi tiếp nhận xóa, hủy thao tác, thu hồi URL qua unmount, bỏ query/mutation scoped và kết thúc phiên. File đã tải ra khỏi ứng dụng nằm ngoài phạm vi. |
| Storage Maintenance | Tác vụ local dùng credential riêng và khóa advisory theo prediction. | Quét pending/deleting và orphan trong bucket prediction. | Worker sẽ phối hợp cùng thứ tự lock account → prediction. Quét dry-run và đối soát phải giữ ownership. |

## Nguồn trạng thái và khóa

- `Active` là trạng thái mặc định của hồ sơ đã có. Yêu cầu đầy đủ chuyển sang `Deletion requested` và tạo một job trong cùng giao dịch. Worker chuyển sang `Deleting` khi bắt đầu xử lý. Lỗi retry được ghi ở job, chủ thể tiếp tục bị khóa. Sau khi hoàn tất, hồ sơ và identity được xóa. Hoãn trạng thái Suspended đến khi có yêu cầu quản trị cụ thể.
- Dữ liệu trạng thái do thủ tục riêng kiểm soát. Browser và runtime CRUD không có quyền chỉnh cột trạng thái hoặc role. Thiếu hồ sơ, thiếu trạng thái hoặc lỗi kiểm chứng làm truy cập private bị từ chối. Bảo toàn các route công khai dành cho khách.
- Request có tác dụng ghi giữ khóa account chia sẻ qua mỗi chuỗi phụ thuộc. Lock cho chuyển trạng thái và đồng bộ cleanup là độc quyền. Ưu tiên lock theo session kết nối cho thao tác Storage có network I/O, với thời hạn và release chắc chắn. Không mở transaction DB khi chờ network. Khóa account trước prediction. Trước khi ghi cần đọc lại trạng thái dưới lock.
- Auth Hook có thể can thiệp lúc cấp JWT. Danh sách hook công bố không có callback cho mọi cập nhật hồ sơ Auth đã xác thực. Cần cơ chế xử lý direct Auth mutation cùng pending email/password callbacks qua một ranh giới thực thi chung. Hai phương án cần xác minh trên phiên bản local được ghim là gateway Auth độc quyền có chặn truy cập upstream, hoặc guard transactional trên trường identity được hỗ trợ và kiểm thử. Ban hay logout riêng lẻ chỉ xử lý được một phần. [Auth Hooks](https://supabase.com/docs/guides/auth/auth-hooks) · [User sessions](https://supabase.com/docs/guides/auth/sessions)
- Đường khả thi cho avatar là chuyển thao tác ghi và xóa qua API có khóa account rồi thu hồi quyền tương ứng của browser. Có thể giữ đường đọc owner-only với restrictive policy kiểm tra trạng thái. Cần diễn tập cả request đã vượt Auth/RLS và upload vật lý đang chạy. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

## Yêu cầu xóa và Admin invariant

Đề xuất một endpoint chỉ dành cho chủ thể đăng nhập, ví dụ `POST /api/users/me/deletion`. Không nhận user ID từ request. Backend thực hiện fresh password grant có chủ đích qua Supabase Auth bằng email đã kiểm chứng cho đúng subject. Có thể dùng xác nhận một lần được bind vào subject, session ID, mục đích xóa và hạn ngắn. Lưu hash của mã xác nhận, consume trong giao dịch và kiểm thử expiry/replay. Mật khẩu chỉ được đưa vào phần thực hiện fresh grant, nằm trong memory ngắn hạn và loại khỏi log, tracing và job. Thành công trả 202 sau khi state và job đã commit, UI thông báo đã tiếp nhận và kết thúc phiên.

Giao dịch đổi role và yêu cầu xóa dùng một khóa tuần tự chung trước khi khóa account. Kiểm kê Admin còn khả năng quản trị dựa trên role backend, trạng thái Active và identity còn hoạt động. Chặn transition nếu đây là Admin đủ điều kiện cuối cùng. Hai Admin đồng thời chỉ một giao dịch được phép giảm số Admin xuống một. Đồng bộ các đường vận hành SQL dùng role hạn quyền và thủ tục chung. Database owner và Supabase Dashboard là tài khoản vận hành đặc quyền nằm ngoài application invariant. Cần kiểm thử rollback, concurrent role changes và trạng thái Auth. Nếu môi trường chưa seed Admin, ghi nhận điều kiện đó trước khi mở chức năng.

## Job, thứ tự và phục hồi

Đề xuất bảng private gồm job ID, subject duy nhất, current step, trạng thái, attempt, thời điểm tạo/cập nhật, next retry, mã lỗi, lease và generation. Job không FK tới hồ sơ. Worker giới hạn một job đang chạy, claim bằng `FOR UPDATE SKIP LOCKED` trong giao dịch ngắn, commit rồi thực thi. Kết quả bước cập nhật có kiểm tra lease/generation. Network timeout phải ngắn hơn lease, dùng backoff và ngưỡng terminal phù hợp. Khi lỗi terminal, đối tượng tiếp tục bị khóa cho tới lúc vận hành xác nhận và tiếp tục.

1. Đóng write gate và drain request đã khởi chạy. Khóa Auth theo khả năng đã nghiệm thu. Thu hồi các refresh session.
2. Xóa avatar cố định. Xóa ảnh prediction theo từng trang trong đúng hai bucket và prefix đã kiểm chứng. Gọi Storage API và chấp nhận vắng mặt đã được xác nhận. Đối soát prefix, pending/deleting và upload đã hoàn tất khi cần. [Delete Objects](https://supabase.com/docs/guides/storage/management/delete-objects)
3. Dọn feedback, predictions, metadata và receipt claims của đúng chủ thể trong PostgreSQL. Đối soát lại quan hệ và metadata Storage.
4. Xóa Auth identity. Dùng Auth Admin xác minh identity không còn và profile đã cascade. Nếu bước đã thực hiện nhưng DB báo lỗi, worker đọc lại hiện trạng rồi tiếp tục.
5. Xác nhận không còn tài nguyên active. Bỏ identifier khỏi bản ghi hoàn tất sau đối soát, chỉ giữ số liệu vận hành tổng hợp. Job lỗi cần giữ subject để khôi phục. Backup cũ tiếp tục theo retention riêng.

Chưa mở status endpoint công khai. Secret chỉ nằm phía server. Kết quả operations cho phép xem số job theo trạng thái, lỗi an toàn, age và retry count. Khôi phục theo [runbook](ACCOUNT_DELETION_RUNBOOK.md).
