# TomatoCare AI

Ứng dụng web hỗ trợ nhận diện bệnh trên lá cà chua từ ảnh. Frontend Phase 2.2 dùng Be Vietnam Pro, có thư viện ảnh bệnh có nguồn và mô hình lá 3D minh họa tương tác. Backend .NET 10 chạy YOLO26-M FP32 Object Detection qua ONNX Runtime trên CPU.

Phase 4 bổ sung tài khoản Supabase, hồ sơ, ảnh private, lịch sử và phản hồi trên chế độ API. Xem [bàn giao và kiểm thử](docs/PHASE_4.md), [thiết lập Supabase](docs/SUPABASE_SETUP.md) và [bảo mật](docs/SECURITY.md).

Phase 4.1 hoàn thiện giao diện tài khoản, bộ lọc lịch sử và chọn bệnh trong phản hồi. [Bàn giao Phase 4.1](docs/PHASE_4_1.md) · [Bảo trì Storage local](docs/STORAGE_MAINTENANCE.md)

Phase 5 nối nhận diện thật với phiên đăng nhập, lưu ảnh và lịch sử. [Bàn giao](docs/PHASE_5.md) · [Cài model](docs/ONNX_INTEGRATION.md) · [Model card](docs/MODEL_CARD.md) · [Parity](docs/MODEL_PARITY_REPORT.md)

Phase 6 bổ sung dashboard, danh mục, người dùng, phản hồi, registry model và trạng thái hệ thống tại `/admin`. [Hướng dẫn cấp quyền và sử dụng](docs/ADMIN_GUIDE.md) · [Bàn giao Phase 6](docs/PHASE_6.md)

Phase 7.1 rà soát đề tài **Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh**, bổ sung health probes và hoàn thiện Admin. [Bàn giao và các mục chưa nghiệm thu](docs/PHASE_7_1.md) · [Test report](docs/TEST_REPORT.md) · [Hiệu năng local](docs/PERFORMANCE_BASELINE.md)

## Trạng thái môi trường đã kiểm tra

| Thành phần | Yêu cầu | Máy hiện tại | Trạng thái |
|---|---:|---:|---|
| Node.js | phiên bản được Vite hỗ trợ | 26.5.0 | Sẵn sàng |
| npm | đi cùng Node.js | 11.17.0 | Sẵn sàng |
| .NET SDK | 10 LTS | 8.0.417 và 9.0.305 trong PATH | Script có thể dùng SDK 10 tại `.tools/dotnet/dotnet` |
| Python | Chỉ dùng cho parity | 3.12 trong môi trường nghiên cứu riêng | Tùy chọn |
| Git | hiện đại | 2.51.1 | Sẵn sàng |

Khi cổng 5173 bận, Vite có thể chọn cổng kế tiếp. Thêm đúng origin của frontend vào cấu hình CORS của API.

Máy được kiểm tra chạy macOS 26.5.1 trên Apple Silicon.

