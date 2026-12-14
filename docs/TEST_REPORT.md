# Kết quả kiểm thử Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Baseline kiểm tra lại trước sửa gồm Vitest 9/9, Playwright 23/23, lint/build và RLS. Baseline xUnit 30/30 lấy từ báo cáo Phase 6. Lượt closeout chạy restore/build .NET, xUnit **36/36** kiểm thử mặc định có môi trường, lint/build frontend, Vitest **9/9**, Playwright Chromium **25/25** và RLS SQL **PASS**. Benchmark ONNX opt-in chạy riêng. Auth/Mailpit, Storage Maintenance, ONNX và Admin smoke đã chạy lại trên hai stack test.

| ID | Module và điều kiện | Input và thao tác | Kỳ vọng | Thực tế | Trạng thái | Mức độ nếu lỗi |
| --- | --- | --- | --- | --- | --- | --- |
| UI-01 | Website, Playwright | Mở Home, Detect, Library, Result trống và 404 ở 320–1440px | Có heading, khung hình không tràn | Qua cả 8 độ rộng | PASS | Medium |
| UI-02 | Chromium, desktop/mobile | Tab, skip link, tab Radix, Leaf Inspector, mở dialog/ấn Escape | Focus đúng nơi, dialog đóng và focus quay lại | Qua bộ Playwright và smoke Admin | PASS | Medium |
| UI-03 | Ba browser engine | Chromium, Firefox, WebKit ở viewport 390×844 | Upload, overlay, viewer, đăng nhập, History và Admin | Ba engine đều qua. Sai số overlay theo hình học SVG dưới 0,001 px ở ảnh kiểm tra | PASS | Medium |
| UI-04 | Thiết bị thật | Camera trên điện thoại | Xin quyền và chụp ảnh | Môi trường closeout dùng browser engine headless | NOT TESTED | Medium |
| AI-01 | API ONNX local | Gửi 4 ảnh Validation, kiểm tra SHA và overlay qua Chromium | HTTP 200, đủ 9 lớp, box trong ảnh | 24 box trên 4 ảnh, đối chiếu overlay qua browser | PASS | High |
| AI-02 | Model artifact cố định | Chạy 39 ảnh parity và so sánh Ultralytics | Khớp box, lớp, IoU và confidence | 160/160 box, 0 dư, 0 thiếu | PASS | High |
| AI-03 | Archive Test local | Ảnh đầu theo tên, request thật | Trả model, cả box và timing hợp lệ | HTTP 200, 4 box lớp 0 từ cả .NET và Ultralytics, 1 box ngoài nhóm ghép với ground truth | PASS | High |
| AI-04 | Provenance dataset và kết quả 12C | Đối chiếu 4.239 SHA ảnh với manifest/audit cũ và khôi phục dòng manifest theo notebook | Tái tính fingerprint Clean Retrain; xác minh benchmark và parity 12C từ bằng chứng lưu | 4.239/4.239 SHA và đường dẫn nguồn khớp, 0 chưa xác định. Fingerprint khôi phục khớp chính thức. 12C 45/45 box trên 16 ảnh. Các file Clean Retrain gốc vẫn chưa tìm được | PASS (RECONSTRUCTED) | High |
| AUTH-01 | Supabase Auth/Mailpit | Đăng ký, xác nhận, reload, đăng xuất, route bảo vệ, recovery | Phiên và redirect nhất quán | Smoke Auth qua tại cổng callback 5186 trong allowlist local | PASS | High |
| AUTH-02 | JWT và quyền | Gọi với guest, user, Admin, Admin bị hạ quyền. Chạy baseline JWT và RLS | 401/403/200 đúng quyền, mất cache Admin sau revoke | API, SQL và browser smoke qua. Editor mở nhận 403, UI quay về trang quyền | PASS | Critical |
| DATA-01 | Fixture riêng | Guest nhận diện, giữ intent/receipt qua đăng nhập, lưu, lọc lớp phụ, mở overlay, gửi phản hồi và xóa | Giữ dữ liệu đúng tài khoản và vòng đời ảnh | Smoke Phase 4 và 5 qua | PASS | High |
| DATA-02 | Storage maintenance fixture | Bản ghi stale/locked, thiếu object, retry, dry-run/apply | Giữ completed hợp lệ, xử lý đúng fixture | Smoke Phase 4.1 qua | PASS | Critical |
| ADMIN-01 | Admin với dữ liệu kiểm tra | Kiểm tra 6 trang, thay đổi danh mục, so thống kê trước/sau, lọc tên Việt/Anh, chuyển trang Registry | Count tăng độc lập; role, tên và metadata đúng | Playwright và API smoke; 60 hàng mock dùng riêng cho screenshot Dashboard | PASS | Medium |
| HEALTH-01 | Supabase local | Đọc System Status khi các dịch vụ đang hoạt động | Cả 3 probe available, có timing; model ready | DB/Auth/Storage available và API health ONNX ready | PASS | High |
| HEALTH-02 | Fixture HTTP và browser | Response lỗi Storage, metadata không hợp lệ, bucket public, cancellation, giao diện degraded | Mã an toàn, không báo available, có cảnh báo | xUnit và screenshot UI fault fixture qua | PASS | High |
| FAIL-01 | Model fixture và load local | Thiếu/sai checksum, cancel, song song, burst, gửi lại | 503 rõ lý do, không fallback, hết tải phục hồi | xUnit và benchmark qua | PASS | High |
| FAIL-02 | Lỗi hạ tầng chủ động | Ngắt PostgreSQL/Auth/Storage thực tế và kiểm tra từng giao dịch sau phục hồi | Dữ liệu nhất quán, quyền fail closed, không báo thành công giả | Đã ngắt DB/Auth/Storage thật trên stack riêng, xác nhận status, hash, pending/deleting, lỗi cập nhật giữa hai hệ thống và retry sau phục hồi | PASS | High |
| PERF-01 | PostgreSQL tạm và Vite preview | 100/1.000/10.000 bản ghi; đo preview 5 lượt/build | Evidence cho mỗi cỡ tải, số đo có môi trường | Query plan, bundle, LCP và CLS có trong baseline hiệu năng | PASS | Medium |
| RESTORE-01 | Backup và restore | Khôi phục DB và file Storage cùng snapshot sang môi trường tách biệt | Kiểm tra ownership, hash, signed URL và báo cáo sau restore | Restore 6 tài khoản fixture, 4 prediction, 2 feedback, 4 object; kiểm tra hash, cấp URL mới và quyền | PASS | High |

