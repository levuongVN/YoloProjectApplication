# Bằng chứng Phase 7.2.2a

- `auth-boundaries-before.json` và `auth-boundaries-after.json` đối chiếu các actor fixture trên Supabase Auth, Backend, Admin, Storage và Data API. Trường `fixtureIdentityRemoved` chỉ là kết quả sau dọn identity fixture bằng Auth Admin.
- `phase722a_account_boundary.txt` và `phase722_rls.txt` ghi kết quả SQL có rollback trên DB fixture 55602.
- `db-outage.json` ghi HTTP 200 trước khi pause PostgreSQL fixture, 503 khi DB không sẵn sàng và 200 sau khi unpause.
- `no-job-*.json` lưu ba container benchmark 2 vCPU/1 GiB cùng ảnh Validation và rate limit mặc định. `health.json` là readiness sau recreate Docker có cổng tài khoản.
- `queries.json` lưu mẫu PostgreSQL qua Nginx với cùng schema cho hai image và 250 hàng tổng hợp. `account.json`, `history.json`, `exports.json` đến từ ba smoke script tương ứng trên bản Docker cuối.
- `admin.json` và `browsers.json` ghi kết quả Admin API/UI và ba engine trên bản Docker cuối.

[Báo cáo 7.2.2a](../../ACCOUNT_LIFECYCLE_TEST_REPORT.md)
