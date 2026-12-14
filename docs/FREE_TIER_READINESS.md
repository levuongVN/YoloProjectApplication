# Supabase Free Tier · TomatoCare AI

Đối chiếu tài liệu chính thức ngày **14/12/2026**. Kết quả dựa trên Supabase local và dự toán quy mô đồ án. Supabase Hosted và SMTP thật ở trạng thái **PENDING HOSTED VALIDATION**.

| Hạng mục | Supabase Free |
| --- | --- |
| PostgreSQL | 500 MB mỗi project, Nano CPU chia sẻ và 500 MB RAM |
| Storage | 1 GB, tối đa 50 MB mỗi file ở lớp nền tảng |
| Egress theo kỳ tháng | 5 GB uncached và 5 GB cached, hai hạn mức độc lập |
| Auth và API | 50.000 MAU, số request Data API không có quota đếm chung theo bảng giá, Auth có rate limit riêng |
| Kết nối Nano | Tối đa 60 kết nối Postgres và 200 client pooler theo bảng compute. Shared pooler mặc định có pool size 15 |
| Vận hành | Tối đa hai project Free active, có thể pause sau một tuần không hoạt động. Gói Free thiếu automatic backups và PITR |

[Bảng giá](https://supabase.com/pricing) · [Compute và disk](https://supabase.com/docs/guides/platform/compute-and-disk) · [Egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress) · [Kích thước DB và disk](https://supabase.com/docs/guides/platform/database-size)

## Dữ liệu và ảnh đã đo

Fixture đã có dữ liệu dùng khoảng **19,16 MB** cho PostgreSQL local. Sáu bảng nghiệp vụ là profiles, diseases, ai_models, predictions, feedbacks và prediction_receipts. Bốn prediction có tổng 3.660 byte JSON detections ở dạng text. Có 4 object ảnh prediction, tổng 307.024 byte. Đối soát fixture ghi nhận 0 object ảnh hoặc avatar mồ côi và 0 prediction completed bị thiếu object. Snapshot chưa có avatar. Bảng và index giữ lại kích thước do các lần test trước, vì vậy tỷ lệ bytes trên bốn dòng hiện tại không đại diện cho dữ liệu mới. [SQL chỉ đọc](test-evidence/phase-7.2-final/database-storage.txt)

34 ảnh Validation từ bộ parity có kích thước 37,5–90,1 kB, trung vị 64,8 kB, trung bình 63,5 kB, P95 82,9 kB. 11 ảnh tham chiếu trong frontend có trung bình 95,3 kB và P95 156,1 kB. Các mẫu này giúp định cỡ demo, còn ảnh upload cá nhân có thể lớn hơn nhiều. [Phân bố kích thước](test-evidence/phase-7.2-final/image-sizes.json)

PostgreSQL lưu metadata/JSONB và path. Ảnh lịch sử ở bucket private, ảnh khách ở luồng inference tạm thời. Avatar JPEG dùng một key mỗi tài khoản, tối đa 512 KiB. Prediction giới hạn 5 MiB và 20 triệu pixel. Frontend chuẩn hóa một số JPEG và có giới hạn byte/pixel trước upload. PDF, CSV và ảnh có khung tạo trực tiếp ở trình duyệt. Ảnh thư viện nằm trong frontend build, trọng số ONNX nằm ở mount của Backend.

## Dự toán quy mô nhỏ

Dùng MB theo hệ thập phân. PostgreSQL giả định nền 20 MB, 12 kB mỗi kết quả gồm phần metadata, feedback, receipt và index, 6 kB mỗi người cho hồ sơ/ảnh hưởng Auth. Storage dùng 150 kB mỗi ảnh và 50 kB mỗi avatar. Egress thận trọng tính cả bốn lần lấy ảnh mỗi kết quả và tám lần lấy avatar mỗi người mỗi tháng vào uncached. Dự toán egress ảnh chưa cộng DB/Auth, API headers, retry hoặc những project khác cùng tổ chức.

| Người dùng | Kết quả mỗi người | Tổng kết quả | PostgreSQL MB | Storage MB | Egress ảnh MB/tháng |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 10 | 100 | 21,3 | 15,5 | 64 |
| 10 | 30 | 300 | 23,7 | 45,5 | 184 |
| 10 | 50 | 500 | 26,1 | 75,5 | 304 |
| 50 | 10 | 500 | 26,3 | 77,5 | 320 |
| 50 | 30 | 1.500 | 38,3 | 227,5 | 920 |
| 50 | 50 | 2.500 | 50,3 | 377,5 | 1.520 |
| 100 | 10 | 1.000 | 32,6 | 155,0 | 640 |
| 100 | 30 | 3.000 | 56,6 | 455,0 | 1.840 |
| 100 | 50 | 5.000 | 80,6 | 755,0 | 3.040 |

Storage là điểm dễ chạm trước. Với 5.000 ảnh, trung bình khoảng 199 kB/ảnh đã đủ chạm 1 GB sau khi dành 5 MB cho avatar. Một ảnh ở mức trần ứng dụng 5 MiB tốn khoảng 35 lần giả định trung bình. Phân tích JSON nhiều vùng và lưu lịch sử lâu dài cũng cần theo dõi dung lượng thực tế. Với tải demo, chưa có bằng chứng cần Pro hoặc quota theo tài khoản. Giữ giới hạn upload/ảnh, rate limit 10 request nhận diện/phút/IP, lưu có chủ đích và xóa từng kết quả. Theo dõi quota/disk trước buổi demo, kiểm tra orphan bằng dry-run và lưu bản sao ngoài project. Nếu hết Storage, thông báo lỗi của luồng lưu và hướng người dùng xóa kết quả cũ. Guest inference vẫn là đường riêng với lưu Storage.

## Kết nối, Auth và SMTP

- Dùng direct PostgreSQL qua IPv6 hoặc Supavisor **session mode** cổng 5432 khi host chỉ có IPv4. Tránh transaction pooler cho runtime hiện tại vì interceptor gắn subject vào session PostgreSQL và save/delete giữ advisory lock theo connection. Dùng tài khoản runtime hạn quyền, giữ reset connection của Npgsql, TLS xác minh hostname, bắt đầu với một replica và pool tối đa 10 kết nối. 10 là đề xuất cấu hình Hosted cần kiểm tra. [Kết nối](https://supabase.com/docs/guides/database/connecting-to-postgres)
- SMTP tích hợp của Supabase giới hạn 2 thư/giờ/project và chỉ gửi tới địa chỉ trong team dự án. Khi bật custom SMTP từ Dashboard, mặc định 30 thư/giờ và có thể chỉnh theo provider. Signup/recovery mặc định cooldown 60 giây theo user, verify 30 lượt/5 phút/IP. Dùng Mailpit cho local. Cho demo Hosted nội bộ, có thể dùng SMTP mặc định với các tài khoản phù hợp team và quy mô giới hạn. Cho người dùng ngoài team, chọn SMTP miễn phí với sender hợp lệ, ví dụ Brevo Free 300 thư/ngày nếu có sẵn quyền xác thực miền gửi. Cần xác minh sender, DKIM/DMARC, link PKCE qua hai hộp thư và deliverability trước khi mở public. Không cần đăng ký provider hoặc mua miền trong phase này. [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) · [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Brevo quota](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) · [Xác thực miền gửi](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC)
- Checklist Hosted gồm apply migrations bằng role có quyền cần thiết trên Auth/Storage, xác minh `SECURITY DEFINER` gọi được lookup hạn quyền, dùng publishable key ở frontend và secret riêng ở server. Kiểm tra ES256/RS256, issuer/JWKS, chính xác Site URL và callback allowlist, owner-only signed URL, session đã thu hồi và kết quả chạy thực qua connection mode đã chọn. Kiểm thử giới hạn bucket, TLS và các luồng email trước rollout. [Deployment checklist](DEPLOYMENT_PREPARATION.md)
