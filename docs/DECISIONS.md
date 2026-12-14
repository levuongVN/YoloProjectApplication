# Architecture Decision Records

## ADR-001 – Modular monolith trước microservices (cập nhật ở ADR-016)

Chọn một .NET API làm ranh giới nghiệp vụ và một FastAPI process riêng chỉ vì runtime AI khác biệt. Cách này dễ giải thích, deploy và debug cho đồ án cá nhân; chưa cần queue/Redis/Kubernetes.

## ADR-002 – Contract ổn định giữa mock và model

Frontend nhận cùng response dù AI classification hay detection. Mock trả `mode=mock`; UI luôn hiển thị banner mô phỏng. Phase 5 mở rộng hợp đồng với bbox theo ảnh gốc và metadata model, đồng thời đọc được báo cáo cũ.

## ADR-003 – Backend sở hữu nghiệp vụ và dữ liệu

Frontend dùng Supabase trực tiếp chỉ cho Auth. Mọi prediction, history, knowledge write, Storage URL và admin operation đi qua .NET để enforce ownership và authorization nhất quán.

## ADR-004 – Private image storage và explicit consent

Không lưu ảnh khách mặc định. Ảnh tài khoản đặt trong private bucket và chỉ truy cập bằng signed URL ngắn hạn. Database chỉ lưu path, không Base64/binary.

## ADR-005 – UI biên tập ban đầu (đã thay bằng ADR-011)

Giao diện dùng nền giấy sáng, đường viền thực vật, typography rõ và nhịp nội dung dạng tạp chí nông nghiệp. Tránh số liệu giả, glow/neon và gradient lạm dụng. Animation chỉ làm rõ trạng thái, tôn trọng reduced motion.

## ADR-006 – Chờ đúng runtime thay vì scaffold sai framework

Máy hiện có .NET 9 và Python 3.8. Không tạo project nhắm sai target rồi nâng cấp mơ hồ. Phase 1 tạo contract/cấu trúc/env; Phase 3 tạo project bằng .NET 10 và Phase 5 chạy inference trực tiếp trong .NET. Python chỉ phục vụ parity.

## ADR-007 – Giữ phiên nhận diện trong bộ nhớ

React giữ tệp và response trong phiên hiện tại. Mỗi phần tử ảnh tạo và giải phóng URL riêng. Khi tải lại trang, người dùng thấy trạng thái trống và có thể bắt đầu lượt nhận diện mới.

## ADR-008 – Xác thực cùng một contract ở hai chế độ

Mock và HTTP dùng chung schema Zod. TanStack Query quản lý luồng gửi và trạng thái chờ; Axios tải ảnh ở chế độ API. Màn hình lấy nội dung bệnh từ response và hiển thị nhãn theo `mode` của response.

## ADR-009 – Chọn component shadcn/ui theo nhu cầu

Button, Progress, Skeleton và Sonner được chuyển thể từ shadcn/ui với Radix và màu của TomatoCare. Dialog và Tooltip dành cho khi có luồng cần xác nhận hoặc chú thích.

## ADR-010 – Backend local chạy độc lập trước khi kết nối Supabase

Development dùng EF Core InMemory khi chưa có connection string. Route công khai nhận diện qua mock và giữ ảnh trong phạm vi request. Npgsql sẽ đọc PostgreSQL khi có cấu hình và schema Phase 4. JWT lấy khóa công khai từ Supabase JWKS, còn quyền admin được đọc từ bảng hồ sơ vào lúc xử lý yêu cầu.

## ADR-011 – Giao diện Modern Agricultural AI theo bản tham chiếu

File `references/tomatocare_ai_phase_2_frontend_demo.tsx` định hướng layout, hệ chữ, tỷ lệ card và cách trình bày minh họa. Mã chạy dùng các route và service hiện có. Be Vietnam Pro được đóng gói trong bản build. Phase 2.1 đưa lưới lá kép từ bản tham chiếu sang Canvas 2D và dùng mẫu PNG. Phase 2.2 tinh chỉnh quyết định này trong ADR-012.

## ADR-012 – Ảnh có nguồn và bề mặt lá 3D liên tục

