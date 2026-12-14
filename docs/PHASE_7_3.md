# Phase 7.3 · Cloud Deployment & Free Tier Validation

**Trạng thái ngày 14/12/2026: READY TO PROVISION.** Đã chuẩn bị triển khai. Chờ chủ dự án duyệt hosting, project Supabase Free cụ thể và phạm vi quyền trước khi tạo hoặc sửa tài nguyên bên ngoài. Chưa có URL online.

## Baseline đã xác minh

- HEAD, `origin/main` và `refs/heads/main` trên GitHub cùng ở `4b66c34a34a454e573dec96b2370b03a227551a6`. Worktree sạch khi bắt đầu. Bàn giao hai tài liệu Phase 7.3, giữ nguyên mã ứng dụng, migration, cấu hình runtime và model. [Audit MVP](FINAL_MVP_AUDIT.md)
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

Trình duyệt HTTPS → ingress được duyệt → frontend Nginx trên loopback → ASP.NET Core trong Docker network → ONNX CPU và Supabase Hosted Free. Browser dùng Supabase Auth với publishable key. API dùng JWT xác thực, PostgreSQL role hạn quyền và private Storage. Build frontend dùng `/api` cùng origin. Cổng backend giữ nội bộ, model mount chỉ đọc và Data Protection key ring dùng volume bền vững. [Docker guide](DOCKER_GUIDE.md) · [Runbook](DEPLOYMENT_RUNBOOK.md)

Bắt đầu với Linux ARM64 native, backend 2 CPU, giới hạn RAM 1 GiB và swap bổ sung 0, intra-op 2, một inference đồng thời, timeout 15 giây. VM 4 GiB để dành RAM cho OS, Nginx và build tuần tự. Kiểm tra proxy ngoài có làm gộp IP của người dùng vào limiter 10 lượt nhận diện/phút hay không. Chỉ cho ingress public sau khi đã xác minh chuỗi proxy và được duyệt giấy phép. [Linux performance](LINUX_PERFORMANCE_REPORT.md) · [Security](SECURITY.md)

Supabase ưu tiên cùng hoặc gần vùng hosting. Dùng direct TLS qua IPv6 hoặc Supavisor Session pooler cổng 5432, `SSL Mode=VerifyFull`, pool tối đa 10 cho một backend, giữ reset kết nối. Các hàm kiểm tra session, grants và Storage cần được xác minh với role thực trên Hosted. [Supabase regions](https://supabase.com/docs/guides/platform/regions) · [Connections](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Pooling](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits)

## Kết quả hiện tại và kiểm thử còn lại

| Hạng mục | Trạng thái | Bằng chứng hoặc việc cần kiểm tra trên host |
| --- | --- | --- |
| Supabase Hosted Free | PENDING | Xác nhận project ref, region, Free plan và quyền truy cập. |
| Database migration | PENDING | So sánh history, dry-run bảy migration, kiểm chứng schema, grants và truy cập Auth. |
| Auth | NOT TESTED | Xác minh callback HTTPS, token, session refresh, revoke, expiry và ban. |
| SMTP | PENDING | Chưa có sender và domain đã xác thực. Chưa gửi xác nhận hay recovery qua Hosted. |
| Private Storage | NOT TESTED | Xác minh bucket private, signed URL hết hạn và tách hai tài khoản. |
| Frontend / Backend | PENDING | Docker local smoke pass và cấu hình Production đã kiểm tra tĩnh. Chưa build hoặc chạy trên host đích. |
| ONNX model | PASS local / PENDING Hosted | Đã kiểm tra artifact và model readiness local. Cần lặp lại trên host, đối chiếu ảnh Validation. |
| HTTPS | PENDING | Chưa có hostname, ingress hoặc chứng thư đích. |
| Guest / User / Admin | NOT TESTED | Chưa chạy luồng trình duyệt và quyền trên môi trường online. |
| Security | NOT TESTED | Chưa kiểm tra ingress, public exposure, isolation, session, CORS và giới hạn online. |
| Performance | NOT TESTED | Chưa có native host. Số liệu local là mốc đối chiếu. |
| License | PENDING áp dụng / BLOCKED public | Chủ dự án cần xác nhận điều kiện mạng, mã nguồn tương ứng và quyền sử dụng artifact, ảnh. |
| Camera vật lý | NOT TESTED | Cần điện thoại thật qua HTTPS, kiểm tra cả chụp ảnh và fallback. |

## Chi phí và giới hạn

Lượt chuẩn bị này phát sinh **0 USD**. Dự toán OCI + Supabase Free + Serve là **0 USD/tháng** nếu tài khoản đủ điều kiện và ở trong hạn mức. Hóa đơn thực tế, IP/egress ngoài hạn mức, domain, SMTP, backup ngoài quota và điện/mạng cho máy riêng chưa được xác minh. Supabase Pro chưa cần cho mục tiêu demo theo tài nguyên công bố. Free có 500 MB database, 1 GB Storage, 5 GB egress cached và 5 GB uncached mỗi kỳ, 50.000 MAU, có thể pause sau một tuần không hoạt động và không có backup tự động/PITR. Theo dõi usage và thực hành restore độc lập trước khi dùng dữ liệu thật. [Supabase pricing](https://supabase.com/pricing) · [Egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress)

| Thành phần | Gói dự kiến | Chi phí/tháng trong hạn mức |
| --- | --- | --- |
| Frontend và backend | Cùng VM OCI A1 Always Free | 0 USD |
| Database, private Storage và Auth | Một project Supabase Free | 0 USD |
| HTTPS demo riêng | Tailscale Personal + Serve nếu đủ điều kiện | 0 USD |
| SMTP | Brevo Free nếu có sender được duyệt và domain xác thực | 0 USD cho gói SMTP. Chi phí domain, nếu có, tính riêng. |

SMTP mặc định Supabase chỉ gửi cho địa chỉ trong team, giới hạn hai email/giờ toàn project. Một số thiết lập template bị giới hạn ở Free project mới khi chưa dùng custom SMTP. Brevo Free công bố tối đa 300 email/ngày, phụ thuộc sender và quyền cấu hình DNS. Nếu thiếu sender, giới hạn demo ở các fixture được phép và ghi kết quả Auth email theo những luồng thực sự chạy được. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Template changes](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier) · [Brevo limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan)

Trước khi mở truy cập từ xa, rà giấy phép Ultralytics AGPL-3.0 và phạm vi cung cấp mã nguồn tương ứng, quyền của model/ảnh/dataset, notices của thư viện và font, chính sách lưu ảnh, quy trình xóa và đầu mối liên hệ. Guest inference xử lý tạm thời. Ảnh lưu khi người dùng chọn, PDF tạo trong trình duyệt, CSV tạo khi tải và bbox overlay không tạo thêm bản ảnh lưu trữ. [Model card](MODEL_CARD.md) · [Image sources](IMAGE_SOURCES.md) · [Ultralytics license](https://www.ultralytics.com/license) · [GNU AGPL](https://www.gnu.org/licenses/agpl-3.0.en.html)

Tiếp tục theo [Runbook](DEPLOYMENT_RUNBOOK.md) sau khi chủ dự án duyệt phương án hosting, region, project ref Supabase Free và phạm vi truy cập. Ghi nhận URL, kết quả smoke, giới hạn và chi phí thực tế vào báo cáo này sau triển khai.
