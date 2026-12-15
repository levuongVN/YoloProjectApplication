# Bảo mật TomatoCare AI

## Xác thực và phân quyền

Frontend dùng một Supabase client với PKCE, refresh và phiên do SDK quản lý. Axios đọc token từ SDK cho API .NET. Cache riêng có khóa theo UUID người dùng và được hủy khi đăng xuất hoặc đổi tài khoản. Màn hình private chờ phiên trước khi hiển thị. Backend kiểm tra chữ ký ES256/RS256 qua JWKS, issuer, audience, thời hạn và UUID subject. Token anonymous hoặc thiếu role Auth hợp lệ bị từ chối. Quyền admin được đọc từ `profiles`, nơi runtime chỉ được cập nhật cột tên, avatar và timestamp. Metadata đăng ký chỉ dùng để lấy tên.

## PostgreSQL và RLS

Role login của backend kế thừa nhóm `tomatocare_runtime`, không sở hữu bảng và không bypass RLS. Sau mỗi lần EF mở connection, interceptor đặt `tomatocare.subject` từ JWT đã xác minh, hoặc chuỗi rỗng cho khách. Npgsql reset session khi trả connection vào pool. Dùng direct hoặc Session pooler để giữ trạng thái. Đây là dấu hiệu phiên do backend tin cậy đặt, độc lập với `auth.uid()` của PostgREST. Backend tiếp tục lọc quyền sở hữu trong câu truy vấn. Hàm kiểm tra admin và trigger nằm ở schema riêng, có `search_path` rỗng và quyền thực thi giới hạn.

`anon` và `authenticated` không có grants trên năm bảng nghiệp vụ. Guest chỉ đọc danh mục đã công khai qua .NET. User đọc hồ sơ, kết quả và phản hồi của chính mình qua .NET. Admin được đọc dữ liệu phục vụ quản trị, cập nhật danh mục và thống kê. Endpoint tạo URL ảnh và báo cáo cá nhân vẫn yêu cầu chính chủ. Một feedback mỗi kết quả với khóa ngoại kép gắn cùng chủ prediction. Cấp admin qua quyền quản trị database.

## Ảnh riêng tư và phiếu nhận diện

