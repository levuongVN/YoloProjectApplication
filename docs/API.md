# REST API contract

Base URL local: `http://localhost:5080/api`. JSON dùng camelCase. Lỗi theo RFC 9457 Problem Details và thêm `traceId`, `errors` cho validation.

## Prediction

### `POST /predictions`

`multipart/form-data`: `image` (JPEG/PNG/WebP, tối đa 5 MB), `saveResult` (bool, mặc định false). Auth tùy chọn. `saveResult=true` yêu cầu đăng nhập và consent.

Response `200`:

```json
{
  "id": null,
  "mode": "mock",
  "model": { "name": "Mock Tomato Leaf", "version": "mock-0.1", "taskType": "classification" },
  "prediction": { "className": "early_blight", "confidence": 0.87, "isLowConfidence": false },
  "topPredictions": [{ "className": "early_blight", "confidence": 0.87 }],
  "inferenceTimeMs": 148,
  "disease": null,
  "detections": []
}
```

`400` invalid image, `413` too large, `429` rate limited, `502/504` AI unavailable/timeout. Classification không trả bounding box giả.

### Lịch sử

- `GET /predictions?page=1&pageSize=12&query=&diseaseId=&from=&to=`: auth, chỉ dữ liệu chính chủ.
- `GET /predictions/{id}`: auth + ownership/Admin.
- `DELETE /predictions/{id}`: auth + ownership/Admin; xóa cả object Storage theo transaction bù trừ.

## Disease

- `GET /diseases?query=&status=&page=1&pageSize=12`: public, chỉ published.
- `GET /diseases/{idOrClassName}`: public.
- `POST /admin/diseases`, `PUT /admin/diseases/{id}`, `DELETE /admin/diseases/{id}`: Admin; delete bị chặn nếu phá lịch sử, ưu tiên unpublish.

## Feedback, user, admin

- `POST /feedbacks`: auth; `{ predictionId, isCorrect, suggestedClass?, comment? }`.
- `GET /admin/feedbacks`: Admin, phân trang/lọc.
- `GET /users/me`, `PUT /users/me`: auth; DTO update không có role.
- `GET /admin/dashboard?period=30d`: Admin; số liệu thật từ DB.
- `GET /admin/users`, `GET /admin/models`: Admin.
- `GET /health`: liveness của API; không lộ secret.

## AI service nội bộ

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

