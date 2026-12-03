import { expect, test } from "@playwright/test";

test("thư viện tìm tiếng Việt và tiếng Anh, lọc tác nhân và trả focus sau dialog", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Xem thư viện bệnh" }).click();
  await expect(page).toHaveURL(/\/thu-vien-benh$/);
  const search = page.getByRole("searchbox", { name: "Tìm bệnh" });
  await search.fill("dom vong");
  await expect(page.getByRole("heading", { name: "Bệnh đốm vòng" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bệnh mốc sương" })).toHaveCount(0);
  await search.fill("Septoria leaf spot");
  await expect(page.getByRole("heading", { name: "Bệnh đốm lá Septoria" })).toBeVisible();
  await page.getByRole("button", { name: "Virus", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Không tìm thấy bệnh phù hợp" })).toBeVisible();
  await search.clear();
  const opener = page.getByRole("button", { name: "Xem chi tiết Bệnh xoăn vàng lá" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Bệnh xoăn vàng lá" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Đóng cửa sổ" })).toBeFocused();
  await dialog.getByRole("tab", { name: "Nguyên nhân & điều kiện" }).click();
  await expect(dialog.getByRole("heading", { name: "Điều kiện phát sinh" })).toBeVisible();
  await dialog.getByRole("tab", { name: "Nguồn tham khảo" }).click();
  await expect(dialog.getByRole("link", { name: /UC IPM/ })).toHaveAttribute("href", /ipm\.ucanr\.edu/);
  await page.screenshot({ path: info.outputPath("chi-tiet-benh.png") });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("chọn ảnh mẫu, xem kích thước thật, zoom và đọc các tab kết quả", async ({ page }, info) => {
  await page.goto("/nhan-dien");
  const preset = page.getByRole("button", { name: "Chọn mẫu Đốm vòng" });
  await preset.click();
  const preview = page.getByRole("img", { name: "Ảnh lá cà chua đã chọn" });
  await expect(preview).toBeVisible();
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  const pixels = await preview.evaluate((image: HTMLImageElement) => `${image.naturalWidth} × ${image.naturalHeight} px`);
  await expect(page.getByText(pixels)).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  await expect(page.getByRole("heading", { name: "Bệnh đốm vòng" })).toBeVisible();
  await expect(page.getByText(pixels, { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Phóng to ảnh" }).click();
  const reset = page.getByRole("button", { name: "Đặt lại tỉ lệ ảnh" });
  await expect(reset).toHaveText("125%");
  await page.getByRole("button", { name: "Thu nhỏ ảnh" }).click();
  await expect(reset).toHaveText("100%");
  await page.getByRole("button", { name: "Phóng to ảnh" }).click();
  await reset.click();
  await expect(reset).toHaveText("100%");
  await page.getByRole("tab", { name: "Triệu chứng" }).click();
  await expect(page.getByRole("tabpanel", { name: "Triệu chứng" })).toContainText("vòng đồng tâm");
  await page.getByRole("tab", { name: "Nguồn tham khảo" }).click();
  await expect(page.getByRole("link", { name: /University of Minnesota/ })).toBeVisible();
  await page.getByRole("button", { name: "Chưa chính xác" }).click();
  await expect(page.getByLabel("Ghi chú phản hồi")).toBeVisible();
  await expect(page.getByRole("button", { name: "Lưu kết quả" })).toBeDisabled();
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: info.outputPath("ket-qua-benh-va-tabs.png"), fullPage: true });
});

test("Leaf Inspector vẽ canvas và hỗ trợ xoay, zoom, lật và mở rộng", async ({ page }, info) => {
  await page.goto("/");
  const inspector = page.getByRole("region", { name: "Trình soi lá cà chua 3D" });
  const canvas = inspector.getByRole("img", { name: "Mô hình lá cà chua tương tác" });
  await expect(canvas).toBeVisible();
  const frame = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) =>
    element.getContext("2d")!.getImageData(element.width / 2, element.height / 2, 1, 1).data[3])).toBeGreaterThan(0);
  const initial = await frame();
  await canvas.press("ArrowLeft");
  await expect.poll(frame).not.toBe(initial);
  const rotated = await frame();
  await inspector.getByRole("button", { name: "Phóng to mô hình 3D" }).click();
  await expect.poll(frame).not.toBe(rotated);
  await inspector.getByRole("button", { name: "Đặt lại góc nhìn" }).click();
  await expect.poll(frame).toBe(initial);
  await inspector.getByRole("button", { name: "Mốc sương", exact: true }).click();
  await inspector.getByRole("button", { name: "Xem mặt dưới" }).click();
  await expect(inspector.getByText("Mặt dưới lá", { exact: true })).toBeVisible();
  await inspector.getByRole("button", { name: "Soi Viền trắng mặt dưới" }).click();
  await expect(inspector.getByText(/Ở điều kiện ẩm, có thể quan sát/)).toBeVisible();
  const expand = inspector.getByRole("button", { name: "Mở rộng mô hình 3D" });
  await expand.click();
  const dialog = page.getByRole("dialog", { name: "Trình soi lá cà chua 3D" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Lá khỏe mạnh", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Lá khỏe mạnh", exact: true })).toHaveAttribute("aria-pressed", "true");
  const expandedCanvas = dialog.getByRole("img", { name: "Mô hình lá cà chua tương tác" });
  await expect.poll(() => expandedCanvas.evaluate((node: HTMLCanvasElement) =>
    node.getContext("2d")!.getImageData(node.width / 2, node.height / 2, 1, 1).data[3])).toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("leaf-inspector.png") });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(expand).toBeFocused();
});
