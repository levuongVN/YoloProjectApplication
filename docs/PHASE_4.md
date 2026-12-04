# Bàn giao Phase 4

## Mã nguồn và dữ liệu

| Khu vực | Thay đổi |
|---|---|
| `database/supabase/` | Cấu hình CLI local, migration schema, trigger hồ sơ, RLS, grants, bucket riêng tư và seed. Hai migration `20261203234705_phase4_schema.sql` và `20261203234707_phase4_catalog.sql` đã được CLI áp dụng trên PostgreSQL 17 của Supabase local. |
| `database/tests/phase4_rls.sql` | Kiểm thử Guest, User A, User B và Admin theo role thực của PostgreSQL, có rollback. |
| `backend/TomatoCare.Api/` | Kiểm tra kết nối runtime và JWT, ánh xạ danh mục, phiếu nhận diện, Storage, lịch sử, phản hồi và thống kê số kết quả đã lưu. Demo InMemory có chế độ riêng. |
| `frontend/src/features/auth/` và `frontend/src/pages/HistoryPage.tsx` | Đăng ký, đăng nhập, xác nhận email, quên và đặt lại mật khẩu, hồ sơ, menu tài khoản và lịch sử. Kết quả giữ bố cục Phase 2.2 và dùng lại cho báo cáo đã lưu. |
| `frontend/src/services/` | Supabase SDK xử lý phiên, Axios gửi JWT và Zod xác thực dữ liệu API. Frontend đọc category từ API và dùng ảnh bệnh cục bộ đã được review. |
| `frontend/scripts/` | Smoke test API, smoke test Auth/Mailpit và luồng trình duyệt tạo ảnh bàn giao. |

Năm bảng chính gồm `profiles`, `diseases`, `ai_models`, `predictions` và `feedbacks`. Bảng riêng `tomatocare_private.prediction_receipts` ghi nhận phiếu đã dùng. Seed có sáu mục kiến thức đã review và một bản metadata cho model mock. [ERD và ràng buộc](DATABASE.md)

.NET xác minh chữ ký, subject và quyền sở hữu trước khi đọc hoặc ghi. Supabase Storage giữ ảnh private theo đường dẫn do backend sinh. Khách có thể nhận diện, đăng nhập ngay từ kết quả, rồi xác nhận lưu ảnh bằng phiếu trong cùng phiên. Dữ liệu mock tiếp tục mang `mode=mock` trong API, lịch sử và thống kê. [Hợp đồng API](API.md) · [RLS, grants, Storage và phiếu](SECURITY.md)

## Kết quả đã xác minh

| Hạng mục | Kết quả |
|---|---|
| Frontend | `npm ci`, lint và build thành công. Vitest **6/6**, Playwright hồi quy **23/23**. |
| Backend | `dotnet restore --locked-mode` thành công bằng NuGet cache local, audit online tắt ở lần offline. Build thành công, xUnit **14/14**. |
| PostgreSQL | Đã áp dụng migration trên PostgreSQL 17 của Supabase local. Test SQL với role runtime xác nhận phân quyền và giữ dữ liệu test trong transaction rollback. Đã xác nhận bản ghi hoàn tất bằng truy vấn PostgreSQL và đọc lại qua API sau khi restart backend. |
| Auth thực | Đăng ký, xác nhận email qua Mailpit, đăng nhập sai mật khẩu, refresh, logout, reload session, redirect route private, đổi mật khẩu qua liên kết recovery. Đã kiểm thử chỉnh sửa hồ sơ và việc metadata không cấp được quyền admin. |
| API và Storage thực | Lưu ảnh đúng hash, chặn guest lưu, từ chối phiếu sửa hoặc sai phiên, retry không thêm bản ghi, ngăn dùng lại phiếu đã lưu và xóa. User B không đọc được lịch sử, báo cáo, ảnh hoặc ghi phản hồi lên dữ liệu của User A. URL ký hết hạn trong khi object vẫn tồn tại. Xóa kết quả xóa cả ảnh và phản hồi. |
| Quản trị | User bị từ chối endpoint quản trị. Admin do database cấp quyền đọc được dashboard có thống kê mock. Bản ghi chưa công khai bị chặn theo RLS. |
| Security Advisors | Hoàn thành trên Supabase local. Không có phát hiện ở mức warning hoặc critical. |
| Visual review | **15 ảnh** từ luồng chạy thật ở Chromium. Kiểm tra 390×844, 768×1024, 1024×768, 1440×900. [Ảnh](screenshots/phase-4/README.md) |

Node, npm và Vite có cảnh báo từ dependency hiện có. Các lệnh kiểm tra cuối vẫn trả mã thoát 0.

## Kích hoạt môi trường hosted

Kết quả kiểm chứng trên stack Supabase local. Project hosted và SMTP production còn chờ chủ dự án chọn và cấu hình. [Các bước tạo project Free Plan, tạo role runtime, áp dụng migration, cấu hình khóa và callback](SUPABASE_SETUP.md)

Phase 5 sẽ kết nối FastAPI với model do chủ dự án cung cấp. Phase 6 dành cho giao diện quản trị đầy đủ. Phase 4 để lại công việc vận hành production gồm SMTP, vòng đời key ring và đối soát các lần upload bị bỏ dở.
