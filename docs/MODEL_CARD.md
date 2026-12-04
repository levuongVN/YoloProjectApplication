# Model card · YOLO26-M FP32

## Định danh

| Thuộc tính | Giá trị |
|---|---|
| Kiến trúc và task | Ultralytics YOLO26-M fine-tuned, Object Detection trên lá cà chua |
| Artifact | `YOLO26-M_FP32.onnx` · `fp32-500087cc5768` |
| SHA-256 | `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248` |
| Dung lượng | 81.680.450 byte |
| Export | Ultralytics 8.4.202, ONNX opset 17, FP32, batch 1, 640 × 640, raw output với NMS ngoài graph |
| Runtime triển khai | Microsoft ONNX Runtime 1.24.4 CPU trong ASP.NET Core .NET 10 |

Model lấy từ [artifact chính thức](https://drive.google.com/file/d/11YC6MPNettxce_Ww3NayfFQCqYoXibvn/view). Registry PostgreSQL ghi metadata cùng phiên bản. Metadata export khai báo AGPL-3.0 của Ultralytics. [Metadata và báo cáo 12C](https://drive.google.com/drive/folders/1fdtm6hUkwBQJoxisPxZ8uBN0iygO_IZx)

## Thứ tự lớp chính thức

| ID | Tên export | Key API |
|---:|---|---|
| 0 | Early Blight | `early_blight` |
| 1 | Healthy | `healthy` |
| 2 | Late Blight | `late_blight` |
| 3 | Leaf Miner | `leaf_miner` |
| 4 | Leaf Mold | `leaf_mold` |
| 5 | Mosaic Virus | `mosaic_virus` |
| 6 | Septoria | `septoria_leaf_spot` |
| 7 | Spider Mites | `spider_mites` |
| 8 | Yellow Leaf Curl Virus | `tomato_yellow_leaf_curl_virus` |

Key lớp 8 giữ theo danh mục cũ. Leaf Miner và Spider Mites thuộc nhóm sinh vật gây hại. Healthy là lớp vùng lá khỏe. Bacterial Spot vẫn có mục tra cứu riêng trong danh mục.

## Đánh giá offline

Dataset sạch do chủ dự án cung cấp gồm 3.431 ảnh train, 404 ảnh validation, 404 ảnh test và 9 lớp.

| Chỉ số trên Test | Giá trị |
|---|---:|
| Precision | 93,82% |
| Recall | 89,22% |
| mAP@50 | 96,20% |
| mAP@50:95 | 88,13% |

Nguồn số liệu offline là [báo cáo Test](https://drive.google.com/drive/folders/191zA9H7iu1pPWKFqBNBvCMmRdyI-ZoxA). Báo cáo [Colab 12C](https://colab.research.google.com/drive/1aDSeJcG_dvZ0nBOCd6tsxXskBmgJk86N) ghi 45/45 box khớp class và IoU ≥ 0,90 giữa PyTorch và ONNX trên 16 ảnh Validation. Benchmark CPU Colab, batch 1 với 3 ảnh warm-up, ghi median 402,69 ms PyTorch và 158,35 ms ONNX FP32, nhanh hơn khoảng 2,54 lần trong điều kiện đó. [CSV và cấu hình 12C](https://drive.google.com/drive/folders/1fdtm6hUkwBQJoxisPxZ8uBN0iygO_IZx)

## Mục đích và giới hạn

Model hỗ trợ quan sát vùng có triệu chứng từ ảnh lá cà chua và tra cứu kiến thức. Từng confidence chỉ mô tả score của vùng đó. Kết quả phụ thuộc ánh sáng, độ nét, góc chụp, nền ảnh và độ khác biệt so với dữ liệu nghiên cứu. Một vùng khỏe chỉ cho biết model nhận diện được mẫu giống lớp Healthy tại vùng đó. Danh sách rỗng cho biết không phát hiện được vùng đạt chính sách trong ảnh đã gửi. Quyết định xử lý cây cần đối chiếu triệu chứng và tư vấn chuyên môn.

Chính sách triển khai dùng confidence `> 0.50` và class-aware NMS IoU `0.50`. Hiệu năng tích hợp .NET và độ tương đồng Ultralytics nằm trong [báo cáo parity](MODEL_PARITY_REPORT.md).
