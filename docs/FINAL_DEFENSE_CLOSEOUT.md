# TomatoCare AI · Final Defense Closeout

**TECHNICALLY READY — ACCEPTANCE PENDING**. Các thao tác trên iPhone thật và nghiệm thu thư qua HTTPS cần chủ dự án tham gia. Phạm vi bàn giao là demo riêng trên thiết bị của chủ dự án. [Phạm vi giấy phép](MODEL_DATASET_USAGE.md)

Baseline được duyệt và HEAD lúc bắt đầu là `2e6be3436da351aede5dd6b19220a615f5e99b03`. Worktree sạch. Bản closeout gồm các thay đổi trong `frontend/src/features/{model,prediction}`, `frontend/src/pages/ModelPage.tsx`, hai test Playwright, hai ảnh mẫu có nguồn, README và tài liệu kiểm thử/quyền sử dụng. Dùng `git log -1 --oneline` và `git show --stat HEAD` ở revision bàn giao để lấy hash và danh sách file chính xác.

## Bảy hạng mục

| Hạng mục | Trạng thái | Bằng chứng và giới hạn |
|---|---|---|
| 1. Low-confidence PDF | Đã sửa | Chia rõ dự đoán chính đạt điều kiện, ứng viên thấp và kết quả rỗng. Ứng viên thấp hiện “Chưa đủ cơ sở nhận diện”, kèm hướng dẫn chụp lại. Khung và kiến thức từ vùng có detection được giữ. |
| 2. Septoria và nhện đỏ | PASS | Hai ảnh PlantVillage nhãn gốc trên lá cà chua, đã chạy ONNX trước và sau biến đổi JPEG. Có đối chiếu box trực quan, class ID và quyền cấp ảnh. API mode có 11 ảnh mẫu, 9 lớp có ảnh đại diện. |
| 3. So sánh 7 YOLO Medium | PASS theo snapshot notebook | Đối chiếu hai output Test, Validation và CSV 12D trên Drive. Bảng, biểu đồ mAP và AP từng lớp hiển thị tại `/ve-mo-hinh`. Số đo GPU giữa hai lần chạy được ghi riêng theo nguồn. |
| 4. iPhone thật | PENDING PHYSICAL DEVICE VALIDATION | Bằng chứng cũ xác nhận iPhone mở readiness qua Tailscale. Cần xác nhận quyền camera, chụp/hủy, ảnh thư viện, preview, bbox, lưu và lịch sử trên thiết bị thật sau rollout. |
| 5. Xác minh và reset qua HTTPS | PENDING — INBOX VALIDATION | Đã đối chiếu Site URL, redirect, PKCE trong code, hai trang callback, Gmail SMTP và quota. Cần xác nhận thư thực sự đến inbox và callback từ cùng phiên trình duyệt. Inbox từng được cho phép đang gắn với tài khoản hiện hữu. |
| 6. Đổi email bảo mật | PENDING — SECOND AUTHORIZED INBOX REQUIRED | Code xác thực lại mật khẩu, ràng buộc theo UUID và gọi `updateUser` với redirect HTTPS hiện tại. Supabase xác nhận bật Secure Email Change. Cần hai inbox fixture được phép và kết quả bấm cả hai link. |
| 7. Giấy phép và quyền chia sẻ | Đã kiểm kê, phạm vi chia sẻ rộng còn pending | [Third-party notices](../THIRD_PARTY_NOTICES.md) và [model/dataset review](MODEL_DATASET_USAGE.md) ghi phạm vi, bằng chứng và nghĩa vụ còn lại cho từng hình thức. |

## Bằng chứng nghiên cứu

Nguồn chung là Clean Retrain v1, fingerprint `92f022dc76c42aefbfc264c2df7c40ef5402b3189aad699caad233772df8cb50`, 3.431 Train, 404 Validation, 404 Test. Mapping theo thứ tự từ 0 đến 8 là `early_blight`, `healthy`, `late_blight`, `leaf_miner`, `leaf_mold`, `mosaic_virus`, `septoria_leaf_spot`, `spider_mites`, `tomato_yellow_leaf_curl_virus`. Clean Retrain khác split Medium Baseline cũ. [Model Card](MODEL_CARD.md) · [Provenance AI-04](AI_INTEGRATION_TEST_REPORT.md)

