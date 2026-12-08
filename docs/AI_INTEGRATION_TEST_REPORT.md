# Kiểm thử tích hợp AI Phase 7.1

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

## Nguồn và định danh

- Notebook lưu local có cùng tên và dung lượng 2.844.570 byte với notebook Drive. Đọc nguồn cell chuẩn bị bộ dữ liệu, khóa Validation và mô tả export 12C. [Notebook](https://colab.research.google.com/drive/1aDSeJcG_dvZ0nBOCd6tsxXskBmgJk86N)
- Archive local có 3.431 ảnh Train, 404 Validation và 404 Test, cùng số file nhãn theo split. Fingerprint `92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50` khớp dataset lock local và báo cáo 12D/12F. Fingerprint của notebook được tính từ thứ tự lớp và các dòng manifest. Bản archive local có ảnh và nhãn. Metadata Medium Baseline và audit trùng ảnh bổ sung đủ dữ liệu để khôi phục các dòng Clean Retrain và tái tính fingerprint, như trình bày ở phần AI-04.
- Báo cáo 12D ghi lựa chọn YOLO26-M theo Validation mAP@50:95 86,91%. Số làm tròn ở bản 12D (93,81% Precision và 88,14% mAP@50:95) chênh 0,01 điểm % với bộ số liệu chính thức trong Model Card. Phần 12F đánh giá chính sách ngưỡng đã khóa từ Validation. Tại Global 0.50 và IoU ghép 0.50, báo cáo ghi Macro-F1 91,13%, 1.172 TP, 93 FP và 140 FN. [12D](https://drive.google.com/file/d/1JCO0lvCPrFBTxBoouJ-cjTir-RB3DQXV/view) · [12F](https://drive.google.com/file/d/1AopmZ6-x5z2q5GZ5aOmgqueOyI7Fy6Pt/view)
- Kết quả Test của YOLO26-M trong bảng đã lưu ở cell 42 lần lượt là 0,938180 Precision, 0,892226 Recall, 0,962047 mAP@50 và 0,881326 mAP@50:95. Các giá trị làm tròn khớp Model Card. Dòng Validation của YOLO26-M trong cell 22 và 42 có mAP@50:95 0,869362, cao nhất trong bảy model hiển thị.

## Bằng chứng 12C được khôi phục từ notebook

Gói `TomatoCare_AI04_Partial_Evidence.zip` có SHA-256 `9a4a4417035f884fec7d617a04193912be8a258a1552c3006bb3d94c2bbf1cab`. Đã đọc README, kiểm tra toàn vẹn ZIP và đối chiếu toàn bộ 10 mục. SHA-256 của notebook local khớp README (`453bc24a918b210350beca3ec7ee6eb3e34f22c6654d079ecb1b7ca4d1dafcaa`). Năm cell trích dẫn, số 4, 14, 22, 40 và 42 theo chỉ số bắt đầu từ 0, trùng JSON với notebook local, gồm mã và output đã lưu. [Notebook Colab](https://colab.research.google.com/drive/1aDSeJcG_dvZ0nBOCd6tsxXskBmgJk86N)

| Tệp trong gói | Nguồn và mức xác minh |
| --- | --- |
| `notebook_cells/*.json` | Bản trích nguyên nội dung cell từ notebook; đối chiếu cấu trúc JSON với bản notebook local. |
| `12C_cpu_latency_from_display.csv` và `12C_onnx_pt_parity_from_display.csv` | Bảng khôi phục từ HTML output cell 40. Hai dòng benchmark và 16 dòng parity khớp từng ô ở độ chính xác hiển thị. CSV gốc, thời gian riêng từng ảnh và tọa độ box PyTorch gốc chưa có để tính lại thống kê hoặc chạy lại phép ghép. |
| `12C_export_metadata.json` | Bản metadata được cung cấp riêng. Nội dung về đường dẫn, cấu hình, số ảnh và tỷ lệ agreement phù hợp với mã và output của cell 40. Chưa đối chiếu được bytes với bản gốc tại thư mục 12C. |
| `12F_test_evaluation_manifest.json` | Bản metadata Test được cung cấp riêng, khớp từng byte với file 12F truy cập được trên Drive. Trường `checkpoint_sha256` là giá trị được khai báo trong 12F; chưa có checkpoint gốc để băm độc lập. Chính sách `priority_A` thuộc thí nghiệm 12F. [Manifest 12F](https://drive.google.com/file/d/1YOtAo_FKHNVj88HBYqvEauXpm95cZfv4/view) |

### Benchmark CPU và parity PyTorch–ONNX

Cell 40 chạy cả hai backend qua Ultralytics 8.4.202 trên Intel Xeon 2,20 GHz, ảnh 640 × 640, batch 1, confidence 0,50 và NMS IoU 0,50. ONNX dùng ONNX Runtime 1.32.0 với CPUExecutionProvider. Mỗi backend làm nóng bằng 3 ảnh rồi đo 16 ảnh Validation. Thời gian bao quanh lời gọi `model.predict`; số đo thuộc môi trường notebook. [Benchmark .NET local chạy riêng](PERFORMANCE_BASELINE.md)

| Backend | Median (ms) | P95 (ms) | Mean (ms) | Dung lượng (MB, hệ thập phân) |
| --- | ---: | ---: | ---: | ---: |
| PyTorch PT | 402,689077 | 449,792337 | 411,282942 | 44,053593 |
| ONNX FP32 | 158,351861 | 177,007849 | 153,984637 | 81,680450 |

Median giảm **60,68%**, tương đương PyTorch có độ trễ median **2,54 lần** ONNX trong phép đo này. P95 giảm **60,65%**. Đây là so sánh các thống kê hiển thị đã được ghi lại, với 16 mẫu cho mỗi backend.

Cộng 16 dòng parity cho **45 box PyTorch, 45 box ONNX, 45 cặp khớp**, 0 box không ghép ở mỗi phía. Notebook ghép tham lam một-một theo cùng lớp và IoU ≥ 0,90. Chỉ số `mean_prediction_agreement_to_PT` bằng 45/45 = 1,0. IoU trung bình theo ảnh hiển thị từ 0,999999 đến 1,000000; giá trị đã làm tròn. Đây là phép đối chiếu dự đoán giữa hai backend. Độ chính xác so với ground truth được đánh giá riêng.

Áp dụng quy tắc lấy 16 vị trí cách đều như cell 40 lên 404 tên ảnh Validation đã sắp xếp từ ZIP dataset local cho đúng 16 tên trong bảng. SHA-256 của từng ảnh khớp golden reference; số box ONNX trên từng ảnh cũng trùng với golden và số cặp ghép trong parity .NET đã lưu. Hai phép parity có phạm vi riêng: **45/45** là PyTorch–ONNX ở 12C; **160/160** là ONNX chạy qua Ultralytics–.NET trên 39 ảnh/fixture của dự án. [Golden ONNX](model-parity/ultralytics-8.4.202.json) · [Parity .NET](test-evidence/phase-7.1/parity-comparison.json)

### Metadata export và nguồn gốc dataset

Cell 40 ghi export từ `checkpoints/YOLO26-M/best.pt` sang `reports/12C_deployment/YOLO26-M_FP32.onnx` với batch 1, kích thước cố định, `dynamic=False`, `simplify=False`, CPU và opset 17. Đọc trực tiếp artifact local xác nhận opset 17, metadata exporter Ultralytics 8.4.202, input `[1,3,640,640]`, output `[1,13,8400]` và **81.680.450 byte**, khớp 81,680450 MB trong bảng. SHA-256 local khớp artifact triển khai đã đăng ký. Metadata 12C được cung cấp chỉ có đường dẫn artifact, nên việc xác minh SHA-256 giữa bản export 12C gốc và artifact hiện tại vẫn cần checksum hoặc bytes của bản gốc.

Fingerprint được khai báo nhất quán giữa metadata 12C, manifest 12F, dataset lock local và hồ sơ Phase 7.1. Cell 14 ghi đã dùng manifest có sẵn cho **4.239 ảnh**, chia **3.431/404/404**; output lưu không chứa các dòng manifest. Cell 22 xác nhận bảng xếp hạng Validation và mã ghi selection lock. Việc truy xuất nội dung selection lock gốc, hash từng annotation theo manifest và tái tính fingerprint logic của cả bộ dữ liệu vẫn cần hồ sơ gốc.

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

## AI-04 · VERIFIED FROM RECONSTRUCTED METADATA

**Đã tái tính fingerprint Clean Retrain và khớp chính xác giá trị công bố** `92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50`. Truy xuất được đường dẫn nguồn cho **4.239/4.239 ảnh (100%)** theo SHA-256, với **0 ảnh không khớp** và **0 đường dẫn nguồn chưa xác định**. Các file Clean Retrain gốc vẫn chưa được tìm thấy. [Manifest khôi phục](test-evidence/phase-7.1/ai04/clean_manifest.reconstructed.csv) · [Kết quả đối chiếu JSON](test-evidence/phase-7.1/ai04/provenance.reconstructed.summary.json)

| Phiên bản | Train | Validation | Test | Tổng | Fingerprint |
| --- | ---: | ---: | ---: | ---: | --- |
| Medium Baseline cũ | 9.699 | 659 | 420 | 10.778 | `596f2beed9e52c19434f3389de9ce923c2c26a9cb879beb2d83d4e8624720ca0` |
| Clean Retrain chính thức | 3.431 | 404 | 404 | 4.239 | `92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50` |

Fingerprint Medium Baseline ở đây lấy từ lock và training protocol cũ. Clean Retrain dùng lock riêng. SHA-256 của file ZIP Clean Retrain local là `7a84d28f17baebd15b6de507fa9391ffba5475380ee53b8e31662a530ff6a780`; fingerprint ở bảng trên băm cấu trúc metadata theo notebook. [Manifest cũ](https://drive.google.com/file/d/19Ndyj3apcrZBvARNKOD2pf1FtVZ8VNL-/view) · [Lock cũ](https://drive.google.com/file/d/1eg5vdHcXL36OTmfmUYFzn8n1DUg3pdv1/view) · [Protocol cũ](https://drive.google.com/file/d/1kNoISYyjGI5xw5xxN2cC3feSLc-GRdva/view)

### Đối chiếu split

| Split Clean Retrain | Khớp Train cũ | Khớp Validation cũ | Khớp Test cũ | Tổng khớp | Không khớp |
| --- | ---: | ---: | ---: | ---: | ---: |
| Train | 2.582 | 520 | 329 | 3.431 | 0 |
| Validation | 311 | 49 | 44 | 404 | 0 |
| Test | 295 | 63 | 46 | 404 | 0 |
| **Tổng** | **3.188** | **632** | **419** | **4.239** | **0** |

Trong 34 ảnh Validation của parity Phase 7.1, split Medium Baseline tương ứng là 28 Train, 3 Validation và 3 Test. SHA-256 ảnh Test `sample_000000.jpg` khớp một ảnh Train cũ. Split là thuộc tính của từng thí nghiệm. Kiểm tra isolation của Clean Retrain dựa trên split và nhóm nguồn trong manifest khôi phục; mỗi nhóm xuất hiện trong đúng một split Clean Retrain.

### Cách khôi phục theo notebook

1. `canonical_manifest.csv` cũ ghi SHA-256 và pHash của bản giữ lại. Audit exact duplicates ghi đủ **4.323** đường dẫn biến thể `Dataset without augmentation` cùng SHA-256 và đường dẫn bản giữ lại. Tất cả 4.323 SHA trong biến thể này phân biệt được từng đường dẫn nguồn. Bằng chứng pHash được nối qua chính SHA-256 của ảnh trùng byte. Trong manifest khôi phục, `image_src` lấy phần đường dẫn tương đối với thư mục biến thể đó. [Audit exact duplicates](https://drive.google.com/file/d/1ok7Y9kypjLi9XaLgJrjOrkKzTL-Y0bp_/view)
2. Khôi phục thứ tự ảnh thô theo Train, Validation, Test và đường dẫn trong mỗi split nguồn. Tạo lại các thành phần liên thông bằng quy tắc notebook: stem đã chuẩn hóa, SHA-256 hoặc khoảng cách Hamming pHash ≤ 3. Có **4.053** nhóm thô, trong đó **4.037** được đại diện trong archive. **16** nhóm còn lại gồm **40** ảnh; ID gốc và số thành viên khớp bảng quarantine đã lưu ở cell 16. **44** ảnh còn lại thuộc các nhóm holdout chỉ giữ một đại diện. Đánh số nhóm hợp lệ theo lần xuất hiện đầu tiên và đối chiếu ID trên split hiện có, với 3.229 nhóm Train, 404 Validation và 404 Test.
3. Lấy `image_dest` và `split` từ ZIP. Tái định dạng annotation theo notebook, giữ thứ tự box và ghi tọa độ với 9 chữ số thập phân. Ngăn cách các dòng bằng LF. Công thức `label_sha256` băm UTF-8 của chuỗi **trước LF cuối file**; file nhãn có nội dung trong ZIP có LF kết thúc. Kiểm tra dạng ghi khớp byte với cả **4.239** file nhãn. Mapping 9 lớp khớp hai lock và YAML template cũ; số box của từng lớp trên ba split khớp bảng audit cell 16. [YAML template cũ](https://drive.google.com/file/d/1dd3O4Ui-AKt8dEwTB_yNEIge9_f0QZ_Q/view)
4. Khôi phục đủ bảy trường `image_src`, `image_dest`, `split`, `group`, `sha256`, `source_name` và `label_sha256`. Sắp xếp theo `(split, group, image_src)`, xác nhận đúng thứ tự tên `sample_000000` đến `sample_004238`, rồi băm SHA-256 trên JSON UTF-8 của `{"classes": CLASS_NAMES, "rows": manifest_rows}` bằng `sort_keys=True, ensure_ascii=False` và các separator mặc định của notebook. Đọc lại CSV khôi phục, chuyển `group` về số nguyên và băm lại cho cùng fingerprint. [Script tái lập, Python 3.10+](../scripts/reconstruct_ai04_provenance.py)

**Giới hạn hồ sơ gốc:** Còn thiếu file `clean_manifest.csv` gốc, bản Drive của `clean_dataset_lock.json`, `validation_selection_lock.json`, `data.yaml` xuất từ Clean Retrain và hai CSV gốc của 12C. Các trường cần cho fingerprint của 4.239 ảnh đã được phục hồi có căn cứ. CSV khôi phục mang tên riêng và có checksum riêng. Kết quả 12C ở trên tiếp tục dựa vào output notebook đã đối chiếu với gói evidence do chủ dự án cung cấp. AI-04 được đóng ở mức xác minh provenance và fingerprint từ metadata khôi phục; lưu trữ hồ sơ gốc là hạn chế còn lại.

## Parity và số liệu nghiên cứu

Lần chạy .NET mới trên 39 ảnh cho 160/160 box khớp ở cả 9 lớp. Box dư và box thiếu đều bằng 0. Mean IoU 0,999934481, min IoU 0,997258838, Δ confidence tối đa 0,002243277. [Output .NET chạy mới](test-evidence/phase-7.1/dotnet-output.json) · [Chi tiết phép ghép](test-evidence/phase-7.1/parity-comparison.json)

Số liệu chính thức trên Test từ hồ sơ model là Precision 93,82%, Recall 89,22%, mAP@50 96,20%, mAP@50:95 88,13%. Tập Test chính thức có 404 ảnh. Phase 7.1 tái sử dụng số liệu chính thức và các mẫu Validation cùng một ảnh Test để kiểm thử tích hợp. Các fixture kỹ thuật trong parity, số confidence và phản hồi người dùng được giữ ngoài phép tính chỉ số chất lượng. [Model Card](MODEL_CARD.md)

Khả năng tổng quát hóa của mô hình trên dữ liệu ngoài dataset chưa được đánh giá trong phạm vi nghiên cứu này.
