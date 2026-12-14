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

`400` ảnh không hợp lệ, `413` quá dung lượng, `429` vượt rate limit hoặc `model_busy` khi hết slot ONNX. `503` kèm mã lỗi model (`model_missing`, `model_unreadable`, `model_checksum_invalid`, `model_tensor_mismatch`, `model_metadata_mismatch`, `model_runtime_unavailable`, `model_inference_failed`). `504 model_timeout` khi hết deadline inference. Classification trả mảng detections rỗng.

API giải mã JPEG, PNG và WebP tĩnh với giới hạn 20 MP. Mock qua API trả `id=null` và `inferenceTimeMs=0` ở bước xem trước. Trường `disease` lấy mục đã công khai theo class chuẩn hóa. Mã chưa ánh xạ hoặc chưa công khai trả `null`.

Frontend dùng cùng schema runtime `frontend/src/types/prediction.ts` cho mock và API:

- `mode` là `mock` hoặc `model`. UI hiển thị nhãn dựa trên trường này.
- `prediction` là `null` khi dịch vụ xử lý xong nhưng không tìm thấy kết quả phù hợp. Khi `isLowConfidence=true`, màn hình hiện hướng dẫn chụp lại và ẩn thông tin bệnh.
- Confidence nằm trong `[0,1]`. `topPredictions` có tối đa ba mục và `displayName` là tùy chọn. `inferenceTimeMs` không âm.
- `disease` là `null` hoặc object gồm `displayNameVi`, `displayNameEn`, `description`, các mảng chuỗi `symptoms`, `causes`, `treatment`, `prevention` và `referenceSources` gồm `{ title, url }` với URL HTTP(S). Backend chỉ trả nội dung đã duyệt.
- YOLO26-M trả `mode=model`, `model={name:"YOLO26-M",version:"fp32-500087cc5768",taskType:"detection"}`, `imageWidth` và `imageHeight` sau khi định hướng EXIF. `inferenceTimeMs` chỉ đo native ONNX run. Lịch sử dùng mili giây nguyên.
- Mỗi detection có `classId` (0–8), `className` chuẩn, `confidence`, `box: [x1, y1, x2, y2]`, cùng `displayNameVi` và `category`. Tọa độ chuẩn hóa [0,1] theo ảnh gốc đã định hướng, điểm gốc trên trái. Tối đa 300 bbox.
- Summary chọn vùng ngoài Healthy có confidence cao nhất, hoặc vùng Healthy cao nhất nếu chỉ có lớp Healthy. `topPredictions` gồm tối đa ba lớp khác nhau, lấy confidence cao nhất của từng lớp. Nếu không phát hiện vùng đạt ngưỡng, cả hai mảng rỗng, `prediction` và `disease` là null, mode vẫn là model.
- Các field bổ sung là tùy chọn trong báo cáo cũ. Frontend kiểm tra shape và kích thước ảnh trước khi gắn lớp phủ.
- UI gửi `saveResult=false`. Hết thời gian chờ Axios sau 40 giây hoặc HTTP 504 được hiển thị dưới dạng timeout. Tệp xem trước thuộc trạng thái React.

### `POST /predictions/save`

Auth bắt buộc. `multipart/form-data`: gửi lại `image`, `intent` và `receipt` cùng phiên. API kiểm chữ ký, thời hạn và hash của ảnh. Giới hạn receipt là 128 KiB, ảnh 5 MiB, tổng request 6 MiB. Phiếu lưu đầy đủ tối đa 300 detections. HTTP 200 trả `{ id }` sau khi ảnh và kết quả đã lưu, bao gồm retry. HTTP 400 trả `receipt_expired` với phiếu quá hạn hoặc `receipt_invalid` với phiếu không hợp lệ. Ảnh sai cũng trả 400. Phiếu đã dùng rồi xóa hoặc trùng khác chủ trả 409 `receipt_unavailable`. Nếu thao tác đang giữ khóa, API trả 423 `save_in_progress`. Storage gián đoạn trả 503 `save_unavailable` và có thể thử lại.

### Lịch sử

- `GET /predictions?page=1&pageSize=12&query=&mode=&diseaseId=&from=&to=`: auth, chỉ dữ liệu chính chủ. `query` tìm theo tên hoặc mã lớp của kết quả chính. `diseaseId` lọc theo mục danh mục được lưu trên kết quả hoặc lớp của bất kỳ vùng đã lưu nào khi mục danh mục đó đang công khai. Bộ lọc áp dụng trên server trước khi đếm và phân trang. Ngày lọc chuyển thành mốc UTC. Mỗi dòng có `hasStoredImage`, `mode`, `diseaseName`, `modelVersion`, `status`, `taskType`, `diseaseCategory` và cờ `isLowConfidence` đã lưu từ backend.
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
- `GET /health`: HTTP 200 khi API đang chạy. Các trường `predictionMode`, `modelLoaded`, `modelReady`, `model` và `failureCode` phân biệt readiness của ONNX với liveness của API.

Các danh sách phân trang trả `{ items, page, pageSize, total }` với `pageSize` tối đa 100.

## Chi tiết quản trị Phase 6