Bảng dùng snapshot output của notebook chính thức `YOLO_TOMATO_CLEAN_RETRAIN_7_MEDIUM.ipynb`. File local dùng cho đối chiếu có SHA-256 `453bc24a918b210350beca3ec7ee6eb3e34f22c6654d079ecb1b7ca4d1dafcaa`. Chỉ số Test lấy từ cell 24 và khớp đến 6 chữ số thập phân với bảng tổng hợp ở cell 42. Cell 22 ghi khóa lựa chọn theo Validation, cell 36 ghi AP từng lớp từ `test_per_class_clean.csv`. Cell 6/18 ghi giao thức và danh sách bảy base weights Medium. Log Test ghi Ultralytics 8.4.202 trên NVIDIA L4 và 404 ảnh Test. Evaluator dùng đầu vào 640 px, batch 16, `conf=0.001` để tính metrics. Đây là giao thức offline. Runtime giữ confidence `> 0.50` và class-aware NMS IoU `0.50`. [Model Card](MODEL_CARD.md) · [Notebook đã dẫn trong hồ sơ AI](AI_INTEGRATION_TEST_REPORT.md)

| Model Medium | Precision Test | Recall Test | mAP@50 Test | mAP@50:95 Test |
|---|---:|---:|---:|---:|
| **YOLO26-M · chọn theo Validation** | 93,82% | 89,22% | 96,20% | 88,13% |
| YOLOv10-M | 92,87% | 87,37% | 94,67% | 87,30% |
| YOLO12-M | 93,81% | 87,72% | 94,48% | 86,79% |
| YOLOv8-M | 93,08% | 88,36% | 93,97% | 86,53% |
| YOLO11-M | 92,44% | 88,90% | 94,90% | 86,51% |
| YOLOv9-M | 94,19% | 88,44% | 94,28% | 86,44% |
| YOLOv5u-M | 94,23% | 86,24% | 93,95% | 85,65% |

YOLO26-M đạt Validation mAP@50:95 **86,9362%** trong snapshot này. YOLO12-M bám sát ở **86,8529%**. Cell 22 khóa model trước Test. Precision Test cao nhất trong bảng thuộc YOLOv5u-M. Việc xuất ONNX và kiểm tra parity sau lựa chọn cung cấp bằng chứng phù hợp cho tích hợp. [Model Card](MODEL_CARD.md) · [Parity .NET](MODEL_PARITY_REPORT.md)

Bản CSV 12D trên Drive cũng ghi cùng bảy model và cùng lựa chọn YOLO26-M, với snapshot A100. Ví dụ YOLO26-M Validation mAP@50:95 86,91195%, Test Precision 93,81401% và Test mAP@50:95 88,14433%. Những số này gần với snapshot L4, nhưng hai snapshot có khác biệt đo được và được giữ riêng. Trang mô hình dùng L4 để khớp Test trong Model Card. Biểu đồ mAP bắt đầu từ 0, dùng 7 hàng Test ở trên. AP theo lớp dùng cùng output notebook. Đồ thị A100, PNG chẩn đoán gốc và confusion/PR curves không được nhúng. [Hồ sơ 12D đã dẫn](AI_INTEGRATION_TEST_REPORT.md) · [Model Card](MODEL_CARD.md)

Parity 12C đối chiếu PyTorch–ONNX trên 16 ảnh Validation với 45/45 box, còn parity .NET đối chiếu 160/160 box trên 39 ảnh. Hai mẫu trình diễn chỉ kiểm tra theo từng ảnh gửi qua API. Các phép đo có phạm vi độc lập với Test của bảy model. [Báo cáo đối chiếu AI](AI_INTEGRATION_TEST_REPORT.md) · [Parity .NET](MODEL_PARITY_REPORT.md)

### Hai ảnh mẫu bổ sung

Đã đối chiếu archive và nhãn gốc Clean Retrain của ID 6 và 7. Hồ sơ nguồn của các ảnh trích trong archive chưa đủ căn cứ phân phối lại từng ảnh, nên hai ảnh bổ sung lấy từ bản PlantVillage có điều khoản và chủ thể được ghi rõ. Hai ảnh gốc không trùng SHA-256 trong manifest Clean Retrain khôi phục. Đối chiếu hash chính xác không xác lập độc lập về mặt nội dung, nhất là ảnh cắt hoặc tổ hợp. Hai ảnh chỉ dùng cho demo chức năng.

