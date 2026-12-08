# Hiệu năng Linux Phase 7.2

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Đo trên Apple M1, Docker Engine 29.6.1 và VM Linux ARM64 có 8 CPU, khoảng 7,65 GiB RAM. Mỗi container thử nghiệm có quota CPU, giới hạn RAM cgroup v2 và không có swap bổ sung. Dùng cùng một artifact 81.680.450 byte và ảnh Validation `sample_003999.jpg` có 5 box. Giữ cấu hình ORT, confidence 0,50, NMS 0,50, một slot inference và timeout 15 giây. [Docker VM](test-evidence/phase-7.2/docker-vm.json)

## Số đo ban đầu tại baseline `1172917`

Các số dưới đây được giữ để đối chiếu với đợt tối ưu tài nguyên cuối Phase 7.2.

### Startup và HTTP tuần tự

Cold start tính từ container start tới lần poll readiness đầu tiên trả 200. Đây là cold start của tiến trình với image và artifact có sẵn trên máy. Mỗi dòng có 3 request warm-up và 5 request đo qua HTTP tuần tự. Median và p95 chỉ tính request đo trả 200. RAM đỉnh lấy từ `memory.peak`.

| Cấu hình | Cold start | HTTP 200 | Median HTTP | P95 HTTP | RAM đỉnh |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · 1 CPU, 512 MiB | 14,05 s | 8/8 | 8,48 s | 13,18 s | 510 MiB |
| B · 1 CPU, 1 GiB | 10,14 s | 8/8 | 9,48 s | 9,92 s | 510 MiB |
| C · 2 CPU, 1 GiB | 29,57 s | 6/8 | 8,71 s | 8,73 s | 511 MiB |
| D · 2 CPU, 2 GiB | 11,12 s | 8/8 | 10,04 s | 10,45 s | 519 MiB |
| E · 4 CPU, 2 GiB | 7,01 s | 8/8 | 2,29 s | 2,49 s | 579 MiB |

C trả hai HTTP 504 rồi phục hồi, cgroup ghi 0 lần OOM. Build và tác vụ test cùng host có tải chồng lấn, vì vậy xem kết quả theo từng lần chạy. Dữ liệu raw chứa CPU usage, CPU throttle và chỉ số bộ nhớ. [Resource matrix](test-evidence/phase-7.2/resource-matrix-arm64.json)

### Native và pipeline

Đo riêng trong image kiểm thử Release, cùng Ubuntu và bản ORT CPU. Sau 3 lượt warm-up, chạy 30 lượt tuần tự ở 2 CPU và 2 GiB.

| Giai đoạn | Median | P95 |
| --- | ---: | ---: |
| Tiền xử lý | 35,01 ms | 93,39 ms |
| ONNX native | 3.912,64 ms | 6.054,40 ms |
| Hậu xử lý | 0,72 ms | 6,05 ms |
| Pipeline | 3.948,70 ms | 6.129,98 ms |

CPU tiến trình trung bình khoảng 197% theo thang một CPU là 100%. RSS tiến trình test khoảng 101 MiB trước warm-up, 548 MiB sau warm-up và 706 MiB tại đỉnh đo. Đây là RSS của tiến trình kiểm thử SDK, khác với RAM cgroup của Backend production. HTTP có thêm upload, validation, serialization và network. [Raw native samples](test-evidence/phase-7.2/native-arm64-2cpu-2g.json)

### Tải đồng thời và OOM

Ở 4 CPU, 2 GiB, hai lượt HTTP tuần tự đạt khoảng 0,51 request thành công/giây trong cửa sổ đo 3,96 giây. Đợt 2, 4 và 8 request song song lần lượt thành công 1/2, 1/4 và 1/8, các request còn lại nhận HTTP 429 vì inference đang bận hoặc vì rate limit. Sau khi hủy kết nối client, request ngay sau đó nhận `model_busy`. Hai request kiểm tra sau burst đều trả 200. Đây là tải ngắn của một client với một slot inference. [Burst và phục hồi](test-evidence/phase-7.2/http-burst-arm64.json)

Bài thử riêng ở 1 CPU và 256 MiB ghi `OOMKilled=true`, exit 137. Container thử nghiệm dừng, lượt tiếp theo ở 4 CPU và 2 GiB lên readiness HTTP 200 sau 2,90 giây rồi nhận request. Stack Compose giới hạn restart do lỗi ở ba lần. [OOM](test-evidence/phase-7.2/oom-arm64.json)

