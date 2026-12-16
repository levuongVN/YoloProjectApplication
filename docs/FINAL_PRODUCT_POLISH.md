# TomatoCare AI · Final Product Polish

**FINAL PRODUCT POLISH — READY FOR DEFENSE**

Baseline `944255ae306f929276b7a502c26649bdd66580f1`, worktree sạch khi bắt đầu. Đợt này cập nhật frontend và tài liệu nghiệm thu.

## Nội dung sản phẩm

| Hạng mục | Kết quả |
| --- | --- |
| Trang chủ và nhận diện | Phạm vi YOLO26-M được diễn giải theo 6 lớp bệnh, 2 lớp sinh vật gây hại, 1 lớp vùng lá khỏe. Trang chủ có liên kết từng lớp tới thư viện khi mục đó công khai. Trang nhận diện hiển thị giới hạn trước upload. |
| Báo cáo | Diễn giải Healthy, không có vùng phù hợp, nhiều lớp, confidence và bounding box. Giữ model/version từ response thực, `ResultImageViewer`, `DetectionRegions`, `ResultMetadata` và `DiseaseKnowledgeTabs`. |
| Thư viện | Phạm vi AI kết hợp tìm kiếm và nhóm tác nhân. Bộ đếm lấy từ dữ liệu công khai. Bacterial Spot giữ trong thư viện với nhãn chỉ tra cứu. |
| Trang khoa học | `/ve-mo-hinh` trình bày định danh, biểu đồ phân chia 4.239 ảnh, số liệu Test, pipeline, 9 lớp, giới hạn và parity. |
| Hướng dẫn và quyền riêng tư | `/huong-dan`, `/gioi-thieu` và `/quyen-rieng-tu` có nội dung bám theo giao diện, phạm vi đồ án và cơ chế lưu/xóa hiện có. Hai mục sau nằm ở Footer. |
| Báo cáo PDF | Tái sử dụng bản vẽ ảnh, phần tri thức và font Be Vietnam Pro. Phạm vi 9 lớp chỉ đi kèm kết quả đúng YOLO26-M FP32 hiện tại. Kết quả mock và phiên bản khác giữ định danh tương ứng. |
| Hạ tầng ứng dụng | Các thay đổi thuộc lớp hiển thị. Mapping, artifact, ngưỡng, NMS, pipeline, schema, migration, RLS và quyền Admin theo baseline. |

## Nguồn nghiên cứu và giấy phép

