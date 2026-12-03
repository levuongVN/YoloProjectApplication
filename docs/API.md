# REST API contract

Base URL local: `http://localhost:5080/api`. JSON dùng camelCase. Lỗi theo RFC 9457 Problem Details và thêm `traceId`, `errors` cho validation.

## Prediction

Phase 3 cung cấp Swagger ở `/swagger` trong Development. JWT được xác thực qua issuer, audience, chữ ký, expiry và UUID người dùng. API lấy quyền admin từ hồ sơ trong database.

### `POST /predictions`

`multipart/form-data`: `image` (JPEG/PNG/WebP, tối đa 5 MB), `saveResult` (bool, mặc định false). Auth tùy chọn. `saveResult=true` yêu cầu đăng nhập và consent.

Response `200`:

```json
{
  "id": null,
  "mode": "mock",
  "model": { "name": "Mock Tomato Leaf", "version": "mock-0.1", "taskType": "classification" },
  "prediction": { "className": "early_blight", "confidence": 0.87, "isLowConfidence": false },
  "topPredictions": [{ "className": "early_blight", "displayName": "Đốm vòng", "confidence": 0.87 }],
  "inferenceTimeMs": 148,
  "disease": null,
  "detections": []
}
```

`400` invalid image, `413` too large, `429` rate limited, `502/504` AI unavailable/timeout. Classification không trả bounding box giả.

Phase 3 giải mã JPEG, PNG và WebP tĩnh với giới hạn 20 MP. Kết quả mock qua API có `id=null` và `inferenceTimeMs=0`. `saveResult=true` trả 401 cho khách và 501 cho người dùng đã xác thực tới khi Storage được nối. Ngoài Development/Testing, nhận diện trả 503. 502/504 dùng ở phase gọi FastAPI.

Frontend dùng cùng schema runtime `frontend/src/types/prediction.ts` cho mock và API:

- `mode` là `mock` hoặc `model`. UI hiển thị nhãn dựa trên trường này.
- `prediction` là `null` khi dịch vụ xử lý xong nhưng không tìm thấy kết quả phù hợp. Khi `isLowConfidence=true`, màn hình hiện hướng dẫn chụp lại và ẩn thông tin bệnh.
- Confidence nằm trong `[0,1]`. `topPredictions` có tối đa ba mục và `displayName` là tùy chọn. `inferenceTimeMs` không âm.
- `disease` là `null` hoặc object gồm `displayNameVi`, `displayNameEn`, `description`, các mảng chuỗi `symptoms`, `causes`, `treatment`, `prevention` và `referenceSources` gồm `{ title, url }` với URL HTTP(S). Backend chỉ trả nội dung đã duyệt.
- Mỗi `detection` có dạng `{ className, confidence, box: [x1, y1, x2, y2] }` với tọa độ chuẩn hóa theo chiều rộng/chiều cao ảnh. UI Phase 2 hiển thị số vùng, giữ tọa độ để mở rộng lớp phủ trên ảnh sau khi tích hợp model.
- UI Phase 2 gửi `saveResult=false`. Hết thời gian chờ Axios sau 35 giây hoặc HTTP 504 được hiển thị dưới dạng timeout. Tệp xem trước thuộc trạng thái React và nằm ngoài JSON contract.

### Lịch sử

- `GET /predictions?page=1&pageSize=12&query=&diseaseId=&from=&to=`: auth, chỉ dữ liệu chính chủ.
- `GET /predictions/{id}`: auth + ownership/Admin.
- `DELETE /predictions/{id}`: auth + ownership/Admin; xóa cả object Storage theo transaction bù trừ.

Phase 3 lịch sử trả `hasStoredImage`. DELETE xử lý record không có ảnh và trả 501 cho record cần thao tác Storage.

## Disease

- `GET /diseases?query=&page=1&pageSize=12`: public, chỉ published. `GET /admin/diseases?query=&published=&page=1&pageSize=12` trả cả bản nháp cho Admin.
- `GET /diseases/{idOrClassName}`: public.
- `POST /admin/diseases`, `PUT /admin/diseases/{id}`, `DELETE /admin/diseases/{id}`: Admin. Publish yêu cầu ít nhất một nguồn HTTP(S). DELETE bỏ công khai để giữ lịch sử.

## Feedback, user, admin

- `POST /feedbacks`: auth; `{ predictionId, isCorrect, suggestedClass?, comment? }`.
- `GET /admin/feedbacks`: Admin, phân trang/lọc.
- `GET /users/me`, `PUT /users/me`: auth; DTO update không có role.
- `GET /admin/dashboard?period=30d`: Admin, hỗ trợ `7d`, `30d`, `90d`. Trả tổng số record đã lưu, chuỗi đếm theo ngày UTC và số lần theo class.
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

