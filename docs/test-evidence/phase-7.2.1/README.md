# Bằng chứng Phase 7.2.1

- [Baseline](baseline.json) và [hồi quy](regression.json).
- [Manifest và giấy phép ảnh](fixture-manifest.json), [kết quả ONNX thật](out-of-domain.json) và [số đo chất lượng sau decode](quality-metrics.json).
- [Nhất quán byte ảnh, receipt, box, lịch sử và private Storage](receipt-image-regression.json).
- [Ảnh chụp](../../screenshots/phase-7.2.1/README.md).

Fixture tải từ nguồn công khai hoặc tạo từ ảnh công khai. Ảnh chính thức được ghi tại [Model card](../../MODEL_CARD.md). Cổng 5089 của runner OOD chỉ dành cho ONNX và demo database trên loopback. Smoke receipt dùng stack Supabase fixture cổng 55401/55402 cùng Docker frontend cổng 5196. Thông tin xác thực của fixture do môi trường cung cấp, bản ghi chỉ chứa kết quả kỹ thuật.
