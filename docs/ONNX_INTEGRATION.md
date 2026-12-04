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

Áp dụng migration trên [Supabase local](SUPABASE_SETUP.md) để dùng Auth, lưu ảnh và lịch sử. Launcher dùng stack đã chạy, kiểm tra Docker, Auth local, các dependency, checksum và cổng. Chạy từ thư mục gốc sau khi đã cài dependency frontend và restore NuGet.

```sh
sh scripts/start-local.sh
```

Launcher đọc các biến runtime đã export hoặc một tệp shell tin cậy. Mặc định dùng `.tools/phase4/local.env` nếu có. Biến `TOMATOCARE_LOCAL_ENV_FILE` cho phép chọn tệp khác. Cần `Supabase__Url`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `Supabase__SecretKey` và `ConnectionStrings__DefaultConnection` đến runtime role trên stack local. URL frontend Supabase dùng cùng origin. Launcher nhận `TOMATOCARE_API_PORT` (5080) và `TOMATOCARE_FRONTEND_PORT` (5173, tự thử 5186 nếu bận). Nếu chọn cổng frontend khác, đối chiếu allowlist redirect của Supabase Auth với URL mới.

Launcher mở frontend sau khi health xác nhận YOLO26-M đã nạp và warm-up. Nếu cổng API bận, lệnh báo cổng để người dùng chọn. Ctrl+C dừng hai tiến trình ứng dụng do launcher mở. Supabase Studio dùng URL quy ước `http://127.0.0.1:54323`, có thể khai báo `TOMATOCARE_STUDIO_URL` khi đã chạy trên cổng khác. Cấu hình Supabase hiện tại đặt `studio.enabled=false`. Khi Studio chưa chạy, launcher ghi rõ trạng thái đó.

Khi chạy riêng, API nhận cấu hình .NET User Secrets hoặc biến môi trường. Dùng `dotnet run --project backend/TomatoCare.Api -c Release` cho API ONNX và `npm --prefix frontend run dev` cho frontend API. Inference độc lập dùng `Database__Mode=demo` trong Development. Lưu kết quả full stack dùng `postgres`. Chọn mock rõ ràng với `--launch-profile Mock`, `Prediction__Mode=mock` trong Development/Testing, hoặc `VITE_PREDICTION_MODE=mock` cho frontend.

Kiểm tra phiên đang chạy bằng `curl http://localhost:5080/api/health`. Khi sẵn sàng, JSON có `predictionMode=onnx`, `modelLoaded=true`, `modelReady=true` và `model.name=YOLO26-M`. Nếu thấy `predictionMode=mock`, kiểm tra tiến trình đang giữ cổng, profile `Mock`, các nguồn cấu hình `Prediction:Mode` của .NET và chế độ frontend. Trước hotfix, profile local đặt `Development` và chế độ fallback trong mã chọn mock. Frontend cũng từng chọn mock khi thiếu biến Vite.

| Biến API | Mặc định |
|---|---|
| `Prediction__Mode` | `onnx` ở mọi môi trường. `mock` cần được chọn rõ trong Development/Testing. |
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
