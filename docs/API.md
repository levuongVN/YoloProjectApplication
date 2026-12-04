# REST API contract

Base URL local: `http://localhost:5080/api`. JSON dùng camelCase. Lỗi theo RFC 9457 Problem Details và thêm `traceId`, `errors` cho validation.

## Prediction

Phase 3 cung cấp Swagger ở `/swagger` trong Development. JWT được xác thực qua issuer, audience, chữ ký, expiry và UUID người dùng. API lấy quyền admin từ hồ sơ trong database.

### `POST /predictions`

`multipart/form-data`: `image` (JPEG/PNG/WebP, tối đa 5 MiB), `intent` (UUID ngẫu nhiên giữ trong phiên, tùy chọn) và `saveResult=false`. Auth tùy chọn. Khi Supabase đã được cấu hình và client gửi intent, API trả thêm `receipt`. Trường `saveResult=true` thuộc luồng cũ. API trả 401 với khách, 501 trong demo hoặc 400 kèm hướng dẫn xác nhận lưu ở chế độ Supabase.

Response `200`:

```json
{
  "id": null,
  "mode": "mock",
  "model": { "name": "Mock Tomato Leaf", "version": "mock-0.3", "taskType": "classification" },
  "prediction": { "className": "early_blight", "confidence": 0.87, "isLowConfidence": false },
  "topPredictions": [{ "className": "early_blight", "displayName": "Đốm vòng", "confidence": 0.87 }],
  "inferenceTimeMs": 0,
  "disease": null,
  "detections": []
}
```

`400` invalid image, `413` too large, `429` rate limited, `502/504` AI unavailable/timeout. Classification không trả bounding box giả.

API giải mã JPEG, PNG và WebP tĩnh với giới hạn 20 MP. Mock qua API trả `id=null` và `inferenceTimeMs=0` ở bước xem trước. Trường `disease` lấy mục đã công khai theo class chuẩn hóa. Mã chưa ánh xạ hoặc chưa công khai trả `null`.

Frontend dùng cùng schema runtime `frontend/src/types/prediction.ts` cho mock và API:

- `mode` là `mock` hoặc `model`. UI hiển thị nhãn dựa trên trường này.
- `prediction` là `null` khi dịch vụ xử lý xong nhưng không tìm thấy kết quả phù hợp. Khi `isLowConfidence=true`, màn hình hiện hướng dẫn chụp lại và ẩn thông tin bệnh.
- Confidence nằm trong `[0,1]`. `topPredictions` có tối đa ba mục và `displayName` là tùy chọn. `inferenceTimeMs` không âm.
- `disease` là `null` hoặc object gồm `displayNameVi`, `displayNameEn`, `description`, các mảng chuỗi `symptoms`, `causes`, `treatment`, `prevention` và `referenceSources` gồm `{ title, url }` với URL HTTP(S). Backend chỉ trả nội dung đã duyệt.
- Mỗi `detection` có dạng `{ className, confidence, box: [x1, y1, x2, y2] }` với tọa độ chuẩn hóa theo chiều rộng/chiều cao ảnh. UI Phase 2 hiển thị số vùng, giữ tọa độ để mở rộng lớp phủ trên ảnh sau khi tích hợp model.
- UI gửi `saveResult=false`. Hết thời gian chờ Axios sau 40 giây hoặc HTTP 504 được hiển thị dưới dạng timeout. Tệp xem trước thuộc trạng thái React.

### `POST /predictions/save`

Auth bắt buộc. `multipart/form-data`: gửi lại `image`, `intent` và `receipt` cùng phiên. API kiểm chữ ký, thời hạn và hash của ảnh. HTTP 200 trả `{ id }` sau khi ảnh và kết quả đã lưu, bao gồm retry. HTTP 400 trả `receipt_expired` với phiếu quá hạn hoặc `receipt_invalid` với phiếu không hợp lệ. Ảnh sai cũng trả 400. Phiếu đã dùng rồi xóa hoặc trùng khác chủ trả 409 `receipt_unavailable`. Nếu thao tác đang giữ khóa, API trả 423 `save_in_progress`. Storage gián đoạn trả 503 `save_unavailable` và có thể thử lại.

### Lịch sử

- `GET /predictions?page=1&pageSize=12&query=&mode=&diseaseId=&from=&to=`: auth, chỉ dữ liệu chính chủ. `query` tìm tên bệnh hoặc mã lớp. Ngày lọc chuyển thành mốc UTC. Mỗi dòng có `hasStoredImage`, `mode`, `diseaseName`, `modelVersion`, `status` và `isLowConfidence` đã lưu từ backend.
- `GET /predictions/{id}`: metadata cho chính chủ hoặc admin.
- `GET /predictions/{id}/report`: chính chủ, trả `{ item, result, feedback }` để mở lại báo cáo.
- `GET /predictions/{id}/image`: chính chủ, HTTP 200 trả `{ url, expiresIn: 120 }`. URL có thời hạn ngắn.
- `DELETE /predictions/{id}`: chính chủ. HTTP 204 sau khi xóa ảnh, kết quả và phản hồi. Có thể thử lại nếu Storage gián đoạn.

## Disease

- `GET /diseases?query=&page=1&pageSize=12`: public, chỉ published. `GET /admin/diseases?query=&published=&page=1&pageSize=12` trả cả bản nháp cho Admin.
- `GET /diseases/{idOrClassName}`: public.
- Mỗi mục có `category` (`fungal|oomycete|bacterial|viral|healthy|pest|other`) và mảng `conditions`.
- `POST /admin/diseases`, `PUT /admin/diseases/{id}`, `DELETE /admin/diseases/{id}`: Admin. Publish yêu cầu ít nhất một nguồn HTTP(S). DELETE bỏ công khai để giữ lịch sử.

## Feedback, user, admin

- `POST /feedbacks`: auth, prediction đã lưu thuộc chính chủ; `{ predictionId, isCorrect, suggestedClass?, comment? }`. Một phản hồi mỗi kết quả, gửi trùng trả 409.
- `PUT /feedbacks/{predictionId}`: chính chủ cập nhật phản hồi đã có bằng `{ isCorrect, suggestedClass?, comment? }`.
- `suggestedClass` nhận mã của mục đang công khai hoặc `null` khi chưa xác định. Nếu mục ngừng công khai, API trả HTTP 400 với `code=suggestion_unavailable`.
- `GET /admin/feedbacks`: Admin, phân trang/lọc.
- `GET /users/me`, `PUT /users/me`: auth; DTO update không có role.
- `GET /admin/dashboard?period=30d&mode=mock`: Admin, hỗ trợ `7d`, `30d`, `90d`. `mode` tùy chọn. Trả tổng số kết quả đã lưu, chuỗi đếm theo ngày UTC, số lần theo class và phân bố mock/model trong `byMode`.
- `GET /admin/users`, `GET /admin/models`: Admin.
- `GET /health`: liveness của API; không lộ secret.

## AI service nội bộ

Các danh sách API phân trang trả `{ items, page, pageSize, total }`, với `pageSize` tối đa 100.

- `GET /health`
- `GET /model/info`
- `POST /predict` multipart field `image`

Response chuẩn:

```json
{
  "model_name": "string",
  "model_version": "string",
  "task_type": "classification",
  "predicted_class": "string",
  "confidence": 0.87,
  "top_predictions": [{ "class_name": "string", "confidence": 0.87 }],
  "inference_time_ms": 148,
  "detections": []
}
```

API phải có `X-Correlation-ID`, cancellation token, timeout cấu hình và không public AI service ra Internet.