**Mức thấp nhất quan sát được** là 1 CPU và 512 MiB trong lượt thử ngắn. Cấu hình này chỉ còn khoảng 2 MiB trước giới hạn. **Cấu hình đề xuất để validation hosting** là 4 CPU và 2 GiB riêng cho Backend, có thêm dung lượng cho hệ điều hành và ingress. Compose mặc định 2 CPU và 2 GiB phục vụ local. Đo lại trên hosting dự kiến với tải dài, ảnh đa dạng và CPU native trước khi chốt ngân sách hay cam kết latency.

## Phương pháp đo kiểm soát

Giữ nguyên YOLO26-M FP32, SHA-256 `500087cc57688606f85bb43ef0a58c0421d6f5211b4fc0c2007c19a18ae75248` và ảnh Validation `sample_003999.jpg`, SHA-256 `90f7e7eb5438ab7cb16d68c19a3d83a5eeb7d762bffbf32f3ca30db73a30030e`. Chạy từng container ARM64 theo thứ tự, với cgroup CPU quota và RAM giới hạn, swap bổ sung bằng 0, một slot inference và timeout 15 giây. Backend đang phục vụ local được để ở trạng thái nhàn rỗi trong khi đo. Các tác vụ build và browser test không chạy trong matrix.

Mỗi case chờ health readiness sau model warm-up rồi gửi thêm 3 request warm-up và 30 request đo tuần tự. Native ONNX và pipeline xử lý ảnh lấy từ timing trong process API, HTTP lấy từ phía client. HTTP bao gồm thời gian gửi multipart và nhận kết quả. Đo cold start từ lúc gọi Docker run tới lần đầu readiness trả HTTP 200 với artifact có sẵn. P95 tính bằng nội suy trên các request thành công. Báo cáo cgroup `memory.peak` và RSS/HWM của process PID 1 theo hai phạm vi khác nhau.

Matrix và sustained load dùng database in-memory trong môi trường Testing của image benchmark riêng, publish cổng loopback ngẫu nhiên. Rate limit tạm là 600 request/phút/IP trong image này. Kiểm tra qua Nginx và PostgreSQL chạy riêng với rate limit production. [Runner](../scripts/benchmark-ort-cpu.py) · [Patch của image benchmark](test-evidence/phase-7.2-resource/benchmark-only.patch)

