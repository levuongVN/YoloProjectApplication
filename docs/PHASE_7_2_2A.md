# Phase 7.2.2a · Vòng đời tài khoản

> Hồ sơ lịch sử. Quyết định phạm vi hiện hành xem tại [MVP Scope Freeze](MVP_SCOPE_FREEZE.md).

**PARTIAL · USER-05 BLOCKED.** Checkpoint 7.2.2 là `a53016b`. Phase này bổ sung cổng chặn truy cập theo trạng thái/phiên ở Backend, PostgreSQL runtime và Storage avatar. Thiết kế xóa tài khoản được ghi riêng để review các điều kiện cần đáp ứng trước khi thêm API và UI. [Thiết kế](ACCOUNT_LIFECYCLE_DESIGN.md) · [Báo cáo kiểm thử](ACCOUNT_LIFECYCLE_TEST_REPORT.md) · [Runbook](ACCOUNT_DELETION_RUNBOOK.md)

| Hạng mục | Trạng thái | Phạm vi |
| --- | --- | --- |
| LIFE-01 | IMPLEMENTED | Inventory identity, phiên, bảng nghiệp vụ, Storage, cache, URL ký và maintenance. |
| LIFE-02 | PARTIAL | Schema và quyền cho `active`, `deletion_requested`, `deleting`. Transition ứng dụng và durable job đang chờ. |
| LIFE-03 | PARTIAL | Backend, RLS nghiệp vụ và bucket avatar kiểm tra trạng thái hoặc phiên tương ứng. Auth trực tiếp theo state của app và drain các request đang chạy còn thiếu. |
| LIFE-04 | BLOCKED | Fresh proof và chấp nhận yêu cầu xóa có trong thiết kế. Chưa có endpoint hoặc UI. |
| LIFE-05 | BLOCKED | Durable job, lease, retry và xử lý terminal chưa triển khai. |
| LIFE-06 | BLOCKED | Quy trình cleanup nhiều dịch vụ và đối soát đang chờ các cổng an toàn. |
| LIFE-07 | PARTIAL | Role Admin cũ bị từ chối ở trạng thái/phiên đã khóa. Khóa tuần tự để bảo toàn Admin cuối cùng và ma trận race chưa triển khai. |
| LIFE-08 | PARTIAL | Giữ owner RLS, least privilege và private Storage. Cần thêm threat model và kiểm thử cho deletion workflow. |
| LIFE-09 | BLOCKED | Runbook nêu điều kiện vận hành. Chưa có job để tích hợp retry hoặc thống kê vào Storage Maintenance. |
| USER-05 | BLOCKED | Chưa sẵn sàng cho người dùng. |

Docker review ở [http://127.0.0.1:5196](http://127.0.0.1:5196) dùng local fixture và ONNX thật. Giữ checkout 7.2.2a để review tại chỗ. Chưa đủ điều kiện chuyển 7.2.3.
