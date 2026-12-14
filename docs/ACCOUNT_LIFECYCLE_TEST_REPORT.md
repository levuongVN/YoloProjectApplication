# Kiểm thử vòng đời tài khoản · Phase 7.2.2a

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).
> Tái lập các lệnh của phase cũ trên checkpoint `b7655a3`. Smoke phiên của MVP nằm trong `frontend/scripts/verify-session-boundaries.mjs`.

Kiểm thử tích hợp dùng Supabase local fixture 55401/55402 và Docker review 5196. Kiểm thử SQL dùng thêm fixture mới ở 55602. Các mô phỏng trạng thái do fixture cài đặt và được dọn sau nghiệm thu. Đối chiếu nền ở [Closeout 7.2.2](PHASE_7_2_2_CLOSEOUT.md).

## Kết quả ranh giới

| Actor hoặc trạng thái | GoTrue tự cập nhật metadata | API cập nhật hồ sơ | Avatar Storage trực tiếp | Admin API | Data API trực tiếp |
| --- | ---: | ---: | ---: | ---: | ---: |
| Phiên active trên bản mới | 200 | 200 | 200 | 200 với Admin fixture | 403 |
| Ban trước khi có cổng mới, JWT còn hạn | 403 | 200 | 200 | Chưa đo | 403 |
| Thu hồi session trước khi có cổng mới, JWT còn hạn | 403 | 200 | 200 | Chưa đo | 403 |
| `deletion_requested` trên bản mới | 200 | 403 | 400 | 403 | 403 |
| Ban trên bản mới, JWT còn hạn | 403 | 403 | 400 | 403 | 403 |
| Thu hồi session trên bản mới, JWT còn hạn | 403 | 403 | 400 | 403 | 403 |
| Identity fixture đã được Auth Admin dọn, JWT còn hạn | 403 | 403 | 400 | 403 | 403 |

Trước khi có cổng mới, JWT còn hạn sau khi thu hồi phiên và dọn avatar vẫn ghi lại được object của chính fixture. Sau thay đổi, đếm 0 object sau khi state thay đổi, ban, revoke và khi identity bị dọn. Storage trả 400 khi RLS từ chối trên fixture này. GoTrue nhận một yêu cầu đổi email hợp lệ khi hồ sơ là `deletion_requested` và Auth chưa khóa. Mẫu không xác nhận link đổi email. Cổng API và policy DB chưa bao phủ các thao tác Storage bằng credential server đã bắt đầu trước khi chuyển trạng thái.

SQL rollback xác minh session đúng chủ thể, từ chối session của tài khoản khác và quyền Admin hết hiệu lực khi subject ở trạng thái `deleting`. SQL chặn cập nhật hồ sơ, metadata dự đoán và phản hồi của tài khoản `deleting`, đồng thời chặn đọc và thêm receipt claim trong runtime. Runtime không có quyền đổi role hoặc state. Browser vẫn thiếu quyền trực tiếp vào cột trạng thái và wrapper session của Backend. Bộ RLS ownership của 7.2.2 chạy lại PASS.

## Ma trận nghiệm thu USER-05

| Ca | Trạng thái |
| --- | --- |
| LIFE-T01–T13 | BLOCKED · chưa có endpoint, xác thực lại dành cho xóa hoặc durable job. |
| LIFE-T14–T16 | BLOCKED cho endpoint xóa. Các ca ownership, khách 401 và JWT hết hạn có hồi quy ở API/Storage hiện có. |
| LIFE-T17–T22 | PARTIAL · Backend và RLS kiểm tra tài khoản không active, session đã bị thu hồi, quyền Admin và avatar. Auth trực tiếp và request đang giữ tài nguyên chưa nghiệm thu. |
| LIFE-T23–T24 | NOT TESTED · chưa có giao dịch bảo vệ Admin cuối cùng và chưa có hai yêu cầu xóa để chạy đồng thời. |
| LIFE-T25 | PARTIAL · kiểm thử session chéo và RLS owner isolation đạt. Chưa có cleanup để xác nhận cô lập sau xóa. |
| Failure recovery | Cổng API trả 503 khi tạm pause PostgreSQL fixture, rồi trả lại 200 sau unpause với cùng phiên. Recreate Docker review đã qua readiness. Deletion job, lease, restart giữa cleanup, retry, Storage/Auth interruption và đối soát orphan vẫn BLOCKED. |

