# Rà soát quyền sử dụng model và dataset

Phạm vi rà soát là bản private demo trên thiết bị chủ dự án và điều kiện cho từng hình thức bàn giao. Tài liệu ghi nhận bằng chứng và các điểm cần xác nhận với bên giữ quyền hoặc chuyên môn pháp lý.

## Model và runtime

- Model chính thức là YOLO26-M fine-tuned trên Clean Retrain v1, xuất ONNX FP32 và mang metadata Ultralytics AGPL-3.0. Notebook khai báo base weight `yolo26m.pt`. Model Card ghi nguồn cung cấp model, phiên bản và SHA-256. Điều khoản của base weights, fine-tuned weights và mã tích hợp cần xem cùng khi chia sẻ. [Model Card](MODEL_CARD.md) · [Ultralytics licensing](https://www.ultralytics.com/license)
- AGPL-3.0 điều 2 cho phép chạy chương trình không sửa đổi. Điều 13 yêu cầu offer Corresponding Source khi người dùng tương tác từ xa với phiên bản đã sửa đổi thuộc phạm vi điều khoản đó. Ultralytics công bố hướng dẫn riêng về sản phẩm và trọng số fine-tuned. Phạm vi Corresponding Source của tích hợp hiện tại và quyền phân phối từng artifact vẫn cần xác nhận trước khi cấp quyền cho người xem từ xa. Chuyển định dạng sang ONNX giữ nguyên câu hỏi về nguồn và giấy phép. [AGPL-3.0 §§1–2, 5–6, 13](https://spdx.org/licenses/AGPL-3.0-only.html) · [Ultralytics FAQ](https://docs.ultralytics.com/help/FAQ)
- ONNX Runtime CPU có MIT và notices riêng từ Microsoft. Đó là giấy phép của runtime được dùng để thực thi, còn artifact nghiên cứu có điều kiện ở trên. [Third-party notices](../THIRD_PARTY_NOTICES.md)

## Dataset và ảnh mẫu

- Notebook khai báo nguồn nghiên cứu là Kaggle `sebastianpalaciob/tomato-leaf-diseases-dataset-for-object-detection`, bản v3, lựa chọn tập ảnh không augmentation. Clean Retrain chứa 4.239 ảnh, split 3.431/404/404. Provenance đã đối chiếu theo checksum và manifest khôi phục, có cả ảnh tổ hợp và đường dẫn từ nguồn tiền xử lý Roboflow. Hồ sơ xác minh từng chủ thể cấp quyền cho toàn bộ nguồn/ảnh và điều kiện huấn luyện, phân phối lại còn thiếu. Giấy phép của mirror hoặc metadata ở cấp bộ sưu tập cần được đối chiếu với quyền của từng thành phần gốc. [Kaggle dataset](https://www.kaggle.com/datasets/sebastianpalaciob/tomato-leaf-diseases-dataset-for-object-detection) · [AI-04](AI_INTEGRATION_TEST_REPORT.md#ai-04--verified-from-reconstructed-metadata)
- Kết quả nghiên cứu trong trang mô hình là số liệu tổng hợp được đối chiếu với output notebook và tài liệu dự án. Dataset archive, ảnh nguyên bộ, checkpoint và notebook chứa đường dẫn nội bộ không đi kèm. Hai ảnh mẫu mới có nhãn cây cà chua trong tập ảnh PlantVillage và bản resize giữ CC BY-SA 3.0, có ghi công và liên kết nguồn. Bài công bố PlantVillage cũng nêu điều kiện của họ đối với thuật toán học từ bộ dữ liệu đó, cần kiểm tra phần giao với các nguồn Clean Retrain trước khi phân phối model. [PlantVillage](https://arxiv.org/pdf/1511.08060) · [Nguồn ảnh](IMAGE_SOURCES.md)
- Các ảnh tra cứu, tài sản ảnh đã chỉnh kích thước, crop, nén hoặc làm mờ và biểu tượng được ghi trong nguồn ảnh và notices. Font Be Vietnam Pro có OFL-1.1 đi kèm file TTF dùng trong PDF. [Nguồn ảnh](IMAGE_SOURCES.md) · [OFL](../frontend/src/assets/report/OFL.txt)

## Quyết định theo hình thức bàn giao

| Hình thức | Trạng thái | Căn cứ | Nghĩa vụ hoặc điều kiện còn lại |
|---|---|---|---|
| Demo trên thiết bị cá nhân của chủ dự án | ALLOWED WITH CONDITIONS | Phạm vi sử dụng private hiện tại và điều khoản chạy phần mềm theo AGPL | Giữ giới hạn thiết bị của chủ dự án, license notices và quyền nguồn ảnh. Phạm vi quyền đầy đủ của dữ liệu hỗn hợp vẫn cần xác nhận |
| Bảo vệ trực tiếp trên thiết bị của chủ dự án | ALLOWED WITH CONDITIONS | Trình chiếu do chủ dự án điều khiển, dùng trang và kết quả tổng hợp trong phạm vi demo được duyệt | Giữ attribution và dùng ảnh mẫu đã có nguồn. Kiểm tra quy định của đơn vị tổ chức nếu cần cung cấp bản sao |
| Giảng viên truy cập tailnet | PENDING VERIFICATION | Là một hình thức tương tác từ xa với người dùng khác | Xác nhận điều 13 và phạm vi Corresponding Source, quyền của model/dataset và điều kiện cấp quyền tailnet |
| Chia sẻ mã nguồn | PENDING VERIFICATION | Có inventory của dependency và tài sản | Cần xác nhận quyền, license của mã do chủ dự án viết và các notice/phần nguồn tương ứng được phép đưa kèm |
| Phân phối ONNX artifact | BLOCKED | Model fine-tuned mang AGPL-3.0 theo metadata | Xác nhận quyền trọng số, dataset và bộ Corresponding Source có thể phân phối. Phương án miễn phí là hoàn thiện các điều kiện giấy phép mở nếu chủ dự án và bên giữ quyền đồng ý |
| Phân phối dataset | BLOCKED | Xác minh fingerprint và provenance ở mức đã báo cáo | Cần quyền phân phối từ nguồn ảnh/tập dữ liệu cấu thành. Phạm vi ghi công riêng của ảnh mẫu không suy rộng cho toàn bộ archive |
| Phân phối Docker image | PENDING VERIFICATION | Đã kiểm kê runtime, gói native và base image | Cần notices và quyền đối với các thành phần có trong đúng image. Trường hợp kèm model còn phụ thuộc quyền của artifact |
| Website công khai | BLOCKED | Demo được nghiệm thu trong tailnet của chủ dự án | Cần xác nhận quyền phân phối/tương tác từ xa và phê duyệt phạm vi vận hành trước khi công khai |

API GitHub không đăng nhập trả `visibility=public` cho repository hiện tại. README screenshot Phase 7.1 xác nhận các file đã công khai sau có ảnh từ Validation Clean Retrain với quyền phân phối từng ảnh còn chờ xác minh.

- `docs/screenshots/phase-7.1/after/result-toolbar.jpg`
- `docs/screenshots/phase-7.1/after/expanded-viewer.jpg`
- `docs/screenshots/phase-7.1/after/mixed-result-mobile.jpg`
- `docs/screenshots/phase-7.1/after/healthy-validation-mobile.jpg`
- `docs/screenshots/phase-7.1/after/history.jpg`

Hồ sơ truy xuất nguồn tại `docs/test-evidence/phase-7.1/ai04/clean_manifest.reconstructed.csv` công khai tên nguồn và fingerprint từng mục. Các tệp `docs/model-parity/` công khai dữ liệu đối chiếu dạng JSON. Kiểm kê Git ở HEAD xác nhận các định dạng ONNX, PT, notebook và archive nằm ngoài tập file được theo dõi. Các bằng chứng đã công khai cần chủ dự án quyết định phạm vi xử lý sau khi xác nhận quyền. Đợt closeout giữ quyền truy cập GitHub, tailnet và lịch sử Git hiện có. [GitHub repository](https://github.com/levuongVN/YoloProjectApplication) · [Nguồn screenshot Phase 7.1](screenshots/phase-7.1/README.md)
