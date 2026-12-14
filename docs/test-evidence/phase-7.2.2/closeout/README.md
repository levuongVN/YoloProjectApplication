# Bằng chứng closeout 7.2.2

Docker review qua cổng 5196. Chỉ dùng Supabase fixture local 55401 và DB 55402 cho smoke. Test migration dùng DB mới ở 55602 với ba migration baseline, kết thúc mỗi kịch bản bằng rollback. Không sao chép môi trường hoặc khóa fixture vào đây.

- `account.json`, `history.json`, `browsers.json` ghi kết quả của các script `smoke-account-phase722.mjs`, `smoke-history-phase722.mjs` và `verify-phase71-browsers.mjs` trong `frontend/scripts`.
- `migrations.txt` ghi kết quả chạy `database/tests/phase722_migration.sql`. `npm-audit.json` và `nuget-audit.json` là kết quả rút gọn sau cập nhật NuGet.
- `xunit.txt` ghi lượt mặc định trong Linux. Opt-in dùng artifact và 39 ảnh parity theo [hướng dẫn](../../../MODEL_PARITY_REPORT.md), benchmark dùng `sample_003999.jpg`, ba warm-up và 30 lượt đo.
- `exports.json`, `pdf-verification.json` và `300-regions-synthetic.pdf` ghi kiểm tra export cuối. Mẫu PDF 300 vùng dùng dữ liệu bounding box tổng hợp để kiểm tra bố cục và confidence. Các ảnh của lượt review nằm trong [screenshots](../../../screenshots/phase-7.2.2/closeout/).

[Báo cáo closeout](../../../PHASE_7_2_2_CLOSEOUT.md)
