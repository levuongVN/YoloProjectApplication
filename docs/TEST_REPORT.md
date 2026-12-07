# Kết quả kiểm thử Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Baseline kiểm tra lại trước sửa gồm Vitest 9/9, Playwright 23/23, lint/build và RLS. Baseline xUnit 30/30 lấy từ báo cáo Phase 6. Lượt cuối chạy restore/build .NET, xUnit **35/35**, lint/build frontend, Vitest **9/9**, Playwright Chromium **25/25** và RLS SQL **PASS**.

| ID | Module và điều kiện | Input và thao tác | Kỳ vọng | Thực tế | Trạng thái | Mức độ nếu lỗi |
| --- | --- | --- | --- | --- | --- | --- |
| UI-01 | Website, Playwright | Mở Home, Detect, Library, Result trống và 404 ở 320–1440px | Có heading, khung hình không tràn | Qua cả 8 độ rộng | PASS | Medium |
| UI-02 | Chromium, desktop/mobile | Tab, skip link, tab Radix, Leaf Inspector, mở dialog/ấn Escape | Focus đúng nơi, dialog đóng và focus quay lại | Qua bộ Playwright và smoke Admin | PASS | Medium |
| UI-03 | Các engine khác | Firefox, WebKit, camera trên điện thoại | Kiểm chứng trên môi trường tương ứng | Môi trường đã dùng Chromium headless | NOT TESTED | Medium |
| AI-01 | API ONNX local | Gửi 4 ảnh Validation, kiểm tra SHA và overlay qua Chromium | HTTP 200, đủ 9 lớp, box trong ảnh | 24 box trên 4 ảnh, đối chiếu overlay qua browser | PASS | High |
| AI-02 | Model artifact cố định | Chạy 39 ảnh parity và so sánh Ultralytics | Khớp box, lớp, IoU và confidence | 160/160 box, 0 dư, 0 thiếu | PASS | High |
| AI-03 | Archive Test local | Ảnh đầu theo tên, request thật | Trả model, cả box và timing hợp lệ | HTTP 200, 4 box lớp 0, nhãn gốc có 3 box lớp 0. Hash ghi từ bytes local | PASS | High |
| AI-04 | Định danh toàn bộ archive | Đối chiếu manifest và báo cáo gốc 12C | Xác thực checksum từng file và nguồn | Thiếu clean manifest, data.yaml và quyền truy cập 12C | BLOCKED | High |
| AUTH-01 | Supabase Auth/Mailpit | Đăng ký, xác nhận, reload, đăng xuất, route bảo vệ, recovery | Phiên và redirect nhất quán | Smoke Auth qua tại cổng callback 5186 trong allowlist local | PASS | High |
| AUTH-02 | JWT và quyền | Gọi với guest, user, Admin, Admin bị hạ quyền. Chạy baseline JWT và RLS | 401/403/200 đúng quyền, mất cache Admin sau revoke | API, SQL và browser smoke qua. Editor mở nhận 403, UI quay về trang quyền | PASS | Critical |
| DATA-01 | Fixture riêng | Guest nhận diện, giữ intent/receipt qua đăng nhập, lưu, lọc lớp phụ, mở overlay, gửi phản hồi và xóa | Giữ dữ liệu đúng tài khoản và vòng đời ảnh | Smoke Phase 4 và 5 qua | PASS | High |
| DATA-02 | Storage maintenance fixture | Bản ghi stale/locked, thiếu object, retry, dry-run/apply | Giữ completed hợp lệ, xử lý đúng fixture | Smoke Phase 4.1 qua | PASS | Critical |
| ADMIN-01 | Admin với dữ liệu kiểm tra | Kiểm tra 6 trang, thay đổi danh mục, so thống kê trước/sau, lọc tên Việt/Anh, chuyển trang Registry | Count tăng độc lập; role, tên và metadata đúng | Playwright và API smoke; 60 hàng mock dùng riêng cho screenshot Dashboard | PASS | Medium |
| HEALTH-01 | Supabase local | Đọc System Status khi các dịch vụ đang hoạt động | Cả 3 probe available, có timing; model ready | DB/Auth/Storage available và API health ONNX ready | PASS | High |
| HEALTH-02 | Fixture HTTP và browser | Response lỗi Storage, metadata không hợp lệ, bucket public, cancellation, giao diện degraded | Mã an toàn, không báo available, có cảnh báo | xUnit và screenshot UI fault fixture qua | PASS | High |
| FAIL-01 | Model fixture và load local | Thiếu/sai checksum, cancel, song song, burst, gửi lại | 503 rõ lý do, không fallback, hết tải phục hồi | xUnit và benchmark qua | PASS | High |
| FAIL-02 | Lỗi hạ tầng chủ động | Ngắt PostgreSQL/Auth/Storage thực tế và kiểm tra từng giao dịch sau phục hồi | Dữ liệu nhất quán, quyền fail closed, không báo thành công giả | Mới có kiểm thử probe fixture và các nhánh storage maintenance; chưa thực hiện ma trận ngắt dịch vụ | NOT TESTED | High |
| PERF-01 | PostgreSQL tạm và Vite preview | 100/1.000/10.000 bản ghi; đo preview 5 lượt/build | Evidence cho mỗi cỡ tải, số đo có môi trường | Query plan, bundle, LCP và CLS có trong baseline hiệu năng | PASS | Medium |
| RESTORE-01 | Backup và restore | Khôi phục DB và file Storage cùng snapshot sang môi trường tách biệt | Kiểm tra ownership, hash, signed URL và báo cáo sau restore | Có kế hoạch; chưa diễn tập restore | NOT TESTED | High |

Các nhóm chưa bao phủ từng nhánh gồm JWT issuer/algorithm/subject độc lập, link hết hạn và refresh lỗi, ma trận lỗi 401/403/429/500/503 ở từng form, ảnh orientation trên thiết bị thật, các điểm dừng chính xác giữa Storage/DB, signed URL hết hạn tính theo clock thật, audit tương phản và touch target đầy đủ. Bộ test hiện có chỉ xác nhận các assertion đã nêu.

[Bằng chứng định lượng](test-evidence/phase-7.1/) · [Báo cáo AI](AI_INTEGRATION_TEST_REPORT.md) · [Ảnh review](screenshots/phase-7.1/README.md) · [Hiệu năng](PERFORMANCE_BASELINE.md) · [Bảo mật](SECURITY_AUDIT.md)
