# Xác minh runtime Linux

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

| Hạng mục | Linux ARM64 | Linux AMD64 |
| --- | --- | --- |
| Môi trường | Docker Desktop trên Apple M1, kiến trúc ARM64 của VM | Docker Desktop trên Apple M1, chạy x86_64 qua giả lập |
| Backend Release | Ubuntu 24.04 LTS, ASP.NET Core và .NET Runtime 10.0.15 | Ubuntu 24.04 LTS, ASP.NET Core và .NET Runtime 10.0.15 |
| Frontend production | Nginx Alpine, Compose phục vụ SPA và proxy API | Build image cùng Dockerfile |
| ONNX Runtime CPU | `InferenceSession`, xác thực metadata, warm-up và inference thành công | `InferenceSession`, warm-up và inference thành công |
| Native libraries | `ldd` phân giải thư viện của ONNX Runtime và SkiaSharp | `ldd` phân giải thư viện của ONNX Runtime và SkiaSharp |
| Bài thử đối chiếu | 39 ảnh, 160/160 box, đủ 9 lớp | 1 ảnh Validation, 5/5 box so với golden |

Artifact chính thức `YOLO26-M_FP32.onnx` có 81.680.450 byte, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`. Artifact mount chỉ đọc. Backend giữ confidence 0,50, class-aware NMS IoU 0,50 và mapping 9 lớp. Readiness trả 503 với artifact thiếu hoặc sai checksum và chế độ vẫn là ONNX.

Bộ đối chiếu ARM64 dùng golden Ultralytics đã lưu cùng repo. Ghép theo ảnh và lớp, 0 box thừa, 0 box thiếu, IoU trung bình 0,9999344, IoU thấp nhất 0,9972586, chênh lệch confidence tuyệt đối lớn nhất 0,0022434. Mẫu AMD64 `sample_003999.jpg` có IoU thấp nhất 0,99999897 và chênh lệch confidence tối đa khoảng 0,00000024. [Parity ARM64](test-evidence/phase-7.2/arm64-parity-comparison.json) · [Smoke AMD64](test-evidence/phase-7.2/amd64-inference-smoke.json)

SkiaSharp giải mã ảnh JPEG của bộ parity trong Linux. Browser smoke qua Nginx thử ảnh thật, EXIF và WebP theo bộ fixture hiện có, xem bounding box, nhiều lớp, lịch sử, lưu, phản hồi và xóa. Các ảnh kỹ thuật phục vụ regression phần mềm. So sánh parity đánh giá độ nhất quán với golden. [Runtime ARM64](test-evidence/phase-7.2/linux-arm64-runtime.txt) · [Runtime AMD64](test-evidence/phase-7.2/linux-amd64-runtime.txt)

Kết quả AMD64 giới hạn trong build và smoke giả lập. Hosting AMD64 cần xác minh parity toàn bộ, hiệu năng và tài nguyên trên CPU native trước khi triển khai. Hệ điều hành, allocator, giới hạn CPU và tải đồng thời có thể ảnh hưởng số đo. [Báo cáo hiệu năng](LINUX_PERFORMANCE_REPORT.md)
