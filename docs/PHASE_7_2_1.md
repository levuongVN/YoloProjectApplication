# Phase 7.2.1 · Chất lượng ảnh và độ tin cậy

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

## Summary

Checkpoint gồm audit 7.2.0 và triển khai 7.2.1 trên baseline `c9c3a5daf19bcf3a8bd7cd55432396105b45a718`. Ảnh lỗi hiển thị lý do rõ ràng. Ảnh mờ, quá tối, quá sáng, thiếu chi tiết hoặc độ phân giải thấp có cảnh báo và vẫn gửi được theo lựa chọn người dùng. Ảnh JPEG vượt giới hạn phù hợp được tối ưu trước preview. Cùng một File phục vụ preview, inference, receipt và lưu ảnh. Kết quả không có vùng phù hợp nhắc rằng hệ thống chưa đủ thông tin để đánh giá sức khỏe cây.

- **AI-01 IMPLEMENTED** · Cảnh báo theo kích thước, độ chói, tương phản và Laplacian. Các ngưỡng Vite có số đo đối chiếu và giới hạn cụ thể.
- **AI-02 IMPLEMENTED** · 14 ảnh qua ONNX thật, 9 ảnh không có detection, 0/6 ảnh ngoài phạm vi có box. Tập nhỏ, có nguồn và ghi lại toàn bộ box/confidence.
- **AI-03 IMPLEMENTED** · JPEG quá giới hạn trong phạm vi hỗ trợ được xoay theo EXIF và chuẩn hóa nhất quán. HEIC/HEIF **OUT_OF_SCOPE cho triển khai** tại checkpoint vì chưa có giải pháp nhẹ đã kiểm chứng. UI hướng dẫn JPEG.
- **AI-04 IMPLEMENTED** · Kiểm tra trạng thái một/nhiều lớp, Healthy, mixed, no detection, chất lượng thấp, 503, 504 và 429 model busy. Confidence là điểm dành cho vùng ảnh, không dùng để ước lượng tình trạng của cả cây.
- **AI-05 PARTIAL** · Chromium, Firefox, WebKit có kiểm thử camera file picker và viewport. Android/iPhone vật lý **NOT TESTED**.

[Audit baseline](PRE_DEPLOYMENT_AUDIT.md) · [Báo cáo chất lượng và checklist thiết bị](AI_INPUT_QUALITY_REPORT.md) · [Bộ ảnh ngoài phạm vi](OUT_OF_DOMAIN_TEST_REPORT.md)

## Implementation

- Frontend thay đổi ở [Detect](../frontend/src/pages/DetectPage.tsx), [Result](../frontend/src/pages/ResultPage.tsx), [LocalImage](../frontend/src/components/ui/LocalImage.tsx), [map lỗi API](../frontend/src/services/predictionService.ts) và [session type](../frontend/src/types/prediction.ts).
- Thêm [chuẩn bị ảnh](../frontend/src/features/prediction/prepareImageUpload.ts), [phân tích ảnh](../frontend/src/features/prediction/imageQuality.ts), [thông báo chất lượng](../frontend/src/features/prediction/ImageQualityNotice.tsx), [unit](../frontend/src/features/prediction/imageQuality.test.ts), [E2E](../frontend/e2e/image-quality.spec.ts), runner và bằng chứng.
- API dự đoán/lưu, schema Auth/RLS và file model dùng path hiện tại. Không có migration, endpoint, package hoặc tài nguyên Cloud mới. SHA-256 model kiểm lại là `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248`.

## Verification

| Hạng mục | Kết quả |
| --- | --- |
| Frontend | `npm ci` baseline PASS. `npm run lint` và `npm run build` PASS. Vitest 13/13. |
| Browser | `npm run test:e2e` Chromium 31/31. `npx playwright test e2e/image-quality.spec.ts --browser=all --workers=3` 18/18 trên ba engine. |
| Backend | Locked restore, Release build PASS. XUnit 36/36 bài thường. Hai bài benchmark/parity opt-in SKIPPED trong lượt xUnit mặc định. |
| Docker | Frontend production build và readiness ONNX qua Nginx PASS. Stage test dùng backend local hiện có. |
| Ảnh ngoài phạm vi | Runner loopback gọi ONNX thật với 14 ảnh, HTTP 200 cả 14. |
| Receipt / private Storage | JPEG EXIF 6 từ 6.712.994 xuống 408.588 byte. Box lệch < 1 px so với overlay. Predict/save/report/private object HTTP 200. Preview và ảnh private trùng byte, một inference. |
| Smoke ONNX hồi quy | Ảnh thật, nhóm box, pan, lọc lịch sử theo lớp phụ, lưu, cách ly tài khoản, feedback và xóa PASS trên stack Supabase fixture. |
| Android và iPhone vật lý | NOT TESTED. |

Khắc phục các vấn đề của harness trong lượt chạy lại. Đo box có tính vùng contain. Playwright WebKit đọc file ở bước gửi FormData vì DevTools không cung cấp file part đáng tin cậy. Smoke thật kiểm tra lại chuỗi byte dựa trên receipt và private Storage. Các bài kiểm tra ứng dụng và mapping lỗi giữ nguyên điều kiện.

Canvas chất lượng sau decode P95 từ 3,73 đến 6,65 ms theo engine headless. Chunk Detect tăng 2,14 kB gzip. Cảnh báo bundle >500 kB đã xuất hiện ở baseline. [Bằng chứng và đường dẫn chạy lại](test-evidence/phase-7.2.1/README.md) · [Screenshots](screenshots/phase-7.2.1/README.md)

## Risks và điểm dừng

Ảnh nền phức tạp và ảnh có chủ thể nhỏ có thể nhận cảnh báo thiếu chi tiết. Các biến thể JPEG được đo về góc xoay, box và tính nhất quán byte. Chưa có kiểm chứng nông học về chi tiết triệu chứng sau nén. Bộ ảnh OOD có sáu đối chứng ngoài phạm vi nên chưa thể suy ra tỷ lệ false positive tổng quát. Hoàn tất checklist camera trên thiết bị thật trước khi đánh dấu AI-05 đạt.

Dừng ở 7.2.1 để chủ dự án review. Thay đổi hiện ở worktree trên baseline đã ghi. 7.2.2, 7.2.3, 7.2.4 và Cloud chờ phạm vi được phê duyệt.
