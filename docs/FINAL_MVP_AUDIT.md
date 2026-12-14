# Phase 7.2 Final · Nghiệm thu TomatoCare AI

Baseline `26d180a` → `a53016b` → `b7655a3`. HEAD ở `b7655a3`, khớp với GitHub `main` được kiểm tra bằng `git ls-remote`. Worktree ban đầu sạch. Những thay đổi của Final được để lại trong worktree. Kiến trúc và model ghi trong [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

## Cleanup

| Thành phần | Dùng trong MVP | Quyết định | Lý do |
| --- | --- | --- | --- |
| `ActiveAccountMiddleware`, `Auth.cs`, `DatabaseIdentity` và đăng ký middleware | Có | KEEP | Kiểm tra JWT/phiên, giữ subject riêng mỗi PostgreSQL session, từ chối ban, phiên bị thu hồi và identity đã mất. |
| `account_session_is_active`, `avatar_session_is_active`, policy avatar, private Storage | Có | KEEP | Cùng kiểm tra phiên với quyền owner-only của avatar, giữ TTL signed URL và vai trò server-only hiện có. |
| `has_active_account_session`, `is_admin` | Có | SIMPLIFY | Bỏ điều kiện lifecycle thử nghiệm. Lookup còn kiểm tra profile, identity, ban, đúng phiên và thời hạn phiên. Role Admin vẫn lấy từ PostgreSQL. |
| `lifecycle_state`, `lifecycle_changed_at`, `runtime_account_is_active` và bốn restrictive policy trạng thái | Chỉ dùng cho nhánh tự xóa | REMOVE | Forward migration bỏ phần trạng thái riêng. Migration dừng nếu có hồ sơ từng dùng trạng thái để tránh tự mở khóa. RLS nghiệp vụ owner/Admin và khóa save/delete theo prediction vẫn áp dụng. |
| `phase722a_account_boundary.sql` và `verify-account-lifecycle-boundaries.mjs` | Một phần | SIMPLIFY | Thay bằng hai bài kiểm tra phiên cho MVP. Bỏ mô phỏng trạng thái xóa. Kết quả historical giữ ở thư mục evidence cũ. |
| Deletion endpoint, dialog, service, job, worker, retries, flag và dependency riêng | Chưa từng có trong baseline | NOT PRESENT | Không có thành phần 7.2.2b–d đã triển khai cần gỡ. |

Giữ nguyên migration cũ. Bản mới chạy trên Supabase fixture trống và fixture đã có dữ liệu. Snapshot so sánh profile, prediction, feedback, receipt và Storage metadata trên fixture có dữ liệu. Kịch bản có một trạng thái không active từ chối toàn bộ migration và rollback. Bản chạy từng statement của CLI làm lộ lỗi `LOCK TABLE` ở lần đầu. Đã sửa bằng một khối SQL nguyên tử và chạy lại. Bộ RLS Phase 4 yêu cầu DB trống do assertion đếm toàn bảng, nên chạy trên fixture mới. RLS 7.2.2 và test phiên chạy trên cả hai. [Bằng chứng migration](test-evidence/phase-7.2-final/)

## Audit chức năng

| Phân hệ | Trạng thái local | Các luồng đối chiếu |
| --- | --- | --- |
| Guest | PASS cho luồng chính | Trang chủ, giới thiệu trên trang chủ, điều hướng, thư viện, Leaf Inspector, upload/drag-drop/sample và preview, cảnh báo chất lượng, lỗi/timeout/busy, nhiều lớp, healthy và không phát hiện, lọc/zoom box, PDF/JPEG. Camera picker kiểm tra ở browser. Camera thiết bị vật lý **NOT TESTED**. |
| User | PASS cho luồng chính | Đăng ký và xác nhận email, login/logout, recovery và đổi email qua Mailpit, avatar, profile, lịch sử, tìm và lọc, metadata, feedback, export và xóa prediction cùng ảnh. SMTP Hosted **PENDING HOSTED VALIDATION**. USER-05 **DEFERRED – OUT OF MVP SCOPE**. |
| Admin | PASS cho luồng chính | Dashboard, danh mục, công khai mục kiến thức, Users, Feedback, Model Registry và System Status. Tài khoản thường không xem Admin, Admin không đọc ảnh owner khác. |
| AI | PASS | Docker ONNX, checksum model chính thức, bounding box và thời gian inference thật. Giữ bằng chứng parity 39 ảnh/160 box từ 7.2.2. |
| Database | PASS local | Migration trống/nâng cấp/rollback, grants mức cột, role, ownership và phiên. Hosted **PENDING HOSTED VALIDATION**. |
| Storage | PASS local | Avatar private, ảnh prediction owner-only, URL ký, upload/delete và đối soát. |
| Docker | PASS local | Release, Nginx same-origin, Backend private, ONNX thật, key ring bền vững và model mount read-only. |

Kiểm tra 75 tổ hợp của 15 route và 5 viewport ở 320, 390, 768, 1024 và 1440 px. Không phát hiện trang tràn ngang trong lượt đo. Đối chiếu danh sách route, menu và hành động của các luồng chính với Playwright và smoke. Giữ layout, font, nội dung bệnh và camera picker. Kiểm tra camera vật lý trước buổi demo trên Chrome Android và Safari iPhone. Mở picker, chụp ảnh dọc, hủy picker, thử lại với quyền bị từ chối, kiểm tra preview/EXIF, gửi ảnh thật và so khung trên ảnh. [Responsive](test-evidence/phase-7.2-final/responsive.json) · [Ảnh review](screenshots/phase-7.2-final/)

## Bảo mật, quyền riêng tư và kiểm thử

- Actor matrix kiểm tra khách, hai owner, Admin, role bị thu hồi, JWT hết hạn, phiên bị revoke, ban và identity fixture đã dọn. Signed URL mới chỉ do đúng owner xin. URL đã phát có TTL 120 giây. CSV tiếp tục neutralize tiền tố công thức và xử lý Unicode/quote. Ảnh khách ở luồng xử lý tạm thời, lưu lịch sử cần yêu cầu rõ ràng. [API](API.md) · [Quyền riêng tư](ACCOUNT_LIFECYCLE.md)
- Frontend npm ci, lint, TypeScript và build đạt. Vitest 13/13, Playwright Chromium 34/34. Backend locked restore, Release và xUnit 46/46 bài mặc định. Hai bài opt-in có bằng chứng từ closeout trước đó. ONNX Runtime, pipeline và fingerprint giữ nguyên ở Final. [Kiểm thử](TEST_REPORT.md) · [Parity trước](PHASE_7_2_2_CLOSEOUT.md)
- Audit npm và NuGet báo 0 advisory tại thời điểm đo. jsPDF 4.2.1 và ONNX Runtime 1.24.4 giữ phiên bản đã khóa. Trivy 0.77.0 quét hai image review và không liệt kê phát hiện Critical/High trong phạm vi package nhận diện. Docker Scout yêu cầu đăng nhập nên chuyển sang Trivy. Supabase Security Advisor ở mức WARN trên fixture mới báo 0 phát hiện. [Trivy backend](test-evidence/phase-7.2-final/trivy-backend.json) · [Trivy frontend](test-evidence/phase-7.2-final/trivy-frontend.json) · [Supabase advisors](test-evidence/phase-7.2-final/security-advisors.json)
- Ba smoke browser Chromium, Firefox và WebKit chạy qua bản Docker ONNX cuối. Data Protection key ring vẫn ở volume, signed URL và private storage chạy qua cùng cấu hình. Diễn tập restart/rotate key của Phase 7.2 được giữ làm bằng chứng. [Cross-browser](test-evidence/phase-7.2-final/browsers.json) · [Docker và key ring](LINUX_RUNTIME_VALIDATION.md)
- Lượt build sạch đầu gặp lỗi xác minh gói khi ổ Docker gần đầy. Sau khi dọn ba image kiểm thử cũ có thể build lại, build hai image thành công với quy trình xác minh gói giữ nguyên. Admin smoke lần đầu timeout ở harness lúc chờ response inference, lượt riêng chạy lại đạt.
- Auth smoke được mở rộng để kiểm tra cả đổi mật khẩu từ Profile sau recovery. Nội dung PDF có thể chọn/trích xuất, kiểm tra trọn 300 confidence và tọa độ trong mẫu tổng hợp 9 trang. [Mailpit](test-evidence/phase-7.2-final/auth-mailpit.txt) · [PDF](test-evidence/phase-7.2-final/pdf-verification.json)

## Tài nguyên

Vite entry 564 kB, khoảng 181 kB gzip. Module PDF nạp động khoảng 127 kB gzip. Cảnh báo Vite về kích thước chunk đã có ở baseline; phần cleanup không đổi bundle runtime. [Bundle](test-evidence/phase-7.2-final/frontend-bundle.json)

Benchmark Nginx/PostgreSQL với 250 bản ghi fixture, 3 warm-up và 30 mẫu đo mỗi route, lặp hai lần. Lịch sử median 12,05–16,65 ms và P95 15,60–29,30 ms. Dashboard median 30,75–45,40 ms và P95 106,80–128,80 ms. Điều kiện host và dữ liệu nóng khác checkpoint cũ. Số liệu mô tả lượt thử local và chưa quy được biến động độ trễ đuôi cho cleanup. [Mẫu 1](test-evidence/phase-7.2-final/authenticated-latency.json) · [Mẫu 2](test-evidence/phase-7.2-final/authenticated-latency-repeat.json)

Hai lượt inference ban đầu dùng Linux ARM64, 2 vCPU, 1 GiB, intra-op 2, mode ONNX, cùng ảnh Validation `sample_003999.jpg` và rate limit mặc định. Đường HTTP đo gồm gửi multipart thật và inference. 16/16 request HTTP 200 gồm sáu warm-up. 10 mẫu đo cho HTTP median/P95 4,93/5,42 giây và native 4,86/5,35 giây. RAM đỉnh 587,3 MiB, readiness 7,51–8,49 giây. Mỗi nhóm năm lượt tiêu thụ 47,77–49,49 CPU-giây. [Lượt 1](test-evidence/phase-7.2-final/performance-1.json) · [Lượt 2](test-evidence/phase-7.2-final/performance-2.json)

Vì cao hơn mốc khoảng 3 giây, chạy thêm A/B tuần tự trong cùng phiên đo. 7.2.2a đạt HTTP median/P95 4,76/5,48 giây và RAM đỉnh 591,5 MiB. Final đạt 4,63/4,89 giây và 586,9 MiB. Cả hai dùng .NET 10.0.16 và native ONNX Runtime có cùng SHA-256 trên ARM64. A/B không tái hiện chênh lệch bất lợi cho Final. Các lượt trên cùng host hôm nay đều chậm hơn mốc lịch sử, nên cần đo lại trên host đích và chưa có căn cứ tăng cấu hình. [Đối chứng 7.2.2a](test-evidence/phase-7.2-final/controlled-phase722a-gate.json) · [Đối chứng Final](test-evidence/phase-7.2-final/controlled-mvp-final.json)

## Điều kiện trước khi public

- Metadata export của YOLO26-M khai báo Ultralytics AGPL-3.0. Rà soát điều kiện Corresponding Source và giấy phép phân phối/remote-use áp dụng cho artifact và ứng dụng cùng mã tích hợp. Repo chưa có tài liệu cấp phép toàn dự án tại root. Chủ dự án cần quyết định mô hình công bố và hoàn thiện license/notice/nguồn tương ứng khi nghĩa vụ đó áp dụng. [Model Card](MODEL_CARD.md) · [Ultralytics licensing](https://www.ultralytics.com/license) · [GNU AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.en.html)
- Fingerprint dataset phục hồi được theo evidence nghiên cứu. Quyền phân phối toàn bộ archive huấn luyện chưa được chứng minh từ hồ sơ đã kiểm tra. Giữ dataset và weights ngoài repo. Ảnh web có hồ sơ CC BY, CC BY-SA hoặc public domain theo nguồn, giữ attribution, thông tin chỉnh sửa và ShareAlike khi áp dụng. Package metadata ghi MIT cho React, Supabase JS, TanStack Query, Axios, Radix UI, Sonner, jsPDF, ONNX Runtime, EF Core và SkiaSharp. Npgsql dùng PostgreSQL License và Be Vietnam Pro dùng SIL OFL 1.1. Giữ notice và bản giấy phép tương ứng khi phân phối. [Provenance](AI_INTEGRATION_TEST_REPORT.md) · [Ảnh](IMAGE_SOURCES.md) · [PDF và font](PDF_EXPORT_GUIDE.md)
- Free Tier phù hợp dự toán demo có kiểm soát, với Storage là quota dễ chạm nhất. Hosted/SMTP, HTTPS/redirect URL, backup và xác nhận license vẫn thuộc gate trước khi công bố. [Free Tier](FREE_TIER_READINESS.md) · [Triển khai](DEPLOYMENT_PREPARATION.md)

## Quyết định

**READY WITH KNOWN LIMITATIONS** cho bước chuẩn bị triển khai. Các luồng MVP chính đủ dùng trong review local, không còn P0 phát hiện chưa xử lý trong phạm vi đã kiểm thử. Supabase Hosted, SMTP gửi thật, camera thiết bị vật lý và nghĩa vụ license trước công bố là các điều kiện còn chờ. USER-05 nằm ngoài điều kiện chuyển bước. [Docker review 5196](http://127.0.0.1:5196)
