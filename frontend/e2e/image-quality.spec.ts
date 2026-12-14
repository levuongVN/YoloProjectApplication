import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const app = "http://127.0.0.1:5177";
const api = "http://localhost:5080/api/predictions";
const cors = { "access-control-allow-origin": app };
const fixture = (name: string) => new URL(`../../docs/test-evidence/phase-7.2.1/fixtures/${name}`, import.meta.url);
const blankResult = {
  id: null, mode: "mock", model: { name: "E2E fixture", version: "api-test", taskType: "detection" },
  prediction: null, topPredictions: [], inferenceTimeMs: 1, disease: null, detections: [],
};

declare global {
  interface Window { testPredictionFile?: Blob }
}

async function observeUpload(page: Page) {
  // Some engines omit file parts from Playwright's request body introspection.
  await page.addInitScript(() => {
    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      const file = body instanceof FormData ? body.get("image") : null;
      if (file instanceof Blob) window.testPredictionFile = file;
      return send.call(this, body);
    };
  });
}

async function uploadedBytes(page: Page) {
  return Buffer.from(await page.evaluate(async () =>
    Array.from(new Uint8Array(await window.testPredictionFile!.arrayBuffer()))));
}

test("camera picker cảnh báo chất lượng và vẫn cho phép gửi ảnh nguyên byte", async ({ page }) => {
  const bytes = await readFile(fixture("dark.jpg"));
  await page.setViewportSize({ width: 390, height: 844 });
  await observeUpload(page);
  await page.route(api, (route) => route.fulfill({ headers: cors, json: blankResult }));
  await page.goto(`${app}/nhan-dien`);
  const input = page.getByLabel("Ảnh từ camera");
  await expect(input).toHaveAttribute("capture", "environment");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Chụp ảnh" }).click();
  await (await chooser).setFiles({ name: "camera.jpg", mimeType: "image/jpeg", buffer: bytes });
  await expect(page.getByText("Ảnh có thể quá tối.")).toBeVisible();
  await expect(page.getByRole("img", { name: "Ảnh lá cà chua đã chọn" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  await expect(page.getByRole("heading", { name: "Chưa phát hiện vùng phù hợp" })).toBeVisible();
  expect(await uploadedBytes(page)).toEqual(bytes);
  await expect(page.getByText("Kết quả này chưa đủ để đánh giá cây có khỏe hay không.")).toBeVisible();
  await expect(page.getByText("Lưu ý về chất lượng ảnh")).toBeVisible();
});

test("HEIC và ảnh hỏng không mở được bước nhận diện", async ({ page }) => {
  await page.goto(`${app}/nhan-dien`);
  const input = page.getByLabel("Ảnh từ thiết bị");
  const submit = page.getByRole("button", { name: "Bắt đầu nhận diện" });
  await input.setInputFiles({ name: "camera.heic", mimeType: "image/heic", buffer: Buffer.from("fixture") });
  await expect(page.getByRole("alert")).toContainText("HEIC/HEIF chưa được hỗ trợ");
  await expect(submit).toBeDisabled();
  await input.setInputFiles({ name: "corrupt.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a", "hex") });
  await expect(page.getByRole("alert")).toContainText("Không thể đọc nội dung");
  await expect(submit).toBeDisabled();
});

test("JPEG vượt dung lượng được định hướng theo EXIF và gửi đúng byte của preview", async ({ page }) => {
  const landscape = await readFile(new URL("../src/assets/photos/late.jpg", import.meta.url));
  const orientation6 = Buffer.from("ffe100224578696600004d4d002a00000008000101120003000000010006000000000000", "hex");
  const original = Buffer.concat([landscape.subarray(0, 2), orientation6, landscape.subarray(2), Buffer.alloc(5 * 1024 ** 2)]);
  await observeUpload(page);
  await page.goto(`${app}/nhan-dien`);
  await page.getByLabel("Ảnh từ thiết bị").setInputFiles({ name: "large.jpeg", mimeType: "image/jpeg", buffer: original });
  await expect(page.getByText("Đã tối ưu JPEG trên thiết bị.")).toBeVisible();
  const preview = page.getByRole("img", { name: "Ảnh lá cà chua đã chọn" });
  await expect.poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalHeight > image.naturalWidth)).toBe(true);
  const src = await preview.getAttribute("src");
  const bytes = Buffer.from(await page.evaluate(async (url) =>
    Array.from(new Uint8Array(await (await fetch(url!)).arrayBuffer())), src));
  expect(bytes.length).toBeLessThan(5 * 1024 ** 2);
  expect(bytes.equals(original)).toBe(false);
  await page.route(api, (route) => route.fulfill({ headers: cors, json: blankResult }));
  await page.getByRole("button", { name: "Bắt đầu nhận diện" }).click();
  await expect(page.getByRole("img", { name: "Lá cà chua được phân tích" })).toBeVisible();
  expect(await uploadedBytes(page)).toEqual(bytes);
});

for (const [status, code, message] of [
  [503, "model_runtime_unavailable", "Model nhận diện chưa sẵn sàng."],
  [504, "model_timeout", "Quá thời gian xử lý ảnh."],
  [429, "model_busy", "Model đang xử lý ảnh khác."],
] as const) {
  test(`giữ ảnh và cho phép thử lại khi API trả ${code}`, async ({ page }) => {
    await page.route(api, (route) => route.fulfill({ headers: cors, status, json: { code } }));
    await page.goto(`${app}/nhan-dien`);
    await page.getByLabel("Ảnh từ thiết bị").setInputFiles(fileURLToPath(fixture("dark.jpg")));
    const button = page.getByRole("button", { name: "Bắt đầu nhận diện" });
    await button.click();
    await expect(page.getByRole("alert")).toContainText(message);
    await expect(button).toBeEnabled();
    await expect(page.getByText("Lưu ý về chất lượng ảnh")).toBeVisible();
  });
}