Model Card ghi 3.431 ảnh huấn luyện, 404 Validation và 404 Test. Kết quả trên Test là Precision 93,82%, Recall 89,22%, mAP@50 96,20% và mAP@50:95 88,13%. Test đối chiếu frontend với thứ tự lớp trong mã .NET và số liệu trong Model Card. Pipeline đối chiếu `Letterbox.cs` và `Yolo26Output.cs`. Mục parity dùng 160/160 box trên 39 ảnh, IoU trung bình 0,99993448 từ báo cáo tích hợp. Bộ bằng chứng giao diện chỉ đưa số liệu có nguồn. Các biểu đồ so sánh bảy kiến trúc, PR curve, ma trận nhầm lẫn và số liệu từng lớp chưa có bộ bằng chứng đã duyệt để nhúng trong ứng dụng. [Model Card](MODEL_CARD.md) · [Parity](MODEL_PARITY_REPORT.md) · [Hồ sơ AI-04](AI_INTEGRATION_TEST_REPORT.md#ai-04--verified-from-reconstructed-metadata)

Nguồn và giấy phép ảnh được ghi theo từng mẫu. Font báo cáo có OFL-1.1 đi kèm. Lockfile ghi giấy phép các thư viện như React, Supabase JS và jsPDF (MIT), Lucide (ISC). Model Card ghi Ultralytics AGPL-3.0. Phạm vi trình diễn tiếp tục giới hạn trong tailnet được duyệt. Việc chia sẻ rộng hơn phụ thuộc quyền model/dataset/ảnh, notices và nghĩa vụ mã nguồn tương ứng. [Nguồn ảnh](IMAGE_SOURCES.md) · [Font OFL](../frontend/src/assets/report/OFL.txt) · [Phase 7.3](PHASE_7_3.md#quyền-sử-dụng-và-dữ-liệu) · [Ultralytics](https://www.ultralytics.com/license) · [GNU AGPL](https://www.gnu.org/licenses/agpl-3.0.html)

## Bộ ảnh mẫu

Lượt kiểm chứng gửi từng JPEG qua API Guest ONNX Hosted. Dưới đây là kết quả của lượt thử ngày 16/12/2026. Inference là số đo của API trên MacBook với artifact `fp32-500087cc5768`.

| Tệp | Vai trò | Box | Lớp trả về | Inference (ms) |
| --- | --- | ---: | --- | ---: |
| `early.jpg` | Đốm vòng | 2 | early_blight | 4.855,97 |
| `late.jpg` | Mốc sương, mẫu nhiều vùng | 2 | healthy, late_blight | 4.607,03 |
| `healthy.jpg` | Lá khỏe | 5 | healthy | 4.562,77 |
| `blurry.jpg` | Ảnh làm mờ | 0 | — | 4.567,44 |
| `leaf-miner.jpg` | Sâu vẽ bùa | 2 | leaf_miner | 4.536,98 |
| `leaf-mold.jpg` | Mốc lá | 1 | leaf_mold | 4.543,34 |
| `mosaic-virus.jpg` | Khảm lá | 1 | mosaic_virus | 4.562,57 |
| `curl.jpg` | Xoăn vàng lá | 18 | tomato_yellow_leaf_curl_virus | 4.569,17 |
| `maple.jpg` | Lá phong, ngoài phạm vi | 0 | — | 4.541,85 |

Giữ chín mẫu đủ căn cứ. Hai lớp chưa có mẫu nhận diện đại diện là Septoria và Nhện đỏ. Ảnh Septoria trả một box `leaf_miner` trong lượt test. Ảnh cận cảnh nhện đỏ của thư viện chưa xác định cây ký chủ. Kết quả trên lá phong chỉ mô tả ảnh kiểm thử này. [Nguồn ảnh](IMAGE_SOURCES.md) · [Kiểm thử ngoài miền](OUT_OF_DOMAIN_TEST_REPORT.md)

## Kiểm thử và triển khai

- `npm ci`, ESLint, TypeScript và Vite production build đạt. Vitest 17/17. Playwright Chromium 36/36, bao gồm các trạng thái mock, lỗi model chưa sẵn sàng, bàn phím, focus và kiểm tra chiều rộng 320–1440 px.
- Docker image ARM64 ứng viên qua smoke tại 5198. Bốn route mới dựng được trong Chromium. Model readiness đúng phiên bản, Admin API từ chối guest với HTTP 401. Scan bundle Docker thấy publishable key và không thấy mẫu Supabase secret, token quản trị, private key hoặc DSN chứa mật khẩu.
- Chromium qua HTTPS gửi ảnh thật. Lá khỏe trả 5 vùng Healthy, lá phong trả 0 vùng, ảnh mốc sương trả 2 vùng gồm Healthy và Late Blight, lá xoăn vàng trả 18 vùng cùng lớp. Tọa độ, confidence và phiên bản ONNX được đối chiếu với dữ liệu API.
- Guest tải JPEG có khung. User fixture đăng nhập qua Supabase Auth, nhận diện, lưu ảnh, mở lại trong lịch sử, tải PDF hai trang và CSV có dòng fixture, xóa kết quả và đăng xuất. PDFKit đọc được văn bản tiếng Việt, phiên bản model, phạm vi, giới hạn, nguồn và chân trang. Tài khoản fixture được dọn sau lượt thử.
- Cuộn lại bốn route trên Hosted loopback 5197 và HTTPS Tailscale đều đạt. Chỉ container frontend Hosted được thay. ID và thời điểm khởi động của backend Hosted và hai container stack local 5196 được kiểm tra trước và sau. Smoke local vẫn đạt. Tailscale giữ ingress tailnet-only. Chi phí dịch vụ bổ sung là **0 USD**.

### Ảnh giao diện sau rollout

- [Giới thiệu AI · desktop](screenshots/final-product-polish/model-desktop.png)
- [Giới thiệu AI · mobile](screenshots/final-product-polish/model-mobile.png)
- [Trang nhận diện · mobile](screenshots/final-product-polish/detect-mobile.png)
- [Kết quả nhiều lớp · desktop](screenshots/final-product-polish/result-desktop.png)

### Phạm vi bằng chứng

Mobile là viewport Chromium, chưa thu thêm bằng chứng camera vật lý iPhone trong đợt này. Chỉ số trên Test và parity giữ nguyên từ báo cáo nghiên cứu. Lượt thử ảnh mẫu đo theo từng request và không dùng để suy rộng hiệu năng. Worktree của bản phát hành chỉ chứa thay đổi frontend, test frontend, báo cáo, ảnh minh họa có nguồn và screenshot. Xem `git show --stat HEAD` để đối chiếu danh sách file và commit.