Backend xác minh giới hạn byte, định dạng thực và số pixel trước khi nhận diện. Chỉ ghi ảnh sau thao tác lưu rõ ràng. Bucket giới hạn kích thước và MIME, policy từ chối trực tiếp các role browser. API Storage dùng secret trong header `apikey` ở server. Đường dẫn do server sinh từ user UUID, prediction UUID và định dạng đã xác minh. URL ký chỉ cấp cho chính chủ, token có thời hạn 120 giây và UI giữ tạm URL trong bộ nhớ. Trên Supabase Hosted, CDN có thể tiếp tục phục vụ phản hồi đã cache của URL được truy cập trước đó, kể cả sau khi API xóa object. Xem kết quả Hosted Validation trước khi sử dụng ảnh người dùng thực. URL ký và token không lưu trong database hay log ứng dụng. [Phase 7.3](PHASE_7_3.md) · [Supabase Storage CDN](https://supabase.com/docs/guides/storage/cdn/fundamentals)

Phiếu Data Protection hết hạn sau 20 phút, chứa UUID, mã ngẫu nhiên của lần nhận diện, SHA-256 ảnh, định dạng và kết quả do server sinh. Phiếu của người đã đăng nhập gắn với user; phiếu guest cần mã cùng phiên trong bộ nhớ trình duyệt khi đăng nhập để lưu. Backend kiểm hash và phiếu trước khi ghi ảnh. Kết quả không phải chạy suy luận lần hai. Khi chạy nhiều instance, cần chia sẻ và bảo vệ key ring Data Protection.

Ghi bản ghi `pending` và dấu nhận phiếu trong cùng transaction trước khi gọi Storage. Advisory lock theo ID tuần tự hóa các thao tác ghi và xóa. Sau upload thành công, cho bản ghi sang `completed`. Nếu tiến trình hoặc phản hồi bị gián đoạn, retry dùng đường dẫn cố định, nhận ra object đã tồn tại và hoàn tất bản ghi. Lịch sử chỉ trả kết quả hoàn tất hoặc đang chờ xóa cùng trạng thái rõ ràng. Khi xóa, dữ liệu chuyển sang `deleting`, object bị xóa qua Storage API, sau đó mới xóa prediction và feedback. Bản ghi nhận phiếu ngăn lưu lại cùng phiếu đã dùng. Quản trị có thể dọn dấu nhận đã hết hạn theo lịch bảo trì database.

Lệnh bảo trì Phase 4.1 đối soát `pending` quá hạn và `deleting` trên stack local. Mặc định dry-run. Lệnh dùng cùng khóa advisory với API và kiểm tra lại trạng thái trước khi gọi Storage. Credential bảo trì tách khỏi quyền runtime. [Runbook](STORAGE_MAINTENANCE.md)

Frontend đối chiếu tài khoản đã khởi tạo request riêng tư với phiên SDK trước khi gửi JWT. Khi đổi tài khoản, cache truy vấn và mutation cũ được loại bỏ. Callback hoàn tất của phiên trước không cập nhật giao diện phiên mới. Sau xóa, history được làm mới và report cùng URL ảnh bị loại khỏi cache.

## Cấu hình và giới hạn

Giữ PostgreSQL password, secret key và key ring ở môi trường server hoặc kho bí mật. Chỉ URL dự án và publishable key dùng trong Vite. Các file ví dụ chỉ có placeholder. Dùng HTTPS ngoài localhost. Xác nhận các callback, SMTP, TLS và chính sách giữ dữ liệu thực tế trên project được chọn trước khi phát hành. Mỗi bản ghi có `mode` thực tế. Production dùng ONNX. API xác minh kích thước, SHA-256 và tensor của model trước khi nhận diện. Readiness chỉ công bố model name/version và mã trạng thái.

Phase 5 mở giới hạn trường receipt lên 128 KiB để chứa tối đa 300 bbox. Request giữ trần 6 MiB, ảnh giữ trần 5 MiB và lưu đúng byte đã băm. Tối đa bốn inference CPU đồng thời theo cấu hình, không xếp hàng và giữ slot tới khi native call kết thúc sau khi hết hạn hoặc hủy.

## Khu vực quản trị

Profile do API cung cấp quyết định quyền hiển thị route. Policy Admin kiểm tra role từ PostgreSQL trên mỗi request. Frontend gắn các query quản trị với UUID và làm mới profile khi API trả 403. Khi đổi tài khoản, query và mutation scope cũ được hủy. Metadata phản hồi không chứa URL ảnh, còn report và URL ký tiếp tục giới hạn cho chính chủ. Admin không có thao tác nâng quyền trên frontend.

## Rà soát Phase 7.1

API bổ sung `nosniff`, `X-Frame-Options: DENY` và `Referrer-Policy: no-referrer`. Supabase Auth và Storage được probe bằng request đọc từ backend với timeout và mã lỗi an toàn. Trang Admin tải lại role khi mutation quản trị nhận 403. Review local và các hạng mục chưa kiểm chứng được ghi trong [SECURITY_AUDIT.md](SECURITY_AUDIT.md).

## Container Phase 7.2

Image runtime chạy non-root với filesystem chỉ đọc, capability drop và no-new-privileges. Proxy định tuyến API trong mạng riêng và thay X-Forwarded-For bằng IP kết nối thực. ASP.NET Core chỉ chấp nhận forwarded headers từ IP proxy được cấu hình. Supabase Secret Key và DSN chỉ đưa vào lúc chạy Backend. Artifact model mount chỉ đọc. Key ring dùng volume bền vững, file mode 600, container UID 1654. Bản local cần quyền truy cập host được kiểm soát vì XML key chưa mã hóa ở tầng ứng dụng. [Hướng dẫn Docker](DOCKER_GUIDE.md)

## Kiểm soát chức năng người dùng Phase 7.2.2

Báo cáo PDF và JPEG vẽ box tại browser. PDF chỉ dùng text, hình vector và ảnh raster. Ảnh lịch sử dùng signed URL cùng Supabase origin đã cấu hình, không kèm credentials và không theo redirect. Export kiểm tra lại tài khoản trước khi tải. CSV quote từng trường và thêm dấu nháy đơn cho nội dung có thể bị diễn giải thành công thức. XLS/CSV đọc lại bằng phần mềm khác có thể cần xác nhận tùy chọn nhập dữ liệu.

Avatar có bucket private và một path cố định từ subject JWT. Browser chỉ có grant Storage theo policy. Profile API chặn URL avatar tùy ý. Cơ chế Auth xác minh email và cập nhật session qua callback. Tự xóa tài khoản nằm ngoài phạm vi MVP. [Quyền riêng tư](ACCOUNT_LIFECYCLE.md)

## JWT, phiên và dữ liệu riêng trong MVP

Backend xác minh JWT, identity còn tồn tại, thời hạn ban và phiên tương ứng. RLS avatar kiểm tra phiên bên cạnh quyền owner-only. Yêu cầu đã xác thực nhận 503 nếu cổng kiểm tra DB không khả dụng. Kiểm tra Admin dựa trên role trong PostgreSQL, giữ ownership cho ảnh private và cache theo chủ thể. Token của URL ảnh đã ký độc lập với access token đăng nhập. [Kiểm thử MVP](FINAL_MVP_AUDIT.md)

USER-05 nằm ngoài phạm vi MVP. Giữ luồng xóa kết quả theo owner, giới hạn upload, rate limit, khóa theo prediction và credential Storage chỉ phía server. Nếu triển khai cho người dùng thật, công bố kênh vận hành để nhận yêu cầu dữ liệu cá nhân và chính sách lưu dữ liệu/backup. [Quyền riêng tư](ACCOUNT_LIFECYCLE.md)
