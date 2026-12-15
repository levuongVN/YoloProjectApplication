# Phase 7.3 · Cloud Deployment & Free Tier Validation

**Trạng thái ngày 15/12/2026 — HTTPS riêng đã chạy, iPhone đã qua health check.** Ứng dụng chạy trên MacBook với Supabase Hosted Free. Truy cập [TomatoCare AI](https://tomatocare-demo.tail5c6f95.ts.net/) hoặc [ONNX readiness](https://tomatocare-demo.tail5c6f95.ts.net/api/health/ready) từ thiết bị được phép trong tailnet. Oracle Singapore chưa có VM. Còn nghiệm thu thao tác nhận diện trên iPhone và callback qua hộp thư.

## Nghiệm thu HTTPS riêng

| Hạng mục | Kết quả |
| --- | --- |
| Ingress và TLS | Tailscale 1.106.5, Personal Free, MagicDNS bật. Serve TCP 443 chuyển đến Hosted Nginx tại `127.0.0.1:5197`. `serve status` và `funnel status` đều hiển thị `tailnet only`. Chứng thư Let's Encrypt đúng hostname, hết hạn ngày 15/03/2027. Curl xác minh chuỗi chứng thư và nhận HTTP 200. Chromium xác nhận secure context. MacBook kiểm thử qua stream của Tailscale, giữ nguyên TLS/SNI. |
| Phạm vi truy cập | Tailnet có một tài khoản owner. Đợt này dùng các thiết bị của owner, không mời thêm thành viên. Hostname xuất hiện trong Certificate Transparency. Frontend 5196 và 5197 chỉ bind loopback. Backend 8080 trong Docker network, Hosted PostgreSQL được backend kết nối ra ngoài qua Session Pooler và TLS VerifyFull. Các container Supabase local đã có trước đợt này vẫn có một số cổng fixture bind trên mọi interface của MacBook. Route Serve chỉ trỏ đến Nginx Hosted. |
| Frontend và AI | Trang chủ, thư viện, đăng ký, quên mật khẩu và hai trang callback tải qua cùng origin HTTPS. Chromium tải ảnh Validation lên, nhận HTTP 200, mode model, 5 bounding box và inference 4.786,28 ms. Lượt API đối chiếu xác nhận cả 5 box có tọa độ hợp lệ, đúng khoảng class và confidence, inference 2.990,44 ms. Hash ảnh và model khớp baseline. |
| Auth và lịch sử | Chromium đăng nhập bằng fixture đã xác minh, đọc lịch sử, tải PDF tiếng Việt, CSV có dòng fixture và JPEG có bounding box. Đăng xuất chuyển lịch sử về trang đăng nhập. Supabase Site URL dùng origin HTTPS. Allow-list giữ hai callback loopback và thêm đúng hai callback HTTPS, không có wildcard. |
| Quản trị và ảnh | Gọi Admin API qua HTTPS trả 401 cho guest, 403 cho user và 200 cho Admin. Tài khoản khác nhận 404 khi xin URL ảnh. Chính chủ tải được byte gốc, xóa trả 204, xin URL mới sau xóa trả 404. Cả ba identity fixture đã được dọn. Hành vi CDN đã ghi ở phần Hosted First. |
| Proxy và giới hạn | Allow-list backend nhận đúng hostname Serve và loopback. Hosted chỉ tin Nginx `172.31.73.10`. Nginx ghi đè forwarded IP và proto theo kết nối của nó. Cấu hình giữ 10 request nhận diện/phút theo IP backend thấy. HTTPS smoke nhận 429 và `Retry-After: 60` sau khi dùng hết lượt. Serve có thể làm các client dùng chung ngân sách, chưa đo cách ly giữa hai thiết bị. |
| Khởi động lại | Restart LaunchAgent giữ route Serve và health HTTPS trở lại HTTP 200. Restart riêng backend Hosted giữ volume `tomatocare-hosted_protection-keys`, model ready sau 7,85 giây. Phiếu cấp trước restart lưu thành công sau restart. PostgreSQL và Storage giữ dữ liệu có trước lượt test. Stack local 5196 vẫn ready. |
| Bundle | Quét bundle Hosted thấy publishable key. Không thấy dấu hiệu Supabase secret, token quản trị, private key hoặc chuỗi kết nối PostgreSQL chứa mật khẩu trong bundle. |
| Điện thoại | Ảnh chụp màn hình do chủ dự án gửi xác nhận iPhone truy cập readiness qua Tailscale với `status=ok`, `predictionMode=onnx`, `modelLoaded=true`, `modelReady=true`, `model.name=YOLO26-M` và `failureCode=null`. Giao diện, đăng nhập, nhận diện từ camera và ảnh thư viện trên iPhone còn chờ xác nhận. |
| Gmail SMTP | Lượt Hosted First đã thấy thư xác minh và chủ dự án xác nhận khôi phục mật khẩu qua web. Lượt HTTPS đã xác minh cấu hình và tải hai trang callback. Hộp thư từng dùng hiện đã có tài khoản, nên giữ nguyên dữ liệu đó. Mở link thư thật qua origin HTTPS và đổi email hai inbox vẫn chờ fixture phù hợp. Giữ giới hạn 6 thư/giờ. |

Đợt kiểm tra OCI lúc 08:33:11 giờ Việt Nam trả `OUT_OF_HOST_CAPACITY` ở Singapore cho 2 OCPU/4 GiB, 2 OCPU/6 GiB, 1 OCPU/4 GiB và 1 OCPU/6 GiB. Không cấp VM hoặc tạo mạng. Các bước truy cập, khởi động, dừng và rollback nằm trong [Runbook demo riêng](DEPLOYMENT_RUNBOOK.md#demo-https-riêng-trên-macbook).

## Bằng chứng closeout trước HTTPS

- Đã xác thực lại OCI CLI và xác minh tenancy `tomatocareai`, home region `ap-singapore-1`. Báo cáo lúc **07:55:33 giờ Việt Nam** cho cả 2 OCPU/4 GiB và 2 OCPU/6 GiB là `OUT_OF_HOST_CAPACITY`. Hai cấu hình 1 OCPU tham chiếu cũng không có host. Chưa có VM hay VCN. A1 đang dùng 0 OCPU và 0 GiB, còn 200 GB dung lượng Always Free. Hạn mức cấp phát CLI và hạn mức Always Free được xem riêng khi xét chi phí. [OCI Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
- Đã kiểm tra `smtp.gmail.com:587` bắt tay STARTTLS TLS 1.3 từ MacBook. Đã cấu hình Custom SMTP qua Management API và xác minh lại hạn mức **6 email/giờ**, email confirmation, secure email change, callback loopback và JWT expiry. Kiểm thử Chromium xác nhận đăng ký, mở link xác minh trong callback PKCE và đăng nhập thành công. Tài khoản thử của lượt này đã được xóa sau kiểm thử. Chủ dự án xác nhận riêng luồng khôi phục mật khẩu hoạt động qua giao diện web. [Gmail SMTP](https://developers.google.com/workspace/gmail/imap/imap-smtp) · [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- Kiểm thử bổ sung với Chromium và Supabase Hosted đạt. Inference Guest cho 5 bounding box và 5.395,4 ms native. Tải JPEG có khung, tải ảnh gốc private đúng byte, PDF có ánh xạ font tiếng Việt và CSV có dòng fixture đều đạt. Feedback trả HTTP 201 và có trong saved report.
- Đã restart riêng backend Hosted. ONNX ready sau 8,365 giây tính từ lúc gọi restart, receipt đã cấp trước restart vẫn lưu thành công. Backend chạy quota 2 CPU và RAM 1 GiB, ghi nhận cgroup peak **631.369.728 byte** (khoảng **602 MiB**). CPU nhàn rỗi khoảng 0,66% ở lần đọc trước restart. Đây là số liệu MacBook.
- Lặp lại đúng một kiểm tra CDN. DELETE trả 204, API xin URL mới trả 404 và số object tại nguồn trở lại mốc ban đầu. URL đã tải trước đó trả HTTP 200 `HIT` ngay sau khi xóa và HTTP 400 `InvalidJWT` sau khoảng 127 giây. Đã dọn fixture, còn **12.334.771 byte** PostgreSQL, **0 byte Storage**, 0 prediction và 0 identity. [Supabase Storage CDN](https://supabase.com/docs/guides/storage/cdn/fundamentals)

## Baseline đã xác minh

- Baseline MVP đã duyệt là `4b66c34a34a454e573dec96b2370b03a227551a6`. Đợt Hosted First dùng `96dbe91`, commit bổ sung tài liệu Phase 7.3. Mã ứng dụng, migrations và model sử dụng nguyên bản từ baseline. [Audit MVP](FINAL_MVP_AUDIT.md)
- Artifact `backend/models/YOLO26-M_FP32.onnx` có đúng 81.680.450 byte, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`. YOLO26-M FP32, detection 640×640, 9 lớp, confidence > 0,50, class-aware NMS IoU 0,50. Health local trả `status=ok`, `predictionMode=onnx`, `modelLoaded=true`, `modelReady=true`, `model.name=YOLO26-M`, `model.version=fp32-500087cc5768`, `model.taskType=detection`, `failureCode=null`. [Model Card](MODEL_CARD.md)
- Ảnh benchmark Validation `sample_003999.jpg` có SHA-256 `90f7e7eb5438ab7cb16d68c19a3d83a5eeb7d762bffbf32f3ca30db73a30030e`. Baseline Linux ARM64 trên Apple M1 đã đo 2 vCPU, giới hạn backend 1 GiB, ORT intra-op 2 và một slot inference. Hai lượt inference ban đầu cho P95 HTTP 5,42 giây và đỉnh bộ nhớ 587,3 MiB. Lượt đối chứng Final cho P95 HTTP 4,89 giây. Linux AMD64 đã được smoke dưới giả lập. Latency và headroom trên host native vẫn cần đo. [Audit MVP](FINAL_MVP_AUDIT.md) · [Linux performance](LINUX_PERFORMANCE_REPORT.md)
- Smoke Docker local trên cổng 5196 pass. Gửi ảnh Validation với lưu ảnh tắt, nhận HTTP 200, `mode=model`, `taskType=detection`, **5 box hợp lệ**, native inference **5.227,93 ms** và HTTP **5,420 giây** cho một request. Đã render và kiểm tra Compose Production + CA overlay với giá trị mẫu, không kết nối Hosted.

## Lựa chọn hosting

| Provider | CPU | RAM | Disk | Docker/.NET | Free lâu dài | Giới hạn | Chi phí/tháng | Phù hợp |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OCI Ampere A1 | 2 OCPU ARM64 | 4 GiB đề xuất | 50 GB boot | Docker Linux ARM64 | Always Free | Hạn mức hiện hành 1.500 OCPU-giờ và 9.000 GB-giờ/tháng, tương đương 2 OCPU/12 GB. Pool 200 GB, năm volume backup tại home region, 10 TB egress miễn phí. Cần kiểm tra capacity, xác minh tài khoản và rủi ro thu hồi khi nhàn rỗi theo tiêu chí bảy ngày. | 0 USD trong quota | **Ưu tiên**, Singapore nếu home region và capacity phù hợp. [Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [Signup](https://docs.oracle.com/en-us/iaas/Content/GSG/Tasks/signingup_topic-Sign_Up_for_Free_Oracle_Cloud_Promotion.htm) · [Free Tier FAQ](https://www.oracle.com/cloud/free/faq/) |
| Máy cá nhân/trường + Tailscale Serve | Dành 2 CPU cho backend | Ưu tiên từ 4 GiB khả dụng | Đĩa bền vững của host | Docker Linux ARM64/AMD64 hoặc Docker Desktop | Personal miễn phí nếu đủ điều kiện | Tối đa sáu người dùng gói Personal, máy và mạng phải hoạt động, người xem phải có quyền, cần phép của trường nếu dùng máy trường. | 0 USD cho gói Serve, điện/mạng chưa đo | **Dự phòng demo riêng**. [Pricing](https://tailscale.com/pricing) · [Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) |
| Render Free | 0,1 CPU | 512 MB | Filesystem tạm | Docker, HTTPS | Free | Sleep khi không có request, thiếu RAM và CPU cho ONNX. | 0 USD trong quota | Không phù hợp trọn stack. [Compute plans](https://render.com/docs/compute-plans) · [Free services](https://render.com/docs/free) |
| Google Compute Engine e2-micro | CPU chia sẻ | 1 GiB tổng | 30 GB-tháng standard persistent disk trong quota | Docker Linux AMD64 | Free Tier trong vùng đủ điều kiện | Một số vùng US, CPU và RAM thiếu headroom cho OS, Nginx và backend cùng máy. | 0 USD trong quota | Không chọn làm host chính. [Free features](https://docs.cloud.google.com/free/docs/free-cloud-features?hl=en) · [E2 shared-core](https://cloud.google.com/compute/docs/general-purpose-machines#e2_shared-core_machine_types) |
| DigitalOcean Basic | 2 vCPU chia sẻ AMD64 | 2 GiB | 60 GiB SSD | Docker Linux AMD64 | Trả phí | 3.000 GiB transfer gói niêm yết, kiểm tra vùng Singapore, phí vượt quota và thuế. | 18 USD tối đa theo niêm yết, trước thuế và add-on | **Phương án chi phí thấp**, cần duyệt riêng và benchmark native. [Droplet pricing](https://www.digitalocean.com/pricing/droplets) · [Bandwidth](https://docs.digitalocean.com/platform/billing/bandwidth/) |

## Kiến trúc và cấu hình

Serve nhận HTTPS trong tailnet rồi chuyển tới frontend Nginx tại `http://127.0.0.1:5197`. Nginx chuyển tiếp `/api` cùng origin đến ASP.NET Core trong Docker network. ONNX chạy trên MacBook, trình duyệt gọi Supabase Auth với publishable key và backend kết nối PostgreSQL qua TLS cùng private Storage qua HTTPS. Backend giữ cổng nội bộ, model mount chỉ đọc và Data Protection dùng volume riêng. [Docker guide](DOCKER_GUIDE.md) · [Runbook](DEPLOYMENT_RUNBOOK.md)

Bắt đầu với Linux ARM64 native, backend 2 CPU, giới hạn RAM 1 GiB và swap bổ sung 0, intra-op 2, một inference đồng thời, timeout 15 giây. VM 4 GiB để dành RAM cho OS, Nginx và build tuần tự. Kiểm tra proxy ngoài có làm gộp IP của người dùng vào limiter 10 lượt nhận diện/phút hay không. Chỉ cho ingress public sau khi đã xác minh chuỗi proxy và được duyệt giấy phép. [Linux performance](LINUX_PERFORMANCE_REPORT.md) · [Security](SECURITY.md)

Supabase Hosted dùng project `tomatocare-ai` (`tpqsgzjtbqqjxqvdydrd`), vùng `ap-southeast-1`, thuộc organization Free. Đã bật SSL enforcement và xác minh Supavisor Session cổng 5432 với CA Supabase, `SSL Mode=VerifyFull`, pool tối đa 10 và giữ reset kết nối. Login `tomatocare_api` kế thừa `tomatocare_runtime`, không có quyền bypass RLS hay quyền quản trị cluster. [Connections](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Pooling](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits)

## Kết quả hiện tại và kiểm thử còn lại

| Hạng mục | Trạng thái | Bằng chứng hoặc việc cần kiểm tra trên host |
| --- | --- | --- |
| Supabase Hosted Free | PASS | Project đúng ref và vùng, trạng thái `ACTIVE_HEALTHY`, organization gói Free. |
| Database migration | PASS | Database ban đầu chưa có bảng ứng dụng, người dùng hay object. Lịch sử remote khớp 7/7 migration sau khi apply. Có 10 mục bệnh và 2 bản ghi model. |
| Auth | PASS cho các luồng đã kiểm thử | Đăng ký và callback xác minh đạt trong Chromium. Đăng nhập, refresh, thu hồi phiên, ban fixture và kiểm tra role từ profile đạt. Chủ dự án xác nhận khôi phục mật khẩu đạt trên web. |
| SMTP | PASS cho đăng ký và khôi phục | Gmail Custom SMTP gửi thư xác minh thành công. Chủ dự án xác nhận luồng khôi phục mật khẩu hoạt động. Đổi email hai đầu chưa được nghiệm thu. |
| Private Storage | PASS phân quyền, có giới hạn CDN | Hai bucket private. Lưu, tải đúng bytes, cách ly avatar, xóa object và từ chối cấp URL mới đạt. CDN có thể tiếp tục phục vụ URL cũ đã cache. |
| Frontend / Backend | PASS trên MacBook | Build Docker ARM64, smoke trên `5197` và stack local `5196`. Admin probe xác nhận cả Database, Auth, Storage khả dụng. |
| ONNX model | PASS với backend MacBook | Model ready và request Guest nhận HTTP 200 với 5 bounding box hợp lệ từ ảnh Validation đã khóa hash. |
| HTTPS | PASS từ MacBook và iPhone | MacBook xác minh chứng thư và same-origin API qua Serve. iPhone tải ONNX readiness thành công. |
| Guest / User / Admin | PASS cho luồng đã kiểm thử | Guest không lưu ảnh. User lưu, lọc lịch sử, xem report, xuất CSV và xóa. Admin xem dashboard, model registry và system. Quyền ảnh vẫn thuộc chủ sở hữu. |
| Security | PASS cho quyền đã kiểm thử | RLS bật, browser grants đóng trên bảng nghiệp vụ. Kiểm thử từ chối chéo, phiên bị thu hồi và ban đều đạt. Chờ đánh giá CDN trước khi mở rộng truy cập. |
| Performance | NOT TESTED trên host đích | Có native inference đơn lẻ trên MacBook. Chưa có mẫu latency trên Oracle. |
| License | Demo giới hạn thiết bị của owner, BLOCKED public | Model Card ghi Ultralytics AGPL-3.0. Phạm vi chia sẻ cho người khác, mã nguồn tương ứng và notices vẫn cần xác nhận. |
| Camera vật lý | NOT TESTED | Cần điện thoại thật qua HTTPS, kiểm tra cả chụp ảnh và fallback. |

### Bằng chứng Hosted First

- Kiểm tra runtime bằng role thực qua session pooler. RLS áp dụng điều kiện chính chủ trên hàng dự đoán. PostgREST từ chối truy cập trực tiếp bảng nghiệp vụ với HTTP 403. Hai bucket `prediction-images` và `profile-avatars` ở chế độ private với giới hạn 5 MiB và 512 KiB tương ứng.
- Ảnh Validation `sample_003999.jpg` cho HTTP 200, 5 box đúng định dạng và 4.659,05 ms native inference trong lượt xác minh cuối. Guest không để lại prediction hoặc object. Ảnh kiểm thử nghiệp vụ là fixture kỹ thuật 62.004 byte. Lưu lặp cùng receipt giữ một object và cùng ID.
- Ba identity fixture dùng cho các vai trò owner, user thứ hai và Admin. Chromium xác minh form đăng nhập gọi Supabase Hosted và lịch sử lấy dữ liệu qua Docker API. API từ chối tài khoản khác đọc hoặc xóa dự đoán và từ chối Admin lấy URL ảnh của owner. Policy avatar cho phép owner đọc/ghi và từ chối tài khoản còn lại. Backend từ chối session sau revoke và ban với HTTP 403.
- Khi chủ sở hữu xóa ảnh, API trả 204. Storage xác nhận metadata đã biến mất (`NoSuchKey`) và API từ chối cấp URL ký mới với 404. URL đã truy cập trước đó vẫn trả 200 với `CF-Cache-Status: HIT` ngay sau DELETE. Kiểm tra lại sau khoảng 127 giây từ lúc cấp URL cho HTTP 400 `InvalidJWT`. Đợt này xác nhận xóa tại nguồn và ghi nhận giới hạn thu hồi tức thì ở CDN. [Supabase Storage CDN](https://supabase.com/docs/guides/storage/cdn/fundamentals) · [Supabase URL signing keys](https://supabase.com/docs/guides/storage/security/signing-keys)
- Kiểm tra gửi email dùng địa chỉ dành riêng cho fixture trong `example.com`. Supabase trả HTTP 400 `email_address_invalid`. Không xác nhận được thư đến inbox với địa chỉ này. Luồng đăng nhập dùng fixture đã được Auth Admin API đánh dấu xác nhận. Auth vẫn yêu cầu xác nhận email cho signup thông thường.
- Security Advisor trả cảnh báo Auth leaked-password protection. Supabase cung cấp tùy chọn này từ Pro trở lên. [Password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- Đã dọn ba identity fixture, prediction và object sau kiểm thử. PostgreSQL đo trực tiếp còn **12.293.811 byte**, với **0 prediction, 0 object, 0 byte Storage và 0 identity**. Lúc lưu fixture, Storage ghi đúng 1 object, 62.004 byte.
- Build Docker và smoke trên hai stack đều đạt. Frontend lint đạt, Vitest 13/13 và Playwright Chromium 34/34. Bundle Hosted được xác minh chỉ chứa publishable key. Stack Hosted vẫn chạy ở `127.0.0.1:5197` và stack local ở `127.0.0.1:5196`.

## Chi phí dịch vụ và giới hạn

Dashboard Usage ngày 15/12/2026 xác nhận Free chưa vượt hạn mức. Database của project hiển thị **26,59 MB / 500 MB**, Storage làm tròn **0,00 / 1 GB**, egress cached và uncached mỗi mục làm tròn **0,00 / 5 GB**, Auth **18 / 50.000 MAU** cấp organization. Truy vấn trực tiếp riêng sau khi dọn fixture ghi **12.449.459 byte PostgreSQL**, **12.472 byte Storage**, một object, một identity có từ trước và không có prediction. Hai cách đo database dùng số liệu khác nhau. [Dashboard Usage](https://supabase.com/dashboard/org/wgyemyqtjhrssldjczku/usage) · [Supabase Free](https://supabase.com/pricing)

| Thành phần | Gói đang dùng | Chi phí dịch vụ/tháng trong phạm vi kiểm tra |
| --- | --- | --- |
| Frontend | Docker trên MacBook | 0 USD |
| Backend | Docker trên MacBook | 0 USD |
| YOLO26-M | ONNX CPU local | 0 USD |
| Database | Supabase Free | 0 USD trong hạn mức |
| Authentication | Supabase Free | 0 USD trong hạn mức |
| Storage | Supabase Free | 0 USD trong hạn mức |
| SMTP | Gmail Custom SMTP | 0 USD trong giới hạn Gmail và 6 thư/giờ cấu hình tại Supabase |
| HTTPS riêng tư | Tailscale Personal Free đã xác nhận, một owner | 0 USD trong điều kiện gói Personal |
| Oracle | Free Tier, chưa cấp VM hoặc mạng | 0 USD cho đợt triển khai |
| Domain | Tên `ts.net` của Tailscale | 0 USD, không mua domain |

Chi phí dịch vụ của đợt triển khai là **0 USD**, dự kiến **0 USD/tháng** ở gói và hạn mức hiện tại. Điện và Internet của MacBook tính riêng, chưa đo. MacBook phải bật, có Internet, Docker và Tailscale hoạt động. LaunchAgent chạy trong phiên macOS của owner. Sleep, logout hoặc khởi động lại host có thể làm gián đoạn demo. [Tailscale Personal](https://tailscale.com/pricing) · [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) · [Gmail SMTP](https://developers.google.com/workspace/gmail/imap/imap-smtp)

### Quyền sử dụng và dữ liệu

Demo hiện giới hạn thiết bị của chính owner. ONNX và archive dữ liệu ở trên MacBook. Model Card ghi AGPL-3.0 và hồ sơ nguồn dữ liệu còn giới hạn AI-04. Ảnh minh họa có tác giả và giấy phép theo từng file trong Image Sources. Lockfile frontend khai báo MIT, Apache-2.0, ISC và OFL-1.1 cho các dependency trực tiếp, trong đó Be Vietnam Pro dùng OFL-1.1. Repository chưa có bản tổng hợp notices cho toàn bộ ứng dụng và dependencies để bàn giao khi phân phối. Giữ chặn public và chia sẻ cho người khác cho đến khi kiểm tra quyền model/dataset/ảnh, notices và nghĩa vụ cung cấp mã nguồn tương ứng khi áp dụng, kể cả tương tác qua mạng riêng. [Model Card](MODEL_CARD.md) · [Image Sources](IMAGE_SOURCES.md) · [Ultralytics license](https://www.ultralytics.com/license) · [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

Ảnh Guest xử lý tạm thời. Ảnh được lưu vào bucket private sau khi người dùng chủ động chọn lưu. Chỉ chính chủ xin URL ký, token có hạn 120 giây. Sau xóa, hệ thống xóa object ở nguồn và từ chối cấp URL mới. Bằng chứng Hosted First cho thấy CDN có thể trả bản đã cache của URL đã cấp trong khoảng thời gian ngắn. Giới hạn này vẫn áp dụng. [Security](SECURITY.md) · [Storage CDN](https://supabase.com/docs/guides/storage/cdn/fundamentals)

### Bối cảnh từ đợt chuẩn bị hosting

Dashboard **Usage** xác nhận organization Free chưa vượt hạn mức. Snapshot hiển thị DB khoảng 26 MB, Storage 0/1 GB và cached/uncached egress đều làm tròn thành 0/5 GB. Dung lượng PostgreSQL truy vấn trực tiếp đo riêng bên dưới. Mức phí định kỳ dự kiến của đợt Hosted First là **0 USD/tháng**. Đợt này không có tài nguyên Oracle mới và không áp dụng add-on trả phí. [Dashboard Usage](https://supabase.com/dashboard/org/wgyemyqtjhrssldjczku/usage) · [Supabase Free pricing](https://supabase.com/pricing)

Lượt chuẩn bị này phát sinh **0 USD**. Dự toán OCI + Supabase Free + Serve là **0 USD/tháng** nếu tài khoản đủ điều kiện và ở trong hạn mức. Hóa đơn thực tế, IP/egress ngoài hạn mức, domain, SMTP, backup ngoài quota và điện/mạng cho máy riêng chưa được xác minh. Supabase Pro chưa cần cho mục tiêu demo theo tài nguyên công bố. Free có 500 MB database, 1 GB Storage, 5 GB egress cached và 5 GB uncached mỗi kỳ, 50.000 MAU, có thể pause sau một tuần không hoạt động và không có backup tự động/PITR. Theo dõi usage và thực hành restore độc lập trước khi dùng dữ liệu thật. [Supabase pricing](https://supabase.com/pricing) · [Egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress)

| Thành phần | Gói dự kiến | Chi phí/tháng trong hạn mức |
| --- | --- | --- |
| Frontend và backend | Cùng VM OCI A1 Always Free | 0 USD |
| Database, private Storage và Auth | Một project Supabase Free | 0 USD |
| HTTPS demo riêng | Tailscale Personal + Serve nếu đủ điều kiện | 0 USD |
| SMTP | Gmail Custom SMTP cho demo nhỏ | 0 USD dự kiến trong giới hạn Gmail hiện hành. [Gmail SMTP](https://developers.google.com/workspace/gmail/imap/imap-smtp) |

SMTP mặc định Supabase chỉ gửi cho địa chỉ trong team, giới hạn hai email/giờ toàn project. Một số thiết lập template bị giới hạn ở Free project mới khi chưa dùng custom SMTP. Brevo Free công bố tối đa 300 email/ngày, phụ thuộc sender và quyền cấu hình DNS. Nếu thiếu sender, giới hạn demo ở các fixture được phép và ghi kết quả Auth email theo những luồng thực sự chạy được. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Template changes](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier) · [Brevo limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan)

Đợt closeout ưu tiên Gmail SMTP và dùng App Password do chủ tài khoản tạo trong kênh nhập ẩn. Chỉ dùng địa chỉ fixture đã được cho phép để xác nhận đăng ký, reset mật khẩu và đổi email. Giữ URL callback hiện tại khi thử trên MacBook. [Runbook Gmail SMTP](DEPLOYMENT_RUNBOOK.md#gmail-smtp-cho-demo)

Trước khi mở truy cập từ xa, rà giấy phép Ultralytics AGPL-3.0 và phạm vi cung cấp mã nguồn tương ứng, quyền của model/ảnh/dataset, notices của thư viện và font, chính sách lưu ảnh, quy trình xóa và đầu mối liên hệ. Guest inference xử lý tạm thời. Ảnh lưu khi người dùng chọn, PDF tạo trong trình duyệt, CSV tạo khi tải và bbox overlay không tạo thêm bản ảnh lưu trữ. [Model card](MODEL_CARD.md) · [Image sources](IMAGE_SOURCES.md) · [Ultralytics license](https://www.ultralytics.com/license) · [GNU AGPL](https://www.gnu.org/licenses/agpl-3.0.en.html)

Khi Oracle có capacity phù hợp, dùng [Runbook](DEPLOYMENT_RUNBOOK.md) để chuyển Docker lên host và chạy kiểm thử HTTPS, Auth callback, latency và chi phí trên đích. Project Hosted tiếp tục được sử dụng.
