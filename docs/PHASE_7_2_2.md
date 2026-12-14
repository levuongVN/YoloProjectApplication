# Phase 7.2.2 · Hoàn thiện chức năng người dùng

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

Checkpoint riêng của 7.2.1 là `26d180a`. Baseline chạy lại thành công với Vitest 13/13, Chromium 31/31, xUnit 36/36 bài mặc định và hai bài ONNX opt-in bỏ qua. Camera vật lý ở 7.2.1 vẫn **NOT TESTED**. Bản ghi ảnh ngoài phạm vi chỉ mô tả sáu đối chứng trong lượt thử.

| Hạng mục | Trạng thái | Kết quả |
| --- | --- | --- |
| USER-01 · PDF | IMPLEMENTED | A4, chữ có thể sao chép, font tiếng Việt nhúng, logo, ảnh và vùng, kiến thức theo lớp, giới hạn và số trang. Xuất tại kết quả guest và lịch sử owner. |
| USER-02 · Ảnh | IMPLEMENTED | Tải byte ảnh đã dùng, JPEG toàn bộ box hoặc lớp đang lọc. Dùng chung renderer với PDF. |
| USER-03 · Avatar | IMPLEMENTED | Preview, cắt vuông, upload, thay và xóa. Bucket private owner-only, một key cố định, fallback chữ cái. |
| USER-04 · Email | IMPLEMENTED | Xác thực lại, Auth SDK, Mailpit hai địa chỉ, callback và session mới. Email đang được dùng bị từ chối. |
| USER-05 · Xóa tài khoản | BLOCKED | Cần account-wide write gate, durable retry và cơ chế xác minh Admin cuối cùng trước khi mở tính năng. |
| USER-06 · Metadata | IMPLEMENTED | Tiêu đề 120, ghi chú 1.000, tìm theo tiêu đề. API/SQL bảo toàn kết quả AI và giới hạn cập nhật theo cột. |
| USER-07 · CSV | IMPLEMENTED | Dùng bộ lọc đã áp dụng, UTF-8 BOM, quote trường, chống formula injection, tối đa 1.000 hàng và thông báo giới hạn. |

## Files và quyết định

- Frontend bổ sung [menu tải](../frontend/src/features/prediction/ResultExports.tsx), [render ảnh](../frontend/src/features/prediction/renderExportImage.ts), [generator PDF](../frontend/src/features/prediction/exportReportPdf.ts), [hồ sơ](../frontend/src/features/auth/ProfilePage.tsx), [avatar](../frontend/src/features/auth/avatarService.ts), [email](../frontend/src/features/auth/EmailSettings.tsx), [lịch sử](../frontend/src/pages/HistoryPage.tsx) và [editor](../frontend/src/features/prediction/HistoryMetadataEditor.tsx).
- Backend chỉnh [UsersController](../backend/TomatoCare.Api/Controllers/UsersController.cs), [PredictionsController](../backend/TomatoCare.Api/Controllers/PredictionsController.cs), hợp đồng và EF mapping. Hai API mới là `PUT /api/predictions/{id}/metadata` và `GET /api/predictions/export`. Xuất PDF/JPEG diễn ra ở trình duyệt.
- Hai migration gồm [avatar private](../database/supabase/migrations/20261214003044_phase722_private_avatars.sql) và [metadata lịch sử](../database/supabase/migrations/20261214003630_phase722_history_metadata.sql). Rollback ưu tiên trả image cũ và giữ dữ liệu. [Database](DATABASE.md) · [API](API.md)
- jsPDF 4.2.1 (MIT) là dependency mới, nạp theo yêu cầu. Be Vietnam Pro TTF có SIL OFL 1.1. Frontend production audit báo 0 mục tại lần chạy. [Tại sao tạo PDF trong browser](PDF_EXPORT_GUIDE.md)

## Kiểm thử trực tiếp

