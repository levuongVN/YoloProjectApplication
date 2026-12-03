# TomatoCare AI

Ứng dụng web hỗ trợ nhận diện bệnh trên lá cà chua từ model do chủ dự án tự huấn luyện. Monorepo hiện hoàn thành phạm vi Phase 1 và giao diện Phase 2; dữ liệu dự đoán đang là mô phỏng có gắn nhãn, chưa dùng model thật.

## Trạng thái môi trường đã kiểm tra

| Thành phần | Yêu cầu | Máy hiện tại | Trạng thái |
|---|---:|---:|---|
| Node.js | phiên bản được Vite hỗ trợ | 26.5.0 | Sẵn sàng |
| npm | đi cùng Node.js | 11.17.0 | Sẵn sàng |
| .NET SDK | 10 LTS | 9.0.305 | Cần cài .NET 10 trước Phase 3 |
| Python | 3.11+ khuyến nghị | 3.8.20 | Cần nâng cấp trước Phase 5 |
| Git | hiện đại | 2.51.1 | Sẵn sàng |

Khi kiểm tra ngày 04/12/2026, cổng 5173 đang được một tiến trình Node khác sử dụng; Vite sẽ tự chọn cổng kế tiếp nếu chạy mà không giải phóng cổng. Cổng 5080 và 8000 đang trống.

## Chạy giao diện

```bash
cd frontend
npm install
npm run dev
```

Mở URL do Vite in ra (thường là `http://localhost:5173`; có thể là `5174` nếu cổng mặc định đang bận).

Kiểm tra chất lượng:

```bash
cd frontend
npm run lint
npm run build
```

## Các service dự kiến

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5080` (scaffold tài liệu, cần .NET 10 để tạo project chính thức ở Phase 3)
- AI service: `http://127.0.0.1:8000` (hợp đồng và cấu hình mẫu, triển khai ở Phase 5)

## Cấu hình

Sao chép từng file `.env.example` thành `.env` trong đúng service. Frontend chỉ được nhận URL Supabase và publishable key; tuyệt đối không đưa secret/service-role key vào biến `VITE_*`. Backend sẽ dùng biến môi trường hoặc .NET User Secrets. File `.env.example` ở root chỉ là tài liệu tổng quan.

## Tài liệu

- [Kiến trúc](docs/ARCHITECTURE.md)
- [Database và ERD](docs/DATABASE.md)
- [API contract](docs/API.md)
- [Tích hợp AI](docs/AI_INTEGRATION.md)
- [Tiến độ](docs/TASKS.md)
- [Quyết định kỹ thuật](docs/DECISIONS.md)

## Giới hạn hiện tại

- Chưa kết nối Supabase, chưa có Auth/Storage/database thật.
- Chưa triển khai nghiệp vụ .NET và FastAPI.
- Chưa có `best.pt`; không có suy luận AI thật.
- Nội dung bệnh ở giao diện là dữ liệu minh họa được đánh dấu và cần được chuyên gia/nguồn đáng tin cậy duyệt trước production.

