import { expect, test } from "@playwright/test";

test("skip link chỉ hiện khi focus, header bám viewport và điều hướng đưa focus về main", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const skip = page.getByRole("link", { name: "Bỏ qua điều hướng" });
  const header = page.getByRole("banner");
  await expect.poll(async () => (await skip.boundingBox())?.height ?? Infinity).toBeLessThanOrEqual(1);
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  expect((await skip.boundingBox())?.height).toBeGreaterThan(24);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, 580));
  expect((await header.boundingBox())?.y).toBe(0);
  await expect.poll(async () => (await skip.boundingBox())?.height ?? Infinity).toBeLessThanOrEqual(1);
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
  const bars = results.locator("..").getByRole("progressbar");
  await expect(bars).toHaveCount(3);
  for (const bar of await bars.all()) {
    await expect(bar).toHaveAttribute("data-tone", "neutral");
  }
  await expect(page.getByText(/Độ chính xác tổng thể của mô hình được đo/)).toBeVisible();
  const image = page.getByRole("region", { name: "Ảnh nhận diện" });
  const technical = page.getByRole("heading", { name: "Thông số phân tích" });
  const boxes = await Promise.all([summary, image, results, technical].map((node) => node.boundingBox()));
  expect(boxes.map((box) => box!.y)).toEqual(boxes.map((box) => box!.y).sort((a, b) => a - b));

  for (const [width, height] of [[320, 730], [360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("kết quả desktop xếp hai cột độc lập, mobile giữ thứ tự DOM và bản nháp", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/nhan-dien");
  await page.getByRole("button", { name: "Chọn mẫu Đốm vòng" }).click();
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();

  const summary = page.getByRole("heading", { name: "Bệnh đốm vòng", exact: true }).locator("xpath=ancestor::section");
  const image = page.getByRole("region", { name: "Ảnh nhận diện" });
  const top = page.getByRole("heading", { name: "Các khả năng hàng đầu" }).locator("..");
  const metadata = page.getByRole("heading", { name: "Thông số phân tích" }).locator("..");
  const knowledge = page.getByRole("heading", { name: "Thông tin tham khảo" }).locator("../..");
  const feedback = page.getByRole("heading", { name: "Kết quả này có chính xác không?" }).locator("../..");

  await expect(summary.getByText("Có dấu hiệu bệnh")).toHaveClass(/bg-amber-50/);
  await expect(summary.getByRole("progressbar")).toHaveAttribute("data-tone", "primary");
  const topBars = top.getByRole("progressbar");
  await expect(topBars).toHaveCount(3);
  await expect(topBars.nth(0)).toHaveAttribute("data-tone", "primary");
  await expect(topBars.nth(1)).toHaveAttribute("data-tone", "neutral");
  await expect(topBars.nth(2)).toHaveAttribute("data-tone", "neutral");

  const [summaryBox, imageBox, topBox, metadataBox, knowledgeBox, feedbackBox] =
    (await Promise.all([summary, image, top, metadata, knowledge, feedback].map((item) => item.boundingBox()))).map((box) => box!);
  expect(topBox.y - summaryBox.y - summaryBox.height).toBeCloseTo(16, 0);
  expect(metadataBox.y - imageBox.y - imageBox.height).toBeCloseTo(16, 0);
  expect(knowledgeBox.y).toBeGreaterThanOrEqual(Math.max(metadataBox.y + metadataBox.height, feedbackBox.y + feedbackBox.height));
  expect(knowledgeBox.x).toBeCloseTo(imageBox.x, 0);
  expect(knowledgeBox.x + knowledgeBox.width).toBeCloseTo(summaryBox.x + summaryBox.width, 0);

  await page.getByRole("button", { name: "Phóng to ảnh" }).click();
  await page.getByRole("button", { name: "Chưa chính xác" }).click();
  await page.getByLabel("Ghi chú phản hồi").fill("Cần xem thêm lá.");
  await page.getByRole("tab", { name: "Triệu chứng" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => {
    const [first, next] = await Promise.all([summary.boundingBox(), image.boundingBox()]);
    return !!first && !!next && first.y < next.y;
  }).toBe(true);

  const orderedSections = [summary, image, top, metadata, knowledge, feedback];
  for (let i = 1; i < orderedSections.length; i++) {
    const previous = await orderedSections[i - 1].elementHandle();
    expect(await orderedSections[i].evaluate((section, earlier) =>
      (earlier!.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0, previous)).toBe(true);
  }
  await expect(page.getByRole("region", { name: "Ảnh nhận diện", includeHidden: true })).toHaveCount(1);
  await expect(page.getByLabel("Ghi chú phản hồi")).toHaveValue("Cần xem thêm lá.");
  const reset = page.getByRole("button", { name: "Đặt lại tỉ lệ ảnh" });
  await expect(reset).toHaveText("125%");
  await reset.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "Vùng ảnh có thể cuộn khi phóng to" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tab", { name: "Triệu chứng" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Triệu chứng" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Đúng", exact: true })).toBeFocused();
});

test("tab trong dialog giữ một hàng và cuộn tới tab được chọn bằng bàn phím", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/thu-vien-benh");
  await page.getByRole("button", { name: "Xem chi tiết Bệnh đốm vòng" }).click();
  const dialog = page.getByRole("dialog");
  const list = dialog.getByRole("tablist");
  const overview = list.getByRole("tab", { name: "Tổng quan" });
  const references = list.getByRole("tab", { name: "Nguồn tham khảo" });
  await expect(list.getByRole("tab")).toHaveCount(6);
  const tabs = await list.getByRole("tab").all();
  const boxes = await Promise.all(tabs.map((tab) => tab.boundingBox()));
  expect(new Set(boxes.map((box) => box!.y)).size).toBe(1);
  await overview.focus();
  await page.keyboard.press("End");
  await expect(references).toBeFocused();
  await expect(references).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => list.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect(dialog.getByRole("link", { name: /University of Minnesota/ })).toBeVisible();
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