Backend baseline dùng `ORT_ENABLE_ALL`, để ORT chọn số thread intra-op, thực thi tuần tự và dùng mặc định thread spinning. Mỗi biến thể chỉ đặt `IntraOpNumThreads` và giữ nguyên execution mode, inter-op và spinning. Trong chế độ tuần tự, inter-op dành cho thực thi graph song song không tham gia vào phép so sánh này. [Tài liệu thread của ONNX Runtime](https://onnxruntime.ai/docs/performance/tune-performance/threading.html)

Trên Docker Desktop, CPU affinity vẫn cho phép CPU 0–7 trong khi cgroup áp quota theo từng case. Với quota 1 vCPU, `.NET Environment.ProcessorCount` báo 1 nhưng ORT 1.24.4 ở chế độ auto tạo thêm 7 thread lúc mở session. Nguồn số liệu là chênh lệch số thread của process trước và ngay sau khi tạo session. [Dữ liệu cấu hình auto 1 vCPU](test-evidence/phase-7.2-resource/matrix/1c1g-default.json)

## Matrix kiểm soát

Mỗi dòng có 30 request đo thành công sau ba lượt warm-up. Không ghi nhận timeout, OOM hoặc HTTP 429 trong matrix tuần tự. Các cột thời gian dùng giây. RAM cgroup và RSS đỉnh dùng MiB. Throttle là phần trăm chu kỳ CFS bị giới hạn trong cửa sổ đo, làm tròn đến phần trăm gần nhất. Throughput là số HTTP 200 mỗi giây tính trên toàn cửa sổ đo.

| vCPU / GiB / intra-op | Cold start | Native med/P95 | Pipeline med/P95 | HTTP med/P95 | RAM cgroup | RSS đỉnh | Throttle | Req/s | HTTP 200 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 / 1 / auto | 11,91 | 10,67 / 11,62 | 10,71 / 11,67 | 10,84 / 11,76 | 712 | 739 | 100% | 0,092 | 30/30 |
| 1 / 1 / 1 | 6,51 | 5,47 / 5,66 | 5,49 / 5,68 | 5,52 / 5,71 | 723 | 739 | 38% | 0,180 | 30/30 |
| 2 / 1 / auto | 5,06 | 3,86 / 4,35 | 3,88 / 4,38 | 3,91 / 4,43 | 610 | 625 | 99% | 0,244 | 30/30 |
| 2 / 1 / 1 | 7,02 | 5,46 / 5,67 | 5,48 / 5,69 | 5,50 / 5,72 | 605 | 621 | 0% | 0,181 | 30/30 |
| 2 / 1 / 2 | 3,81 | 2,81 / 2,95 | 2,83 / 2,96 | 2,85 / 2,99 | 609 | 626 | 42% | 0,346 | 30/30 |
| 2 / 2 / auto | 4,64 | 3,76 / 4,21 | 3,79 / 4,26 | 3,81 / 4,30 | 605 | 621 | 99% | 0,257 | 30/30 |
| 2 / 2 / 2 | 4,25 | 2,82 / 2,88 | 2,84 / 2,91 | 2,86 / 2,93 | 609 | 624 | 40% | 0,348 | 30/30 |
| 4 / 2 / auto | 2,71 | 1,53 / 1,67 | 1,56 / 1,69 | 1,59 / 1,71 | 608 | 624 | 97% | 0,628 | 30/30 |
| 4 / 2 / 2 | 3,82 | 2,78 / 2,82 | 2,80 / 2,84 | 2,82 / 2,86 | 605 | 621 | 0% | 0,354 | 30/30 |
| 4 / 2 / 4 | 2,69 | 1,47 / 1,55 | 1,49 / 1,57 | 1,51 / 1,59 | 606 | 621 | 34% | 0,657 | 30/30 |

- **1 vCPU/1 GiB:** intra-op 1 giảm HTTP median khoảng 49% và P95 khoảng 51%. Đây là mức thấp nhất được đo lại trong đợt này. Latency khoảng 5,5 giây và cgroup RAM đỉnh 723 MiB giới hạn dư địa.
- **2 vCPU/1 GiB:** intra-op 2 giảm HTTP median khoảng 27% và P95 khoảng 33%. Tỷ lệ chu kỳ bị throttle giảm từ khoảng 99% xuống 42% và RAM đỉnh gần như tương đương. CPU cgroup trung bình khoảng 1,98 vCPU ở intra-op 2. Intra-op 1 dùng một thread chạy compute và mất khoảng 5,5 giây mỗi request.
- **2 vCPU/2 GiB:** intra-op 2 đạt latency gần với 1 GiB. Lợi ích của 2 GiB là dung lượng dự phòng. Số đo 2 vCPU ở lượt kiểm soát tốt hơn lượt ban đầu vốn chạy cùng build và browser tests.
- **4 vCPU/2 GiB:** intra-op 4 giảm HTTP median khoảng 5% và P95 khoảng 7% so với auto. Throttle giảm từ 97% xuống 34%. Intra-op 2 ở 4 vCPU cho latency gần với 2 vCPU khi cùng giới hạn hai thread.

Bản benchmark ghi nhận 7 worker mới ở chế độ auto cả tại 1, 2 và 4 vCPU. Số worker mới khi chọn intra-op 1, 2 và 4 lần lượt là 0, 1 và 3. Một lượt 2 vCPU/2 GiB với intra-op 2 được đo lại sau khi đồng bộ dung sai 0,01 ms giữa log đã định dạng và thời gian trong HTTP response. Dữ liệu của lượt đo lại nằm trong matrix. [Dữ liệu thô từng cấu hình](test-evidence/phase-7.2-resource/matrix/)

## Tải liên tục và phục hồi

Ở 2 vCPU/1 GiB với intra-op 2, sau ba request warm-up đo 362,62 giây và nhận **124/124 HTTP 200**, đạt **0,342 request/giây**. Native median/P95 là 2,82/2,95 giây, pipeline 2,84/2,97 giây và HTTP 2,86/3,00 giây. Cold start là 3,77 giây. Cgroup RAM đỉnh **606 MiB**, chừa khoảng **418 MiB** ở giới hạn 1 GiB. RSS đỉnh của API là **621 MiB**. Khoảng 38% chu kỳ CFS bị throttle. Không ghi nhận OOM, timeout hay HTTP 429 trong cửa sổ tuần tự. [Từng request và ảnh chụp số đo RAM theo thời gian](test-evidence/phase-7.2-resource/sustained/2c1g-i2.json)

Sau cửa sổ đo, client chủ động đóng kết nối. Hai request chồng lấn và lượt thử lại đầu tiên nhận HTTP 429 `model_busy`. Lượt thử lại tiếp theo trả HTTP 200 với năm box. Trong container riêng, deadline 1 giây chủ động tạo ba HTTP 504 `model_timeout` và readiness vẫn trả 200 sau thử nghiệm. Timeout thông thường là 15 giây. [Cancellation và phục hồi](test-evidence/phase-7.2-resource/sustained/2c1g-i2.json) · [Thử deadline ngắn](test-evidence/phase-7.2-resource/failure/2c1g-i2.json)

Smoke production-like riêng sử dụng image bàn giao, Nginx, kết nối PostgreSQL và cấu hình 2 vCPU/1 GiB với intra-op 2. Ba request guest qua proxy hoàn thành trong 2,93–3,13 giây và trả đúng năm box mỗi ảnh. Sau khi dùng hết quota 10 request/phút/IP, Nginx chuyển HTTP 429 từ API. Request sau khi cửa sổ quota mở lại trả 200. Bài này xác nhận proxy, ONNX và rate limit với kết nối PostgreSQL thực, ở luồng guest không ghi lịch sử. [Bằng chứng qua Nginx](test-evidence/phase-7.2-resource/production-like-nginx.json)

## Hồi quy parity sau tuning

Lượt parity Linux ARM64 chạy mã bàn giao với intra-op 2 và cgroup test host 4 vCPU/2 GiB. Kết quả đạt 160/160 box trên 39 ảnh, không có box dư hoặc thiếu, mean IoU 0,9999344, min IoU 0,9972586 và max confidence delta 0,0022435. Lượt test host 2 vCPU dừng trước khi ghi file parity ở assertion timer hủy tác vụ cũ. Bài thử HTTP ở 2 vCPU xác minh riêng việc hủy, 429 và hồi phục. [Đối chiếu parity](test-evidence/phase-7.2-resource/parity-arm64-i2-comparison.json)

## Phân loại cấu hình hosting

| Phân loại | Cấu hình Backend | Phạm vi |
| --- | --- | --- |
| Minimum tested | 1 vCPU / 1 GiB / intra-op 1 | Qua 30/30 request. Thời gian phản hồi khoảng 5,5 giây, dùng cho tải thấp. |
| Recommended | 2 vCPU / 1 GiB / intra-op 2 | Phù hợp để thử demo một slot inference, P95 3,00 giây trong lượt tải 6 phút. |
| Recommended có dự phòng RAM | 2 vCPU / 2 GiB / intra-op 2 | Ưu tiên khi cần thêm headroom cho ảnh và tải đa dạng. Latency trong matrix tương đương cấu hình 1 GiB. |
| Phương án nhanh hơn | 4 vCPU / 2 GiB / intra-op 4 | P95 1,59 giây trong lượt 30 request. |
| Not recommended | 256 MiB hoặc 512 MiB từ baseline | 256 MiB gây OOM. 512 MiB gần chạm giới hạn và không chạy lại trong đợt này. |

Thiết lập `Prediction__IntraOpNumThreads=2` cho Backend 2 vCPU khi kiểm tra lại trên hosting. App mặc định `0` để ORT tự chọn. Dành RAM riêng cho Backend và tính riêng mức dùng của hệ điều hành, Nginx và các dịch vụ phụ trợ. Giới hạn bài thử gồm cùng một ảnh, một slot inference, một client, Docker Desktop Apple M1 và một lượt tải 6 phút. Đo lại trên CPU native của hosting với ảnh và traffic đại diện trước khi chốt cấu hình. [Checklist chuẩn bị](DEPLOYMENT_PREPARATION.md)