## Hiệu năng khi chưa có deletion worker

Ba container Linux ARM64 chạy tuần tự ở 2 vCPU, 1 GiB, intra-op 2, với PostgreSQL demo cô lập và rate limit mặc định. Dùng ảnh Validation `sample_003999.jpg` trùng checksum lần đo trước. Có 24/24 request HTTP 200, gồm 9 warm-up và 15 mẫu đo. Pooled HTTP median/P95 2,961/3,174 giây, native median/P95 2,905/3,113 giây. Mốc 7.2.2 cùng loại môi trường là HTTP 2,88/2,95 giây với năm mẫu. Peak cgroup lớn nhất 586,4 MiB, mốc trước 586,9 MiB. Readiness 4,40–4,63 giây. CPU theo cgroup cho mỗi nhóm năm lượt ở khoảng 28,64–29,62 CPU-giây, với throttling theo thời gian khoảng 0,32–0,55 giây. Không ghi nhận OOM, 429, 503 hoặc 504 trong benchmark inference. Số mẫu và điều kiện host của hai phase khác nhau nên chênh lệch latency chưa xác định được là regression.

Đo qua Nginx/PostgreSQL với 250 bản ghi tổng hợp, cùng schema, 3 warm-up và 30 mẫu sau warm-up cho mỗi route và mỗi image. Lịch sử median/P95 9,10/21,30 → 10,15/16,00 ms. Admin dashboard 19,90/41,80 → 20,20/27,10 ms. Lượt đo cô lập này cho thấy chi phí median tăng khoảng 1 ms ở route lịch sử. Chưa đo số kết nối DB dưới tải đồng thời. Hiệu năng khi chạy job, chi phí polling, độ trễ Auth khi cleanup và tranh chấp kết nối của worker chưa đo vì workflow chưa triển khai.

## Tái lập và bằng chứng

.NET locked restore và Release build sạch. XUnit mặc định 46/46. Hai opt-in qua trong closeout 7.2.2 với cùng artifact và pipeline. Bộ Docker đã chạy lại avatar nhiều tab, email Mailpit, owner-only history/CSV, export PDF/JPEG và Admin với ảnh Validation ONNX.

Chromium, Firefox và WebKit qua lượt smoke riêng trên Docker 7.2.2a. Ở lượt nối ngay sau Admin smoke, WebKit dừng tại assertion inference. Lượt tách riêng qua cả ba engine, giữ nguyên rate limit. [Bằng chứng Docker](test-evidence/phase-7.2.2a/) · [Ảnh desktop và mobile](screenshots/phase-7.2.2a/)

```sh
dotnet restore backend/TomatoCare.slnx --locked-mode
dotnet build backend/TomatoCare.slnx -c Release --no-restore
dotnet test backend/TomatoCare.slnx -c Release --no-build
(cd frontend && npm run lint && npm test && npm run build && npm run test:e2e)
node frontend/scripts/verify-account-lifecycle-boundaries.mjs <evidence-path>
```

Script audit yêu cầu môi trường fixture local (55401, 55402) và dữ liệu tạo tại chỗ. Chạy `database/tests/phase722a_account_boundary.sql` và `database/tests/phase722_rls.sql` bằng role kiểm thử PostgreSQL có quyền SET ROLE trên database dùng một lần. Các bài SQL kết thúc bằng rollback. [Bằng chứng raw](test-evidence/phase-7.2.2a/)