## Nhánh closeout

Chromium 159, Firefox 159 và WebKit 27.2 đã chạy luồng đăng nhập, upload ONNX, mở và zoom Expanded Viewer, Escape/focus restoration, lưu/mở History rồi đổi tài khoản trong cùng browser context và vào Admin. Nút nhận diện trên viewport 390 × 844 đạt 324 × 44 CSS px và tương phản 7,13:1 ở trạng thái đo. Skip link trên WebKit được focus tường minh rồi kích hoạt bằng bàn phím. Kiểm tra overlay đo các cạnh hình chữ nhật SVG trước phần viền, để Firefox, Chromium và WebKit dùng cùng hệ tọa độ. [Kết quả từng engine](test-evidence/phase-7.1/closeout/browsers.json)

| ID | Điều kiện và thao tác | Thực tế | Trạng thái |
| --- | --- | --- | --- |
| SEC-01 | JWT issuer, algorithm, subject, chữ ký và expiry qua fixture .NET | Credential fixture sai bị 401. Actor hợp lệ và phân quyền tiếp tục hoạt động | PASS |
| SEC-02 | Link Auth quá hạn và refresh khi Auth bị dừng | Link fixture backdate hai ngày nhận `otp_expired`. Refresh chạm deadline client, access token còn hạn vẫn qua API khi signing key đã cache | PASS |
| SEC-03 | Validation đầu vào | Query vượt giới hạn và URL ngoài HTTP(S) trả 400. Văn bản có ký tự HTML được lưu/đọc như text. Render bằng React được rà soát | PASS |
| SEC-04 | Signed URL hết hạn thật | Tải thành công trước hạn. Request sau 123 giây bị Storage từ chối | PASS |
| SEC-05 | Mã 401/403/429/500/503 theo luồng chính | Xác minh profile/Admin, nhận diện và Storage. 500 khi DB lỗi có Problem Details và trace ID; 503 khi Storage quá hạn | PASS |
| SEC-06 | Quét secret Git | Gitleaks 8.30.1 không phát hiện secret trên 12 commit trước closeout và cây file tracked | PASS |
| PERF-02 | API PostgreSQL 1.000/10.000 dữ liệu synthetic | 20 mẫu/case, hai lượt làm nóng. Kiểm tra ownership, History, JSONB lọc lớp, feedback, phân trang và dashboard | PASS |
| RESTORE-02 | Session cũ và portable Data Protection keys | Khôi phục identity và đăng nhập mới. Chưa thử di chuyển key ring hoặc nối lại receipt chưa hết hạn | NOT TESTED |

Chưa kiểm thử tất cả tổ hợp mã HTTP ở mọi form, audit tương phản/touch target ở mọi thành phần hoặc camera trên thiết bị thật. [Evidence closeout](test-evidence/phase-7.1/closeout/)

[Bằng chứng định lượng](test-evidence/phase-7.1/) · [Báo cáo AI](AI_INTEGRATION_TEST_REPORT.md) · [Ảnh review](screenshots/phase-7.1/README.md) · [Hiệu năng](PERFORMANCE_BASELINE.md) · [Bảo mật](SECURITY_AUDIT.md)

## Kiểm thử Phase 7.2.2

Baseline `26d180a`, Vitest 13/13, Playwright Chromium 31/31 và xUnit 36/36 bài mặc định. Checkpoint 7.2.2 chạy lại với frontend build/lint đạt, Vitest 13/13, Chromium 34/34, nhóm tập trung ba engine 27/27, xUnit 41/41 bài mặc định. Benchmark/parity opt-in được ghi riêng là skipped trong lượt xUnit thường. Các smoke Docker ONNX thật, Auth/Mailpit, private Storage, CSV PostgreSQL và Admin được chạy trực tiếp trên fixture. Xóa tài khoản BLOCKED. Camera vật lý NOT TESTED. [Báo cáo chi tiết](PHASE_7_2_2.md)

Closeout bổ sung trường hợp PDF 300 vùng tổng hợp, avatar đồng thời, mật khẩu sai trong đổi email, hồi quy CSV và nâng cấp database đang có lịch sử. Linux xUnit mặc định đạt 46/46. [Closeout và kết quả opt-in](PHASE_7_2_2_CLOSEOUT.md)

## Phase 7.2.2a

Đã so sánh ban, session revoke và trạng thái xóa thử trên Auth, Backend, Admin và avatar private. SQL RLS kiểm tra quyền theo trạng thái và tài khoản. USER-05 BLOCKED, do đó các ca xóa thật và phục hồi job chưa chạy. [Báo cáo vòng đời](ACCOUNT_LIFECYCLE_TEST_REPORT.md)

## Phase 7.2 Final

Kết quả 7.2.2a phía trên là hồ sơ lịch sử. USER-05 đã chuyển sang DEFERRED – OUT OF MVP SCOPE. [Ma trận và bằng chứng MVP hiện hành](FINAL_MVP_AUDIT.md)
