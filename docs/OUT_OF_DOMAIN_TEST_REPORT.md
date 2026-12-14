# Phase 7.2.1 · Kiểm thử hình ảnh ngoài phạm vi

YOLO26-M FP32 chạy qua HTTP trên Docker Linux ARM64, với demo database và ONNX Runtime CPU. Mọi request trả HTTP 200 ở chế độ `model`. Readiness báo đúng artifact `fp32-500087cc5768`. Dùng ngưỡng confidence > 0,50, NMS 0,50 và mapping 9 lớp đã nghiệm thu.

Đã chạy **14 ảnh**, trong đó **6 ảnh ngoài phạm vi tác vụ** và **8 ảnh có lá cà chua**, kể cả các bản biến đổi chất lượng. **9/14 ảnh không có detection**, gồm toàn bộ 6 ảnh ngoài phạm vi và 3 ảnh lá cà chua đã làm mờ, tăng sáng hoặc giảm tương phản. **0/6 ảnh ngoài phạm vi có box**, nên không có confidence false positive để liệt kê cho lượt thử này. Nhãn chủ thể được rà soát bằng ảnh, không suy ra từ output model.

| Mẫu | Nhóm | Box | Confidence cao nhất |
| --- | --- | ---: | ---: |
| healthy | Lá cà chua khỏe, nhiều lá chồng nhau | 5 | 0,9385 |
| late | Lá cà chua có triệu chứng mốc sương | 2 | 0,9287 |
| curl | Nhiều lá, nền phức tạp | 18 | 0,8934 |
| maple | Lá phong | 0 | — |
| flower-fruit | Hoa và quả non là chủ thể | 0 | — |
| mountains | Phong cảnh | 0 | — |
| coffee | Đồ vật | 0 | — |
| black, white | Hai ảnh nền trơn tổng hợp | 0 mỗi ảnh | — |
| blur | Lá làm mờ | 0 | — |
| dark | Lá giảm sáng | 2 | 0,9000 |
| bright | Lá tăng sáng | 0 | — |
| flat | Lá giảm tương phản | 0 | — |
| low-resolution | Lá thu nhỏ | 1 | 0,6546 |

Confidence đi cùng lớp và box cụ thể trong dữ liệu thô. Ví dụ `late` có một box Healthy khoảng 0,9287 và một box Late Blight khoảng 0,6200. `dark` vẫn phát hiện được hai vùng. Đây là lý do cảnh báo chất lượng cho phép người dùng tiếp tục. [Response rút gọn theo ảnh](test-evidence/phase-7.2.1/out-of-domain.json)

## Nguồn và giấy phép

Bộ ảnh dùng kiểm thử chức năng, tách khỏi thống kê tập Test nghiên cứu. Các mẫu `healthy`, `late`, `curl` tái sử dụng ảnh có ghi tác giả và giấy phép trong dự án. Các bản blur, dark, bright, flat và low-resolution biến đổi từ ảnh CC0 của Scot Nelson. Maple và cảnh núi dùng CC0, tách cà phê dùng CC0 của Rachel Michetti. Hoa và quả của Earth100 dùng CC BY-SA 3.0, bản thu nhỏ tiếp tục dùng giấy phép đó. Các bản ảnh bên ngoài được bỏ metadata khi thu nhỏ. Hai ảnh nền được tạo bằng mã. [Manifest nguồn, tác giả, giấy phép và SHA-256](test-evidence/phase-7.2.1/fixture-manifest.json) · [Nguồn ảnh dự án](IMAGE_SOURCES.md)

## Giới hạn

Tập nhỏ và lựa chọn có chủ đích. Hoa/quả vẫn có thể có lá ở hậu cảnh. Ảnh ngoài phạm vi trong đời thực có thể kích hoạt model, kể cả với confidence cao. Các ảnh lá bị biến đổi cho thấy model có thể bỏ sót khi chất lượng giảm. UI vì vậy mô tả trạng thái không có vùng phù hợp và hướng người dùng chụp lại. Nếu cần phân loại ảnh ngoài phạm vi một cách đáng tin cậy, phải xây dựng và kiểm chứng cơ chế riêng trên tập lớn có ground truth. Kết quả này không thay đổi chỉ số offline đã công bố. [Model card](MODEL_CARD.md)

## Chạy lại

```sh
python3.12 scripts/check-image-domain.py http://127.0.0.1:5089 /tmp/tomatocare-ood.json
```

Dùng API ONNX thử nghiệm loopback riêng. Runner xác minh hash fixture, danh tính model và tọa độ box. Script đợi cửa sổ IP quota giữa hai nhóm request.