| Ảnh nguồn | SHA-256 gốc | SHA-256 JPEG frontend | ONNX gốc → frontend | Tọa độ bbox frontend |
|---|---|---|---|---|
| JR_Sept.L.S 8484 | `8de8d59ef14bdb82ce222d294c042866a4305b43e91b08f8d26576c9c2500cd9` | `fdb86543db512a197b78237942e272cb32c6d0ce072c9eebe978c2bc83ff41f2` | ID 6, 1 vùng, 0,90478146 → 0,90697986 | [0,1569913 · 0,0289303 · 0,9423574 · 0,8457248] |
| Com.G_SpM_FL 8584 | `e7a0bfcde5d0dbec10505a121587fdac55ccf4cafe4262e85545f2673f8dd1a6` | `601487ceffc8d9b5e326fede9716aa6174b309a3404396c0413ba90f6d6b29ab` | ID 7, 1 vùng, 0,92571998 → 0,62205583 | [0,1612614 · 0,0421991 · 0,8318391 · 0,8206109] |

Lượt thử JPEG 512 px cho ra khung nằm trên lá. Với ảnh nhện đỏ, bản nội suy 960 px thử nghiệm cho 0 vùng và bản 512 px giữ class 7. Có ảnh thử khác lệch nhãn sau nén. Vì vậy bản web dùng đúng bytes đã kiểm chứng, nhãn đến từ nguồn ảnh và khung là output của ONNX. [Ghi công và giấy phép](IMAGE_SOURCES.md)

## Nghiệm thu thiết bị và hộp thư

1. Trên iPhone, bật Tailscale và mở Safari vào trang Nhận diện. Hủy một lượt camera, sau đó chụp một lá, xem preview và chạy nhận diện. Thử thêm một ảnh thư viện, đăng nhập và kiểm tra có thể lưu/mở lại trên lịch sử. Ghi nhận iOS và định dạng Safari giao cho ứng dụng nếu thấy. Có thể gửi screenshot đã che dữ liệu cá nhân.
2. Chỉ dùng hai địa chỉ còn trống, đã được phép làm fixture. Bắt đầu signup qua HTTPS, mở thư và callback trong cùng trình duyệt. Lặp lại cho reset, kiểm tra mật khẩu cũ và mới. Từ fixture đã đăng nhập, đổi từ inbox A sang B và xác minh hai thư theo thứ tự thực tế. Kiểm tra trạng thái sau link đầu, đăng nhập email mới, từ chối email cũ và ownership lịch sử theo UUID. Dự trù 4 thư trong hạn mức 6 thư/giờ. Cleanup tài khoản, prediction và object do lượt thử tạo. Chỉ ghi trạng thái callback đã lọc, không ghi link có token.

## Kiểm thử

- **Tự động:** ESLint, TypeScript, Vite build và Docker build ARM64 đạt. Vitest **20/20**, Playwright Chromium **40/40**. Kiểm tra responsive 320–1440 px, điều hướng, bộ lọc, Healthy/no detection và các trạng thái lỗi cũ. Vitest đối chiếu nội dung low-confidence, giữ nhiều vùng và kiểm soát phạm vi theo đúng phiên bản. Các cảnh báo build hiện có về annotation Rollup trong Zod và kích thước chunk vẫn xuất hiện.
- **Đối chiếu PDF:** Bảy PDF regression được tải từ trình duyệt. PDFKit xác minh chuỗi tiếng Việt, A4, hai ảnh, số trang, phiên bản, phạm vi, cảnh báo low-confidence, không có kiến thức ứng viên và giữ các vùng hợp lệ. Fixture mixed có 46 vùng trên hai trang. Đã render và xem 10 trang gồm toàn bộ bảy PDF regression và hai báo cáo ONNX của hai ảnh mới. Lượt Hosted với user fixture vẫn tải được PDF hai trang và nguồn tham khảo.
- **Docker và HTTPS:** Image ứng viên qua smoke 5198 và scan bundle. Tải bốn route thông tin, đọc bảng và biểu đồ ở 320–1440 px, chọn hai mẫu mới, đối chiếu SHA-256 bytes browser tải và box được vẽ. Sau rollout, smoke Hosted loopback 5197 và HTTPS riêng đều đạt. Checksum artifact vẫn là `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`.
- **ONNX thật qua HTTPS:** Septoria và nhện đỏ mỗi ảnh một box đúng class như bảng trên. Smoke còn xác nhận Healthy 5 vùng, lá phong 0 vùng, mẫu mốc sương 2 vùng với hai lớp và mẫu xoăn vàng 18 vùng. Guest xuất được JPEG. Tài khoản thử đăng nhập, lưu, mở lại lịch sử, xuất PDF/CSV, xóa kết quả và đăng xuất. Guest nhận 401 khi gọi Admin API.
- **Cleanup:** Dọn identity thử trước khi bàn giao. Kiểm kê Hosted trước/sau là **1 identity có sẵn, 0 prediction, 1 object có sẵn, 12.472 byte Storage**, với 0 identity fixture còn sót. Dung lượng PostgreSQL sau lượt thử **12.482.227 byte**. Cấu hình Auth Free xác nhận Gmail cổng 587, 6 thư/giờ, xác minh email, Secure Email Change, đúng hai callback HTTPS và hai callback loopback. Hai route HTTPS tải thành công. Lượt thử tự động dùng fixture xác nhận qua API quản trị và không yêu cầu gửi thư SMTP.

