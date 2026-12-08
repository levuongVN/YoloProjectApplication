# Chạy TomatoCare AI bằng Docker

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

## Chuẩn bị

Cần Docker Engine hoặc Docker Desktop, Compose v2, Buildx và Node để chạy script kiểm tra cấu hình. Ứng dụng dùng Nginx non-root ở cổng container 8080. Trình duyệt gọi /api qua Nginx. Backend .NET 10 cũng nghe 8080 trên bridge của Compose. Chỉ frontend được publish trên loopback, mặc định cổng 5196. Supabase CLI chạy riêng, dùng Postgres role giới hạn và bucket private.

1. Khởi động Supabase CLI và xác minh runtime role, database, Auth và Storage. Dùng project test hoặc database đã chuẩn bị trước. [Thiết lập Supabase](SUPABASE_SETUP.md)
2. Sao chép [.env.docker.example](../.env.docker.example) thành `.env.docker.local`. Điền các giá trị bên dưới. File này được Git bỏ qua.
3. Đặt `YOLO26-M_FP32.onnx` tại `backend/models/` hoặc khai báo `TOMATOCARE_MODEL_FILE` trỏ tới file có thể đọc trong container. Cần đúng 81.680.450 byte, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`. Mount chỉ đọc. [Provision model](ONNX_INTEGRATION.md)

| Cấu hình | Phạm vi |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Dữ liệu công khai lúc build frontend. Trình duyệt truy cập URL Supabase này. API dùng `/api` cùng origin. Cần build lại frontend khi đổi các giá trị. |
| `ConnectionStrings__DefaultConnection` | Runtime backend. DSN phải dùng login thuộc role runtime giới hạn. |
| `Supabase__SecretKey` | Runtime backend, dành riêng kết nối Storage và health probes. |
| `Supabase__AllowLocalTransport`, `Supabase__InternalUrl` | Opt-in local. Dùng cổng Supabase giống URL công khai và hostname `host.docker.internal`. JWT issuer và signed image URL vẫn theo URL public. |
| `AllowedHosts` | Danh sách host backend hợp lệ phân tách bằng dấu chấm phẩy. Local mặc định localhost và 127.0.0.1. |
| `TOMATOCARE_PLATFORM`, `TOMATOCARE_IMAGE_TAG`, `TOMATOCARE_DOCKER_PORT` | Chọn kiến trúc, tag và cổng frontend. Dùng tag khác nhau khi giữ cả hai kiến trúc. |
| `TOMATOCARE_BACKEND_CPUS`, `TOMATOCARE_BACKEND_MEMORY` | Giới hạn Docker backend. Mặc định 2 CPU và 2 GiB, swap bổ sung bằng 0. |

Trên Docker Desktop, nội bộ container đi qua `host.docker.internal`. Trên Docker Engine Linux, Compose ánh xạ tên này bằng `host-gateway`; dịch vụ host cần lắng nghe ở địa chỉ bridge có thể truy cập và được firewall bảo vệ. Khi dùng Supabase HTTPS, đặt `Supabase__AllowLocalTransport=false`, để trống URL nội bộ và dùng DSN TLS phù hợp. Đưa đúng origin frontend và đường dẫn `/xac-nhan-email`, `/dat-lai-mat-khau` vào allowlist Supabase. URL local mặc định là `http://127.0.0.1:5196`.

## Khởi động và dừng

```sh
sh scripts/docker-app.sh start
sh scripts/verify-docker.sh http://127.0.0.1:5196
sh scripts/docker-app.sh status
sh scripts/docker-app.sh stop
```

Compose chờ liveness Nginx và readiness ONNX trước khi báo thành công. Stop giữ named volume key ring và Supabase. Dùng `TOMATOCARE_DOCKER_ENV_FILE` và `TOMATOCARE_DOCKER_PROJECT` cho môi trường test riêng. Compose kiểm tra tài nguyên của project hiện tại. Nếu trùng subnet với mạng khác, chọn subnet bridge riêng và giữ `ReverseProxy__KnownProxy` khớp IP proxy.

## Health, persistence và lỗi

- `/healthz` là liveness của Nginx. `/api/health/live` báo Kestrel đã nhận request. `/api/health/ready` trả 200 sau khi model chính thức đã load và warm-up. `/api/health` giữ hợp đồng cũ. Kiểm tra từng dịch vụ phụ thuộc nằm ở Admin System.
- Key ring dùng volume `protection-keys`, mount ở `/var/lib/tomatocare/keys`. File thuộc UID ứng dụng với mode 600. Named volume local lưu XML chưa mã hóa ở tầng ứng dụng, vì vậy cần bảo vệ host và backup. Database và ảnh nằm ở Supabase.
- Nếu model sai, đọc `failureCode` ở readiness. Nếu login hoạt động mà profile lỗi, đối chiếu public issuer, cổng JWKS nội bộ và DSN container. Biến môi trường trong shell có ưu tiên hơn file Compose, nên tách DSN dành cho container khỏi môi trường start-local.
- Với AMD64, đặt `TOMATOCARE_PLATFORM=linux/amd64` và dùng tag riêng. Smoke emulated trên Apple Silicon phục vụ tương thích. Đo tải và startup trên AMD64 native trước khi chọn hosting.

[Docker Compose](https://docs.docker.com/compose/compose-file/) · [Data Protection trong container](https://learn.microsoft.com/aspnet/core/security/data-protection/configuration/overview)

## Tái lập kiểm thử Linux

```sh
python3 scripts/benchmark-linux.py tomatocare-backend:local \
  backend/models/YOLO26-M_FP32.onnx /path/to/validation/sample_003999.jpg \
  /tmp/tomatocare-resource-matrix.json
```

Script giới hạn CPU/RAM, xác thực hash ảnh Validation và dọn từng container thử nghiệm. Thêm `--cases F` để thử giới hạn 256 MiB hoặc `--cases E --burst` để kiểm tra concurrency với 4 CPU, 2 GiB. Parity và native benchmark dùng target `verification` trong Dockerfile backend, với fixture tham chiếu trong [hướng dẫn ONNX](ONNX_INTEGRATION.md).

Smoke receipt dùng riêng project Compose `tomatocare-phase72`, origin 5196 và Supabase test cổng 55401/55402. Chạy `node frontend/scripts/smoke-docker-receipts.mjs <anh-validation> <tep-bao-cao>` với môi trường fixture Supabase, `TOMATOCARE_DOCKER_ENV_FILE` và `TOMATOCARE_EMPTY_KEY_OVERRIDE`. File override thử mất key chỉ đặt `services.backend.environment.DataProtection__KeysPath=/tmp/phase72-empty-keys` theo cú pháp YAML. Script khôi phục cấu hình volume trong khối cleanup.
