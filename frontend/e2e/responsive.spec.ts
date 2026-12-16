import { expect, test } from "@playwright/test";

test("các trang công khai giữ nội dung trong viewport từ 320 đến 1440 px", async ({ page }) => {
  const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440];
  for (const path of ["/", "/nhan-dien", "/thu-vien-benh", "/ket-qua", "/ve-mo-hinh", "/huong-dan", "/gioi-thieu", "/quyen-rieng-tu", "/trang-khong-ton-tai"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth),
        { message: `${path} tại ${width}px` }).toBe(width);
    }
  }
});

test("liên kết bỏ qua điều hướng chuyển focus đến nội dung chính", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Bỏ qua điều hướng" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});
