# Review hình ảnh Phase 7.1

Ảnh Before lấy từ bản bàn giao Phase 6 ở commit `260a278`. Ảnh After chụp mới bằng Chromium. Dashboard nhiều dữ liệu dùng 60 bản ghi mock có chủ riêng và đã dọn. Screenshot System degraded dùng fixture browser; trạng thái available đến từ các probe thật. Ảnh trong Result, Viewer và History đến từ bộ Validation.

| Màn hình | Before | After |
| --- | --- | --- |
| Dashboard desktop | [Before](before/dashboard-desktop.jpg) | [After](after/dashboard-desktop.jpg) |
| Dashboard mobile | [Before](before/dashboard-mobile.jpg) | [After](after/dashboard-mobile.jpg) |
| Disease editor | [Before](before/disease-edit.jpg) | [After](after/disease-edit.jpg) |
| Feedback | [Before](before/feedback.jpg) | [After](after/feedback.jpg) |
| Model Registry | [Before](before/model-registry.jpg) | [After](after/model-registry.jpg) |
| System Status | [Before](before/system-status.jpg) | [After](after/system-status.jpg) |

| Ảnh After | Nội dung |
| --- | --- |
| [Dashboard mock](after/dashboard-mock-fixture.jpg) | Dashboard với 60 bản ghi synthetic, bộ lọc Mô phỏng |
| [Sidebar](after/sidebar-collapsed.jpg) | Menu quản trị thu gọn trên desktop |
| [Danh mục](after/disease-management.jpg) | Bộ lọc danh mục và trạng thái công khai |
| [Preview](after/disease-preview.jpg) | Xem trước mục kiến thức khi đang chỉnh sửa |
| [Danh mục trống](after/empty-state.jpg) | Trạng thái tìm kiếm không có mục phù hợp |
| [Users](after/users.jpg) | Vai trò, avatar initials và UUID của fixture |
| [Feedback detail](after/feedback-detail.jpg) | Tên lớp tiếng Việt và mã kỹ thuật |
| [Model metrics](after/model-metrics.jpg) | Số liệu đánh giá Test của model chính thức |
| [System degraded](after/system-degraded-browser-fixture.jpg) | Fixture browser mô phỏng Storage không khả dụng |
| [403](after/forbidden.jpg) | Tài khoản thường truy cập Admin |
| [Result toolbar](after/result-toolbar.jpg) | Box ONNX và thông tin cho `sample_003999.jpg` |
| [Expanded Viewer](after/expanded-viewer.jpg) | Cùng ảnh Validation, mở rộng và zoom |
| [Mixed mobile](after/mixed-result-mobile.jpg) | Cùng ảnh Validation, nhiều lớp trên mobile |
| [Healthy mobile](after/healthy-validation-mobile.jpg) | Lá khỏe từ `sample_003937.jpg` |
| [History](after/history.jpg) | Fixture đã lưu kết quả ONNX của ảnh Validation |

![System Status sau khi bổ sung probe](after/system-status.jpg)

![Disease editor sau khi phân nhóm trường](after/disease-edit.jpg)

![Expanded Viewer trên ảnh Validation](after/expanded-viewer.jpg)
