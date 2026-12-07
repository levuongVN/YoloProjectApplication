# Hiệu năng local Phase 7.1

## ONNX và API

Apple M1, 16 GiB, macOS 26.5.1 arm64, .NET 10, ONNX Runtime CPU 1.24.4. Script dùng `sample_003999.jpg` từ Validation và backend baseline Phase 6 ở cổng 5087, đã warm-up. Đường suy luận không đổi trong Phase 7.1. Giữ 1 lượt suy luận native cùng lúc, 10 request/phút/IP. Supabase và các tiến trình kiểm thử khác cũng chạy trên máy. [Dữ liệu thô](test-evidence/phase-7.1/local-load.json)

| Kịch bản | HTTP 200 | HTTP 429 | Không nhận HTTP | Median HTTP 200 (ms) | P95 HTTP 200 (ms) | Thành công/giây |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tuần tự | 2 | 0 | 0 | 1.123,68 | 1.198,07 | 0,81 |
| 2 đồng thời | 1 | 1 | 0 | 937,06 | 937,06 | 0,89 |
| 4 đồng thời | 1 | 3 | 0 | 1.136,78 | 1.136,78 | 0,75 |
| Client hủy sau 100 ms | 0 | 0 | 1 | — | — | 0 |
| Sau hủy | 1 | 0 | 0 | 925,19 | 925,19 | 0,88 |
| Burst 8 đồng thời + 1 | 1 | 8 | 0 | 912,65 | 912,65 | 0,90 |
| Chạm giới hạn HTTP | 1 | 1 | 0 | 826,29 | 826,29 | 1,15 |
| Sau burst | 2 | 0 | 0 | 943,50 | 1.322,14 | 0,96 |

Tổng 23 request. Có 9 thành công, 13 mã 429, 1 lượt hủy phía client và 0 lỗi HTTP ngoài dự kiến. 7 phản hồi có mã `model_busy`, 6 phản hồi 429 còn lại không có mã ứng dụng. P95 dùng nearest rank và số mẫu mỗi nhóm nhỏ.

Median của 9 request có log phân đoạn là 17,26 ms preprocess, 885,17 ms inference native, 0,60 ms postprocess và 902,48 ms pipeline. Tham chiếu Phase 5 có native median 290,55 ms, P95 344,30 ms và pipeline median 305,78 ms. Hai phép đo khác tải máy, ảnh và phương pháp. Mẫu ps ghi 35,08 MiB RSS lúc nhàn rỗi sau warm-up, cao nhất quan sát được 340,69 MiB và 318,89 MiB cuối lượt. CPU process cao nhất quan sát 411,2%, với 100% là một lõi. RSS trước warm-up và mức đỉnh cấp OS chưa đo. Baseline Phase 5 ghi khoảng 522 MiB sau warm-up.

## PostgreSQL

Các bảng tạm sao chép cấu trúc và index, tạo 50 chủ sở hữu synthetic, nhiều ngày, lớp và chế độ. Mỗi truy vấn có 1 lượt chạy làm nóng, 5 lượt đo, rollback sau benchmark. Đơn vị ms, median execution time từ `EXPLAIN (ANALYZE, BUFFERS)`. [Script](../database/tests/phase71_performance.sql) · [Query plans](test-evidence/phase-7.1/database-plans.json)

| Query | 100 | 1.000 | 10.000 |
| --- | ---: | ---: | ---: |
| Dashboard theo ngày | 0,073 | 0,181 | 1,296 |
| Box và distinct ảnh theo lớp | 0,130 | 0,665 | 5,295 |
| History phân trang theo tài khoản | 0,030 | 0,031 | 0,027 |
| History lọc lớp chính/phụ JSONB | 0,031 | 0,029 | 0,162 |
| Phản hồi lọc và phân trang | 0,075 | 0,474 | 0,118 |
| Tìm tên người dùng | 0,057 | 0,050 | 0,044 |

Ở 10.000 hàng, dashboard dùng index ngày/mode, History dùng index owner/time, phản hồi dùng index ngày và PK của prediction. Tìm tên quét 50 profile trong fixture. Bảng tạm phục vụ đo riêng SQL. Kiểm thử RLS chạy suite độc lập. Latency HTTP của Admin ở quy mô 10.000 và P95 SQL chưa đo. Kết quả hiện có không dẫn đến migration index.

## Frontend

Build Vite theo cùng lockfile. Dashboard/Recharts tách route riêng, Motion nạp animation qua import động, Leaf Inspector và Supabase SDK giữ các phần nạp riêng đã có. Giữ ảnh và Be Vietnam Pro.

| Chỉ số | Phase 6 | Phase 7.1 |
| --- | ---: | ---: |
| Entry minified | 647,29 kB | 563,71 kB |
| Entry gzip | 207,52 kB | 181,18 kB |
| Route Admin minified / gzip | 397,29 / 118,09 kB | 38,58 / 11,77 kB |
| Dashboard nạp riêng minified / gzip | — | 362,64 / 107,85 kB |
| Home JS decoded trong cửa sổ đo | 702.373 B | 656.165 B |
| Home LCP median | 268 ms | 248 ms |
| Home CLS median | 0,00199 | 0,00180 |

Production preview Chromium, 1.440 × 900, 5 context mới cho mỗi build, loopback, không throttle, reduced motion. Kết quả LCP dao động 212–336 ms trước và 200–416 ms sau. Chưa chạy Lighthouse/TBT. Vite vẫn cảnh báo entry trên 500 kB. [Mẫu đo trình duyệt](test-evidence/phase-7.1/frontend-preview.json)