- Lint, TypeScript/production build và npm ci đạt. Vitest **13/13**, Playwright Chromium **34/34**, nhóm tập trung Chromium/Firefox/WebKit **27/27**.
- .NET locked restore và Release build đạt. XUnit **41/41** bài mặc định, hai opt-in bỏ qua. Hai migration chạy trên Postgres fixture. [RLS SQL](../database/tests/phase722_rls.sql) qua và rollback.
- Avatar qua lỗi upload/retry, thay thế và xóa. Tài khoản khác và anonymous bị từ chối đọc. Mailpit yêu cầu hai liên kết, email cũ vẫn còn hiệu lực sau xác nhận đầu tiên, email mới hiện trong phiên sau bước cuối. Liên kết đã dùng bị từ chối và yêu cầu trùng trả 422. [Bằng chứng tài khoản](test-evidence/phase-7.2.2/account.json)
- CSV thử trên **1.203** hàng của owner. Xuất **1.000** và báo giới hạn. Người ngoài sửa nhận 404, guest CSV nhận 401. Confidence của fixture giữ 0,87 sau đổi nội dung cá nhân. Năm request tải CSV mất 12,5–37,0 ms trên stack local. [Bằng chứng CSV](test-evidence/phase-7.2.2/history.json)
- PDF thật được xuất từ ONNX, xác minh bản guest và lịch sử. Thử từ chối URL ký một lần rồi refresh thành công. Đã render và kiểm tra chữ trên 7 PDF, 9 trang, gồm mẫu 18 vùng qua hai trang và mẫu EXIF dọc. [Bằng chứng export](test-evidence/phase-7.2.2/exports.json) · [Kiểm tra PDF](test-evidence/phase-7.2.2/pdf-verification.json) · [Các file mẫu](test-evidence/phase-7.2.2/exports/)
- Admin smoke kiểm tra lại role, thu hồi quyền, catalog, dashboard, feedback, private Storage và bounding box ONNX.

## Hiệu năng

Hai image backend được build từ checkpoint và mã mới với .NET 10.0.16, Linux ARM64, 2 vCPU/1 GiB và intra-op 2. Mỗi lượt dùng ảnh Validation `sample_003999.jpg`, ba warm-up và năm request đo tuần tự. Cả hai lượt đo thành công 8/8 request. [Baseline](test-evidence/phase-7.2.2/runtime-baseline.json) · [Bản 7.2.2](test-evidence/phase-7.2.2/runtime-final.json)

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| Cold start đến readiness | 4,51 s | 4,08 s |
| HTTP median / P95 | 2,86 / 2,91 s | 2,88 / 2,95 s |
| Native median | 2,81 s | 2,84 s |
| Cgroup RAM đỉnh | 580,0 MiB | 586,9 MiB |
| Tổng CPU năm lượt sau warm-up | 28,43 s | 28,55 s |

Qua Nginx/PostgreSQL trên cùng stack, tám lượt đo sau warm-up cho lịch sử median 8,90 → 8,05 ms và dashboard 19,70 → 20,35 ms. Dashboard có lượt cao nhất 25,0 → 39,6 ms. Lượt ngắn dùng 250 hàng tổng hợp, đủ kiểm tra đường đi và chi phí cơ bản. Cần thêm mẫu để kết luận về độ trễ đuôi. [Mẫu thô](test-evidence/phase-7.2.2/queries.json)

Chunk vào chính sau gzip tăng từ 181,19 lên 181,28 kB. Module PDF nạp động khoảng 126,86 kB gzip, cộng font khoảng 51,7 kB gzip. Thời gian xuất PDF và ảnh trong smoke đo từ thao tác menu đến khi phát sinh download, gồm tải module/font, xử lý ảnh và truy cập catalog hoặc Storage khi cần. Số đo này dùng để đối chiếu thao tác desktop local. [Các lượt xuất](test-evidence/phase-7.2.2/exports.json)

## Giới hạn và quyết định trước khi tiếp tục

Xóa tài khoản cần được thiết kế và thử toàn bộ ma trận lỗi theo [ACCOUNT_LIFECYCLE](ACCOUNT_LIFECYCLE.md). Kiểm thử camera vật lý vẫn chờ. Báo cáo chỉ ghi thời điểm lưu nếu lịch sử cung cấp giá trị. Số đo desktop và Docker local dùng cho regression. Khi chạy ở database local khác, áp dụng hai migration trước khi dùng bản backend mới.

[Closeout 7.2.2](PHASE_7_2_2_CLOSEOUT.md) ghi kết quả bổ sung về PDF 300 vùng, avatar hai tab, kiểm thử email, CSV, migrations, audit dependencies và ONNX opt-in.
