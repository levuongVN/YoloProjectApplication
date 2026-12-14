# Runbook xóa tài khoản · Phase 7.2.2a

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

**USER-05 BLOCKED.** Bản review chỉ có cổng kiểm tra trạng thái và phiên. Chưa có endpoint xóa riêng, thao tác trong hồ sơ, hàng đợi, worker hay chức năng retry tài khoản. Workflow vận hành hiện tại chỉ dành cho kiểm thử fixture hoặc đối soát dữ liệu đang có.

## Kiểm tra hiện tại

1. Xác minh đang dùng stack fixture local tách biệt. Dùng PostgreSQL fixture 55402 hoặc 55602 với role kiểm thử riêng. Cổng Docker ứng dụng là 5196. Không chạy script fixture trên Supabase mặc định, project của người dùng hoặc Hosted.
2. Kiểm tra `GET /api/health/ready` và `modelReady=true`. Luồng private trả 403 nếu tài khoản hoặc phiên không hoạt động và 503 nếu cổng xác minh bị lỗi. Readiness AI và availability của PostgreSQL/Auth/Storage là các tín hiệu riêng.
3. Kiểm tra migration `phase722a_active_account_boundary` đã có trên đúng stack. Trong môi trường test, dùng `phase722a_account_boundary.sql` để kiểm tra privilege và rollback. Dùng script audit boundary để đối chiếu Auth, API, Admin và avatar của fixture.
4. Khi điều tra ảnh còn sót, sử dụng chế độ dry-run của [Storage Maintenance](STORAGE_MAINTENANCE.md) cho ảnh prediction. So khớp owner, prediction ID và path do ứng dụng sinh trước khi sửa dữ liệu. Avatar có một key deterministic trong bucket riêng. Metadata SQL và byte Storage là hai nguồn cần đối chiếu.
5. Lưu số lượng, mã trạng thái và lỗi đã lọc. Giữ email, JWT, signed URL, password, bucket bytes và khóa ở môi trường fixture. Kết quả audit ví dụ nằm ở [thư mục bằng chứng](test-evidence/phase-7.2.2a/).

## Khi workflow durable được nghiệm thu

- Điều tra job chậm dựa trên trạng thái, bước hiện tại, mã lỗi an toàn, age và lease còn hạn. Worker đã claim lease thì chờ lease hoặc timeout, giữ tối đa một worker trên mỗi job.
- Xác nhận đúng project local, đúng target và đúng bucket/prefix bằng dry-run trước khi thực hiện thao tác. Retry cùng job và generation mới. Chỉ chạy chế độ ghi sau khi vận hành xác nhận đúng target.
- Storage lỗi tạm thời giữ job ở bước cleanup. Nếu object đã vắng mặt, ghi nhận sau khi gọi Storage API hoặc đối soát phù hợp. Nếu Auth đã mất identity, tiếp tục xác minh các bước còn lại qua durable job. Kiểm tra lại khi container restart hoặc recreate.
- Chuyển sang terminal failure khi vượt retry budget. Giữ account gate và ghi mã lỗi an toàn. Chỉ tiếp tục qua thao tác vận hành có kiểm chứng. Cần nghiệm thu quy trình lease bị kẹt, restart giữa các bước và đối soát prefix trước khi tuyên bố xóa hoàn tất.
- Các bảo đảm về dữ liệu active và dữ liệu nằm trong backup được ghi độc lập. Việc xóa toàn bộ bản backup phụ thuộc chính sách retention của môi trường.

Thiết kế chi tiết và thứ tự khóa ở [Account Lifecycle Design](ACCOUNT_LIFECYCLE_DESIGN.md).
