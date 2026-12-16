# Thông báo về thành phần bên thứ ba

Tài liệu ghi nguồn, giấy phép và vị trí notice của các thành phần dùng trong TomatoCare AI. Phạm vi phát hành của mã nguồn dự án, mô hình và dataset được rà soát riêng trong [Model and dataset usage](docs/MODEL_DATASET_USAGE.md).

## Frontend chạy trong trình duyệt

| Thành phần | Phiên bản | Giấy phép và nguồn notice |
|---|---|---|
| React, React DOM và React Router | 19.2.0, 19.2.0, 7.18.7 | MIT · [React LICENSE](https://github.com/facebook/react/blob/v19.2.0/LICENSE) · [React Router](https://github.com/remix-run/react-router) |
| Supabase JS | 2.120.0 | MIT theo package · [supabase-js](https://github.com/supabase/supabase-js) |
| jsPDF | 4.2.1 | MIT, ghi công James Hall và yWorks GmbH theo `LICENSE` trong gói · [jsPDF](https://github.com/parallax/jsPDF) |
| Lucide React | 0.553.0 | ISC và ghi công phần Feather theo MIT, giữ `LICENSE` của gói · [Lucide license](https://lucide.dev/license) |
| Be Vietnam Pro | @fontsource 5.3.0 và TTF dùng cho PDF | OFL-1.1. Copyright 2021 The Be Vietnam Pro Project Authors. [OFL đi kèm TTF](frontend/src/assets/report/OFL.txt) · [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro) |
| Radix UI, TanStack Query, Axios, Recharts, Motion, Zod, clsx, Sonner và tailwind-merge | Khóa trong npm lockfile | MIT theo gói khóa. Giữ các notice của gói tương ứng |
| Class Variance Authority | 0.7.1 | Apache-2.0 theo gói khóa. Giữ LICENSE và NOTICE nếu gói cung cấp |
| Thành phần bắc cầu | Khóa trong npm lockfile | Có MIT, ISC, BSD, 0BSD và các tổ hợp. DOMPurify khai báo MPL-2.0 OR Apache-2.0. Pako khai báo MIT AND Zlib. Victory Vendor khai báo MIT AND ISC AND BSD-3-Clause. Rgbcolor có điều khoản bổ sung trong `FEEL-FREE.md` |
| Mô hình lá tích hợp | Mã frontend dự án | Trình vẽ dùng Canvas 2D và module của dự án. Inventory frontend không có Three.js |

Nguồn kiểm kê là [package-lock.json](frontend/package-lock.json) và LICENSE trong gói cài. Có 195 entry thuộc nhóm production của lockfile theo cờ `dev` và `devOptional`, gồm gói tùy chọn theo nền tảng. Số này là inventory khóa phiên bản. Artifact thực tế có tập thành phần cụ thể theo build. ESLint, Playwright, Vitest và công cụ build Vite/TypeScript được dùng ở môi trường phát triển hoặc build.

## Backend và container

| Thành phần | Phiên bản / base | Giấy phép và nguồn notice |
|---|---|---|
| ASP.NET Core, EF Core và các gói Microsoft cho .NET | .NET 10, các bản vá khóa trong NuGet | Chủ yếu MIT theo .nuspec, giữ LICENSE và ThirdPartyNotices của .NET khi đóng gói. [dotnet/runtime](https://github.com/dotnet/runtime) |
| Microsoft ONNX Runtime CPU và Managed | 1.24.4 | MIT; gói CPU chứa `LICENSE` và `ThirdPartyNotices.txt`, gói Managed có license file riêng. [ONNX Runtime](https://github.com/microsoft/onnxruntime) |
| Npgsql và EF provider | 10.0.4 | PostgreSQL license. [Npgsql](https://github.com/npgsql/npgsql) · [EF provider](https://github.com/npgsql/efcore.pg) |
| SkiaSharp và native assets | 4.151.2 | MIT cho gói SkiaSharp. Gói native Linux chứa `LICENSE.txt` và `THIRD-PARTY-NOTICES.txt` của mã native đi kèm. [SkiaSharp](https://github.com/mono/SkiaSharp) |
| Swashbuckle và Swagger UI | Swashbuckle 11.0.1 | Swashbuckle MIT. Giữ điều khoản Apache-2.0 và notices tương ứng của Swagger UI nhúng. [Swashbuckle](https://github.com/domaindrivendev/Swashbuckle.AspNetCore) · [Swagger UI](https://github.com/swagger-api/swagger-ui) |
| Nginx và Alpine runtime | `nginx:stable-alpine`, baseline đang chạy nginx 1.30.9 | Giấy phép nginx kiểu BSD. Database gói Alpine có nhiều điều khoản, gồm GPL/LGPL, BSD, MIT và Apache. [Nguồn Docker nginx](https://github.com/nginx/docker-nginx) · [Alpine Packages](https://pkgs.alpinelinux.org/packages) |
| .NET image và Ubuntu Noble runtime | `mcr.microsoft.com/dotnet/aspnet:10.0-noble` | Image gồm .NET và các package Ubuntu có điều khoản riêng. Kiểm kê theo digest, `dpkg-query`, `/usr/share/doc` và notices runtime cho mỗi image phân phối. [Microsoft .NET Docker](https://github.com/dotnet/dotnet-docker) |

[NuGet runtime lock](backend/TomatoCare.Api/packages.lock.json) ghi 26 gói cho `net10.0`, gồm cả gói native nền tảng khác. [Test lock](backend/TomatoCare.Tests/packages.lock.json) và image SDK/Node dùng cho kiểm thử hoặc build. Hosted Free, Gmail và Tailscale là dịch vụ vận hành có điều khoản riêng. Model YOLO26-M fine-tuned có metadata AGPL-3.0, tách khỏi license MIT của runtime ONNX.

## Ảnh, biểu tượng và bản bàn giao

Bảng [IMAGE_SOURCES.md](docs/IMAGE_SOURCES.md) ghi tác giả, nguồn, giấy phép và phép biến đổi trên web. Bản resize PlantVillage giữ CC BY-SA 3.0. Font TTF giữ OFL. Lucide giữ ghi công Feather và Lucide. Hai ảnh minh họa mới được cấp phép ở cấp ảnh, theo nguồn PlantVillage.

Tài liệu này là inventory và hướng dẫn xác định license text ứng với gói đang dùng. Việc phát hành image hoặc bundle cho bên thứ ba còn cần tập hợp đầy đủ license text/notice của những gói thực sự được phân phối, kể cả code nhúng và native/OS package, cùng nghĩa vụ cung cấp nguồn theo giấy phép tương ứng. Xem [phạm vi được phép](docs/MODEL_DATASET_USAGE.md).
