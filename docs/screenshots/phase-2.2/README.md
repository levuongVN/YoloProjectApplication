# Phase 2.2 · Before và After

| Màn hình | Before | After |
|---|---|---|
| Trang chủ · desktop | [Before](before/home-desktop.jpg) | [After](after/home-desktop.jpg) |
| Trang chủ · mobile | [Before](before/home-mobile.jpg) | [After](after/home-mobile.jpg) |
| Nhận diện · desktop | [Before](before/detect-desktop.jpg) | [After](after/detect-desktop.jpg) |
| Nhận diện · mobile | [Before](before/detect-mobile.jpg) | [After](after/detect-mobile.jpg) |
| Kết quả · tin cậy cao | [Before](before/result-high.jpg) | [After](after/result-high.jpg) |
| Kết quả · tin cậy thấp | [Before](before/result-low.jpg) | [After](after/result-low.jpg) |
| Kết quả · lá khỏe | [Before](before/result-healthy.jpg) | [After](after/result-healthy.jpg) |
| Kết quả · mobile | [Before](before/result-mobile.jpg) | [After](after/result-mobile.jpg) |
| Thư viện · desktop | [Before](before/library-desktop.jpg) | [After](after/library-desktop.jpg) |
| Thư viện · mobile | [Before](before/library-mobile.jpg) | [After](after/library-mobile.jpg) |
| Dialog chi tiết bệnh | [Before](before/disease-dialog.jpg) | [After](after/disease-dialog.jpg) |
| Trình soi lá 3D | [Before](before/leaf-inspector.jpg) | [After](after/leaf-inspector.jpg) |
| Trình soi lá 3D mở rộng | [Before](before/leaf-expanded.jpg) | [After](after/leaf-expanded.jpg) |

## Xem nhanh

### Kết quả trên điện thoại

![Before, kết quả trên điện thoại](before/result-mobile.jpg)
![After, kết quả trên điện thoại](after/result-mobile.jpg)

### Trình soi 3D mở rộng ở 1280 × 720

![Before, trình soi 3D mở rộng](before/leaf-expanded.jpg)
![After, trình soi 3D mở rộng](after/leaf-expanded.jpg)

Chụp bằng Chromium ở mock mode với reduced motion. Trang dài dùng full-page. Dialog và trạng thái trên màn hình đầu dùng ảnh viewport. Trước khi chụp, chờ font và ảnh giải mã, đưa trang về đầu và bỏ focus của thao tác kiểm tra. Dữ liệu vị trí header và focus sau khi tương tác ở [Before](before/capture-state.json) và [After](after/capture-state.json).

Chạy lại trong `frontend` bằng `node scripts/capture-phase-2.2.mjs after` với Vite mock ở cổng 5180. Đặt `UI_PREVIEW_URL` nếu dùng cổng khác.
