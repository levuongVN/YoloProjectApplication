# Audit bảo mật Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Phạm vi gồm mã, kiểm thử API phòng thủ, RLS local, Admin và quyền Storage. Nhóm rủi ro tham chiếu gồm quyền cấp đối tượng, quyền chức năng, xác thực, giới hạn tài nguyên và cấu hình. [OWASP API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x11-t10/)

| Hạng mục | Kết quả và bằng chứng |
| --- | --- |
| JWT | xUnit kiểm tra audience, expiration và claims theo bộ test hiện có. Auth/Mailpit xác minh đăng ký, callback và khôi phục phiên. Thu hồi refresh session và hạn sử dụng access token là hai cơ chế riêng. |
| Admin | Guest 401, user 403, Admin 200, Admin đã bị hạ quyền 403, kể cả khi mutation phát sinh từ editor đang mở. UI tải lại profile và loại bỏ dữ liệu cache Admin khi quyền mất. |
| Quyền chính chủ | RLS và smoke API xác minh quyền theo tài khoản. Ảnh private và report đầy đủ yêu cầu chính chủ kể cả với Admin. Admin feedback chỉ trả metadata. |
| Đầu vào | Các suite hồi quy kiểm tra ảnh không hợp lệ, ảnh nhiều frame, giới hạn byte/pixel và query validation. API bảo vệ route theo policy. LINQ và truy vấn SQL interpolation của EF dùng tham số. Tên lớp và phản hồi được render dưới dạng text. URL được kiểm tra theo HTTP(S). |
| HTTP | Bổ sung `nosniff`, `X-Frame-Options: DENY` và `Referrer-Policy: no-referrer`. Duy trì CORS theo allowlist, rate limit nhận diện 10/phút/IP, body/form bounds và `no-store` cho dữ liệu xác thực hoặc receipt. Swagger bật trong Development/Testing. |
| Probe | Timeout 3 giây, hủy theo request, mã lỗi an toàn. Kiểm tra Auth và metadata bucket private bằng lệnh đọc, không nhận request đến URL bất kỳ từ frontend. [Auth health](https://supabase.com/docs/reference/self-hosting-auth/the-healthcheck-endpoint-for-gotrue-returns-the-current-gotrue-version) · [Storage bucket](https://supabase.com/docs/reference/javascript/file-buckets-getbucket) |
| Dependency audit | `npm audit --json` báo 0 advisory ở cả production/dev. `dotnet list … package --vulnerable --include-transitive --format json` trả hai dự án, không có package bị báo trong kết quả. |
| Bí mật | Các file cấu hình được Git theo dõi là mẫu `.env.example`. Artifact, archive, local env và signing keys được giữ ngoài commit. Review này gồm file tracked, diff, stdout đã lọc và ảnh fixture. Dữ liệu lịch sử Git và máy local chưa được quét đầy đủ bằng công cụ chuyên dụng. |

Phát hiện trong lượt này gồm thiếu header phòng thủ và UI editor giữ view đến khi profile đổi dù mutation đã trả 403. Đã bổ sung header và nối 403 của mutation với kiểm tra lại quyền. Trong phạm vi kiểm thử đã chạy, chưa ghi nhận lỗi Critical hoặc High. Báo cáo này không xác nhận mọi nhánh JWT, thử nghiệm đầu vào hay mọi kịch bản lỗi liên dịch vụ đã được thực hiện. Môi trường HTTPS production, HSTS và proxy thuộc phạm vi triển khai sau.

## Xác minh cuối

- xUnit kiểm tra issuer, signing algorithm, user subject, signature, expiry và audience. Input kiểm tra giới hạn query và từ chối scheme URL ngoài HTTP(S). React giữ giá trị hiển thị ở dạng text.
- Auth Docker bị dừng làm sign-in và refresh không hoàn thành. API vẫn chấp nhận access token còn hạn với signing key đã cache. Link signup fixture quá hạn trả `otp_expired`. Diễn tập restore dùng đăng nhập mới.
- PostgreSQL offline trả 500 dạng Problem Details có trace ID và không gửi dữ liệu query. Storage offline trả 503. Giới hạn HttpClient Storage 10 giây để tránh chờ upstream quá lâu. Lỗi PostgreSQL sau khi ghi hoặc xóa object giữ đúng trạng thái pending/deleting và phục hồi được qua retry. URL ký bị từ chối sau 123 giây.
- Gitleaks 8.30.1 quét `git --all` và file tracked, 0 phát hiện trên nguồn đã quét. Phạm vi gồm bộ rule của công cụ và repo đã nêu. [Evidence Gitleaks](test-evidence/phase-7.1/closeout/secret-scan.json)

[Gián đoạn thực tế](test-evidence/phase-7.1/closeout/infrastructure.json) · [Consistency](test-evidence/phase-7.1/closeout/consistency.json) · [Auth link expiry](test-evidence/phase-7.1/closeout/auth-expiry.json)
