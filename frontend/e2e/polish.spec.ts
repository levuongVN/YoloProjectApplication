import { expect, test } from "@playwright/test";

test("skip link chỉ hiện khi focus, header bám viewport và điều hướng đưa focus về main", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const skip = page.getByRole("link", { name: "Bỏ qua điều hướng" });
  const header = page.getByRole("banner");
  expect((await skip.boundingBox())?.height).toBeLessThanOrEqual(1);
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  expect((await skip.boundingBox())?.height).toBeGreaterThan(24);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, 580));
  expect((await header.boundingBox())?.y).toBe(0);
  expect((await skip.boundingBox())?.height).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Mở menu" }).click();
  await expect(page.getByRole("navigation", { name: "Điều hướng di động" }).getByText("Trang chủ")).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Mở menu" })).toBeFocused();
  await page.getByRole("button", { name: "Mở menu" }).click();
  await page.getByRole("navigation", { name: "Điều hướng di động" }).getByText("Thư viện bệnh", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Thư viện bệnh lá cà chua" })).toBeVisible();
  await expect(page.getByRole("main")).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.getByRole("navigation", { name: "Điều hướng di động" })).toBeHidden();
  await page.goBack();
  await expect(page.getByRole("heading", { name: /Nhận diện sớm bệnh/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("320–1440px không tràn ngang, kết quả mobile đưa cảnh báo lên trước ảnh và thông số", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await page.goto("/nhan-dien");
  await page.getByRole("button", { name: "Chọn mẫu Ảnh mờ" }).click();
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  const summary = page.getByRole("heading", { name: "Chưa đủ cơ sở nhận diện" });
  await expect(summary).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Độ tin cậy của dự đoán" })).toHaveAttribute("data-tone", "warning");
  const results = page.getByRole("heading", { name: "Các khả năng hàng đầu" });
  await expect(results.locator("..").getByRole("progressbar").first()).toHaveAttribute("data-tone", "neutral");
  const image = page.getByRole("region", { name: "Ảnh nhận diện" });
  const technical = page.getByRole("heading", { name: "Thông số phân tích" });
  const boxes = await Promise.all([summary, image, results, technical].map((node) => node.boundingBox()));
  expect(boxes.map((box) => box!.y)).toEqual(boxes.map((box) => box!.y).sort((a, b) => a - b));

  for (const [width, height] of [[320, 730], [360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("dialog 3D ở 1280×720 có đủ toolbar và nội dung hotspot", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const inlineCanvas = page.locator("main canvas");
  const inlineHeight = (await inlineCanvas.boundingBox())!.height;
  await page.getByRole("button", { name: "Mở rộng mô hình 3D" }).click();
  const dialog = page.getByRole("dialog");
  const toolbar = dialog.getByRole("group", { name: "Điều khiển mô hình 3D" });
  await expect(toolbar).toBeInViewport({ ratio: 1 });
  expect((await inlineCanvas.boundingBox())?.height).toBeCloseTo(inlineHeight, 0);
  await dialog.getByRole("button", { name: "1. Đốm vòng đồng tâm", exact: true }).click();
  await expect(dialog.getByText("Các vòng nâu lồng nhau", { exact: false })).toBeInViewport({ ratio: 1 });
  expect(await toolbar.evaluate((node) => node.getBoundingClientRect().bottom <
    node.closest('[role="dialog"]')!.getBoundingClientRect().bottom)).toBe(true);
  expect(await dialog.evaluate((node) => parseFloat(getComputedStyle(node).animationDuration))).toBeLessThan(0.001);
});
