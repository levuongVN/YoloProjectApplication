# Chạy YOLO26-M qua ONNX Runtime

## Artifact và runtime

Tải [YOLO26-M_FP32.onnx chính thức](https://drive.google.com/file/d/11YC6MPNettxce_Ww3NayfFQCqYoXibvn/view) vào `backend/models/YOLO26-M_FP32.onnx`. File nằm ngoài frontend và bị Git bỏ qua. Dung lượng đúng **81.680.450 byte**, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`.

macOS

```sh
wc -c < backend/models/YOLO26-M_FP32.onnx
shasum -a 256 backend/models/YOLO26-M_FP32.onnx
```

Linux

```sh
wc -c < backend/models/YOLO26-M_FP32.onnx
sha256sum backend/models/YOLO26-M_FP32.onnx
```

Windows PowerShell

```powershell
(Get-Item backend/models/YOLO26-M_FP32.onnx).Length
(Get-FileHash backend/models/YOLO26-M_FP32.onnx -Algorithm SHA256).Hash.ToLowerInvariant()
```

NuGet `Microsoft.ML.OnnxRuntime` **1.24.4** được pin trong lockfile. Gói có native CPU cho macOS arm64, Linux x64 và Linux arm64. Đã nạp opset 17 trên .NET 10/macOS arm64. Việc xác minh Linux ở mức kiểm tra các native asset trong gói. [NuGet 1.24.4](https://www.nuget.org/packages/Microsoft.ML.OnnxRuntime/1.24.4) · [ONNX Runtime C#](https://onnxruntime.ai/docs/get-started/with-csharp.html)

## Khởi chạy

Áp dụng migration trên [Supabase local](SUPABASE_SETUP.md) để dùng Auth, lưu ảnh và lịch sử. Cấu hình API qua môi trường hoặc .NET User Secrets và frontend qua Vite. Sau đó chạy từ workspace root.

```sh
dotnet restore backend/TomatoCare.slnx --locked-mode
Prediction__Mode=onnx dotnet run --project backend/TomatoCare.Api -c Release
curl http://localhost:5080/api/health
```

Trong frontend đặt `VITE_PREDICTION_MODE=api` và `VITE_API_URL=http://localhost:5080/api` trước khi khởi động Vite. `Prediction__Mode=mock` dùng cho Development/Testing. Production mặc định `onnx`. Dùng `Database__Mode=demo` trong Development để thử inference độc lập, hoặc `postgres` cùng Supabase local để lưu kết quả.

| Biến API | Mặc định |
|---|---|
| `Prediction__Mode` | Development/Testing dùng `mock`, Production dùng `onnx` |
| `Prediction__ModelPath` | `../models/YOLO26-M_FP32.onnx`, tương đối với content root của API |
| `Prediction__ConfidenceThreshold` | `0.50`, khóa theo artifact |
| `Prediction__NmsIouThreshold` | `0.50`, khóa theo artifact |
| `Prediction__MaxConcurrentInference` | `1`, cho phép 1–4 |
| `Prediction__TimeoutSeconds` | `15`, cho phép 1–120 |

Tên và version cố định theo manifest backend. Session kiểm tra hash, metadata rồi warm-up một lượt trước khi báo ready. Mỗi request có buffer và RunOptions riêng. Semaphore cấp slot ngay hoặc trả 429. Hủy request hay tới deadline đặt `RunOptions.Terminate` và giữ slot tới khi native call thoát. `GET /api/health` trả liveness, mode, loaded/ready, định danh model và mã lỗi. Thông tin lỗi công khai chỉ dùng mã và thông điệp chung. [Danh sách HTTP status](API.md)

## Tensor, preprocessing và NMS

| Tensor | Kiểu | Shape |
|---|---|---|
| `images` | float32 RGB, NCHW, [0,1] | [1,3,640,640] |
| `output0` | float32, raw channel-first | [1,13,8400] |

SkiaSharp giải mã JPEG/PNG/WebP. Sau khi áp dụng hướng EXIF, pipeline resize bilinear theo tỷ lệ nhỏ hơn của hai cạnh, cho phép scale up. Kích thước làm tròn ties-to-even, phần pad lẻ dồn sang phải/dưới. Letterbox căn giữa và pad 114 trên ba kênh. Kết quả RGB chia 255, ghi lần lượt vào ba plane float32. Pipeline dùng kích thước ảnh đã định hướng, scale và pad bốn phía để quy đổi bbox. Ảnh nguyên byte được giữ cho việc băm và lưu.

Mỗi anchor gồm cx/cy/w/h và 9 score lớp đã activation. Pipeline lấy argmax lớp, so sánh nghiêm ngặt `> 0.50` theo Ultralytics, đổi xywh sang xyxy và loại score/box lỗi. NMS chỉ triệt box **cùng lớp** khi IoU `> 0.50`. Giới hạn `max_det=300`, `max_nms=30000` cao hơn 8.400 anchors. Sau NMS, pipeline hoàn tác padding/scale, clip theo ảnh đã định hướng, loại box suy biến và chuẩn hóa xyxy về [0,1]. [Ultralytics ONNX](https://docs.ultralytics.com/integrations/onnx/) · [Raw detection và NMS](https://docs.ultralytics.com/guides/end2end-detection/)

`inferenceTimeMs` đo native ONNX run. Log API tách preprocess, inference, postprocess và tổng thời gian pipeline, ngoài thời gian upload, validation đầu vào, DB và Storage. Báo cáo lưu lịch sử giữ mili giây nguyên theo schema hiện tại. [Benchmark và parity](MODEL_PARITY_REPORT.md)
