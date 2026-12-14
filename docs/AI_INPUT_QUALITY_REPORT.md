# Phase 7.2.1 · Chất lượng ảnh đầu vào

## Ảnh hợp lệ, ảnh cần cảnh báo và ảnh không hợp lệ

Ảnh dùng để nhận diện vẫn đi qua xác thực server cho JPEG, PNG hoặc WebP tĩnh, giải mã hợp lệ, tối đa 5 MiB và 20 MP. Frontend chặn file rỗng, dấu hiệu không khớp định dạng, không giải mã được và ảnh không thể đưa về giới hạn. Hiện có thông báo riêng cho HEIC/HEIF cùng hướng dẫn chuyển sang JPEG. Ảnh có thể thiếu nét, thiếu sáng, quá sáng, thiếu chi tiết hoặc kích thước nhỏ vẫn nhận diện được sau khi người dùng đọc cảnh báo và bấm nút.

Phép đo chất lượng diễn ra trong trình duyệt sau khi preview giải mã xong. Lấy ảnh mẫu có cạnh dài tối đa 256 pixel, giữ tỷ lệ, chuyển sang độ chói Rec.709 rồi tính trung bình, độ lệch chuẩn và phương sai Laplacian bốn láng giềng. Bỏ viền khi tính Laplacian, bỏ kiểm tra mờ khi mẫu quá hẹp hoặc tương phản thấp. Kênh alpha được compositing trên nền trắng để đo. Kết quả chỉ nằm trong phiên UI. Khi không thể đọc pixels từ canvas, trình duyệt vẫn có thể cảnh báo dựa vào kích thước.

| Cảnh báo | Ngưỡng mặc định | Biến cấu hình frontend |
| --- | --- | --- |
| Độ phân giải thấp | Cạnh ngắn < 320 px | `VITE_IMAGE_QUALITY_MIN_SHORT_EDGE` |
| Tối | Trung bình độ chói < 48/255 | `VITE_IMAGE_QUALITY_MIN_BRIGHTNESS` |
| Sáng | Trung bình độ chói > 220/255 | `VITE_IMAGE_QUALITY_MAX_BRIGHTNESS` |
| Ít chi tiết tương phản | Độ lệch chuẩn < 18 | `VITE_IMAGE_QUALITY_MIN_CONTRAST` |
| Có thể mờ | Phương sai Laplacian < 75, sau khi qua điều kiện kích thước mẫu và tương phản | `VITE_IMAGE_QUALITY_MIN_LAPLACIAN` |

Cấu hình theo lần build Vite bằng [file mẫu](../frontend/.env.example). Đây là ngưỡng kinh nghiệm được kiểm tra trên bộ ảnh nhỏ. Nền chiếm nhiều diện tích, lá đồng màu hoặc đèn phía sau có thể làm cảnh báo khác với đánh giá của người dùng. Không liên hệ ngưỡng chất lượng với confidence của model. [Canvas xuất Blob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)

## Kết quả đo trên fixture

Dùng 14 ảnh có nguồn, gồm ảnh thực và các biến thể trên ảnh lá mốc sương. Trên Chromium, ảnh mờ có phương sai Laplacian 3,0, ảnh tối có độ chói 26,0, ảnh tăng sáng có độ chói 249,6 và ảnh phẳng có độ lệch chuẩn 4,9. Ảnh thu nhỏ báo độ phân giải. Ba ảnh lá gốc vượt các ngưỡng. Các engine có thể nội suy canvas khác nhau. [Đo từng ảnh và từng engine](test-evidence/phase-7.2.1/quality-metrics.json)

| Engine macOS headless | Mẫu thời gian | Median / P95 phân tích sau decode |
| --- | ---: | ---: |
| Chromium 159 | 168 | 1,6 / 3,73 ms |
| Firefox 159 | 168 | 1,0 / 4,0 ms |
| WebKit 27.2 | 168 | 1,0 / 6,65 ms |

Thời gian gồm vẽ canvas, đọc pixels và tính chỉ số sau khi ảnh giải mã. Không gồm thời gian mở camera, giải mã, chuẩn hóa JPEG, upload hay inference. Lượt build local ghi chunk Detect từ 4,56 lên 6,70 kB gzip. Chunk gốc được làm tròn cùng 181,19 kB gzip, không thêm dependency. Đo trên desktop để so chi phí cục bộ. Benchmark thiết bị thật và gate hiệu năng toàn ứng dụng thuộc bước sau.

## Chuẩn hóa JPEG và bảo toàn receipt

Ảnh đủ điều kiện giữ nguyên File. Với JPEG vượt giới hạn byte hoặc 20 MP, trình duyệt có thể thu nhỏ nếu JPEG giải mã được, không quá 24 MiB và 32 MP. Cạnh dài đầu ra tối đa 2.560 px, giữ tỷ lệ và hướng EXIF. Bắt đầu chất lượng encoder 0,92, giảm một lần xuống 0,84 khi cần đạt giới hạn byte. Nếu vẫn vượt hoặc trình duyệt không hỗ trợ, yêu cầu người dùng chọn ảnh khác. PNG/WebP không được tự chuyển mã. [Định hướng EXIF trong createImageBitmap](https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap)

Bài smoke tạo ảnh thử EXIF 6 kích thước 6.712.994 byte từ ảnh công khai có sẵn, chuẩn hóa thành 408.588 byte ở 1.706 × 2.560 px. Backend ONNX thật trả một box. Sai lệch overlay với tọa độ API nhỏ hơn 1 px. Receipt và báo cáo đều trả 200, ảnh private tải về trùng byte với preview và chỉ có một request inference. Bài này xác nhận luồng kỹ thuật, không đo độ bảo toàn triệu chứng theo chuẩn nông học. [Bằng chứng receipt và box](test-evidence/phase-7.2.1/receipt-image-regression.json)

## Camera và kiểm thử thiết bị thật

Chromium, Firefox và WebKit đã qua ca file picker từ nút **Chụp ảnh**, upload, EXIF, lỗi HEIC/ảnh hỏng, 503 model unavailable, 504 timeout và 429 model busy. Các ca dùng file fixture ở viewport 390 px khi kiểm tra camera, không khởi động camera vật lý.

Trên mỗi thiết bị **Android Chrome** và **iPhone Safari**, dùng origin HTTPS thử nghiệm được tin cậy. Checklist hiện **NOT TESTED** trên thiết bị thật.

- Bấm Chụp ảnh, kiểm tra lời nhắc hệ điều hành, từ chối quyền và thử lại.
- Chụp ảnh dọc và ngang từ camera sau. Kiểm tra xoay thiết bị, preview và box ở rìa ảnh.
- Chọn JPEG thật dung lượng lớn từ thư viện. Xác nhận thông báo tối ưu, ảnh đúng tỷ lệ và box trong preview/kết quả/lịch sử.
- Thử ảnh HEIC, ảnh tối, ảnh mờ, ảnh nhỏ và ảnh rõ. Xác nhận từng trạng thái và thao tác tiếp tục.
- Kiểm tra mạng chậm, đóng màn hình chụp và đổi ảnh giữa hai lần chọn. Kiểm tra nút gửi, thông báo lỗi và khả năng thử lại.

Ảnh lưu được dùng trong inference. Hệ thống giữ định dạng JPEG đầu ra và orientation trong pixel. Thư viện HEIC/HEIF chưa được bổ sung vì chưa có luồng nhẹ được kiểm chứng trên các thiết bị mục tiêu.
