# TomatoCare AI · Phase 2.2

## Điều hướng và ảnh chụp

Ảnh kết quả Phase 2.1 được chụp full-page sau thao tác ở phần dưới trang. Khi tái hiện, trang đã cuộn 349 px, nhưng mép trên header vẫn ở tọa độ 0 của viewport. Skip link không giữ focus ở lần đo này. Header sticky có thể xuất hiện giữa ảnh ghép khi Chromium chụp từ vị trí đã cuộn.

Quy trình chụp mới đưa trang về đầu, bỏ focus phát sinh từ thao tác kiểm tra và đợi font cùng ảnh giải mã. Skip link được cắt khỏi bố cục đến khi nhận focus bàn phím. Trang dùng một vùng `main` ổn định. Đổi đường dẫn đưa focus về `main` và cuộn lên đầu. Thay đổi query khi mở hoặc đóng chi tiết bệnh giữ vị trí đang xem. Escape đóng menu hoặc dialog và trả focus về nút mở.

## Giao diện

- Trang chủ có nền chuyển sắc xanh nhạt, tiêu đề có điểm nhấn, thẻ quy trình liên kết theo bước, sơ đồ React → .NET → FastAPI và CTA cuối trang. Sơ đồ đánh dấu FastAPI và Supabase là các thành phần dự kiến.
- Trang nhận diện làm rõ vùng đang kéo thả, trạng thái chọn ảnh, kích thước và dung lượng. Chỉ báo xử lý chạy trong khi chờ kết quả. Bốn mẫu gồm đốm vòng, mốc sương, lá khỏe và ảnh đã làm mờ.
- Desktop đặt ảnh và thông số ở cột trái, dự đoán chính, Top 3 và phản hồi ở cột phải. Hai cột xếp nội dung độc lập. Phần kiến thức chiếm toàn bộ chiều rộng bên dưới. Mobile đọc theo thứ tự dự đoán hoặc cảnh báo, ảnh, Top 3, thông số, kiến thức, rồi đến phản hồi. Mỗi khối xuất hiện một lần trong DOM. Khi đổi kích thước cửa sổ, mức zoom, tab đang chọn và bản nháp phản hồi được giữ trong phiên.
- Badge dấu hiệu bệnh dùng màu amber, badge lá khỏe dùng xanh và trạng thái rỗng dùng màu trung tính. Thanh độ tin cậy chính dùng xanh khi đạt ngưỡng và amber khi thấp. Khả năng đứng đầu dùng xanh khi trùng với dự đoán chính đạt ngưỡng. Các khả năng còn lại và toàn bộ Top 3 trong trạng thái thấp dùng slate. Chú thích phân biệt độ tin cậy của ảnh hiện tại và độ chính xác tổng thể của mô hình.
- Thư viện dùng ba cột ở desktop và các thẻ ngang một cột trên mobile hẹp. Bộ lọc có trạng thái chọn, nút xóa tìm kiếm, số mục tìm được và trạng thái tải, lỗi hoặc rỗng. Dialog giữ tiêu đề và nút đóng cố định trong khung, có ảnh và nguồn bên trái ở desktop, nội dung và các tab bên phải. Radix Tabs ở cả dialog và trang kết quả dùng một hàng cuộn ngang khi khung hẹp, với điều hướng bằng bàn phím và viền focus.
- Dùng chuyển động ngắn cho chuyển trang, thẻ khi hover, nút khi nhấn, ảnh xem trước, chỉ báo độ tin cậy và nội dung tab. CSS và Motion tôn trọng reduced motion.

## Trình soi lá 3D

Phase 2.1 tô một màu cho mỗi tam giác. Phase 2.2 giữ Canvas 2D, tăng mật độ lưới, làm cong phiến lá, nội suy ánh sáng và ánh xạ texture UV cho gân chính, gân phụ và mép vết bệnh. Hai mặt dùng vật liệu riêng. Camera mở gần hơn và hướng về bề mặt lá. Các hotspot quá gần nhau hoặc ra ngoài khung sẽ ẩn khỏi Canvas. Danh sách hotspot trong bản mở rộng vẫn cho phép truy cập từng điểm.

Mô hình, toolbar và mô tả hotspot hiển thị cùng lúc ở 1280 × 720. Khung đóng mở giữ kích thước của trình soi trong trang. Vẫn hỗ trợ chuột, touch, phím mũi tên, phóng to, thu nhỏ, đặt lại, lật mặt lá và fallback 2D. Module tải riêng. Canvas 800 × 488 vẽ theo thao tác, tạm dừng ngoài vùng nhìn hoặc khi tab ẩn và hủy animation frame, observer và listener khi tháo component. Cache texture giới hạn theo số lá chét, trạng thái và mặt lá. Đây là mô hình minh họa triệu chứng.