- `GET /admin/dashboard` nhận `period=7d|30d|90d` và `mode=model|mock` hoặc bỏ trống. `totalUsers`, `totalFeedback`, `totalDiseases`, `allSavedImages`, `byMode` là toàn thời gian. `totalPredictions` giữ tương thích và áp dụng mode toàn thời gian. `periodSavedImages`, `periodBoxes`, `byDay`, `byClass`, `byDetectionClass` dùng cùng khoảng UTC và mode. `byClass` dựa trên lớp chính. Mỗi mục `byDetectionClass` có `images` distinct và `boxes`. `feedbackByCorrectness` lọc ngày gửi UTC và mode của ảnh hoàn tất.
- `GET /admin/users` nhận `query` theo tên hoặc UUID và `role=admin|user`. `GET /admin/feedbacks` nhận `isCorrect`, `mode`, `query`, `from` bao gồm và `to` loại trừ. Phản hồi quản trị thêm `predictedClass`, `modelVersion` và `mode`.
- `GET /admin/diseases` hỗ trợ `published`, `category` và `supported`. DTO mục bệnh thêm `updatedAt` và `modelSupported`. Đổi class key chính thức trả 409 `class_locked`. DELETE thực hiện unpublish.
- `GET /admin/system` trả readiness, artifact, mapping và dữ liệu offline. Kết quả `checks.database`, `checks.auth`, `checks.storage` có `status`, `checkedAt` (UTC), `responseTimeMs` và `failureCode`. Trạng thái gồm `available`, `unavailable`, `not_checked`. `?probe=false` lấy metadata/readiness và trả `not_checked` cho các probe mạng. Các route Admin yêu cầu JWT hợp lệ và profile có role `admin`.
- `GET /admin/models/official` trả bản ghi theo tên và phiên bản chính thức độc lập với pagination. Khi registry thiếu bản ghi, trả HTTP 204.
- `GET /admin/feedbacks` trả `predictedLabel` và `suggestedLabel` nullable từ catalog, kể cả mục đã ngừng công khai. Tìm kiếm khớp ghi chú, mã lớp và tên tiếng Việt/Anh.
- Thay đổi nhóm Khỏe mạnh của lớp Healthy hoặc gán nhóm này cho lớp khác trả HTTP 409 với mã `healthy_category_locked`.

## Timeout Storage closeout

Các request HTTP của backend tới private Storage có thời hạn 10 giây. Timeout hoặc lỗi kết nối trả 503 ở luồng lưu, xóa hoặc tạo signed URL. Retry vẫn dùng receipt và trạng thái pending/deleting đã ghi trong PostgreSQL.

## Health container

- `GET /api/health/live` trả HTTP 200 khi process API phục vụ request.
- `GET /api/health/ready` trả HTTP 200 lúc ONNX warm-up thành công. HTTP 503 biểu thị model chưa sẵn sàng, kèm thông tin health và `failureCode` nếu có.
- `GET /api/health` tiếp tục trả schema health đã dùng ở Phase 7.1.
- Trong Docker, browser gọi API cùng origin. Nginx đáp ứng `GET /healthz` riêng cho proxy.

## Chuẩn bị ảnh trên frontend Phase 7.2.1

Cảnh báo chất lượng chạy trong trình duyệt và không nằm trong schema response hoặc receipt. Frontend gửi nguyên byte của ảnh hợp lệ. Với JPEG vượt giới hạn phù hợp, frontend định hướng EXIF và chuẩn hóa ảnh trước preview. Multipart predict và save dùng cùng File đã hiển thị. Backend vẫn xác thực định dạng, giới hạn byte/pixel và kiểm tra receipt hash trước khi lưu. [Kiểm thử chất lượng ảnh](AI_INPUT_QUALITY_REPORT.md)

## Dữ liệu cá nhân Phase 7.2.2

- `PUT /api/predictions/{id}/metadata` chỉ nhận `title` (tối đa 120 ký tự) và `personalNote` (tối đa 1.000). Dùng `null` hoặc chuỗi trắng để xóa nội dung. Chỉ sửa bản ghi completed của chủ sở hữu. Lịch sử, chi tiết của chủ và report trả hai trường này. Chi tiết kỹ thuật Admin trả chúng là null đối với ảnh của tài khoản khác.
- `GET /api/predictions/export` yêu cầu chủ thể xác thực và dùng cùng bộ lọc query/mode/diseaseId/from/to với lịch sử. Tệp CSV UTF-8 BOM chứa tối đa 1.000 kết quả mới nhất. Header `X-History-Export-Truncated` báo nếu còn dữ liệu. CSV không chứa URL Storage hay thông tin xác thực.
- `PUT /api/users/me` vẫn cập nhật họ tên. API từ chối gán URL avatar mới. Avatar dùng bucket private riêng với RLS owner-only. Đổi email đi qua Auth SDK và callback hiện có.

PDF và ảnh xuất tạo trong trình duyệt. Với lịch sử, API ký ảnh đúng chủ qua endpoint hiện có.

## Trạng thái phiên tài khoản

Backend PostgreSQL đối chiếu `session_id` của JWT với identity, trạng thái hồ sơ và phiên Supabase trước khi xử lý request đã xác thực. Trạng thái tài khoản hoặc phiên không còn hoạt động trả 403. Lỗi DB tại cổng xác minh trả 503. JWT còn hạn vẫn có thể bị từ chối sau ban hoặc logout. Cần chạy migration 7.2.2a trước khi khởi chạy Backend mới. API xóa toàn bộ tài khoản đang BLOCKED. [Báo cáo kiểm thử](ACCOUNT_LIFECYCLE_TEST_REPORT.md)
