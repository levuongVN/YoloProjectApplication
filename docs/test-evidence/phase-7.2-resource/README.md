# Bằng chứng tối ưu ONNX CPU

Baseline `117291724c9514edc324b0272cc313af4ce13c9a`. Dữ liệu lần chạy này được lưu riêng với bằng chứng Phase 7.2 ban đầu. [Báo cáo và giới hạn đo](../../LINUX_PERFORMANCE_REPORT.md)

## Tái lập image đo

Từ monorepo, tạo build context tạm dưới thư mục người dùng bỏ qua. Archive lấy đúng baseline. Patch chỉ dùng với context tạm và thay quota HTTP trong môi trường Testing của image đo.

```sh
context=$(mktemp -d)
evidence=docs/test-evidence/phase-7.2-resource
git archive 117291724c9514edc324b0272cc313af4ce13c9a | tar -x -C "$context"
patch -d "$context" -p1 < "$evidence/benchmark-only.patch"
docker build --platform linux/arm64 -f "$context/backend/Dockerfile" \
  -t tomatocare-backend:phase72-resource-test "$context"
python3.12 scripts/benchmark-ort-cpu.py tomatocare-backend:phase72-resource-test \
  backend/models/YOLO26-M_FP32.onnx /path/to/sample_003999.jpg /tmp/tomatocare-matrix
```

Runner xác minh SHA-256 của model và ảnh trước khi chạy. Thêm `--seconds 360 --cases <case>` để đo tải liên tục, hoặc `--timeout 1 --samples 3 --cases <case>` để tái lập phép kiểm tra deadline ngắn trong container cô lập. Dùng thư mục output khác cho từng lượt.
