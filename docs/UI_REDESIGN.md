# TomatoCare AI · Phase 2.1

File tham chiếu chính thức là [tomatocare_ai_phase_2_frontend_demo.tsx](../references/tomatocare_ai_phase_2_frontend_demo.tsx). Giữ phong cách này ở các phase tiếp theo trừ khi chủ dự án yêu cầu đổi. File nằm ngoài entry point của Vite.

## Design system

Be Vietnam Pro 400/500/600/700, tự host qua assets của bản build. Hero 42 px trên desktop và co về 30 px trên mobile. Heading trang 24–32 px; body 14–16 px. Bố cục rộng tối đa 1152 px, riêng công cụ upload 896 px. Header trắng cao 64 px, card trắng bo 12–16 px, viền nhẹ và bề mặt nền slate.

| Token | Màu |
|---|---|
| Primary / hover / surface | `#166534` / `#14532D` / `#F0FDF4` |
| Page / card / border | `#F8FAFC` / `#FFFFFF` / `#E2E8F0` |
| Text / secondary / muted | `#0F172A` / `#475569` / `#64748B` |

## Mapping giao diện

| Tham chiếu | Triển khai |
|---|---|
| Header / Footer | Logo lá và thanh điều hướng gọn, React Router quản lý active state |
| Home | Hero 6/6 với Leaf Inspector, quy trình ba bước, card bệnh và kiến trúc |
| Detect | Banner, khung upload tập trung, preview hai cột, ảnh mẫu và hướng dẫn chụp |
| Result | Ảnh/metadata 5 cột, báo cáo 7 cột, thẻ feedback và tab kiến thức |
| Library | Search, bộ lọc, lưới card, dialog Radix |
| 3D | Lưới lá kép và shading từ bản tham chiếu, module canvas vẽ khi có thay đổi |

Giữ Router, Axios, TanStack Query, Zod, Sonner, Motion, lifecycle tệp và AbortController. Các bước phân tích chỉ hiển thị trạng thái client thực sự biết. Ngưỡng tin cậy đọc từ response. Thư viện demo có nguồn thật và phân nhóm minh họa; nhóm bệnh không biểu thị mức độ nặng của cây. Bản API dùng endpoint danh mục Phase 3 và adapter, giữ nguyên prediction contract.

## Checklist

- [ ] Render bản tham chiếu độc lập và đối chiếu screenshot.
- [ ] Kiểm tra nhận diện, lỗi/timeout và không hiển thị kiến thức khi low confidence.
- [ ] Kiểm tra thư viện, dialog, ảnh mẫu, zoom, tab và Leaf Inspector.
- [ ] Kiểm tra 390/768/1024/1440 px, bàn phím và reduced motion.
- [ ] Chạy npm ci, lint, build, Vitest và Playwright.