## Triển khai, chi phí và rollback

Demo qua [HTTPS riêng Tailscale](https://tomatocare-demo.tail5c6f95.ts.net/) · [Readiness](https://tomatocare-demo.tail5c6f95.ts.net/api/health/ready). Serve vẫn `tailnet only` và chuyển vào frontend Docker `127.0.0.1:5197`. Chỉ recreate frontend Hosted. ID và thời điểm khởi động của backend Hosted và hai container local 5196 giữ nguyên qua rollout. Volume Data Protection Hosted là `tomatocare-hosted_protection-keys`.

| Thành phần | Gói / cách chạy | Chi phí bổ sung |
|---|---|---:|
| Frontend, backend và ONNX CPU | Docker và model trên MacBook | 0 USD |
| PostgreSQL, Auth và private Storage | Supabase Hosted Free tại Singapore, project báo `ACTIVE_HEALTHY` | 0 USD trong quota hiện tại |
| SMTP | Gmail Custom SMTP, quota 6 thư/giờ của project | 0 USD |
| HTTPS | Tailscale Serve trên tailnet Personal Free đã duyệt | 0 USD |
| Domain, Oracle và dependency mới | Tên `ts.net` hiện tại, không tạo Oracle resource hay thêm dependency | 0 USD |

Chi phí dịch vụ bổ sung quan sát được **0 USD**. Điện và Internet MacBook tính riêng. Máy phải hoạt động, có Internet và giữ Docker/Tailscale chạy. Chi phí dài hạn theo hạn mức gói Free. [Runbook khởi động và dừng](DEPLOYMENT_RUNBOOK.md#demo-https-riêng-trên-macbook) · [Supabase Free](https://supabase.com/pricing) · [Tailscale Personal](https://tailscale.com/pricing)

Tag rollback đã giữ trên MacBook. Từ gốc repo, dùng các lệnh sau để trả riêng frontend Hosted về bản Final Product Polish khi cần.

```sh
export COMPOSE_FILE=compose.yaml:compose.hosted-local.yaml
docker tag tomatocare-frontend:rollback-2e6be34-defense-closeout tomatocare-frontend:hosted-96dbe91
docker compose --env-file "$HOME/.supabase/tomatocare/docker-hosted.env" \
  -p tomatocare-hosted up -d --no-deps --no-build --pull never --wait frontend
sh scripts/verify-docker.sh http://127.0.0.1:5197
```

## Known limitations

Kết quả tự động và kiểm thử trong Chromium hỗ trợ demo trên MacBook. Camera vật lý, quá trình chuyển định dạng ảnh trên Safari, thư qua hai inbox và các callback có token vẫn cần thao tác thật. Hồ sơ quyền phân phối một số tài nguyên có sẵn trên repo công khai còn cần chủ dự án xem xét. GitHub visibility, website, quyền tailnet và các giới hạn giấy phép được ghi ở [rà soát quyền sử dụng](MODEL_DATASET_USAGE.md). Giới hạn CDN sau khi xóa signed URL tiếp tục được ghi theo bằng chứng Phase 7.3.
