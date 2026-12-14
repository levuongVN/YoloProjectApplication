# Phase 7.2.2 · Nghiệm thu chức năng người dùng

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

Baseline `26d180a`. GitHub `main` trả về `c9c3a5d` khi đối chiếu trực tiếp bằng `git ls-remote`. Các bài tích hợp chạy qua Docker review ở cổng 5196 và Supabase fixture local 55401/55402. Hai migration còn được thử trên database riêng ở 55602. Các tài khoản, lịch sử và ảnh đính kèm dành cho kiểm thử.

| Nhóm | Đã xác minh | Còn chờ |
| --- | --- | --- |
| PDF và ảnh | ONNX thật cho một vùng, nhiều lớp, không có vùng, lá khỏe, ảnh ngang và EXIF dọc. URL ký bị từ chối được xin lại. Lỗi tải hiện trên UI. Một lượt tải đang chờ khóa nút trong tab. Đăng xuất trong lúc chờ tải ảnh private tạo 0 lượt tải và 0 request inference. Fixture tổng hợp 300 vùng có chín trang và đủ 300 lời gọi vẽ khung. Trích xuất được toàn bộ confidence và tọa độ của 300 vùng. | Hai tab xuất PDF đồng thời, chuyển trực tiếp từ tài khoản A sang B khi PDF đang dựng, đo browser RSS và thiết bị thật. |
| Avatar | Hai tab thay avatar trên Storage thật. Mỗi tài khoản có một key. Xóa ở tab B khi upload của tab A bị giữ làm số object về 0. Khi thả upload, thao tác ghi sau đưa số object lên 1. Xóa sau đó đưa về 0. Từ chối đọc/ghi chéo tài khoản và kiểm tra lỗi upload rồi retry. | Chuyển tài khoản giữa upload, mất DB và restart backend giữa chính thao tác. Avatar đi trực tiếp tới Storage, không có bước cập nhật DB riêng. |
| Đổi email | Mật khẩu sai trả 400, Mailpit xác nhận hai địa chỉ, tiếp tục dùng email cũ sau một xác nhận, trình duyệt thấy email mới sau xác nhận đủ. Email đã dùng trả 422 và link đã dùng bị từ chối. | Link hết hạn, callback sai, đăng nhập lại hoặc refresh riêng, gửi lại, tranh chấp đổi email và Auth gián đoạn giữa bước gửi. |
| CSV và metadata | UTF-8, dấu tiếng Việt, dấu phẩy, dấu ngoặc kép, xuống dòng và Unicode. XUnit kiểm tra tiền tố công thức, ký tự điều khiển, khoảng trắng, tab và carriage return. PostgreSQL trả đúng bộ lọc, 404 với ghi chéo tài khoản, 401 với khách và tối đa 1.000/1.203 hàng. UI hiện giới hạn. | Hành vi import trên nhiều ứng dụng bảng tính. |
| Migration và RLS | Hai migration qua trên database baseline trống và database baseline có dự đoán detection tổng hợp. So sánh JSON toàn bộ trường cũ trước/sau. Kiểm tra grant mức cột, bucket private, RLS và rollback transaction. | Rollback schema trên một database có dữ liệu avatar và metadata do người dùng tạo. Cách phục hồi ưu tiên trả image cũ và giữ schema. |

## Thay đổi trong closeout

- Sửa bố cục ảnh PDF khi trên 40 vùng. Vẫn vẽ mọi khung. Bảng vùng đi kèm lớp, confidence và tọa độ chuẩn hóa để nhãn dày không che khung ngay trên ảnh.
- Cập nhật `Microsoft.Bcl.Cryptography` từ 10.0.2 lên 10.0.16 trong cả hai lockfile sau khi NuGet báo High `CVE-2026-128145`. Docker runtime đang dùng .NET 10.0.16. Audit toàn bộ npm và NuGet sau vá không báo advisory. jsPDF 4.2.1 có giấy phép MIT. Be Vietnam Pro có giấy phép SIL OFL 1.1. [Microsoft advisory](https://github.com/advisories/GHSA-jhxf-6qff-p2jg)
- Đồng bộ test cancellation với thời điểm decoder đang xử lý request để kiểm tra request thứ hai bị từ chối, cancellation và phục hồi slot ngay cả khi timer của môi trường Linux bị trễ.
- Lượt smoke đầu gặp PostgreSQL hết dung lượng, sau đó gặp giới hạn 429 khi hai bài cùng gửi inference. Lượt cuối dùng PostgreSQL đã phục hồi, chạy smoke tuần tự và giữ rate limit hiện có. Dọn ba image kiểm thử TomatoCare cũ có thể build lại, giữ volume.

## Lệnh kiểm chứng

```sh
(cd frontend && npm ci && npm run lint && npm test && npm run build && npm run test:e2e)
dotnet restore backend/TomatoCare.slnx --locked-mode
dotnet build backend/TomatoCare.slnx -c Release --no-restore
dotnet test backend/TomatoCare.slnx -c Release --no-build
(cd frontend && npm audit)
dotnet list backend/TomatoCare.slnx package --vulnerable --include-transitive
```

Chromium 34/34, Vitest 13/13, kiểm thử trình duyệt trên ba engine qua các nhóm focus, ONNX, riêng tư và Admin. Linux xUnit mặc định 46/46. Parity Linux ARM64 ở 2 vCPU/1 GiB và intra-op 2 cho 39 ảnh, khớp 160/160 khung, đủ 9 lớp, Mean IoU 0,99993443, Min IoU 0,99725858, chênh confidence lớn nhất 0,00224352. Model giữ SHA-256 chính thức. Lượt Linux để ORT tự đặt số thread gặp timeout 15 giây. Lượt intra-op 2 đầu tiên xác định assertion cancellation phụ thuộc timer. Không đổi logic inference hay timeout production để chạy lại. Cách chạy parity ở [MODEL_PARITY_REPORT](MODEL_PARITY_REPORT.md). Các script smoke và kết quả opt-in ở [bằng chứng closeout](test-evidence/phase-7.2.2/closeout/).

Benchmark opt-in Linux cùng cấu hình đạt 3 warm-up và 30 mẫu, native median/P95 2,803/2,861 giây, pipeline 2,820/2,878 giây. RSS đỉnh quan sát của test process là 683,4 MiB. Bộ đo này chạy trực tiếp trong test host. HTTP và cgroup peak của Docker API có số liệu riêng trong [Phase 7.2.2](PHASE_7_2_2.md).

Fixture PDF 300 vùng mất 179 ms từ menu đến sự kiện download trên Chromium desktop, dung lượng 367.987 bytes. JS heap trước/sau lần đo là 45.290.472 và 43.829.280 bytes. Đây là hai ảnh chụp bộ nhớ ở hai thời điểm và chịu ảnh hưởng của garbage collection. [PDF tổng hợp và số đo](test-evidence/phase-7.2.2/closeout/) · [Ảnh review](screenshots/phase-7.2.2/closeout/)

USER-05 **BLOCKED** tại checkpoint. Công việc khóa tài khoản, durable job và kiểm tra Admin cuối cùng thuộc 7.2.2a. Camera và hiệu năng PDF trên thiết bị vật lý **NOT TESTED**.
