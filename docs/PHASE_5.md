# Bàn giao Phase 5 · YOLO26-M Object Detection

## Tích hợp

- Đã tải artifact chính thức `YOLO26-M_FP32.onnx` vào `backend/models/`. Dung lượng thực tế là 81.680.450 byte, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`. ONNX IR 8, opset 17, Ultralytics 8.4.202, task metadata `detect`, batch 1.
- Đã nạp bằng Microsoft ONNX Runtime 1.24.4 CPU trong ASP.NET Core .NET 10. Metadata trực tiếp xác nhận `images` float32 `[1,3,640,640]`, `output0` float32 `[1,13,8400]` và đúng thứ tự 9 lớp. Health API trả loaded/ready và model version `fp32-500087cc5768`.
- Preprocessing thực hiện decode, định hướng EXIF, resize bilinear theo tỷ lệ, letterbox RGB 114 và đưa RGB NCHW về [0,1]. Decode raw channel-first lấy score cao nhất, chạy class-aware NMS, hoàn tác letterbox và chuẩn hóa bbox xyxy theo ảnh gốc. Chính sách Phase 5 dùng confidence 0.50 và NMS IoU 0.50.
- Migration `20261204172309_phase5_yolo26_catalog.sql` đăng ký model, thêm danh mục Leaf Miner, Leaf Mold, Mosaic Virus và Spider Mites, lưu chiều ảnh đã định hướng. Lịch sử giữ model version, ID lớp, confidence và toàn bộ bbox. Các bản ghi classification cũ tiếp tục đọc được.
- API giữ endpoint multipart và phiếu có hash ảnh, intent, quyền sở hữu và thời hạn 20 phút. Payload kiểm thử gồm 300 detections tạo phiếu 82.843 ký tự. Giới hạn phiếu 128 KiB, ảnh 5 MiB và request 6 MiB. Luồng đăng nhập rồi lưu dùng phiếu đã cấp và giữ nguyên byte ảnh.
- React gắn SVG vào đúng khung ảnh contain, dùng chung transform khi zoom và kiểm tra kích thước ảnh trước khi hiển thị khung. Danh sách vùng hỗ trợ chọn bằng chuột hoặc bàn phím; kiến thức chuyển theo lớp đã chọn. NO detection, Healthy và nhiều lớp có trạng thái riêng. Landing page và Detect hiển thị readiness lấy từ API.

## Kiểm thử

| Hạng mục | Kết quả |
|---|---|
| Frontend `npm ci`, lint và build | PASS |
| Vitest | 9/9 |
| Playwright Chromium regression | 23/23 |
| .NET locked restore và Release build | PASS, build 0 warning/error |
| xUnit Release | 27/27 với fixture model thật |
| RLS và registry | PASS trên PostgreSQL local, registry model có đủ 9 lớp |
| Supabase CLI advisors, mức error | Không có lỗi |
| Phase 4 `smoke-phase4.mjs`, `smoke-auth-phase4.mjs`, `smoke-maintenance-phase41.mjs` | PASS trên stack Supabase local |
| Phase 5 `smoke-onnx-phase5.mjs` | PASS trên React → .NET → YOLO26-M → Supabase local |

Kiểm thử ONNX thật kiểm tra chọn vùng, căn bbox trên desktop/mobile/zoom và ảnh EXIF, đăng nhập rồi lưu không gửi lại inference, đọc đúng tất cả bbox từ lịch sử, hash ảnh gốc và ảnh đã lưu qua URL ký 120 giây trùng nhau, feedback và xóa object. Kiểm tra phân quyền guest, chủ ảnh, tài khoản khác và admin. Kiểm tra ảnh lỗi, ảnh nhiều frame và ảnh quá dung lượng. xUnit cũng xác minh thiếu/sai artifact không trả mock, một receipt tối đa 300 bbox, hủy giữa request và từ chối khi slot inference đang bận.

## Parity, benchmark và ảnh

.NET khớp 160/160 box với Ultralytics 8.4.202 trên 39 ảnh. Đủ 9 lớp, 0 box dư/thiếu, IoU trung bình 0,999934, IoU thấp nhất 0,997259 và lệch confidence lớn nhất 0,002243. Tập này gồm đúng 16 ảnh Validation của báo cáo 12C. [Báo cáo từng ảnh và dữ liệu golden](MODEL_PARITY_REPORT.md)

Native inference CPU trên Apple M1, macOS 26.5.1 arm64, đạt median 290,55 ms, P95 344,30 ms, mean 300,17 ms sau warm-up. Pipeline từ stream trong RAM đạt median 305,78 ms. Các số đo tách khỏi thời gian HTTP, DB và Storage. [Điều kiện benchmark](MODEL_PARITY_REPORT.md#benchmark-local)

15 ảnh màn hình dùng kết quả ONNX thật và ảnh có giấy phép đã ghi trong repository. [Danh sách và preview](screenshots/phase-5/README.md) · [Hướng dẫn cài đặt](ONNX_INTEGRATION.md) · [Model card](MODEL_CARD.md)

## Phạm vi xác minh

Nghiệm thu tích hợp và parity trên macOS arm64 với Supabase local. Linux x64 và arm64 được kiểm tra ở mức native asset trong package. Cần chạy smoke và đo tải trên máy Linux đích trước khi phát hành. Số liệu parity trên tập được chọn đánh giá sự tương đồng giữa hai pipeline. Các chỉ số đánh giá mức tổng quát của model nằm trong báo cáo Test offline và model card.