## Kiểm tra

| Hạng mục | Kết quả |
|---|---|
| Cài dependency | `npm ci` thành công với lockfile hiện tại |
| Lint và build | `npm run lint`, `npm run build` thành công |
| Vitest | 5/5 |
| Playwright Chromium | 23/23 sau lần chỉnh cuối. Bao gồm bốn trạng thái kết quả, thứ tự Tab trên mobile, hai cột desktop và cuộn tab bằng bàn phím trong dialog. |
| Responsive | 320, 360, 390, 430, 768, 1024, 1280 và 1440 px. Kiểm tra riêng toolbar ở 1280 × 720 và dialog chi tiết ở cả tám kích thước. |
| .NET local | `POST /api/predictions` nhận multipart có dữ liệu JPEG và trả HTTP 200 với model `Mock Tomato Leaf`. `GET /api/diseases` trả HTTP 200 với danh mục trống theo dữ liệu local. Frontend hiển thị kết quả mock từ API và trạng thái thư viện rỗng. |

Node và npm in cảnh báo từ dependency khi chạy. Rollup in hai cảnh báo về chú thích tối ưu hóa trong Zod. Các lệnh đều trả mã thoát 0.

## Đo hiệu năng local

Đo Home trên bản build production của đợt Phase 2.2 ban đầu, phục vụ bằng Vite Preview trên máy macOS Apple Silicon. Dùng Chromium 159 headless, không giới hạn CPU hoặc mạng, năm context mới mỗi viewport, sau đó đo mười thao tác xoay bằng bàn phím mỗi lượt. Thời gian Canvas tính từ lúc xóa buffer đến khi ghi khung hình. Số liệu làm tròn từ phép đo.

| Viewport | DOMContentLoaded trung vị | LCP trung vị | Layout shift cộng dồn lớn nhất trong các lượt | Khung Canvas đầu trung vị | Canvas khi xoay trung vị / p95 |
|---|---:|---:|---:|---:|---:|
| 390 × 844 | 40 ms | 136 ms | 0,00067 | 35,6 ms | 3,3 / 5,9 ms |
| 1440 × 900 | 37 ms | 196 ms | 0,00040 | 42,9 ms | 3,4 / 7,9 ms |

JS chính khoảng 155 kB gzip, CSS khoảng 9,3 kB gzip, chunk riêng của trình soi khoảng 6,7 kB gzip. Bảy JPEG tổng cộng khoảng 706 kB theo kích thước tệp. Ảnh thư viện tải theo nhu cầu. Be Vietnam Pro được đóng gói cục bộ với `font-display: swap` và sẵn sàng ở cả mười lượt đo.

Chromium ghi nhận 0 lần vẽ Canvas trong 350 ms đứng yên. Sau 10 vòng mở dialog, đóng và chuyển trang, kiểm tra qua Chrome DevTools Protocol sau thu gom bộ nhớ ghi nhận 451 DOM node trước và sau, số listener từ 354 xuống 352. Chưa chạy Lighthouse, đo trên điện thoại vật lý hoặc kiểm tra bộ nhớ dài hạn.

## Bàn giao

- [13 cặp ảnh Before/After](screenshots/phase-2.2/README.md)
- [Nguồn và giấy phép ảnh](IMAGE_SOURCES.md)

### Ảnh lần chỉnh cuối

Chụp lại trong mock mode bằng Chromium với viewport desktop 1440 × 900 và mobile 390 × 844. Bản chụp trang kết quả lấy toàn trang, chi tiết bệnh lấy viewport.

| Màn hình | Bản final |
|---|---|
| Desktop · tin cậy cao | [Ảnh](screenshots/phase-2.2/final/result-high-desktop.jpg) |
| Desktop · tin cậy thấp | [Ảnh](screenshots/phase-2.2/final/result-low-desktop.jpg) |
| Desktop · lá khỏe | [Ảnh](screenshots/phase-2.2/final/result-healthy-desktop.jpg) |
| Mobile · tin cậy cao | [Ảnh](screenshots/phase-2.2/final/result-high-mobile.jpg) |
| Mobile · tin cậy thấp | [Ảnh](screenshots/phase-2.2/final/result-low-mobile.jpg) |
| Dialog chi tiết bệnh | [Ảnh](screenshots/phase-2.2/final/disease-dialog.jpg) |

Có thể chụp lại bằng `node scripts/capture-phase-2.2.mjs final` trong `frontend` khi Vite mock chạy ở cổng 5180.

Nhận diện local hiện trả dữ liệu mock. Feedback vẫn là bản nháp trong phiên. Sau Phase 2.2, chờ review trước khi tiếp tục Phase 4.