Phục vụ ảnh JSX qua asset cục bộ. Sáu lớp minh họa dùng ảnh chụp có phép tái sử dụng. Ba ảnh mẫu chụp và một bản làm mờ được gửi dưới dạng JPEG thật trong API mode. Bảng nguồn và các phiên bản dẫn xuất nằm trong [IMAGE_SOURCES.md](IMAGE_SOURCES.md).

Giữ Canvas 2D và bỏ tô màu phẳng theo từng mặt. Renderer nội suy tọa độ UV và ánh sáng trên lưới, dùng bộ đệm sâu để xử lý mặt chồng lấp và lưu texture theo trạng thái. Kích thước Canvas giới hạn 800 × 488 px. Module tải riêng. Vẽ theo thao tác khi hiển thị và dọn observer, listener, animation frame khi rời màn hình.

## ADR-013 – Supabase SQL là nguồn schema Phase 4

CLI quản lý migration và seed idempotent. EF Core ánh xạ SQL khi chạy với PostgreSQL. Vai trò runtime dùng session pooler hoặc direct, RLS đọc UUID đã xác minh trên phiên, browser dùng Supabase Auth và URL ảnh được ký.

## ADR-014 – Lưu kết quả qua phiếu và trạng thái bền vững

Phiếu gắn hash ảnh với kết quả server trong 20 phút. PostgreSQL ghi nhận lần dùng phiếu và dự đoán pending trước khi gọi Storage. Sau upload hoặc xóa, backend xác nhận trạng thái trước khi báo thành công. [Các trường hợp retry](SECURITY.md)

## ADR-015 – Bảo trì Storage thủ công

Bảo trì Phase 4.1 dùng dry-run mặc định, xác nhận rõ ràng và cùng khóa advisory với API. Lệnh dùng Storage API, credential local riêng và kiểm tra lại trạng thái trong transaction. [Runbook](STORAGE_MAINTENANCE.md)


## ADR-016 – ONNX Runtime nằm trong ASP.NET Core

YOLO26-M FP32 chạy trực tiếp trên một native session CPU của .NET. Release gắn với SHA-256 và thứ tự lớp đã đăng ký. API giữ schema chung và dữ liệu mock cũ. Tách mức sẵn sàng của model khỏi liveness của API. Session giữ slot inference cho đến khi native code đã thoát. Bbox lưu theo ảnh gốc đã định hướng và dùng lại khi xem lịch sử.

## ADR-017 · Admin dùng quyền và schema Phase 4

Phân quyền quản trị đến từ profile và policy Backend. Dashboard tách chỉ số toàn thời gian khỏi biểu đồ UTC theo bộ lọc. Ảnh, lớp chính và bbox là các đơn vị thống kê riêng. CRUD kiến thức khóa mapping lớp YOLO26-M. Quản lý phản hồi sử dụng metadata, và readiness đến từ runtime đã load thay vì cờ registry.

## Phase 7.1 · Health và metadata quản trị

- Public health giữ hợp đồng liveness/readiness ONNX. Kết nối phụ thuộc chi tiết được kiểm tra sau policy Admin, qua các thao tác đọc có timeout, để giới hạn thông tin lộ ra ngoài và tránh thay đổi Auth/Storage.
- Registry truy xuất bản ghi chính thức theo định danh artifact. `isActive` mô tả metadata đăng ký. Readiness và model đang chạy đến từ phiên inference.
- Benchmark SQL dùng bảng tạm để giữ dữ liệu người dùng độc lập với tải tổng hợp. Việc tạo index về sau dựa trên query plan và dữ liệu đo. [Kết quả](PERFORMANCE_BASELINE.md)

## ADR-018 · Nginx cùng origin và artifact gắn lúc chạy

Hai Docker image tách build khỏi runtime. Nginx phục vụ SPA và proxy API cùng origin, ASP.NET Core chạy inference trong process. Artifact được cung cấp qua bind mount read-only để kiểm soát checksum và phân phối độc lập với image. Key ring giữ trong named volume với application name ổn định để process mới tiếp tục mở receipt hợp lệ.

## Đóng băng MVP tại Phase 7.2 Final

Ưu tiên demo có thể vận hành với Supabase Free. Hoãn USER-05 và dừng mở rộng quản trị tài khoản. Giữ các kiểm soát phiên, Storage và ownership có giá trị với luồng hiện hành. [Quyết định phạm vi](MVP_SCOPE_FREEZE.md)