- Nếu thiếu SDK portable, tải **SDK .NET 10 LTS** cho macOS Arm64 rồi kiểm tra bằng `dotnet --list-sdks`. [Trang tải chính thức của Microsoft](https://dotnet.microsoft.com/en-us/download/dotnet/10.0)
- Đặt artifact vào `backend/models/YOLO26-M_FP32.onnx`. ONNX là mặc định của API và frontend mặc định dùng API. [Hướng dẫn cài model](docs/ONNX_INTEGRATION.md)

## Chạy toàn bộ local với AI thật

Khởi động Docker và stack Supabase local đã thiết lập. Cài dependency frontend, restore backend rồi chạy launcher từ thư mục gốc.

```sh
npm --prefix frontend ci
dotnet restore backend/TomatoCare.slnx --locked-mode
sh scripts/start-local.sh
```

Launcher dùng cấu hình local hiện có trong `.tools/phase4/local.env` nếu tệp tồn tại. Đặt `TOMATOCARE_LOCAL_ENV_FILE` để chỉ định một tệp cấu hình shell tin cậy khác, hoặc export các biến local trước khi chạy. Tệp cần có URL và khóa Supabase cùng DSN PostgreSQL của runtime role. [Thiết lập Supabase local](docs/SUPABASE_SETUP.md)

Launcher in các URL sau khi API xác nhận model ready. Nếu 5173 đã có ứng dụng khác, launcher thử 5186. Ctrl+C dừng hai tiến trình ứng dụng của launcher. Xem [biến cấu hình, kiểm tra model và Studio](docs/ONNX_INTEGRATION.md).

## Chạy riêng frontend

```bash
cd frontend
npm ci
npm run dev
```

Mở URL do Vite in ra (thường là `http://localhost:5173`; có thể là `5174` nếu cổng mặc định đang bận).

Kiểm tra chất lượng:

```bash
cd frontend
npm run lint
npm run build
npm test
npx playwright install chromium --only-shell
npm run test:e2e
```

## Dịch vụ local

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5080`, chạy bằng `sh scripts/start-dev.sh api`. Swagger ở `/swagger`. [Hướng dẫn backend](backend/README.md)

## Cấu hình

Sao chép từng file `.env.example` thành `.env` trong đúng service. Frontend chỉ được nhận URL Supabase và publishable key; tuyệt đối không đưa secret/service-role key vào biến `VITE_*`. Backend sẽ dùng biến môi trường hoặc .NET User Secrets. File `.env.example` ở root chỉ là tài liệu tổng quan.

| Biến frontend | Mặc định | Ý nghĩa |
|---|---|---|
| `VITE_PREDICTION_MODE` | `api` | Gửi multipart đến backend. Đặt `mock` khi chủ động kiểm thử giao diện mô phỏng. |
| `VITE_API_URL` | `http://localhost:5080/api` | URL HTTP(S) gốc của API, dùng trong chế độ `api`. |
| `VITE_MAX_UPLOAD_MB` | `5` | Giới hạn client lớn hơn 0 và tối đa 5 MiB, theo giới hạn API hiện tại. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | bỏ trống | Cấu hình tài khoản trong API mode. |

Trong Vite dev, hộp **Kịch bản mô phỏng** cho phép chọn bệnh, lá khỏe, độ tin cậy thấp, rỗng, lỗi API hoặc timeout. Ở mock mode, mỗi ảnh mẫu chạy kịch bản tương ứng, còn ảnh từ thiết bị dùng kịch bản bệnh mặc định. Tải lại hoặc rời trang kết quả sẽ kết thúc phiên nhận diện. Chế độ `api` dùng kết quả backend. API trả `mode=model` chỉ sau khi chạy ONNX thật. API Development/Testing cũng có thể chạy `mode=mock`.

Để chủ động chạy mock, dùng `sh scripts/start-dev.sh frontend --mock` hoặc `sh scripts/start-dev.sh api --mock`. PowerShell dùng `-Mock` cùng `-Service frontend` hoặc `-Service api`.

Trang Nhận diện bệnh có 11 ảnh mẫu trong chế độ API và bốn mẫu có kịch bản trong mock. Chế độ API gửi ảnh mẫu qua cùng luồng upload với ảnh từ thiết bị. Thư viện đọc các bản ghi công khai từ backend và hiển thị trạng thái rỗng khi cơ sở dữ liệu local chưa có bản ghi.

## Tài liệu

- [Kiến trúc](docs/ARCHITECTURE.md)
- [Database và ERD](docs/DATABASE.md)
- [API contract](docs/API.md)
- [Tích hợp AI](docs/AI_INTEGRATION.md)
- [Tiến độ](docs/TASKS.md)
- [Thiết kế Phase 2.1](docs/UI_REDESIGN.md) và [file tham chiếu chính thức](references/tomatocare_ai_phase_2_frontend_demo.tsx)
- [Nâng cấp Phase 2.2](docs/UI_POLISH.md), [nguồn ảnh](docs/IMAGE_SOURCES.md) và [ảnh Before/After](docs/screenshots/phase-2.2/README.md)
- [Quyết định kỹ thuật](docs/DECISIONS.md)
- [Final Product Polish](docs/FINAL_PRODUCT_POLISH.md) · [Final Defense Closeout](docs/FINAL_DEFENSE_CLOSEOUT.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Giới hạn hiện tại

- Hồ sơ, ảnh private và lịch sử cần cấu hình Supabase. Demo Docker Hosted hiện chạy trên MacBook và truy cập riêng qua Tailscale. [Triển khai](docs/PHASE_7_3.md)
- YOLO26-M ONNX FP32 hỗ trợ chín lớp trên ảnh lá cà chua. Xem dữ liệu, phép đo và phạm vi diễn giải tại `/ve-mo-hinh`. [Model Card](docs/MODEL_CARD.md)
- Nội dung thư viện có nguồn để đối chiếu triệu chứng. Việc quyết định xử lý cây cần dựa trên quan sát và tư vấn chuyên môn khi cần.


## Chạy bản Docker song song

Sao chép `.env.docker.example` thành `.env.docker.local`, điền cấu hình Supabase và chuẩn bị model theo [hướng dẫn Docker](docs/DOCKER_GUIDE.md). Docker chạy tại [localhost:5196](http://127.0.0.1:5196) theo cấu hình mặc định.

```sh
sh scripts/docker-app.sh start
sh scripts/verify-docker.sh http://127.0.0.1:5196
sh scripts/docker-app.sh stop
```

[Xác minh Phase 7.2](docs/PHASE_7_2.md) · [Hiệu năng Linux](docs/LINUX_PERFORMANCE_REPORT.md) · [Chuẩn bị triển khai](docs/DEPLOYMENT_PREPARATION.md)

## Checkpoint chất lượng đầu vào

[Audit baseline](docs/PRE_DEPLOYMENT_AUDIT.md) · [Phase 7.2.1](docs/PHASE_7_2_1.md) · [Đo chất lượng ảnh](docs/AI_INPUT_QUALITY_REPORT.md) · [Kiểm thử ngoài phạm vi](docs/OUT_OF_DOMAIN_TEST_REPORT.md)

## Báo cáo và dữ liệu người dùng

Tải PDF hoặc ảnh từ kết quả và lịch sử. Hồ sơ có avatar private và đổi email xác minh. Kết quả đã lưu hỗ trợ tiêu đề, ghi chú và xuất CSV theo bộ lọc. [Bàn giao 7.2.2](docs/PHASE_7_2_2.md) · [Hướng dẫn xuất kết quả](docs/PDF_EXPORT_GUIDE.md) · [Vòng đời tài khoản](docs/ACCOUNT_LIFECYCLE.md)

## Nghiệm thu MVP

Phạm vi đồ án đã được đóng băng. Tự xóa toàn bộ tài khoản được hoãn. Xóa từng kết quả vẫn có trong lịch sử. Xem [audit cuối](docs/FINAL_MVP_AUDIT.md), [đánh giá Supabase Free](docs/FREE_TIER_READINESS.md) và [phạm vi MVP](docs/MVP_SCOPE_FREEZE.md).
