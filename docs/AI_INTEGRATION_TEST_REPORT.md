# Kiểm thử tích hợp AI Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

## Nguồn và định danh

- Notebook lưu local có cùng tên và dung lượng 2.844.570 byte với notebook Drive. Đọc nguồn cell chuẩn bị bộ dữ liệu, khóa Validation và mô tả export 12C. [Notebook](https://colab.research.google.com/drive/1aDSeJcG_dvZ0nBOCd6tsxXskBmgJk86N)
- Archive local có 3.431 ảnh Train, 404 Validation và 404 Test, cùng số file nhãn theo split. Fingerprint `92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50` khớp dataset lock local và báo cáo 12D/12F. Fingerprint của notebook được tính từ lớp và các dòng manifest. Bản archive local chỉ có ảnh và nhãn. Việc xác minh độc lập toàn bộ fingerprint và hash annotation cần `experiment_medium_clean_v1/metadata/clean_manifest.csv` cùng `data.yaml`. Các bytes Validation trong bộ tham chiếu đã được đối chiếu với SHA-256 trong golden reference.
- Báo cáo 12D ghi lựa chọn YOLO26-M theo Validation mAP@50:95 86,91%. Số làm tròn ở bản 12D (93,81% Precision và 88,14% mAP@50:95) chênh 0,01 điểm % với bộ số liệu chính thức trong Model Card. Phần 12F đánh giá chính sách ngưỡng đã khóa từ Validation. Tại Global 0.50 và IoU ghép 0.50, báo cáo ghi Macro-F1 91,13%, 1.172 TP, 93 FP và 140 FN. [12D](https://drive.google.com/file/d/1JCO0lvCPrFBTxBoouJ-cjTir-RB3DQXV/view) · [12F](https://drive.google.com/file/d/1AopmZ6-x5z2q5GZ5aOmgqueOyI7Fy6Pt/view)
- Thư mục báo cáo 12C trả 404 qua connector. Thông tin export đọc từ notebook và [bằng chứng parity trước đó](MODEL_PARITY_REPORT.md).

## Cấu hình triển khai

| Thuộc tính | Giá trị |
| --- | --- |
| Artifact | YOLO26-M FP32, phiên bản `fp32-500087cc5768`, 81.680.450 byte |
| SHA-256 | `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248` |
| Runtime | ONNX Runtime CPU 1.24.4, .NET 10, ONNX opset 17 |
| Tensor | RGB `[1,3,640,640]` → `[1,13,8400]` |
| Chính sách | Confidence 0.50, IoU NMS 0.50 theo lớp, tối đa 300 box, batch 1 |

ID 0–8 lần lượt là `early_blight`, `healthy`, `late_blight`, `leaf_miner`, `leaf_mold`, `mosaic_virus`, `septoria_leaf_spot`, `spider_mites`, `tomato_yellow_leaf_curl_virus`. Healthy là trạng thái lá khỏe. Leaf Miner và Spider Mites thuộc nhóm sinh vật gây hại. Bacterial Spot nằm trong thư viện kiến thức.

## Kết quả HTTP và overlay

| Ảnh Validation | ID lớp nhãn gốc | ID lớp dự đoán | Box dự đoán | HTTP |
| --- | --- | --- | ---: | --- |
| `sample_003999.jpg` | 1, 2, 4, 6, 7 | 1, 2, 4, 6, 7 | 5 | 200 |
| `sample_004076.jpg` | 0, 5, 8 | 0, 5, 8 | 4 | 200 |
| `sample_003886.jpg` | 3 | 3 | 5 | 200 |
| `sample_003937.jpg` | 1 | 1 | 10 | 200 |

Trên Chromium, cùng bốn ảnh được upload và đối chiếu overlay với response thật. Mỗi ảnh có số box như bảng. Ảnh nhiều lớp được kiểm tra cả khi mở Expanded Viewer và zoom. [Evidence Chromium](test-evidence/phase-7.1/admin-browser.json)

Ảnh Test `sample_000000.jpg` được chọn theo thứ tự tên trước khi chạy. Cả .NET và Ultralytics 8.4.202 trả 4 box của lớp 0. Bốn box khớp một-một theo lớp và có IoU ≥ 0,90. Đối chiếu với 3 box annotation tại IoU 0,50 cho 3 cặp và một dự đoán dư ở cả hai engine. Với ảnh này, chênh lệch nằm ở đầu ra của model/cấu hình cố định. Ảnh Validation `sample_003937.jpg` có 15 box gốc và 10 box model. Ghép một-một tại IoU 0,50 cho 9 cặp, 6 box nhãn gốc chưa được ghép và 1 dự đoán chưa được ghép. Parity giữa runtime chỉ đánh giá mức tương đồng giữa hai pipeline. [Evidence Test HTTP](test-evidence/phase-7.1/ai-http-test.json) · [Đối chiếu box closeout](test-evidence/phase-7.1/closeout/test-image-parity.json)

## Xác minh archive closeout

SHA-256 của file ZIP local là `7a84d28f17baebd15b6de507fa9391ffba5475380ee53b8e31662a530ff6a780`. Đã đối chiếu danh sách ảnh và annotation từng split, ID lớp 0–8, định dạng toạ độ và SHA-256 ảnh Validation có trong golden reference. SHA-256 của file ZIP và fingerprint của notebook là hai đại lượng khác nhau. Notebook tính fingerprint bằng JSON của tên lớp và các dòng manifest, gồm đường dẫn ảnh nguồn, group, SHA-256 ảnh và label. Việc tái tính fingerprint cần manifest gốc. [Kết quả kiểm tra archive](test-evidence/phase-7.1/closeout/dataset-identity.json)

Các file cần chủ dự án cung cấp trong `MyDrive/YOLO_TOMATO_TRAINING/experiment_medium_clean_v1/`:

- `metadata/clean_dataset_lock.json` bản gốc từ Drive. Bản local hiện có ghi fingerprint như 12D/12F.
- `metadata/clean_manifest.csv` và `metadata/validation_selection_lock.json`.
- `data.yaml` trong bộ dataset xuất từ notebook. Notebook ghi local tại `/content/yolo_tomato_clean_v1/dataset/data.yaml`. ZIP local không chứa file này.
- `reports/12C_deployment/`, gồm `12C_onnx_pt_parity.csv` và `12C_cpu_latency.csv`. Thư mục Drive được cung cấp tiếp tục trả HTTP 404.

## Parity và số liệu nghiên cứu

Lần chạy .NET mới trên 39 ảnh cho 160/160 box khớp ở cả 9 lớp. Box dư và box thiếu đều bằng 0. Mean IoU 0,999934481, min IoU 0,997258838, Δ confidence tối đa 0,002243277. [Output .NET chạy mới](test-evidence/phase-7.1/dotnet-output.json) · [Chi tiết phép ghép](test-evidence/phase-7.1/parity-comparison.json)

Số liệu chính thức trên Test từ hồ sơ model là Precision 93,82%, Recall 89,22%, mAP@50 96,20%, mAP@50:95 88,13%. Tập Test chính thức có 404 ảnh. Phase 7.1 tái sử dụng số liệu chính thức và các mẫu Validation cùng một ảnh Test để kiểm thử tích hợp. Các fixture kỹ thuật trong parity, số confidence và phản hồi người dùng được giữ ngoài phép tính chỉ số chất lượng. [Model Card](MODEL_CARD.md)

Khả năng tổng quát hóa của mô hình trên dữ liệu ngoài dataset chưa được đánh giá trong phạm vi nghiên cứu này.
