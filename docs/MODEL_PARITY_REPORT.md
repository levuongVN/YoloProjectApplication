# Parity · .NET và Ultralytics 8.4.202

## Reference và phạm vi

Hai pipeline dùng cùng YOLO26-M FP32, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`, ONNX Runtime CPU 1.24.4 và cùng byte ảnh. Reference dùng `YOLO.predict` của Ultralytics 8.4.202 với `imgsz=640`, batch 1, `rect=False`, confidence 0.50, IoU 0.50, class-aware NMS và `max_det=300`. Box là xyxy chuẩn hóa theo ảnh đã định hướng.

39 ảnh gồm đúng 16 ảnh Validation của 12C, 18 ảnh Validation bổ sung để phủ các lớp và trường hợp nhiều vùng, cùng 5 fixture kiểm tra tỷ lệ, EXIF và ảnh không có lá. SHA-256 của archive `clean_dataset.zip` là `7a84d28f17baebd15b6de507fa9391ffba5475380ee53b8e31662a530ff6a780`. Fingerprint logic theo dataset lock là `92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50`, trùng báo cáo Test. Script chỉ trích ảnh/nhãn Validation cho parity. [Notebook Colab](https://colab.research.google.com/drive/1aDSeJcG_dvZ0nBOCd6tsxXskBmgJk86N) · [Danh sách ảnh 12C](https://drive.google.com/file/d/15SJG76GxtzFDPj63LJYwQsefue1FaGlp/view)

Ghép box một-một theo class ID và IoU tối thiểu 0,90. Bộ ghép tối đa hóa số cặp trước, rồi mới tối đa hóa tổng IoU. Các box còn dư của mỗi bên được ghi vào báo cáo JSON. Golden có tên lớp export, confidence, bbox, kích thước và SHA-256 của từng ảnh. [Golden Ultralytics](model-parity/ultralytics-8.4.202.json) · [So sánh .NET](model-parity/dotnet-comparison.json)

## Kết quả

Phase 6 ghi thêm [output .NET gốc theo ảnh](model-parity/dotnet-output.json) từ lần chạy lại với artifact chính thức. JSON chứa SHA-256 từng ảnh, kích thước sau EXIF, class ID, confidence, box chuẩn hóa và cấu hình runtime. Dùng script `compare` với golden Ultralytics để tái tính IoU và chênh confidence.

| Hạng mục | Quan sát |
|---|---:|
| Ảnh | 39 |
| Box Ultralytics / .NET | 160 / 160 |
| Box ghép cùng class | 160 |
| Unmatched Ultralytics / .NET | 0 / 0 |
| Lớp xuất hiện trong cặp ghép | 9/9 |
| IoU trung bình | 0,99993448 |
| IoU thấp nhất | 0,99725884 |
| Chênh confidence lớn nhất | 0,00224328 |

Sai lệch lớn nhất xuất hiện ở các JPEG fixture phải đổi kích thước, trong đó có ảnh chân dung EXIF 6. Resize bilinear của backend và OpenCV có thể khác ở bước lượng tử hóa pixel. Ảnh trống cho 0 box ở cả hai pipeline. Kết quả xác minh tính tương đồng kỹ thuật trên tập ảnh đã liệt kê. Các chỉ số Test offline trong [model card](MODEL_CARD.md) có mục đích riêng.

### Từng ảnh

| Ảnh | Tập | Kích thước | Ref / .NET / Khớp | Unmatched Ref / .NET | Min IoU | Max Δ score |
|---|---|---:|---:|---:|---:|---:|
| `fixture-exif-orientation-6.jpg` | Fixture | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999982 | 0.00000000 |
| `fixture-landscape.jpg` | Fixture | 640 × 320 | 1 / 1 / 1 | 0 / 0 | 0.99999988 | 0.00000000 |
| `fixture-no-leaf.png` | Fixture | 257 × 521 | 0 / 0 / 0 | 0 / 0 | — | — |
| `fixture-photo-exif-portrait.jpg` | Fixture | 960 × 1060 | 2 / 2 / 2 | 0 / 0 | 0.99742095 | 0.00224328 |
| `fixture-photo-resized-landscape.jpg` | Fixture | 913 × 612 | 5 / 5 / 5 | 0 / 0 | 0.99725884 | 0.00199634 |
| `sample_003835.jpg` | 12C | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999985 | 0.00000000 |
| `sample_003861.jpg` | 12C | 640 × 640 | 3 / 3 / 3 | 0 / 0 | 0.99999960 | 0.00000000 |
| `sample_003870.jpg` | Val bổ sung | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999958 | 0.00000000 |
| `sample_003872.jpg` | Val bổ sung | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999972 | 0.00000000 |
| `sample_003886.jpg` | Val bổ sung | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999934 | 0.00000000 |
| `sample_003888.jpg` | 12C | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999998 | 0.00000000 |
| `sample_003915.jpg` | 12C | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999986 | 0.00000000 |
| `sample_003924.jpg` | Val bổ sung | 640 × 640 | 3 / 3 / 3 | 0 / 0 | 0.99999919 | 0.00000000 |
| `sample_003925.jpg` | Val bổ sung | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999933 | 0.00000000 |
| `sample_003929.jpg` | Val bổ sung | 640 × 640 | 9 / 9 / 9 | 0 / 0 | 0.99999925 | 0.00000000 |
| `sample_003932.jpg` | Val bổ sung | 640 × 640 | 8 / 8 / 8 | 0 / 0 | 0.99999775 | 0.00000000 |
| `sample_003933.jpg` | Val bổ sung | 640 × 640 | 6 / 6 / 6 | 0 / 0 | 0.99999935 | 0.00000000 |
| `sample_003935.jpg` | Val bổ sung | 640 × 640 | 6 / 6 / 6 | 0 / 0 | 0.99999929 | 0.00000000 |
| `sample_003937.jpg` | Val bổ sung | 640 × 640 | 10 / 10 / 10 | 0 / 0 | 0.99999901 | 0.00000000 |
| `sample_003940.jpg` | Val bổ sung | 640 × 640 | 7 / 7 / 7 | 0 / 0 | 0.99999932 | 0.00000000 |
| `sample_003942.jpg` | 12C | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999976 | 0.00000000 |
| `sample_003943.jpg` | Val bổ sung | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999905 | 0.00000000 |
| `sample_003949.jpg` | Val bổ sung | 640 × 640 | 9 / 9 / 9 | 0 / 0 | 0.99999880 | 0.00000000 |
| `sample_003969.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999956 | 0.00000000 |
| `sample_003996.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999960 | 0.00000000 |
| `sample_003999.jpg` | Val bổ sung | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999918 | 0.00000000 |
| `sample_004023.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999965 | 0.00000000 |
| `sample_004049.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999968 | 0.00000000 |
| `sample_004076.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999961 | 0.00000000 |
| `sample_004103.jpg` | 12C | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999959 | 0.00000000 |
| `sample_004112.jpg` | Val bổ sung | 640 × 640 | 10 / 10 / 10 | 0 / 0 | 0.99999722 | 0.00000000 |
| `sample_004130.jpg` | 12C | 640 × 640 | 3 / 3 / 3 | 0 / 0 | 0.99999951 | 0.00000000 |
| `sample_004135.jpg` | Val bổ sung | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999942 | 0.00000000 |
| `sample_004142.jpg` | Val bổ sung | 640 × 640 | 5 / 5 / 5 | 0 / 0 | 0.99999929 | 0.00000000 |
| `sample_004155.jpg` | Val bổ sung | 640 × 640 | 6 / 6 / 6 | 0 / 0 | 0.99999945 | 0.00000000 |
| `sample_004157.jpg` | 12C | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999991 | 0.00000000 |
| `sample_004184.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999963 | 0.00000000 |
| `sample_004211.jpg` | 12C | 640 × 640 | 4 / 4 / 4 | 0 / 0 | 0.99999967 | 0.00000000 |
| `sample_004238.jpg` | 12C | 640 × 640 | 1 / 1 / 1 | 0 / 0 | 0.99999992 | 0.00000000 |

## Benchmark local

Apple M1 8 lõi, 16 GiB RAM, macOS 26.5.1 arm64, .NET 10 Release, ONNX Runtime CPU 1.24.4. Một session chạy tuần tự, batch 1, một lượt warm-up tensor khi khởi tạo và ba ảnh warm-up ngoài mẫu đo, 39 ảnh được đo. P95 nội suy tuyến tính. API sau warm-up có RSS khoảng 522 MiB. Phép đo RSS là một thời điểm, không phải đỉnh.

| Thời gian | Median | P95 | Mean |
|---|---:|---:|---:|
| Native ONNX run | 290,55 ms | 344,30 ms | 300,17 ms |
| .NET pipeline từ stream trong RAM | 305,78 ms | 363,53 ms | 313,69 ms |

Tổng pipeline gồm decode, letterbox, inference và postprocessing. Bảng đo không gồm thời gian upload, validation riêng của HTTP, PostgreSQL hay Storage. Phiên kiểm thử ghi thêm từng giai đoạn trong log API.

## Tái lập

Dùng Python 3.12 trong môi trường nghiên cứu riêng. Pin `ultralytics==8.4.202`, `onnxruntime==1.24.4`, `pillow==13.0.0`, `scipy==1.16.3`. Đặt archive nghiên cứu ở thư mục ignore trước khi chạy.

```sh
python scripts/model_parity.py prepare .tools/phase5/clean-validation-source.zip \
  frontend/src/assets/photos .tools/phase5/fixtures
python scripts/model_parity.py reference backend/models/YOLO26-M_FP32.onnx \
  .tools/phase5/fixtures .tools/phase5/golden.json

TOMATOCARE_ONNX_IMAGES="$PWD/.tools/phase5/fixtures" \
TOMATOCARE_ONNX_OUTPUT="$PWD/.tools/phase5/dotnet.json" \
TOMATOCARE_ONNX_MODEL="$PWD/backend/models/YOLO26-M_FP32.onnx" \
dotnet test backend/TomatoCare.slnx -c Release --filter FullyQualifiedName~OnnxParityTests

python scripts/model_parity.py compare .tools/phase5/golden.json \
  .tools/phase5/dotnet.json .tools/phase5/comparison.json
```
