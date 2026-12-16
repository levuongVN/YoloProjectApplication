import { expect, test } from "@playwright/test";

test("điều hướng đến thông tin khoa học và quyền riêng tư; FAQ dùng được bằng bàn phím", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  await expect(page.getByRole("heading", { name: "AI có thể nhận diện những gì?" })).toBeVisible();
  await nav.getByRole("link", { name: "Giới thiệu AI" }).click();
  await expect(page.getByRole("heading", { name: "Giới thiệu mô hình AI" })).toBeVisible();
  const testMetrics = page.getByRole("region", { name: "Kết quả thực nghiệm trên tập Test" });
  for (const value of ["93,82%", "89,22%", "96,20%", "88,13%"]) {
    await expect(testMetrics.getByText(value, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Danh sách 9 lớp nhận diện" })).toBeVisible();
  const comparison = page.getByRole("table", { name: "Kết quả trên tập Test (%)" });
  await expect(comparison.getByRole("row")).toHaveCount(8);
  const chosen = comparison.getByRole("row", { name: /YOLO26-M/ });
  await expect(chosen).toContainText("Đã chọn");
  await expect(chosen).toContainText("88,13%");
  await expect(comparison.getByRole("row", { name: /YOLOv5u-M/ })).toContainText("94,23%");
  await nav.getByRole("link", { name: "Hướng dẫn", exact: true }).click();
  const summary = page.getByText("Đọc bounding box và confidence như thế nào?", { exact: true });
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Khung đánh dấu vị trí mô hình phát hiện/)).toBeVisible();
  const footer = page.getByRole("navigation", { name: "Liên kết chân trang" });
  await footer.getByRole("link", { name: "Quyền riêng tư" }).click();
  await expect(page.getByRole("heading", { name: "Quyền riêng tư" })).toBeVisible();
  await expect(page.getByText(/Liên kết có thời hạn 120 giây/)).toBeVisible();
  await footer.getByRole("link", { name: "Giới thiệu dự án" }).click();
  await expect(page.getByRole("heading", { name: "Giới thiệu TomatoCare AI" })).toBeVisible();
});

test("thư viện kết hợp tìm kiếm, nhóm tác nhân và phạm vi AI", async ({ page }) => {
  await page.goto("/thu-vien-benh?ai=ho-tro");
  const scope = page.getByLabel("Phạm vi AI");
  await expect(scope).toHaveValue("ho-tro");
  await expect(page.getByText("5/6 mục công khai có AI hỗ trợ.")).toBeVisible();
  await page.getByRole("button", { name: "Vi khuẩn", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Không tìm thấy bệnh phù hợp" })).toBeVisible();
  await scope.selectOption("tra-cuu");
  await page.getByRole("searchbox", { name: "Tìm bệnh" }).fill("bacterial spot");
  await expect(page.getByText("1 mục phù hợp")).toBeVisible();
  await page.getByRole("button", { name: /Xem chi tiết.*vi khuẩn/i }).click();
  await expect(page.getByRole("dialog").getByText(/Chỉ hỗ trợ tra cứu.*nằm ngoài phạm vi/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Xem chi tiết.*vi khuẩn/i })).toBeFocused();
});
