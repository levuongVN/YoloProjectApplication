# Tích hợp AI

Hiện chưa có `best.pt`. Giao diện dùng mock adapter có nhãn rõ ràng; không khẳng định đó là kết quả model.

## Thiết kế service

`PredictionService` là interface với hai implementation: `MockPredictionService` và `YoloPredictionService`. Factory chọn bằng `PREDICTION_MODE=mock|model`. Model được load đúng một lần trong FastAPI lifespan, không load theo request. Một semaphore giới hạn inference đồng thời.

Biến cấu hình dự kiến:

```text
PREDICTION_MODE=mock
MODEL_PATH=./models/best.pt
MODEL_VERSION=unassigned
DEVICE=auto
IMAGE_SIZE=640
CONFIDENCE_THRESHOLD=0.65
MAX_UPLOAD_MB=5
MAX_CONCURRENT_INFERENCES=1
```

`DEVICE=auto` chọn CUDA/MPS nếu đã kiểm thử, nếu không dùng CPU. Service đọc `model.task` và `model.names`; không hardcode class index. Classification trả top-k; detection trả danh sách box thực từ model. Không tạo box cho classification.

## Khi nhận model thật

1. Đặt weight vào `ai-service/models/best.pt` (bị Git ignore) và ghi checksum ngoài Git.
2. Dùng Python 3.11+ tạo `.venv`, cài version đã pin.
3. Inspect task, names, input size và metadata training.
4. Chạy ảnh đối chứng từ notebook; so sánh preprocessing và output.
5. Benchmark CPU/GPU, memory, warm-up và concurrency.
6. Chuyển `PREDICTION_MODE=model`, kiểm thử `/health`, `/model/info`, `/predict` và integration backend.
7. Chỉ cập nhật model active sau khi metadata/metrics được phê duyệt.

Thông tin độ tin cậy của một ảnh không phải accuracy của model. Ngưỡng low-confidence là cấu hình sản phẩm và cần hiệu chỉnh từ validation set.

