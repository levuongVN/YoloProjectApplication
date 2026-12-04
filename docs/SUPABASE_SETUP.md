# Thiết lập Supabase cho Phase 4

## Project trên Supabase

1. Mở [Supabase Dashboard](https://supabase.com/dashboard/projects), chọn tổ chức của bạn và tạo project trên **Free Plan**. Chọn vùng gần nơi đặt backend. Với backend ở Việt Nam, chọn Singapore nếu Dashboard cung cấp vùng đó và độ trễ phù hợp. Lưu mật khẩu Postgres trong trình quản lý mật khẩu.
2. Trong **Connect**, lấy Project URL và thông tin kết nối. Chọn kết nối trực tiếp nếu máy có IPv6. Với máy chỉ có IPv4, dùng **Session pooler, cổng 5432**. Nếu dùng pooler với role riêng, username là `tomatocare_api.<project-ref>`. Dùng SSL kiểm tra hostname/chứng chỉ. Backend giữ trạng thái phiên PostgreSQL, nên dùng direct hoặc session pooler.
3. Trong **Settings → API Keys**, dùng `sb_publishable_…` cho frontend và `sb_secret_…` cho riêng backend. Supabase Auth phát hành token theo issuer `<project-url>/auth/v1` và audience `authenticated`.
4. Trong **Authentication → JWT Signing Keys**, chọn ES256 hoặc RS256. Mở `<project-url>/auth/v1/.well-known/jwks.json` và kiểm tra có khóa công khai tương ứng. Nếu dự án cũ dùng HS256, thực hiện quy trình chuyển khóa của Supabase rồi xác minh lại JWKS trước khi thử API. [Tài liệu signing keys](https://supabase.com/docs/guides/auth/signing-keys)
5. Trong **Authentication → URL Configuration**, đặt Site URL là origin frontend. Thêm đúng các đường dẫn `/xac-nhan-email` và `/dat-lai-mat-khau` của môi trường đang dùng. Bật Email/Password và xác nhận email, tắt Anonymous Sign-Ins. Nên đặt các origin local và production thành những URL riêng.
6. Bật yêu cầu mật khẩu hiện tại khi đổi mật khẩu nếu phiên bản Auth của dự án hỗ trợ. Dịch vụ SMTP mặc định có giới hạn gửi và hạn chế người nhận. Kiểm tra hạn mức và dùng SMTP do bạn quản lý nếu phải gửi cho người dùng bên ngoài. Xác minh email thật trước khi công bố luồng production. [Tài liệu Auth qua email](https://supabase.com/docs/guides/auth/passwords) · [Hạn mức Auth](https://supabase.com/docs/guides/auth/rate-limits)

## Migration và role

SQL trong `database/supabase/migrations/` là nguồn cấu hình schema. Migration tạo bucket riêng tư `prediction-images`, trigger tạo hồ sơ, role nhóm `tomatocare_runtime`, policy và seed sáu bệnh. Kiểm tra đúng project và chạy xem trước migration trước khi áp dụng.

```sh
npx --yes supabase@3.5.0 --workdir database migration --help
npx --yes supabase@3.5.0 --workdir database link --project-ref PROJECT_REF
npx --yes supabase@3.5.0 --workdir database db push --help
npx --yes supabase@3.5.0 --workdir database db push --linked --dry-run
```

Sau khi đối chiếu nội dung xem trước, chạy lệnh push theo trợ giúp CLI của phiên bản đã pin và xác nhận thao tác. Tránh chạy reset trên project hosted. Có thể chạy bằng kết nối migration owner qua psql trên môi trường test biệt lập khi không sử dụng CLI liên kết.

Sau migration, kết nối psql bằng quyền quản trị để tạo login riêng. `\password` nhập qua prompt. Dùng username này trong chuỗi kết nối của ASP.NET Core.

```sql
create role tomatocare_api login inherit nosuperuser nocreatedb nocreaterole nobypassrls;
grant tomatocare_runtime to tomatocare_api;
\password tomatocare_api
```

Bucket do migration chuẩn bị ở trạng thái private, 5 MiB và chỉ hỗ trợ JPEG, PNG, WebP. Trong **Storage**, kiểm tra đúng bucket và đối chiếu policies với [SECURITY.md](SECURITY.md). Frontend dùng ảnh cục bộ cho danh mục bệnh và URL ký ngắn hạn cho ảnh lịch sử.

Sau khi người dùng xác nhận tài khoản, quản trị viên có quyền database có thể đối chiếu UUID của họ trong **Authentication → Users** và đặt quyền qua SQL. Thay UUID ví dụ bằng UUID đã đối chiếu.

```sql
update public.profiles set role = 'admin', updated_at = now()
where id = '00000000-0000-0000-0000-000000000000'::uuid;
```

## Chạy thử local

Yêu cầu Docker, Node và .NET 10. Dùng stack Docker và database riêng cho test. File khóa local được Git bỏ qua. Lệnh sau tạo một khóa ES256 local nếu chưa có.

```sh
if [ ! -f database/supabase/signing_keys.json ]; then
  (umask 077
   printf '[]\n' > database/supabase/signing_keys.json
   npx --yes supabase@3.5.0 --workdir database gen signing-key --algorithm ES256 --append >/dev/null)
fi
npx --yes supabase@3.5.0 --workdir database start
```

Tạo role như trên trong Supabase local. CLI cung cấp URL, publishable key và secret key local. Sử dụng `http://127.0.0.1:54321` và mở frontend ở `http://127.0.0.1:5173` để khớp cấu hình callback. Nếu 5173 đang bận, cấu hình local cũng cho phép callback ở 5186. Cập nhật CORS và biến `PHASE4_UI_URL` tương ứng. Mailpit local dùng cổng `54324` cho các liên kết xác nhận và đặt lại mật khẩu.

### Backend

Đặt cấu hình theo `backend/.env.example` bằng biến môi trường hoặc .NET User Secrets. `Database__Mode=postgres` dùng kết nối runtime, `Supabase__Url` và `Supabase__SecretKey`. `Supabase__JwtIssuer` tùy chọn và phải khớp URL nếu được đặt. Đặt CORS đúng origin frontend bằng `Cors__AllowedOrigins__0`. Chạy trong Development cho local:

```sh
dotnet run --project backend/TomatoCare.Api --no-launch-profile
```

Nếu `dotnet` trong PATH thiếu SDK 10, dùng `.tools/dotnet/dotnet` nếu đã cài SDK portable. Đặt `ASPNETCORE_URLS=http://localhost:5080` khi chạy ngoài launch profile. Demo InMemory chỉ chạy trong Development/Testing với `Database__Mode=demo` và chuỗi Postgres để trống.

### Frontend

Tạo `frontend/.env.local` từ file mẫu. Đặt `VITE_PREDICTION_MODE=api`, `VITE_API_URL`, `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY`. Cài dependency và chạy:

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Khách có thể nhận diện mô phỏng qua .NET. Tùy chọn lưu xuất hiện khi API cấp phiếu. Sau khi đăng nhập, người dùng chọn lưu để đồng ý ghi ảnh private, rồi có thể xem lịch sử và gửi phản hồi.

## Kiểm thử và xử lý lỗi

- `database/tests/phase4_rls.sql` kiểm chứng RLS và grants bằng các role tại Postgres. Chạy bằng psql trên database test sau migration. Script rollback các bản ghi thử.
- `frontend/scripts/smoke-phase4.mjs` dùng Supabase và API local với tài khoản thử. Cấp `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `Supabase__SecretKey` và tùy chọn `PHASE4_API_URL` qua môi trường. Script giới hạn các URL ở loopback.
- `frontend/scripts/smoke-auth-phase4.mjs` kiểm thử xác nhận đăng ký và đặt lại mật khẩu qua Mailpit bằng Playwright. `frontend/scripts/capture-phase4.mjs` kiểm thử luồng lưu và lịch sử, rồi chụp ảnh bàn giao.
- Với HTTP 401, kiểm tra issuer, audience, giờ hệ thống, loại khóa JWT và JWKS. HTTP 403 ở route admin là dấu hiệu cần kiểm tra role trong `profiles`.
- Nếu API không thấy danh mục, kiểm tra đã chạy cả migration seed và kết nối bằng đúng runtime role. Nếu bucket không sẵn sàng, kiểm tra tên, giới hạn MIME và server key.
- Nếu việc gửi email không đến, kiểm tra redirect URL, Mailpit hoặc SMTP và hạn mức. Không dán token, URL ký hay secret vào chat.

Tham khảo [kết nối PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres), [API keys](https://supabase.com/docs/guides/getting-started/api-keys) và [changelog Supabase](https://supabase.com/changelog.md).
