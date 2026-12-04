# Tích hợp AI

React gửi multipart qua ASP.NET Core .NET 10. `IPredictionService` chọn `OnnxPredictionService` hoặc `MockPredictionService` theo cấu hình backend. ONNX Runtime CPU nạp YOLO26-M FP32 khi API khởi động và tái sử dụng session. Python phục vụ mục đích nghiên cứu và chạy reference độc lập.

Inference trả raw candidates đã lọc, chạy NMS và quy đổi sang bbox theo ảnh gốc. Ứng dụng chọn vùng ngoài Healthy có confidence cao nhất để tóm tắt. Nếu chỉ còn vùng Healthy, báo cáo hiển thị trạng thái lá khỏe cho vùng được phát hiện. Ảnh không có bbox đạt chính sách vẫn nhận báo cáo `mode=model` với danh sách rỗng.

Biến `VITE_PREDICTION_MODE` điều khiển nguồn gọi của trình duyệt. `Prediction__Mode` điều khiển bộ suy luận trên API. Readiness xác nhận phiên native đã nạp và warm-up. Báo cáo lưu cả model identity và detections để mở lại trực tiếp từ PostgreSQL và Storage.

- [Cài đặt, contract tensor và vận hành](ONNX_INTEGRATION.md)
- [Model card và thông số đánh giá offline](MODEL_CARD.md)
- [Kiểm thử tương đồng với Ultralytics](MODEL_PARITY_REPORT.md)
