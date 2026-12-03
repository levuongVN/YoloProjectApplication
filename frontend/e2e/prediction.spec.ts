import { expect, test, type Page } from "@playwright/test";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/gAAAABJRU5ErkJggg==", "base64");
const photo = { name: "la-ca-chua.png", mimeType: "image/png", buffer: png };

async function chooseImage(page: Page) {
  await page.getByLabel("Ảnh từ thiết bị").setInputFiles(photo);
}

async function predict(page: Page, scenario = "disease") {
  await chooseImage(page);
  await page.getByLabel("Kịch bản mô phỏng").selectOption(scenario);
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
}

test("chọn, đổi, xóa và kiểm tra định dạng/dung lượng ảnh", async ({ page }) => {
  await page.goto("/nhan-dien");
  const input = page.getByLabel("Ảnh từ thiết bị");
  const submit = page.getByRole("button", { name: "Bắt đầu nhận diện" });
  await expect(submit).toBeDisabled();
  await input.setInputFiles({ name: "wrong.gif", mimeType: "image/gif", buffer: png });
  await expect(page.getByRole("alert")).toContainText("Chỉ hỗ trợ");
  await input.setInputFiles({ ...photo, buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await expect(page.getByRole("alert")).toContainText("vượt quá giới hạn");
  await chooseImage(page);
  await expect(submit).toBeEnabled();
  const preview = page.getByRole("img", { name: "Ảnh lá cà chua đã chọn" });
  await expect(preview).toHaveJSProperty("naturalWidth", 1);
  const initial = await preview.getAttribute("src");

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Đổi ảnh" }).click();
  await (await chooser).setFiles({ ...photo, name: "la-khac.png" });
  await expect(page.getByText("la-khac.png")).toBeVisible();
  await expect(preview).not.toHaveAttribute("src", initial ?? "");
  await page.getByRole("button", { name: "Xóa ảnh" }).click();
  await expect(preview).toHaveCount(0);
  await expect(submit).toBeDisabled();
});

test("ảnh giải mã được sau chuyển trang, reload trở về trạng thái trống", async ({ page }) => {
  await page.goto("/nhan-dien");
  await predict(page);
  await expect(page.getByText("Đang mô phỏng phân tích ảnh…")).toBeVisible();
  await expect(page).toHaveURL(/\/ket-qua$/);
  await expect(page.getByRole("heading", { name: "Bệnh đốm vòng" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Lá cà chua được phân tích" })).toHaveJSProperty("naturalWidth", 1);
  await expect(page.getByText("Báo cáo đã sẵn sàng.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Chưa có kết quả nhận diện" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bệnh đốm vòng" })).toHaveCount(0);
});

test("mở trực tiếp trang kết quả và quay lại nhận diện", async ({ page }) => {
  await page.goto("/ket-qua");
  await page.getByRole("link", { name: "Quay lại trang nhận diện" }).click();
  await expect(page).toHaveURL(/\/nhan-dien$/);
});

test("điều hướng bàn phím và tên truy cập của các nút", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Bỏ qua điều hướng" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const menu = page.getByRole("button", { name: "Mở menu" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Đóng menu" })).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("navigation", { name: "Điều hướng di động" }).getByRole("link", { name: "Nhận diện bệnh", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "Chọn từ thiết bị" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Chụp ảnh" })).toBeVisible();
});

for (const { scenario, heading } of [
  { scenario: "healthy", heading: "Lá khỏe" },
  { scenario: "lowConfidence", heading: "Chưa đủ cơ sở nhận diện" },
  { scenario: "empty", heading: "Không tìm thấy kết quả phù hợp" },
]) {
  test(`hiển thị kết quả ${scenario}`, async ({ page }) => {
    await page.goto("/nhan-dien");
    await predict(page, scenario);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Thông tin tham khảo" })).toHaveCount(0);
    if (scenario === "healthy") {
      await expect(page.getByText("Mẫu khỏe", { exact: true })).toHaveClass(/bg-mist/);
      await expect(page.getByRole("progressbar", { name: "Độ tin cậy của dự đoán" })).toHaveAttribute("data-tone", "primary");
    }
    if (scenario === "empty") {
      await expect(page.getByRole("region", { name: "Ảnh nhận diện" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Thông số phân tích" })).toBeVisible();
      await expect(page.getByRole("progressbar")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Chưa chính xác" })).toHaveCount(0);
    }
  });
}

for (const { scenario, message } of [
  { scenario: "apiError", message: "Dịch vụ nhận diện đang gặp lỗi" },
  { scenario: "timeout", message: "Quá thời gian xử lý ảnh" },
]) {
  test(`hiển thị lỗi ${scenario} và cho thử lại`, async ({ page }) => {
    await page.goto("/nhan-dien");
    await predict(page, scenario);
    await expect(page.getByRole("alert")).toContainText(message);
    await expect(page).toHaveURL(/\/nhan-dien$/);
    await expect(page.getByRole("button", { name: "Bắt đầu nhận diện" })).toBeEnabled();
  });
}

for (const [name, width, height] of [
  ["mobile", 390, 844], ["tablet", 768, 1024], ["laptop", 1024, 900], ["desktop", 1440, 900],
] as const) {
  test(`kiểm tra bố cục ${name}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("img", { name: "Mô hình lá cà chua tương tác" })).toBeVisible();
    const overflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await overflow();
    if (name === "desktop" || name === "mobile") {
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await page.screenshot({ path: info.outputPath(`trang-chu-${name}.png`), fullPage: true });
    }
    const menu = page.getByRole("button", { name: "Mở menu" });
    if (width < 768) await expect(menu).toBeVisible();
    else await expect(menu).toBeHidden();
    await page.getByRole("link", { name: "Bắt đầu nhận diện" }).click();
    await expect(page.getByLabel("Kịch bản mô phỏng")).toBeVisible();
    await overflow();
    if (name === "desktop" || name === "mobile") await page.screenshot({ path: info.outputPath(`nhan-dien-${name}.png`), fullPage: true });
    await page.getByRole("button", { name: "Chọn mẫu Ảnh mờ" }).click();
    await expect(page.getByLabel("Kịch bản mô phỏng")).toHaveValue("lowConfidence");
    await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
    await expect(page.getByRole("heading", { name: "Chưa đủ cơ sở nhận diện" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Thông tin tham khảo" })).toHaveCount(0);
    await overflow();
    await page.screenshot({ path: info.outputPath(`ket-qua-${name}.png`), fullPage: true });
    await page.goto("/thu-vien-benh");
    await expect(page.getByRole("heading", { name: "Bệnh đốm vòng" })).toBeVisible();
    await overflow();
    if (name === "desktop" || name === "mobile") {
      const canvas = page.getByRole("img", { name: "Mô hình lá cà chua tương tác" });
      await canvas.scrollIntoViewIfNeeded();
      await expect.poll(() => canvas.evaluate((node: HTMLCanvasElement) =>
        node.getContext("2d")!.getImageData(node.width / 2, node.height / 2, 1, 1).data[3])).toBeGreaterThan(0);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: info.outputPath(`thu-vien-${name}.png`), fullPage: true });
    }
  });
}
