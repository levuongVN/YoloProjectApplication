# Bằng chứng Phase 7.2.2

- [PDF và JPEG mẫu ONNX thật](exports/) · [Kiểm tra PDF](pdf-verification.json) · [Kết quả xuất và signed URL retry](exports.json)
- [Avatar/RLS qua Storage và Mailpit](account.json) · [CSV theo bộ lọc](history-sample.csv) · [Số đo 1.203 hàng fixture](history.json)
- [Migration và kiểm thử hồi quy](regression.json) · [Hiệu năng trước và sau](../../PHASE_7_2_2.md#hiệu-năng)
- [Ảnh Desktop/Mobile](../../screenshots/phase-7.2.2/README.md)

PDF và JPEG khách dùng ảnh công khai đã được ghi nguồn trong [IMAGE_SOURCES](../../IMAGE_SOURCES.md) và [manifest Phase 7.2.1](../phase-7.2.1/fixture-manifest.json). PDF lịch sử dùng ID bản ghi fixture. CSV dùng một hàng dữ liệu tổng hợp để kiểm tra tiếng Việt, quoting và dấu chống formula injection. Những bản ghi thử trong PostgreSQL và Auth được runner dọn theo các ID fixture.
