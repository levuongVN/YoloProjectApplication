# Bảo trì ảnh dự đoán trên Supabase local

Lệnh `storage-maintenance` mặc định là dry-run. Giai đoạn này chỉ nhận endpoint IPv4 loopback `127.0.0.1`. Dùng tài khoản bảo trì (migration owner trên stack test) và lưu cấu hình ngoài Git.

| Biến môi trường | Giá trị |
|---|---|
| `Maintenance__ConnectionString` | DSN PostgreSQL local của tài khoản bảo trì |
| `Maintenance__SupabaseUrl` | Origin Supabase local, ví dụ `http://127.0.0.1:54321` |
| `Maintenance__StorageKey` | Secret key của Storage local |

```sh
dotnet run --project backend/TomatoCare.Api --no-launch-profile -- storage-maintenance
dotnet run --project backend/TomatoCare.Api --no-launch-profile -- \
  storage-maintenance --id=UUID_DA_XAC_MINH --apply --confirm-local
```

Dùng `--id=<uuid>` nhiều lần để giới hạn lần chạy vào các bản ghi đã đối chiếu. Kết quả gồm số pending, deleting, object tồn tại hoặc vắng, số bị khóa, số xóa và số lỗi. Khi cần xử lý cả danh sách, kiểm tra dry-run cùng cấu hình rồi chạy với `--apply --confirm-local`. Mã thoát khác 0 báo lỗi cấu hình hoặc còn mục chưa xử lý được.

- Pending đủ điều kiện khi đã cũ hơn một giờ và phiếu đã hết hạn hơn một giờ, hoặc không có dấu nhận phiếu. Deleting đủ điều kiện để thử lại. Completed nằm ngoài cả hai nhóm.
- Lệnh lấy cùng khóa advisory với luồng lưu/xóa API, đọc lại trạng thái và bỏ qua bản ghi nếu request khác giữ khóa.
- Nếu object tồn tại, lệnh gọi Storage API để xóa rồi mới xóa bản ghi. Nếu object đã vắng, lệnh hoàn tất xóa bản ghi. Khi lỗi hoặc gián đoạn, chạy lại để tiếp tục.
- `--prune-expired-claims` xóa dấu nhận đã hết hạn hơn một giờ và không còn prediction. Dùng dry-run để xem số lượng. Sau khi dọn dấu nhận, gọi xóa lặp lại một ID đã dọn có thể nhận HTTP 404.

Kiểm thử với dữ liệu dùng một lần bằng `node frontend/scripts/smoke-maintenance-phase41.mjs`. Thiết lập môi trường local theo [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Xem [hướng dẫn xóa object của Supabase](https://supabase.com/docs/guides/storage/management/delete-objects).

## Phạm vi vòng đời tài khoản

Maintenance hiện xử lý ảnh và receipt theo prediction ID, giữ khóa advisory theo prediction. Bucket avatar có gate trạng thái và phiên riêng. Điều phối cleanup theo account cần durable job và thứ tự khóa account trước prediction. Chưa có lệnh xóa account hoặc dọn avatar mồ côi hàng loạt. [Runbook](ACCOUNT_DELETION_RUNBOOK.md)
