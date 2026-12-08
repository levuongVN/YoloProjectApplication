# Hiệu năng Linux Phase 7.2

Ứng dụng học sâu trong nhận diện một số bệnh trên lá cây cà chua từ hình ảnh.

Đo trên Apple M1, Docker Engine 29.6.1 và VM Linux ARM64 có 8 CPU, khoảng 7,65 GiB RAM. Mỗi container thử nghiệm có quota CPU, giới hạn RAM cgroup v2 và không có swap bổ sung. Dùng cùng một artifact 81.680.450 byte và ảnh Validation `sample_003999.jpg` có 5 box. Giữ cấu hình ORT, confidence 0,50, NMS 0,50, một slot inference và timeout 15 giây. [Docker VM](test-evidence/phase-7.2/docker-vm.json)

## Startup và HTTP tuần tự

Cold start tính từ container start tới lần poll readiness đầu tiên trả 200. Đây là cold start của tiến trình với image và artifact có sẵn trên máy. Mỗi dòng có 3 request warm-up và 5 request đo qua HTTP tuần tự. Median và p95 chỉ tính request đo trả 200. RAM đỉnh lấy từ `memory.peak`.

| Cấu hình | Cold start | HTTP 200 | Median HTTP | P95 HTTP | RAM đỉnh |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · 1 CPU, 512 MiB | 14,05 s | 8/8 | 8,48 s | 13,18 s | 510 MiB |
| B · 1 CPU, 1 GiB | 10,14 s | 8/8 | 9,48 s | 9,92 s | 510 MiB |
| C · 2 CPU, 1 GiB | 29,57 s | 6/8 | 8,71 s | 8,73 s | 511 MiB |
| D · 2 CPU, 2 GiB | 11,12 s | 8/8 | 10,04 s | 10,45 s | 519 MiB |
| E · 4 CPU, 2 GiB | 7,01 s | 8/8 | 2,29 s | 2,49 s | 579 MiB |

C trả hai HTTP 504 rồi phục hồi, cgroup ghi 0 lần OOM. Build và tác vụ test cùng host có tải chồng lấn, vì vậy xem kết quả theo từng lần chạy. Dữ liệu raw chứa CPU usage, CPU throttle và chỉ số bộ nhớ. [Resource matrix](test-evidence/phase-7.2/resource-matrix-arm64.json)

## Native và pipeline

Đo riêng trong image kiểm thử Release, cùng Ubuntu và bản ORT CPU. Sau 3 lượt warm-up, chạy 30 lượt tuần tự ở 2 CPU và 2 GiB.

| Giai đoạn | Median | P95 |
| --- | ---: | ---: |
| Tiền xử lý | 35,01 ms | 93,39 ms |
| ONNX native | 3.912,64 ms | 6.054,40 ms |
| Hậu xử lý | 0,72 ms | 6,05 ms |
| Pipeline | 3.948,70 ms | 6.129,98 ms |

CPU tiến trình trung bình khoảng 197% theo thang một CPU là 100%. RSS tiến trình test khoảng 101 MiB trước warm-up, 548 MiB sau warm-up và 706 MiB tại đỉnh đo. Đây là RSS của tiến trình kiểm thử SDK, khác với RAM cgroup của Backend production. HTTP có thêm upload, validation, serialization và network. [Raw native samples](test-evidence/phase-7.2/native-arm64-2cpu-2g.json)

## Tải đồng thời và OOM

Ở 4 CPU, 2 GiB, hai lượt HTTP tuần tự đạt khoảng 0,51 request thành công/giây trong cửa sổ đo 3,96 giây. Đợt 2, 4 và 8 request song song lần lượt thành công 1/2, 1/4 và 1/8, các request còn lại nhận HTTP 429 vì inference đang bận hoặc vì rate limit. Sau khi hủy kết nối client, request ngay sau đó nhận `model_busy`. Hai request kiểm tra sau burst đều trả 200. Đây là tải ngắn của một client với một slot inference. [Burst và phục hồi](test-evidence/phase-7.2/http-burst-arm64.json)

Bài thử riêng ở 1 CPU và 256 MiB ghi `OOMKilled=true`, exit 137. Container thử nghiệm dừng, lượt tiếp theo ở 4 CPU và 2 GiB lên readiness HTTP 200 sau 2,90 giây rồi nhận request. Stack Compose giới hạn restart do lỗi ở ba lần. [OOM](test-evidence/phase-7.2/oom-arm64.json)

**Mức thấp nhất quan sát được** là 1 CPU và 512 MiB trong lượt thử ngắn. Cấu hình này chỉ còn khoảng 2 MiB trước giới hạn. **Cấu hình đề xuất để validation hosting** là 4 CPU và 2 GiB riêng cho Backend, có thêm dung lượng cho hệ điều hành và ingress. Compose mặc định 2 CPU và 2 GiB phục vụ local. Đo lại trên hosting dự kiến với tải dài, ảnh đa dạng và CPU native trước khi chốt ngân sách hay cam kết latency.
