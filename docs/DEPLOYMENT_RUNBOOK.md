# TomatoCare AI · Runbook triển khai Phase 7.3

Bắt đầu tại thư mục gốc monorepo. Baseline đã duyệt là `4b66c34a34a454e573dec96b2370b03a227551a6`. Các lệnh triển khai bên dưới dành cho lúc đã được duyệt hosting, project Supabase Hosted Free và phạm vi quyền trên các tài nguyên đó. Duyệt phạm vi giấy phép, quyền chạy model trên host và quyền chia sẻ ảnh trước khi chuyển artifact hoặc mở truy cập. Xem [quyết định hosting và trạng thái](PHASE_7_3.md).

## 1. Chuẩn bị hosting và quyền truy cập

1. **OCI** → chọn home region sau khi kiểm tra khả năng cấp A1 ở khu vực phù hợp, ưu tiên Singapore nếu tài khoản cung cấp → **Compute → Instances → Create instance** → chọn Ubuntu ARM64 và `VM.Standard.A1.Flex`, 2 OCPU, 4 GiB RAM, boot volume 50 GB. Trước khi xác nhận, kiểm tra nhãn **Always Free eligible**, giá dự kiến và tổng hạn mức đã sử dụng. Nếu hết capacity hoặc bước xác minh tài khoản không phù hợp, dừng và chuyển phương án chỉ khi được duyệt. Chủ tài khoản tự thực hiện xác minh ở provider nếu chọn tiếp tục. [OCI Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [OCI VCN](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm)
2. **OCI Networking / VCN → NSG hoặc Security Lists** → cho phép SSH theo nguồn quản trị đã duyệt và kiểm tra outbound DNS/HTTPS cùng đường PostgreSQL 5432 đến project. Với Serve, không cần inbound web public. Giữ kín 5196, 8080 và PostgreSQL. Dùng SSH public key của người vận hành. Kiểm tra chi phí / quota public IP nếu chọn dùng.
3. **Máy riêng hoặc máy trường** → xác nhận quyền sử dụng, phần cứng, kết nối và uptime, cài Docker và Tailscale trên host được duyệt. **Tailscale Admin console → Machines, Users, Access controls** → giới hạn nhóm người thử được cấp quyền tới đúng host/cổng HTTPS. [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve)
4. Host cần Docker Engine + Compose v2, Git, Node, curl và jq để chạy các bước kiểm tra. Kiểm tra kiến trúc và tài nguyên trước khi build.

```sh
git rev-parse HEAD
git status --short
uname -m
docker version
docker compose version
nproc
free -h
df -h .
```

## 2. Supabase Free, TLS và migrations

1. **Supabase Dashboard → Projects** → mở đúng project đã duyệt hoặc chủ dự án tạo project mới trong tổ chức đúng. Chọn **Free**, ưu tiên vùng gần backend, đối chiếu project ref, region, plan và quyền migration. **Project → Connect** → lấy thông tin direct nếu host kết nối IPv6 được, hoặc **Session pooler** cổng 5432 cho host IPv4. Username runtime tương ứng là `tomatocare_api` hoặc `tomatocare_api.<project-ref>`. Giữ session affinity cho identity context và advisory lock. Cổng 6543 transaction pooler nằm ngoài cấu hình này. [Connect](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Pooling](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits)
2. **Project → Database → Settings → SSL configuration** → lấy CA PostgreSQL của project. Kiểm tra TLS và hostname với `sslmode=verify-full` qua libpq service profile cục bộ và mật khẩu lưu trong password manager hoặc file mật khẩu giới hạn quyền. Dùng riêng profile `tomatocare_migrator` cho role quản trị và profile runtime cho postflight. Với project có dữ liệu, kiểm tra schema hiện tại và làm backup ở mục 7 trước khi apply. [SSL enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement) · [psql](https://supabase.com/docs/guides/database/psql)
3. Đặt `PROJECT_REF` trong shell thành giá trị đã duyệt, lấy token bằng CLI login nếu cần. Nhập DB password qua prompt của CLI hoặc đưa `SUPABASE_DB_PASSWORD` vào phiên shell từ secret store khi được phép. So sánh user, endpoint đã xác minh TLS và migration history trước khi apply. CLI 3.6.0 hỗ trợ đích `--remote=<ref>` và `--skip-vault`.

```sh
: "${PROJECT_REF:?Set the approved project ref}"
psql "service=tomatocare_migrator" -X -v ON_ERROR_STOP=1 -c '\conninfo'
npx --yes supabase@3.6.0 --version
npx --yes supabase@3.6.0 --workdir database migration list --remote="$PROJECT_REF"
npx --yes supabase@3.6.0 --workdir database db push --remote="$PROJECT_REF" --skip-vault --dry-run
```

4. Đối chiếu file trong `database/supabase/migrations/` theo thứ tự dưới đây với history của đích. Với database đã có migration, chỉ các version còn thiếu xuất hiện ở dry-run. Nếu lịch sử lệch, bảng đã tồn tại ngoài migration hoặc quyền Auth/Storage không đủ, điều tra trước khi tiếp tục. Giữ migration history, schema, Vault và dữ liệu fixture local tách biệt.

| # | Migration |
| --- | --- |
| 1 | `20261203234705_phase4_schema.sql` |
| 2 | `20261203234707_phase4_catalog.sql` |
| 3 | `20261204172309_phase5_yolo26_catalog.sql` |
| 4 | `20261214003044_phase722_private_avatars.sql` |
| 5 | `20261214003630_phase722_history_metadata.sql` |
| 6 | `20261214091650_phase722a_active_account_boundary.sql` |
| 7 | `20261214144623_mvp_remove_unused_account_lifecycle.sql` |

```sh
npx --yes supabase@3.6.0 --workdir database db push --remote="$PROJECT_REF" --skip-vault
npx --yes supabase@3.6.0 --workdir database migration list --remote="$PROJECT_REF"
npx --yes supabase@3.6.0 --workdir database db push --remote="$PROJECT_REF" --skip-vault --dry-run
```

5. Tạo login runtime một lần bằng migration operator và đặt mật khẩu qua prompt. Nếu role đã tồn tại, kiểm tra thuộc tính và membership trước khi dùng lại. Dùng Npgsql `SSL Mode=VerifyFull`, `Root Certificate`, `Maximum Pool Size=10`, `No Reset On Close=false`. Ưu tiên một backend instance. Đối chiếu mức sử dụng kết nối trên Dashboard. [Npgsql](https://www.npgsql.org/doc/connection-string-parameters.html)

```sql
create role tomatocare_api login inherit nosuperuser nocreatedb nocreaterole nobypassrls;
grant tomatocare_runtime to tomatocare_api;
\password tomatocare_api
```

6. Kiểm tra tables, indexes, constraints, FKs, triggers, grants, RLS, seed danh mục và model registry. Đối chiếu owner, EXECUTE grants và truy cập `auth.users`/`auth.sessions` của các hàm `has_active_account_session()`, `account_session_is_active()`, `avatar_session_is_active()` và kiểm tra hàm `is_admin()`. Test các hàm bằng đường đi thực của app với session active, revoked, expired và tài khoản bị ban. Giữ browser grants đóng và runtime không có BYPASSRLS. [Database](DATABASE.md) · [Security](SECURITY.md)
7. **Storage → Buckets → Policies** → kiểm tra `prediction-images` private, JPEG/PNG/WebP tối đa 5 MiB và `profile-avatars` private, JPEG tối đa 512 KiB. Kiểm tra object path và signed URL ~120 giây, không đọc chéo và Admin không mặc nhiên đọc ảnh. Xóa một prediction fixture và xác minh object biến mất. Không đưa model hoặc dataset lên Storage. [Supabase setup](SUPABASE_SETUP.md)

## 3. Auth, SMTP và HTTPS

1. **Project Settings → API Keys** → lưu URL project, publishable key `sb_publishable_…` và backend secret riêng `sb_secret_…`. **Authentication → JWT Signing Keys** → kiểm tra ES256 hoặc RS256, JWKS tại `/auth/v1/.well-known/jwks.json`, issuer là `<project-url>/auth/v1`, audience `authenticated`. [Signing keys](https://supabase.com/docs/guides/auth/signing-keys)
2. **Authentication → Providers → Email** → bật email/password và email confirmation. Giữ Anonymous Sign-Ins tắt, bật kiểm tra đổi email an toàn và yêu cầu mật khẩu hiện tại khi phù hợp. **Authentication → URL Configuration** → đặt Site URL là origin HTTPS thực, thêm chính xác `https://<app-host>/xac-nhan-email` và `https://<app-host>/dat-lai-mat-khau`. Kiểm tra redirect trong trình duyệt và bỏ callback local khỏi project dành riêng cho Hosted. [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
3. Nếu được phê duyệt dùng Brevo và đã có domain/sender phù hợp, **Brevo → Settings → Senders, Domains & Dedicated IPs** → thêm và xác thực domain theo DNS được cấp, đối chiếu DKIM và DMARC, xác minh sender. Lấy thông tin ở **SMTP & API → SMTP**, dùng SMTP key riêng. **Supabase → Authentication → SMTP Settings** → bật custom SMTP và điền host, cổng, username, SMTP key cùng sender đã xác thực. **Authentication → Rate Limits** → kiểm tra hạn mức thực, mặc định custom SMTP ban đầu có thể là 30 thư/giờ. Thử inbox fixture và kiểm tra cả spam, link, thời hạn và log delivery. Nếu chưa có sender, SMTP mặc định chỉ dùng cho địa chỉ được phép trong project team với quota công bố 2 email/giờ, demo giới hạn theo fixture và đăng ký công khai vẫn pending. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Brevo SMTP](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP) · [Brevo domain verification](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC)
4. Dùng HTTPS riêng tư với Serve. Kiểm tra HTTPS Certificates/MagicDNS theo hướng dẫn Tailscale, tên chứng thư và quyền truy cập. Lệnh dưới giả định đã lên app ở cổng 5196. Tắt route do đợt triển khai tạo bằng `tailscale serve --https=443 off` trên host dành riêng cho demo. Chỉ xem xét public ingress sau khi owner duyệt và hoàn tất mục 8. [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve)

```sh
tailscale serve --bg http://127.0.0.1:5196
tailscale serve status
```

Khi HTTPS chấm dứt ở ingress ngoài Docker, Nginx trong stack đang ghi lại forwarded IP/proto theo peer và scheme của chính nó. Kiểm tra trình duyệt nhận HTTPS và callback đúng, xác minh IP limiter từ hai client được phép và đo budget dùng chung nếu proxy che IP. Giữ mặc định trust đúng Nginx `172.31.72.10`. Nếu cần thay đổi trusted proxy cho public ingress, chốt chain cụ thể rồi kiểm thử để đảm bảo client không thể tự đặt `X-Forwarded-For`. Giữ backend private và chỉ dùng CORS exact origins nếu có kiến trúc khác được duyệt. [Security](SECURITY.md)

### Gmail SMTP cho demo

Dùng Gmail đã được chủ dự án chỉ định với xác minh hai bước. Chủ tài khoản tạo App Password trên trang Google và nhập qua prompt ẩn trên MacBook. Chuyển mã qua HTTPS trực tiếp đến Supabase Management API, giữ mã ngoài Git, lịch sử shell và log. Nếu mã bị chia sẻ ngoài kênh nhập, thu hồi ở Google rồi tạo mã mới. [Google App Passwords](https://myaccount.google.com/apppasswords) · [Hướng dẫn xác minh hai bước và App Password](https://support.google.com/accounts/answer/185833)

Với `PATCH /v1/projects/tpqsgzjtbqqjxqvdydrd/config/auth`, đặt `smtp_host=smtp.gmail.com`, `smtp_port=587` (STARTTLS), `smtp_user` và `smtp_admin_email` cùng địa chỉ đã xác minh, `smtp_sender_name=TomatoCare AI`, `smtp_pass` lấy từ prompt ẩn và `rate_limit_email_sent=6`. Chỉ gửi các trường này. Đọc lại Auth config, xác nhận Site URL, redirect allow-list, email confirmation, secure email change, yêu cầu mật khẩu hiện tại và JWT expiry vẫn đúng. [Gmail SMTP](https://developers.google.com/workspace/gmail/imap/imap-smtp) · [Supabase Auth Management API](https://supabase.com/docs/reference/api/v1-update-auth-service-config) · [Supabase Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

Dùng hai inbox fixture được cho phép và chưa gắn với tài khoản TomatoCare thật. Kiểm tra đăng ký, mở link xác minh trên cùng trình duyệt đã gửi yêu cầu, đăng nhập, quên mật khẩu, đặt mật khẩu mới và đổi email. Kiểm tra cả hai inbox khi bật secure email change. Ghi nhận thư đến inbox và kết quả callback cùng với mã HTTP. Dọn đúng identity fixture đã tạo.

## 4. Artifact, biến môi trường và Docker

### Hosted First trên MacBook

Stack `tomatocare-hosted` kết nối Supabase Hosted từ MacBook. Overlay `compose.hosted-local.yaml` bind frontend vào `127.0.0.1:5197`, dùng subnet `172.31.73.0/24` và giữ IP Nginx khớp với cấu hình proxy tin cậy của backend. Project Docker có volume Data Protection riêng. Stack local ở `5196` tiếp tục dùng subnet `172.31.72.0/24` và cấu hình cũ.

File `docker-hosted.env` nằm trong thư mục riêng `~/.supabase/tomatocare` với quyền `0600`. File này đặt CA tải từ Dashboard bằng biến `TOMATOCARE_POSTGRES_CA_FILE` và dùng Supavisor Session cổng 5432, `SSL Mode=VerifyFull`, tối đa 10 kết nối. Overlay mount CA chỉ đọc. Quyền tải artifact không cần thay đổi vì model tiếp tục mount từ MacBook. [Kết nối PostgreSQL qua TLS](https://supabase.com/docs/guides/database/psql)

```sh
export TOMATOCARE_DOCKER_PROJECT=tomatocare-hosted
export TOMATOCARE_DOCKER_ENV_FILE="$HOME/.supabase/tomatocare/docker-hosted.env"
export COMPOSE_FILE=compose.yaml:compose.hosted-local.yaml
sh scripts/docker-app.sh start
sh scripts/verify-docker.sh http://127.0.0.1:5197
```

### Demo HTTPS riêng trên MacBook

Trên iPhone, mở ứng dụng Tailscale, đăng nhập bằng cùng tài khoản tailnet và bật kết nối. Trong Safari mở [trang TomatoCare AI](https://tomatocare-demo.tail5c6f95.ts.net/) hoặc [ONNX readiness](https://tomatocare-demo.tail5c6f95.ts.net/api/health/ready). Để nghiệm thu thiết bị thật, đăng nhập tài khoản thử đã được cấp, dùng camera ở trang Nhận diện rồi kiểm tra kết quả. Lặp lại với ảnh từ thư viện. Dùng cùng trình duyệt đã bắt đầu đăng ký hoặc khôi phục khi mở link trong hộp thư để giữ phiên PKCE.

MacBook chạy `tailscaled` userspace dưới LaunchAgent `vn.tomatocare.tailscaled`, trong phiên macOS của chủ máy. State và Unix socket nằm ngoài repo dưới `~/.tomatocare-tailscale`. MacBook giữ loopback cho ingress Docker, không nhận tuyến đường hoặc DNS của tailnet vào hệ điều hành. Dùng socket chỉ định trong các lệnh quản trị. Personal Free hiện có một owner, chỉ dùng thiết bị của owner và chỉ bật Serve TCP 443 vào Nginx Hosted. MagicDNS và chứng thư HTTPS đã bật. Tên chứng thư xuất hiện trong Certificate Transparency. [Tailscale Personal](https://tailscale.com/pricing) · [Serve](https://tailscale.com/docs/features/tailscale-serve) · [HTTPS certificates](https://tailscale.com/docs/how-to/set-up-https-certificates)

Từ thư mục gốc repo, dùng Docker Desktop và các biến của đúng project Hosted.

```sh
export TOMATOCARE_DOCKER_PROJECT=tomatocare-hosted
export TOMATOCARE_DOCKER_ENV_FILE="$HOME/.supabase/tomatocare/docker-hosted.env"
export COMPOSE_FILE=compose.yaml:compose.hosted-local.yaml
TAILSCALE_SOCKET="$HOME/.tomatocare-tailscale/ts.sock"

# Khởi động Hosted và bật route riêng.
sh scripts/docker-app.sh start
tailscale --socket "$TAILSCALE_SOCKET" serve --bg http://127.0.0.1:5197

# Kiểm tra trạng thái.
sh scripts/docker-app.sh status
tailscale --socket "$TAILSCALE_SOCKET" status
tailscale --socket "$TAILSCALE_SOCKET" serve status
tailscale --socket "$TAILSCALE_SOCKET" funnel status
curl -fsS http://127.0.0.1:5197/api/health/ready
```

Kiểm tra `tailnet only` trong trạng thái Serve, `predictionMode=onnx` và `modelReady=true`. Nếu lệnh trên MacBook thiếu socket, kiểm tra LaunchAgent trong phiên hiện tại. Do MacBook dùng userspace, kiểm tra HTTPS trực tiếp từ thiết bị tailnet khác. Với kiểm thử tự động trên MacBook có thể chuyển stream qua `tailscale nc` và giữ nguyên SNI, CA và hostname khi gọi HTTPS.

```sh
launchctl print "gui/$(id -u)/vn.tomatocare.tailscaled"

# Restart riêng backend Hosted khi cần, giữ container frontend và volume keys.
docker compose --env-file "$TOMATOCARE_DOCKER_ENV_FILE" \
  -p "$TOMATOCARE_DOCKER_PROJECT" restart backend

# Restart daemon Tailscale của demo khi cần.
launchctl kickstart -k "gui/$(id -u)/vn.tomatocare.tailscaled"
tailscale --socket "$TAILSCALE_SOCKET" serve status

# Dừng demo và stack Hosted.
tailscale --socket "$TAILSCALE_SOCKET" serve --https=443 off
sh scripts/docker-app.sh stop
```

Sau restart, kiểm tra health từ thiết bị tailnet khi model và chứng thư đã sẵn sàng. Giữ volume `tomatocare-hosted_protection-keys` qua lần dừng/khởi động. `stop` không xóa volume. MacBook cần bật, có Internet, Docker và phiên LaunchAgent hoạt động. Hosting trên MacBook có thể gián đoạn khi máy ngủ hoặc ngắt mạng.

Supabase Auth của project Hosted có Site URL `https://tomatocare-demo.tail5c6f95.ts.net` và đúng bốn redirect sau.

| Origin | Callback |
| --- | --- |
| `https://tomatocare-demo.tail5c6f95.ts.net` | `/xac-nhan-email` |
| `https://tomatocare-demo.tail5c6f95.ts.net` | `/dat-lai-mat-khau` |
| `http://127.0.0.1:5197` | `/xac-nhan-email` |
| `http://127.0.0.1:5197` | `/dat-lai-mat-khau` |

Khi rollback về loopback, tắt Serve, đặt Site URL về `http://127.0.0.1:5197` và gỡ đúng hai redirect HTTPS. Trong env Hosted, bỏ đúng hostname Serve khỏi `AllowedHosts` và giữ các giá trị loopback. Áp dụng lại cấu hình cho backend Hosted. Giữ SMTP và chính sách Auth hiện tại. API qua Serve giữ trusted proxy đúng IP Nginx của stack Hosted. Nếu nguồn client bị gộp ở mạng Docker, nhiều yêu cầu có thể dùng chung ngân sách 10 lượt nhận diện/phút. Chờ theo `Retry-After` khi gặp 429. [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Security](SECURITY.md)

### Triển khai trên host riêng

Từ nguồn local được duyệt, chuyển đúng file ONNX qua kênh riêng vào `backend/models/YOLO26-M_FP32.onnx` trên host. Xác minh file readable với container non-root và không writable từ container. Giữ ngoài Git, image registry và Supabase Storage. Dùng volume `protection-keys` hiện có với `DataProtection__KeysPath=/var/lib/tomatocare/keys` và application name `TomatoCare.Api`, giữ nguyên giữa các release.

```sh
test "$(wc -c < backend/models/YOLO26-M_FP32.onnx | tr -d '[:space:]')" = 81680450
printf '%s  %s\n' \
  500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248 \
  backend/models/YOLO26-M_FP32.onnx | sha256sum -c -
git check-ignore .env.docker.hosted.local
```

Tạo `.env.docker.hosted.local` quyền 0600 từ thông tin chính thức trong Dashboard và secret store. Giữ project riêng, không để biến export của fixture local ưu tiên hơn env file. Thay toàn bộ placeholder trước khi start. Build args frontend chỉ chứa URL và publishable key. `VITE_API_URL=/api` và `VITE_PREDICTION_MODE=api` đã đặt trong Dockerfile.

```dotenv
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_PLACEHOLDER
Supabase__SecretKey=sb_secret_PLACEHOLDER
Supabase__AllowLocalTransport=false
Supabase__InternalUrl=
ConnectionStrings__DefaultConnection='Host=SESSION_POOLER_HOST;Port=5432;Database=postgres;Username=tomatocare_api.PROJECT_REF;Password=PLACEHOLDER;SSL Mode=VerifyFull;Root Certificate=/etc/tomatocare/postgres-ca.crt;Maximum Pool Size=10;No Reset On Close=false'
AllowedHosts='APP_HOSTNAME;localhost;127.0.0.1'
TOMATOCARE_PLATFORM=linux/arm64
TOMATOCARE_DOCKER_PORT=5196
TOMATOCARE_BACKEND_CPUS=2
TOMATOCARE_BACKEND_MEMORY=1g
Prediction__IntraOpNumThreads=2
Prediction__MaxConcurrentInference=1
Prediction__TimeoutSeconds=15
TOMATOCARE_MODEL_FILE=./backend/models/YOLO26-M_FP32.onnx
TOMATOCARE_IMAGE_TAG=4b66c34
```

Với direct IPv6, lấy host đúng từ Connect và đổi Username thành `tomatocare_api`. Với Linux AMD64 native, đổi platform và đo lại. Đặt CA công khai tải đúng từ project tại `.tools/hosted/postgres-ca.crt` và dùng file overlay cục bộ `.tools/hosted/compose.ca.yaml` để mount chỉ đọc. Source tương đối được tính từ Compose file đầu tiên ở gốc repo.

```yaml
services:
  backend:
    volumes:
      - type: bind
        source: ./.tools/hosted/postgres-ca.crt
        target: /etc/tomatocare/postgres-ca.crt
        read_only: true
        bind:
          create_host_path: false
```

Kiểm tra cổng loopback và Docker subnet `172.31.72.0/24` trên host trước khi start, gồm khả năng trùng VPN hoặc stack fixture cũ. Port khác chỉ giải quyết trùng cổng. Ưu tiên host demo riêng, giữ nguyên network và trust của baseline. Dùng lệnh sau trong shell host đã cấu hình. `config --quiet` kiểm tra cấu hình mà không in secret.

```sh
export TOMATOCARE_DOCKER_ENV_FILE=.env.docker.hosted.local
export TOMATOCARE_DOCKER_PROJECT=tomatocare-hosted
export COMPOSE_FILE=compose.yaml:.tools/hosted/compose.ca.yaml
docker compose --env-file "$TOMATOCARE_DOCKER_ENV_FILE" \
  -p "$TOMATOCARE_DOCKER_PROJECT" config --quiet
sh scripts/docker-app.sh build
sh scripts/docker-app.sh start
sh scripts/docker-app.sh status
sh scripts/verify-docker.sh http://127.0.0.1:5196
```

## 5. Go/no-go và xác minh online

Kiểm tra từ client thực đã được cấp quyền, bằng origin HTTPS, không bỏ kiểm tra TLS. Lưu HTTP status, thời gian và hash ảnh. Lọc token, receipt, URL đã ký và PII khỏi bằng chứng.

```sh
: "${APP_ORIGIN:?Set the approved HTTPS origin}"
curl -fsS "$APP_ORIGIN/healthz"
curl -fsS "$APP_ORIGIN/api/health/live"
curl -fsS "$APP_ORIGIN/api/health/ready" | jq -e '
  .predictionMode == "onnx" and .modelLoaded and .modelReady and
  .model.name == "YOLO26-M" and .model.version == "fp32-500087cc5768" and
  .model.taskType == "detection" and .failureCode == null'
: "${VALIDATION_IMAGE:?Set the approved sample_003999.jpg path}"
printf '%s  %s\n' \
  90f7e7eb5438ab7cb16d68c19a3d83a5eeb7d762bffbf32f3ca30db73a30030e \
  "$VALIDATION_IMAGE" | sha256sum -c -
curl -fsS --max-time 45 -F "image=@$VALIDATION_IMAGE;type=image/jpeg" -F "saveResult=false" \
  "$APP_ORIGIN/api/predictions" | jq -e '
  select(.mode == "model" and .model.taskType == "detection" and .inferenceTimeMs > 0
    and (.detections | length) == 5
    and all(.detections[]; .classId >= 0 and .classId <= 8
      and .confidence > 0.50 and .confidence <= 1
      and (.box | length) == 4
      and (.box | .[0] >= 0 and .[1] >= 0 and .[2] <= 1 and .[3] <= 1
        and .[0] < .[2] and .[1] < .[3])))
  | {mode, taskType: .model.taskType, inferenceTimeMs, boxes: (.detections | length)}'
```

Sau smoke đầu, kiểm tra receipt fixture còn hợp lệ qua restart/redeploy với cùng key ring, rồi đối chiếu response qua [API contract](API.md) với năm box của mẫu, giới hạn tọa độ, class và confidence. Health ONNX không đủ để xác nhận truy cập được DB. Mở danh mục bệnh và chạy user/auth thực tế. Chỉ dùng tài khoản fixture được phép và hộp thư riêng cho thử nghiệm.

| Phạm vi | Xác nhận trên host |
| --- | --- |
| Guest | Trang chủ/detect, sample thật, ảnh lỗi và quá giới hạn, kết quả đúng, reload trạng thái rỗng, không tạo ảnh hoặc dữ liệu cá nhân lâu dài. |
| User | Đăng ký, email confirm, login/logout, refresh, reset/đổi mật khẩu, đổi email, avatar, nhận diện, chủ động lưu ảnh, lịch sử/filter, PDF/CSV, xóa prediction và object. |
| Admin | Đăng nhập bằng fixture Admin được cấp quyền qua profile, kiểm tra dashboard/danh mục/user/feedback/model/system và tài khoản thường bị từ chối. Dùng [quy trình cấp role](SUPABASE_SETUP.md). |
| Security | Guest bị 401, user thiếu quyền bị 403 ở admin, hai tài khoản không xem hoặc sửa chéo, không đọc bucket public, signed URL hết hạn, JWT/sessions bị từ chối đúng, API/DB không mở port, OpenAPI không bật Production, kiểm tra CORS, 413, 429, timeout và phục hồi. |
| Browser và mobile | Chromium desktop và trình duyệt di động. Kiểm tra deep link, callback, camera vật lý qua HTTPS và upload fallback. Ghi NOT TESTED nếu thiếu thiết bị. |

## 6. Benchmark, quotas và chi phí

Thực hiện sau khi smoke pass. Đo host native, ghi máy/vùng/kiến trúc, quota/cgroup, revision, model SHA và SHA ảnh. Đo cold start từ lúc start container đến ready, ba lượt warm-up, ít nhất 30 lượt inference và đo sustained 5–10 phút. Chạy tuần tự và dừng build/load không liên quan. Dùng script `scripts/benchmark-linux.py --help` để kiểm tra cú pháp trước khi dùng nó với image production đã build, model chính thức, ảnh Validation, file kết quả riêng, `--cases C --intra-op 2` và platform native. Script chạy database demo cô lập. Chạy riêng HTTP qua HTTPS với Hosted/ingress, pace theo limiter 10/phút/IP, ghi 429 và retry khi throttle. Lấy số native/pipeline từ dữ liệu instrumentation benchmark và HTTP từ client. Ghi median/P95, cold start, HTTP 429/503/504, OOM/restarts, CPU utilization/throttling, cgroup peak, RSS/headroom và throughput, phân biệt lỗi môi trường với sức chứa thật. [Mốc đo Phase 7.2](LINUX_PERFORMANCE_REPORT.md)

Trong **Supabase Dashboard → Organization → Usage** và **Project → Reports**, ghi database size, Storage, cached/uncached egress, MAU, email quota, connections. Free gồm 500 MB DB, 1 GB Storage và 5 GB mỗi nhóm egress, có pause khi nhàn rỗi và không có backup tự động/PITR. Trong **OCI → Billing & Cost Management → Cost Analysis / Budgets**, kiểm tra cost thực, compute hours, boot/block usage, backups và transfer. Ghi giá dự kiến vs hóa đơn thực tế, theo dõi quota trước và sau demo. [Supabase pricing](https://supabase.com/pricing) · [OCI Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)

## 7. Vận hành, backup và rollback

- **Restart**. Dùng cùng env file, Compose project, CA overlay và volume. Chạy `docker compose --env-file "$TOMATOCARE_DOCKER_ENV_FILE" -p "$TOMATOCARE_DOCKER_PROJECT" restart backend` và đợi readiness, sau đó chạy smoke. Khi thay env hoặc image, dùng `sh scripts/docker-app.sh start` để tái tạo container cần thiết.
- **Update**. Ghi commit hiện tại, app image tags/digests, migration list, cấu hình ingress và vị trí bản backup. Kiểm tra tương thích schema tiến/lùi trước migration. Sao lưu, dry-run, apply migration đã duyệt, cập nhật checkout và `TOMATOCARE_IMAGE_TAG`, build–start, kiểm tra health và smoke. Giữ image bản trước và key ring đến khi xác nhận ổn định.
- **Backup**. Bảo vệ thư mục backup bằng quyền file và mã hóa. Có thể dump roles, schema và data bằng CLI theo mẫu bên dưới. Đối chiếu các schema bị loại, có kế hoạch export riêng cho dữ liệu Auth/Storage được phép và các custom trigger/policy nằm trên schema managed. Sao lưu riêng bytes của hai bucket qua Storage API đã xác thực, volume key ring và cấu hình Auth/site/SMTP. Ghi checksum, metadata migration và danh sách object, kiểm tra bản sao lưu bằng restore riêng. Chọn thời điểm tạm dừng ghi có phê duyệt nếu cần một snapshot nhất quán giữa DB và Storage. [Backup/restore Supabase](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)
- **Restore**. Dùng project test riêng đã được duyệt, kiểm tra phiên bản PostgreSQL, extensions, auth schema, role và quyền. Làm theo thứ tự roles → schema → data phù hợp dump và baseline của target. Áp migrations còn thiếu theo history, phục hồi private Storage và key ring đúng owner, cấu hình lại URLs/secrets. Đối chiếu users, model catalog, quyền, object và smoke trước khi cân nhắc chuyển lưu lượng. Scripts restore local trong repo chỉ dành cho fixture local.
- **Rollback**. Gỡ route ingress dành cho release lỗi hoặc chuyển về bản trước. Khởi chạy commit/image đã xác minh với cùng volume và env tương thích. Nếu schema đã thay đổi theo cách bản cũ không đọc được, dừng rollout và chuẩn bị forward fix hoặc khôi phục trên target riêng sau khi duyệt. Tránh reset Hosted, xóa volume, migration repair mù hoặc restore chồng vào dữ liệu thật.

```sh
: "${PROJECT_REF:?Set the approved project ref}"
: "${BACKUP_DIR:?Set a protected directory outside the repository}"
umask 077
mkdir -p "$BACKUP_DIR"
npx --yes supabase@3.6.0 --workdir database db dump --remote="$PROJECT_REF" \
  --role-only -f "$BACKUP_DIR/roles.sql"
npx --yes supabase@3.6.0 --workdir database db dump --remote="$PROJECT_REF" \
  -f "$BACKUP_DIR/schema.sql"
npx --yes supabase@3.6.0 --workdir database db dump --remote="$PROJECT_REF" \
  --data-only --use-copy -f "$BACKUP_DIR/data.sql"
```

## 8. Chốt quyền truy cập và bàn giao online

Trước khi chia sẻ URL, xác nhận với chủ dự án quyền sử dụng model/ảnh, nghĩa vụ AGPL khi vận hành qua mạng, notices của dependency, logo/ảnh và quyền phân phối dataset. Giữ model/dataset ở kênh đã duyệt. Kiểm tra file PDF/CSV tạo đúng đường đi, quy trình lưu/xóa ảnh có chủ động và đầu mối hỗ trợ. Dùng fixture không chứa thông tin cá nhân ngoài mục đích test. Với truy cập public, cần phê duyệt rõ ràng, kết quả TLS/rate-limit/ownership đạt và kế hoạch nguồn tương ứng khi áp dụng. Nếu chọn Funnel, kiểm tra hạn mức, beta và audience trước khi lên lịch demo. [Model card](MODEL_CARD.md) · [Image sources](IMAGE_SOURCES.md) · [Ultralytics license](https://www.ultralytics.com/license) · [GNU AGPL](https://www.gnu.org/licenses/agpl-3.0.en.html) · [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel)

Ghi vào báo cáo Phase 7.3 URL frontend và readiness, revision, host và architecture, trạng thái PostgreSQL/SMTP/HTTPS, kết quả smoke và benchmark, chi phí thực tế và hạn chế còn lại. Trao credentials fixture, DB runtime, Supabase secret và SMTP key qua secret store được duyệt.
