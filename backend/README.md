# TomatoCare API

ASP.NET Core 10 với EF Core và Npgsql. Profile `Local` chạy HTTP tại loopback cổng 5080. Development dùng database trong bộ nhớ khi thiếu connection string và khởi động với dữ liệu trống.

Từ workspace root:

```sh
dotnet restore backend/TomatoCare.slnx --locked-mode
dotnet build backend/TomatoCare.slnx --no-restore -warnaserror
dotnet test backend/TomatoCare.slnx --no-build
sh scripts/start-dev.sh api
```

Với SDK portable, thay `dotnet` bằng `.tools/dotnet/dotnet`. Trên Windows chạy `pwsh -File scripts/start-dev.ps1 -Service api`.

Nếu `api.nuget.org` không kết nối được, thêm `--source https://pkgs.dev.azure.com/dnceng/public/_packaging/dotnet-public/nuget/v3/index.json` vào lệnh restore, rồi dùng `dotnet run --project backend/TomatoCare.Api --no-restore`.

- Swagger UI ở `http://localhost:5080/swagger` trong Development và OpenAPI JSON ở `/openapi/v1.json`.
- Dùng `POST /api/predictions` với multipart `image` và `saveResult=false` để chạy mock. API giới hạn tệp 5 MiB, giải mã JPEG/PNG/WebP tĩnh tối đa 20 MP và giới hạn 10 request/phút/IP.
- Để chạy frontend qua API, đặt `VITE_PREDICTION_MODE=api` và `VITE_API_URL=http://localhost:5080/api` trong `frontend/.env`, rồi khởi động lại Vite.
- Endpoint bảo vệ dùng JWT Supabase với signing key ES256 hoặc RS256 lấy từ JWKS. Role admin lấy từ bảng `profiles`. Bộ test có khóa RSA và dữ liệu riêng để kiểm thử.
- Cấu hình qua biến môi trường hoặc .NET User Secrets. File `.env.example` là tài liệu mẫu. `dotnet run` chỉ đọc cấu hình .NET và biến môi trường đã được export.
- Ngoài Development/Testing, cần connection string, origin triển khai và issuer thật cho route bảo vệ. Trong Phase 3, nhận diện ngoài Development/Testing trả 503. Supabase PostgreSQL, hồ sơ và private Storage thuộc Phase 4. FastAPI thuộc Phase 5.
